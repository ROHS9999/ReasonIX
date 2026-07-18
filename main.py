from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from typing import List
import os
import traceback, re, json, requests
from bs4 import BeautifulSoup
from urllib.parse import urlparse
from groq import Groq
from dotenv import load_dotenv
load_dotenv()

groq_api_key = os.getenv("GROQ_API_KEY")
if not groq_api_key:
    raise EnvironmentError("GROQ_API_KEY environment variable is required.")
groq_client = Groq(api_key=groq_api_key)

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])

# ==============================
# GLOBAL STORAGE
# sources_data = list of:
# {
#   "id": int,
#   "type": "pdf" | "url" | "text",
#   "name": str,
#   "chunks": [str, ...],
#   "analysis": { summary, agreements, contradictions } | None
# }
# ==============================
sources_data = []
all_chunks   = []   # flat combined list for FAISS
faiss_index  = None

import os

groq_api_key = os.getenv("GROQ_API_KEY")


from utils import (
    extract_text_from_pdf, clean_text, chunk_text,
    generate_embeddings, create_faiss_index, search_index
)


# ── URL extractor ─────────────────────────────────────────────────────────────
def extract_text_from_url(url: str) -> str:
    try:
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
        r = requests.get(url, headers=headers, timeout=15)
        if r.status_code != 200:
            return ""
        soup = BeautifulSoup(r.text, "html.parser")
        for tag in soup(["script","style","nav","footer","header","aside","noscript"]):
            tag.decompose()
        main = soup.find("article") or soup.find("main") or soup.find(id="content") or soup
        tags = main.find_all(["p","h1","h2","h3","h4","li","blockquote","td"])
        text = " ".join(t.get_text(separator=" ", strip=True) for t in tags if len(t.get_text(strip=True)) > 30)
        return text
    except Exception as e:
        print(f"[URL ERROR] {e}")
        return ""


# ── Sentence filter ───────────────────────────────────────────────────────────
def is_good_sentence(s):
    s = s.strip()
    if len(s) < 50 or len(s) > 500: return False
    if re.match(r'^(In:|CoRR|Found|ArXiv|IEEE|ACM|Proc\.|Vol\.|pp\.|\d+\.)', s): return False
    if re.search(r'\b[A-Z][a-z]+ [A-Z]{1,2},\s+[A-Z][a-z]+ [A-Z]{1,2}', s): return False
    if len(s.split()) < 8: return False
    verbs = ["is","are","was","were","has","have","can","may","will","would","show","shows",
             "demonstrate","suggests","propose","found","indicate","provide","improve",
             "increase","reduce","cause","enable","allow","require","use","uses","used",
             "based","present","presents"]
    if not any(f" {v} " in f" {s.lower()} " for v in verbs): return False
    return True

def extract_clean_sentences(chunks, limit=30):
    good, seen = [], set()
    for chunk in chunks:
        for sent in re.split(r'(?<=[.!?]) +', chunk):
            sent = re.sub(r'\s+', ' ', sent).strip()
            if is_good_sentence(sent):
                key = sent[:80].lower()
                if key not in seen:
                    seen.add(key)
                    good.append(sent)
    return good[:limit]


# ── LLM: per-source analysis ──────────────────────────────────────────────────
def llm_analyze(sentences, source_name: str):
    context = "\n".join(f"- {s}" for s in sentences[:25])
    prompt = f"""You are an expert research analyst. Below are sentences extracted from a source named "{source_name}".

EXTRACTED SENTENCES:
{context}

Analyze and respond ONLY with valid JSON — no markdown, no extra text:
{{
  "summary": [
    "one sentence: what this source is about",
    "one sentence: the key problem or question it addresses",
    "one sentence: the approach or method it uses"
  ],
  "agreements": [
    "specific finding or positive result from this source",
    "another benefit or advantage mentioned",
    "a third supported claim"
  ],
  "contradictions": [
    "a specific limitation or challenge identified",
    "another problem or gap mentioned",
    "a third drawback or open issue"
  ]
}}

RULES:
- Base every sentence ONLY on the extracted content
- Do NOT include author names, citations, journal names
- Plain English, complete sentences, be specific not generic"""

    r = groq_client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.1, max_tokens=700
    )
    raw = re.sub(r'```json|```', '', r.choices[0].message.content.strip()).strip()
    try:
        return json.loads(raw)
    except Exception:
        m = re.search(r'\{[\s\S]+\}', raw)
        if m:
            try: return json.loads(m.group())
            except: pass
    return {"summary": ["Could not parse analysis."], "agreements": [], "contradictions": []}


