import fitz  # PyMuPDF
import requests
from bs4 import BeautifulSoup
from sentence_transformers import SentenceTransformer
import numpy as np
import faiss

# ==============================
# 🔥 LOAD MODEL
# ==============================
model = SentenceTransformer("all-MiniLM-L6-v2")


# ==============================
# 📄 PDF TEXT EXTRACTION
# ==============================
def extract_text_from_pdf(file_bytes):
    text = ""
    pdf = fitz.open(stream=file_bytes, filetype="pdf")

    for page in pdf:
        text += page.get_text()

    return text


# ==============================
# 🌐 URL TEXT EXTRACTION (FIXED)
# ==============================
def extract_text_from_url(url):
    try:
        print("🔥 USING UPDATED URL EXTRACTOR")

        response = requests.get(url, timeout=10)
        soup = BeautifulSoup(response.text, "html.parser")

        paragraphs = soup.find_all("p")

        text = " ".join([p.get_text() for p in paragraphs])

        return text

    except Exception as e:
        print("[ERROR] URL extraction failed:", str(e))
        return ""


# ==============================
# 🧹 CLEAN TEXT
# ==============================
def clean_text(text):
    return text.replace("\n", " ").strip()


# ==============================
# ✂️ CHUNK TEXT
# ==============================
def chunk_text(text, chunk_size=500):
    words = text.split()
    chunks = []

    for i in range(0, len(words), chunk_size):
        chunk = " ".join(words[i:i + chunk_size])
        chunks.append(chunk)

    return chunks


# ==============================
# 🧠 EMBEDDINGS
# ==============================
def generate_embeddings(chunks):
    return model.encode(chunks)


# ==============================
# 📊 FAISS INDEX
# ==============================
def create_faiss_index(embeddings):
    dimension = embeddings.shape[1]
    index = faiss.IndexFlatL2(dimension)

    index.add(np.array(embeddings))

    return index


# ==============================
# 🔍 SEARCH
# ==============================
def search_index(query, index, top_k=5):
    query_vector = model.encode([query])
    distances, indices = index.search(np.array(query_vector), top_k)

    return indices[0]