# ── LLM: combined analysis ────────────────────────────────────────────────────
def llm_combined_analysis(sources_data):
    parts = []
    for s in sources_data:
        # Use more sentences and label source type clearly
        sents = extract_clean_sentences(s["chunks"], limit=15)
        type_label = {"pdf": "PDF Document", "url": "Web Article/URL", "text": "Pasted Text"}.get(s["type"], "Source")
        parts.append(f"SOURCE [{type_label}]: {s['name']}\n" + "\n".join(f"- {x}" for x in sents))
    context = "\n\n".join(parts)

    source_list = ", ".join(f'"{s["name"]}"' for s in sources_data)

    prompt = f"""You are an expert research analyst. You MUST analyze ALL of the following sources together: {source_list}.

SOURCES AND THEIR CONTENT:
{context}

Your job is to compare ALL sources above — PDFs, URLs, and text inputs — and find what they agree on, where they contradict each other, and what they collectively cover.

Respond ONLY with valid JSON — no markdown, no extra text:
{{
  "summary": [
    "one sentence summarizing what ALL {len(sources_data)} sources collectively cover (mention each source by name)",
    "one sentence about the shared theme or common research question across all sources",
    "one sentence about the key differences in focus or approach between the sources"
  ],
  "agreements": [
    "a specific claim or finding that MULTIPLE sources agree on — name the sources",
    "another point of agreement across sources — name which sources",
    "a third shared conclusion — name which sources"
  ],
  "contradictions": [
    "a direct conflict: what one source claims vs what another source claims — name both sources explicitly",
    "a second contradiction: a limitation or gap in one source that another source addresses — name both",
    "a third tension: where sources take different positions or make opposing arguments — name them"
  ]
}}

RULES:
- You MUST mention every source by name at least once across the three sections
- Every contradiction must name which specific sources conflict with each other
- Every agreement must name which sources agree
- Be specific with the actual content, not generic statements
- No author names, no citations, plain English complete sentences"""

    r = groq_client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.1, max_tokens=800
    )
    raw = re.sub(r'```json|```', '', r.choices[0].message.content.strip()).strip()
    try:
        return json.loads(raw)
    except Exception:
        m = re.search(r'\{[\s\S]+\}', raw)
        if m:
            try: return json.loads(m.group())
            except: pass
    return {"summary": ["Combined analysis failed."], "agreements": [], "contradictions": []}


# ── LLM: query answer ─────────────────────────────────────────────────────────
def llm_query_answer(query, sentences):
    context = "\n".join(f"- {s}" for s in sentences[:20])
    prompt = f"""You are a research analyst. Answer the user's question based ONLY on the content below.

QUESTION: {query}

CONTENT:
{context}

Answer:
[2-3 sentences directly answering the question]

Key Points:
- [specific point from the content]
- [another specific point]
- [another point]

Conclusion:
[One strong takeaway]

RULES: Be specific, no author names, plain English."""

    r = groq_client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2, max_tokens=450
    )
    return r.choices[0].message.content.strip()


# ── Endpoints ─────────────────────────────────────────────────────────────────
@app.get("/")
def home():
    return {"message": "Backend running"}


@app.post("/clear/")
def clear_all():
    global sources_data, all_chunks, faiss_index
    sources_data, all_chunks, faiss_index = [], [], None
    return {"message": "Cleared."}


@app.post("/upload/")
async def upload_data(
    files: List[UploadFile] = File([]),
    text_input: str = Form(""),
    url_input: str = Form("")
):
    global sources_data, all_chunks, faiss_index

    print("\n=== UPLOAD REQUEST ===")
    new_sources = []

    # ── PDFs ──────────────────────────────────────────────────────────────────
    for file in files:
        try:
            contents = await file.read()
            text = clean_text(extract_text_from_pdf(contents))
            chunks = chunk_text(text)
            if chunks:
                new_sources.append({
                    "id": len(sources_data) + len(new_sources),
                    "type": "pdf",
                    "name": file.filename,
                    "chunks": chunks,
                    "analysis": None
                })
                print(f"[PDF] {file.filename} -> {len(chunks)} chunks")
        except Exception:
            traceback.print_exc()

    # ── Text ──────────────────────────────────────────────────────────────────
    if text_input.strip():
        chunks = chunk_text(clean_text(text_input))
        label = text_input.strip()[:50].replace("\n"," ") + ("…" if len(text_input)>50 else "")
        if chunks:
            new_sources.append({
                "id": len(sources_data) + len(new_sources),
                "type": "text",
                "name": label,
                "chunks": chunks,
                "analysis": None
            })
            print(f"[TEXT] {len(chunks)} chunks")

    # ── URLs ──────────────────────────────────────────────────────────────────
    raw_urls = [u.strip() for u in url_input.split(",") if u.strip()]
    for url in raw_urls:
        text = extract_text_from_url(url)
        if not text:
            print(f"[URL] Failed: {url}")
            continue
        chunks = chunk_text(clean_text(text))
        parsed = urlparse(url)
        label = parsed.netloc + (parsed.path[:40] if parsed.path != "/" else "")
        if chunks:
            new_sources.append({
                "id": len(sources_data) + len(new_sources),
                "type": "url",
                "name": label,
                "chunks": chunks,
                "analysis": None
            })
            print(f"[URL] {label} -> {len(chunks)} chunks")

    if not new_sources:
        return {"error": "No valid data found."}

    # ── Run per-source LLM analysis ───────────────────────────────────────────
    for src in new_sources:
        sents = extract_clean_sentences(src["chunks"])
        print(f"[LLM] Analyzing '{src['name']}' ({len(sents)} sentences)")
        try:
            src["analysis"] = llm_analyze(sents, src["name"])
        except Exception as e:
            src["analysis"] = {"summary": [f"Analysis failed: {e}"], "agreements": [], "contradictions": []}

    # ── Accumulate ────────────────────────────────────────────────────────────
    sources_data.extend(new_sources)
    all_chunks = [c for s in sources_data for c in s["chunks"]]

    embeddings  = generate_embeddings(all_chunks)
    faiss_index = create_faiss_index(embeddings)
    print(f"[TOTAL] {len(all_chunks)} chunks, {len(sources_data)} sources")

    # ── Combined analysis (only if >1 source total) ───────────────────────────
    combined = None
    if len(sources_data) > 1:
        try:
            combined = llm_combined_analysis(sources_data)
        except Exception as e:
            combined = {"summary": [f"Combined analysis failed: {e}"], "agreements": [], "contradictions": []}

    # ── Build response (strip raw chunks from response to keep it lean) ───────
    sources_out = [
        {"id": s["id"], "type": s["type"], "name": s["name"],
         "chunk_count": len(s["chunks"]), "analysis": s["analysis"]}
        for s in sources_data
    ]

    return {
        "message": "Upload successful",
        "sources": sources_out,
        "combined": combined,
        "total_chunks": len(all_chunks)
    }


@app.get("/compare/")
def compare(query: str, source_name: str = ""):
    global all_chunks, faiss_index, sources_data
    if not all_chunks or faiss_index is None:
        return {"answer": "No data uploaded yet."}
    try:
        # If source_name is given, filter chunks to only that source
        if source_name:
            src = next((s for s in sources_data if s["name"] == source_name), None)
            search_chunks = src["chunks"] if src else all_chunks
        else:
            search_chunks = all_chunks

        # Build a temporary mini-index if scoped, else use global
        if source_name and search_chunks is not all_chunks:
            from utils import generate_embeddings, create_faiss_index
            import numpy as np
            scoped_embeddings = generate_embeddings(search_chunks)
            scoped_index = create_faiss_index(scoped_embeddings)
            indices = search_index(query, scoped_index, min(8, len(search_chunks)))
            retrieved = [search_chunks[i] for i in indices if i < len(search_chunks)]
        else:
            indices = search_index(query, faiss_index, 8)
            retrieved = [all_chunks[i] for i in indices if i < len(all_chunks)]

        sentences = extract_clean_sentences(retrieved)
        if not sentences:
            return {"answer": "Could not extract meaningful content."}
        return {"answer": llm_query_answer(query, sentences)}
    except Exception as e:
        traceback.print_exc()
        return {"answer": f"Error: {e}"}
        return {"answer": f"Error: {e}"}
