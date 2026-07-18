import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// const API = "http://127.0.0.1:8000";
const API = "https://reasonix-production.up.railway.app";

/* ── Typing animation ─────────────────────────────────────────────── */
function TypeWriter({ text, speed = 18 }) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDisplayed(""); setDone(false);
    let i = 0;
    const id = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) { clearInterval(id); setDone(true); }
    }, speed);
    return () => clearInterval(id);
  }, [text]);
  return (
    <span>
      {displayed}
      {!done && <span style={{ animation: "blink 0.7s step-end infinite", borderRight: "2px solid #E85D04", marginLeft: 1 }}>&nbsp;</span>}
    </span>
  );
}

/* ── Animated result card ─────────────────────────────────────────── */
function ResultCard({ title, accentColor, bgColor, icon, items, delay = 0 }) {
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVis(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);
  if (!items?.length) return null;
  return (
    <div style={{
      background: bgColor, borderRadius: 20,
      borderLeft: `5px solid ${accentColor}`,
      padding: "28px 28px 24px",
      opacity: vis ? 1 : 0,
      transform: vis ? "translateY(0) scale(1)" : "translateY(28px) scale(0.96)",
      transition: "all 0.6s cubic-bezier(0.34,1.2,0.64,1)",
      position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", right: 16, top: 8, fontSize: 64, opacity: 0.06, pointerEvents: "none", lineHeight: 1 }}>{icon}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <span style={{ fontSize: 20 }}>{icon}</span>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: accentColor, fontFamily: "'DM Sans',sans-serif" }}>{title}</span>
      </div>
      <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 14 }}>
        {items.map((item, i) => (
          <li key={i} style={{
            display: "flex", gap: 12, alignItems: "flex-start",
            opacity: 0, transform: "translateX(-12px)",
            animation: `slideRight 0.5s ${delay / 1000 + 0.12 * i + 0.2}s ease both`,
          }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: accentColor, marginTop: 7, flexShrink: 0 }} />
            <span style={{ fontSize: 14, lineHeight: 1.75, color: "#333", fontFamily: "'DM Sans',sans-serif", fontWeight: 300 }}>
              <TypeWriter text={item} speed={12} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Contradiction Meter ──────────────────────────────────────────── */
function ContradictionMeter({ contradictions, agreements, delay = 0 }) {
  const [vis, setVis] = useState(false);
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setVis(true), delay);
    const t2 = setTimeout(() => setAnimated(true), delay + 200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [delay]);

  const total = (contradictions?.length || 0) + (agreements?.length || 0);
  const contradictionScore = total === 0 ? 0 : Math.round(((contradictions?.length || 0) / total) * 100);
  const agreementScore = 100 - contradictionScore;

  // Map score to label and color
  const getLevel = (score) => {
    if (score >= 70) return { label: "High Contradiction", color: "#E85D04", emoji: "🔥" };
    if (score >= 40) return { label: "Moderate Tension", color: "#f59e0b", emoji: "⚡" };
    return { label: "Mostly Aligned", color: "#2D6A4F", emoji: "✅" };
  };
  const level = getLevel(contradictionScore);

  // Bar segments for each contradiction item
  const segments = contradictions?.length || 0;

  return (
    <div style={{
      background: "#fff", borderRadius: 20,
      borderLeft: "5px solid #E85D04",
      padding: "28px 28px 24px",
      opacity: vis ? 1 : 0,
      transform: vis ? "translateY(0) scale(1)" : "translateY(28px) scale(0.96)",
      transition: "all 0.6s cubic-bezier(0.34,1.2,0.64,1)",
      position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", right: 16, top: 8, fontSize: 64, opacity: 0.04, pointerEvents: "none", lineHeight: 1 }}>📊</div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
        <span style={{ fontSize: 20 }}>📊</span>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#E85D04", fontFamily: "'DM Sans',sans-serif" }}>
          Contradiction Intensity
        </span>
      </div>

      {/* Big score display */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, marginBottom: 24 }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 56, fontWeight: 800, color: level.color, fontFamily: "'Syne',sans-serif", lineHeight: 1 }}>
            {animated ? contradictionScore : 0}%
          </span>
          <span style={{ fontSize: 13, color: "#888", fontFamily: "'DM Sans',sans-serif", marginTop: 4 }}>
            {level.emoji} {level.label}
          </span>
        </div>
        {/* Circular gauge */}
        <div style={{ marginLeft: "auto" }}>
          <svg width="90" height="90" viewBox="0 0 90 90">
            <circle cx="45" cy="45" r="38" fill="none" stroke="#f0ebe3" strokeWidth="8" />
            <circle cx="45" cy="45" r="38" fill="none"
              stroke={level.color} strokeWidth="8"
              strokeDasharray={`${animated ? (contradictionScore / 100) * 239 : 0} 239`}
              strokeLinecap="round"
              transform="rotate(-90 45 45)"
              style={{ transition: "stroke-dasharray 1.2s cubic-bezier(0.34,1.2,0.64,1)" }}
            />
            <text x="45" y="50" textAnchor="middle" fontSize="16" fontWeight="800"
              fill={level.color} fontFamily="'Syne',sans-serif">{animated ? contradictionScore : 0}%</text>
          </svg>
        </div>
      </div>

      {/* Agreement vs Contradiction bar */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontSize: 11, color: "#2D6A4F", fontWeight: 700, fontFamily: "'DM Sans',sans-serif", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            ✅ Agreement {agreementScore}%
          </span>
          <span style={{ fontSize: 11, color: "#E85D04", fontWeight: 700, fontFamily: "'DM Sans',sans-serif", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            ⚡ Contradiction {contradictionScore}%
          </span>
        </div>
        <div style={{ height: 12, borderRadius: 99, background: "#f0ebe3", overflow: "hidden", position: "relative" }}>
          <div style={{
            position: "absolute", left: 0, top: 0, bottom: 0,
            width: animated ? `${agreementScore}%` : "0%",
            background: "linear-gradient(90deg, #2D6A4F, #52b788)",
            borderRadius: 99,
            transition: "width 1.2s cubic-bezier(0.34,1.2,0.64,1)",
          }} />
          <div style={{
            position: "absolute", right: 0, top: 0, bottom: 0,
            width: animated ? `${contradictionScore}%` : "0%",
            background: "linear-gradient(90deg, #f59e0b, #E85D04)",
            borderRadius: 99,
            transition: "width 1.2s cubic-bezier(0.34,1.2,0.64,1)",
          }} />
        </div>
      </div>

      {/* Per-contradiction breakdown bars */}
      {contradictions?.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span style={{ fontSize: 10, letterSpacing: "0.12em", fontWeight: 700, color: "#bbb", textTransform: "uppercase", fontFamily: "'DM Sans',sans-serif" }}>
            Breakdown
          </span>
          {contradictions.map((item, i) => {
            const barW = animated ? Math.max(30, 100 - i * 15) : 0;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 10, color: "#aaa", fontFamily: "'DM Sans',sans-serif", width: 16, flexShrink: 0 }}>#{i + 1}</span>
                <div style={{ flex: 1, height: 8, borderRadius: 99, background: "#f0ebe3", overflow: "hidden" }}>
                  <div style={{
                    height: "100%", borderRadius: 99,
                    background: `linear-gradient(90deg, #f59e0b, #E85D04)`,
                    width: `${barW}%`,
                    transition: `width 1s ${0.1 * i + 0.3}s cubic-bezier(0.34,1.2,0.64,1)`,
                  }} />
                </div>
                <span style={{ fontSize: 10, color: "#999", fontFamily: "'DM Sans',sans-serif", width: 28, textAlign: "right", flexShrink: 0 }}>{barW}%</span>
              </div>
            );
          })}
        </div>
      )}

      {total === 0 && (
        <p style={{ fontSize: 13, color: "#bbb", fontFamily: "'DM Sans',sans-serif" }}>Upload 2+ sources to see contradiction analysis.</p>
      )}
    </div>
  );
}

/* ── Ask Panel ────────────────────────────────────────────────────── */
function AskPanel({ activeTab, sources, querying, query, setQuery, handleQuery, queryResult }) {
  const activeSrc = sources.find(s => s.id === activeTab);
  const scopeLabel = activeTab === "combined"
    ? `Asking across all ${sources.length} sources`
    : activeSrc ? `Asking about: ${activeSrc.name}` : "";

  return (
    <div style={{
      background: "#1a1a1a", borderRadius: 20, padding: "28px",
      animation: "popIn 0.5s 0.3s ease both",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <span style={{ fontSize: 20 }}>💬</span>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#F5F0E8", fontFamily: "'Syne',sans-serif" }}>Ask a Question</div>
        </div>
      </div>
      <p style={{ fontSize: 11, color: "#E85D04", fontFamily: "'DM Sans',sans-serif", marginBottom: 18, letterSpacing: "0.04em" }}>
        {scopeLabel}
      </p>

      <textarea value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleQuery())}
        placeholder={activeTab === "combined"
          ? "e.g. What do all sources agree on? Where do they conflict?"
          : "e.g. What is the main argument of this source?"}
        rows={4}
        style={{
          width: "100%", background: "rgba(245,240,232,0.08)", border: "2px solid rgba(245,240,232,0.12)",
          borderRadius: 12, color: "#F5F0E8", padding: "12px 14px", fontSize: 13,
          outline: "none", fontFamily: "'DM Sans',sans-serif",
          resize: "none", lineHeight: 1.6, boxSizing: "border-box",
          transition: "border-color 0.2s",
        }}
        onFocus={e => e.target.style.borderColor = "#E85D04"}
        onBlur={e => e.target.style.borderColor = "rgba(245,240,232,0.12)"} />

      <button onClick={handleQuery} disabled={querying || !query.trim()} style={{
        width: "100%", marginTop: 12, padding: "13px", borderRadius: 12,
        background: query.trim() && !querying ? "#E85D04" : "rgba(245,240,232,0.1)",
        border: "none", color: "#fff",
        fontSize: 14, fontWeight: 700,
        cursor: query.trim() && !querying ? "pointer" : "not-allowed",
        fontFamily: "'Syne',sans-serif", letterSpacing: "0.03em",
        transition: "all 0.3s cubic-bezier(0.34,1.2,0.64,1)",
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      }}>
        {querying
          ? <><span style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", animation: "spin 0.8s linear infinite", display: "inline-block" }} />Thinking…</>
          : "Ask →"}
      </button>

      {queryResult && (
        <div style={{
          marginTop: 18, background: "rgba(245,240,232,0.07)", borderRadius: 12,
          padding: "18px", borderLeft: "3px solid #E85D04",
          animation: "fadeUp 0.4s ease both",
        }}>
          <div style={{ fontSize: 10, letterSpacing: "0.12em", fontWeight: 700, color: "#E85D04", textTransform: "uppercase", fontFamily: "'DM Sans',sans-serif", marginBottom: 10 }}>Answer</div>
          <div style={{ fontSize: 13, lineHeight: 1.85, color: "rgba(245,240,232,0.85)", fontFamily: "'DM Sans',sans-serif", fontWeight: 300, whiteSpace: "pre-wrap" }}>
            <TypeWriter text={queryResult} speed={8} />
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Source tab button ────────────────────────────────────────────── */
function SourceTab({ source, active, onClick }) {
  const TYPE = {
    pdf: { emoji: "📄", color: "#0077B6" },
    url: { emoji: "🌐", color: "#2D6A4F" },
    text: { emoji: "✍️", color: "#7209B7" },
  };
  const m = TYPE[source.type] || TYPE.text;
  return (
    <button onClick={onClick} style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "14px 20px", background: active ? "#1a1a1a" : "transparent",
      border: "none", borderRadius: 14, cursor: "pointer", whiteSpace: "nowrap",
      transition: "all 0.3s cubic-bezier(0.34,1.2,0.64,1)",
      transform: active ? "scale(1.03)" : "scale(1)",
      boxShadow: active ? "0 8px 24px rgba(0,0,0,0.15)" : "none",
    }}>
      <span style={{ fontSize: 18 }}>{m.emoji}</span>
      <div style={{ textAlign: "left" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: active ? "#fff" : "#555", fontFamily: "'Syne',sans-serif", transition: "color 0.3s", maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {source.name}
        </div>
        <div style={{ fontSize: 10, color: active ? m.color : "#aaa", fontFamily: "'DM Sans',sans-serif" }}>
          {source.chunk_count} chunks
        </div>
      </div>
    </button>
  );
}

/* ── Upload panel ─────────────────────────────────────────────────── */
function UploadPanel({ onNewResults, onClose }) {
  const fileRef = useRef();
  const [tab, setTab] = useState("pdf");
  const [files, setFiles] = useState([]);
  const [urls, setUrls] = useState([""]);
  const [textInput, setTextInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const hasInput = files.length > 0 || urls.some(u => u.trim()) || textInput.trim();
  const inp = {
    width: "100%", background: "#F5F0E8", border: "2px solid #e8e2d9", borderRadius: 10,
    color: "#1a1a1a", padding: "10px 14px", fontSize: 13, outline: "none",
    fontFamily: "'DM Sans',sans-serif", boxSizing: "border-box",
  };

  async function handleAdd() {
    if (!hasInput) return;
    setLoading(true); setMsg("");
    try {
      const form = new FormData();
      files.forEach(f => form.append("files", f));
      form.append("url_input", urls.filter(u => u.trim()).join(","));
      form.append("text_input", textInput);
      const res = await fetch(`${API}/upload/`, { method: "POST", body: form });
      const data = await res.json();
      if (data.error) { setMsg("⚠ " + data.error); return; }
      onNewResults(data);
      setFiles([]); setUrls([""]); setTextInput("");
      setMsg("✓ Done! Results updated.");
    } catch (e) { setMsg("⚠ Backend not reachable"); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "#999", fontFamily: "'DM Sans',sans-serif" }}>Add Sources</span>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "#aaa", cursor: "pointer", fontSize: 20, lineHeight: 1, padding: 0 }}>×</button>
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        {["pdf", "url", "text"].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex: 1, padding: "8px 4px", background: tab === t ? "#1a1a1a" : "#EDE8DF",
            border: "none", borderRadius: 10, color: tab === t ? "#fff" : "#888",
            fontSize: 11, fontWeight: 700, cursor: "pointer",
            fontFamily: "'DM Sans',sans-serif", textTransform: "uppercase",
            letterSpacing: "0.08em", transition: "all 0.25s",
          }}>{t}</button>
        ))}
      </div>

      {tab === "pdf" && <>
        <div onClick={() => fileRef.current.click()} style={{
          border: "2px dashed #ddd", borderRadius: 14, padding: "32px 16px",
          textAlign: "center", cursor: "pointer", background: "#fafafa", transition: "all 0.2s",
        }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "#E85D04"; e.currentTarget.style.background = "#fff8f5"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "#ddd"; e.currentTarget.style.background = "#fafafa"; }}>
          <input ref={fileRef} type="file" accept=".pdf" multiple style={{ display: "none" }}
            onChange={e => setFiles(p => [...p, ...Array.from(e.target.files)])} />
          <div style={{ fontSize: 28, marginBottom: 6 }}>📄</div>
          <p style={{ fontSize: 12, color: "#aaa", fontFamily: "'DM Sans',sans-serif" }}>Click to browse PDFs</p>
        </div>
        {files.map((f, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, background: "#F5F0E8", borderRadius: 10, padding: "10px 12px" }}>
            <span style={{ fontSize: 14 }}>📄</span>
            <span style={{ flex: 1, fontSize: 12, color: "#333", fontFamily: "'DM Sans',sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
            <button onClick={() => setFiles(p => p.filter((_, j) => j !== i))} style={{ background: "none", border: "none", color: "#ccc", cursor: "pointer", fontSize: 14 }}>✕</button>
          </div>
        ))}
      </>}

      {tab === "url" && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {urls.map((u, i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}>
            <input style={{ ...inp, flex: 1 }} placeholder="https://" value={u}
              onChange={e => setUrls(us => us.map((x, j) => j === i ? e.target.value : x))} />
            {urls.length > 1 && <button onClick={() => setUrls(us => us.filter((_, j) => j !== i))}
              style={{ background: "none", border: "2px solid #ddd", borderRadius: 8, color: "#ccc", cursor: "pointer", padding: "0 10px", fontSize: 14 }}>✕</button>}
          </div>
        ))}
        <button onClick={() => setUrls(u => [...u, ""])}
          style={{ background: "none", border: "none", color: "#E85D04", fontSize: 12, cursor: "pointer", textAlign: "left", padding: 0, fontFamily: "'DM Sans',sans-serif" }}>+ Add URL</button>
      </div>}

      {tab === "text" && <textarea style={{ ...inp, resize: "none" }} rows={5} placeholder="Paste text…"
        value={textInput} onChange={e => setTextInput(e.target.value)} />}

      {msg && <p style={{ fontSize: 12, color: msg.startsWith("✓") ? "#2D6A4F" : "#dc2626", fontFamily: "'DM Sans',sans-serif" }}>{msg}</p>}

      <button onClick={handleAdd} disabled={loading || !hasInput} style={{
        padding: "13px", borderRadius: 12,
        background: hasInput && !loading ? "#1a1a1a" : "#e0dbd4",
        border: "none", color: hasInput && !loading ? "#fff" : "#aaa",
        fontSize: 13, fontWeight: 700, cursor: hasInput && !loading ? "pointer" : "not-allowed",
        fontFamily: "'Syne',sans-serif",
        display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        transition: "all 0.25s",
      }}>
        {loading
          ? <><span style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", animation: "spin 0.8s linear infinite", display: "inline-block" }} />Analyzing…</>
          : "Add & Re-analyze"}
      </button>
    </div>
  );
}

/* ── Main Dashboard ───────────────────────────────────────────────── */
export default function Dashboard() {
  const navigate = useNavigate();
  const [sources, setSources] = useState([]);
  const [combined, setCombined] = useState(null);
  const [totalChunks, setTotalChunks] = useState(0);
  const [activeTab, setActiveTab] = useState("combined");
  const [panelOpen, setPanelOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [querying, setQuerying] = useState(false);
  const [queryResult, setQueryResult] = useState(null);
  const [headerVis, setHeaderVis] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("analysisResult");
    if (raw) { try { applyResult(JSON.parse(raw)); sessionStorage.removeItem("analysisResult"); } catch (e) { } }
    setTimeout(() => setHeaderVis(true), 80);
  }, []);

  // Clear query result whenever tab changes
  useEffect(() => {
    setQueryResult(null);
    setQuery("");
  }, [activeTab]);

  function applyResult(data) {
    setSources(data.sources || []);
    setCombined(data.combined || null);
    setTotalChunks(data.total_chunks || 0);
    const src = data.sources || [];
    setActiveTab(src.length > 1 ? "combined" : src[0]?.id ?? "combined");
    setQueryResult(null);
  }

  async function handleClear() {
    if (!window.confirm("Clear all data?")) return;
    await fetch(`${API}/clear/`, { method: "POST" });
    setSources([]); setCombined(null); setTotalChunks(0);
    setActiveTab("combined"); setQueryResult(null);
  }

  // Query is scoped to activeTab — passes source_name param if on individual tab
  async function handleQuery() {
    if (!query.trim() || !sources.length) return;
    setQuerying(true); setQueryResult(null);
    try {
      const activeSrc = sources.find(s => s.id === activeTab);
      let url = `${API}/compare/?query=${encodeURIComponent(query)}`;
      if (activeSrc) url += `&source_name=${encodeURIComponent(activeSrc.name)}`;
      const res = await fetch(url);
      const data = await res.json();
      setQueryResult(data.answer);
    } catch (e) { setQueryResult("Error: " + e.message); }
    finally { setQuerying(false); }
  }

  const activeSrc = sources.find(s => s.id === activeTab);

  const CARD_CONFIGS = [
    { key: "summary", title: "Summary", icon: "🔍", accentColor: "#0077B6", bgColor: "rgba(0,119,182,0.05)" },
    { key: "agreements", title: "Key Findings", icon: "✅", accentColor: "#2D6A4F", bgColor: "rgba(45,106,79,0.05)" },
    { key: "contradictions", title: "Contradictions", icon: "⚡", accentColor: "#E85D04", bgColor: "rgba(232,93,4,0.05)" },
  ];

  function renderAnalysis(analysis, baseDelay = 0) {
    if (!analysis) return (
      <div style={{ padding: "80px 0", textAlign: "center", color: "#bbb", fontFamily: "'DM Sans',sans-serif", fontSize: 15 }}>
        No analysis available.
      </div>
    );
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1fr minmax(300px, 360px)", gap: 24, alignItems: "flex-start" }}>

        {/* LEFT column — cards + ask panel at bottom */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {CARD_CONFIGS.map((cfg, i) => (
            <ResultCard key={cfg.key} title={cfg.title} icon={cfg.icon}
              accentColor={cfg.accentColor} bgColor={cfg.bgColor}
              items={analysis[cfg.key]} delay={baseDelay + i * 160} />
          ))}
          <AskPanel
            activeTab={activeTab}
            sources={sources}
            querying={querying}
            query={query}
            setQuery={setQuery}
            handleQuery={handleQuery}
            queryResult={queryResult}
          />
        </div>

        {/* RIGHT column — sticky contradiction graph only */}
        <div style={{ position: "sticky", top: 24 }}>
          <ContradictionMeter
            contradictions={analysis.contradictions}
            agreements={analysis.agreements}
            delay={baseDelay + 2 * 160}
          />
        </div>

      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh", background: "#F5F0E8",
      fontFamily: "'Syne','DM Sans',sans-serif", color: "#1a1a1a",
      position: "relative", overflowX: "hidden",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500&display=swap');
        @keyframes fadeUp    { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideRight{ from{opacity:0;transform:translateX(-12px)} to{opacity:1;transform:translateX(0)} }
        @keyframes spin      { to{transform:rotate(360deg)} }
        @keyframes blink     { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes popIn     { from{opacity:0;transform:scale(0.92)} to{opacity:1;transform:scale(1)} }
        @keyframes floatY    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-18px) rotate(5deg)} }
        * { box-sizing:border-box; margin:0; padding:0; }
        ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:#ddd;border-radius:3px}
      `}</style>

      {/* Floating bg emojis */}
      {[
        { e: "⚡", x: 3, y: 8, s: 20, d: 0, dr: 7 },
        { e: "💥", x: 93, y: 12, s: 18, d: 1.2, dr: 9 },
        { e: "🧩", x: 95, y: 60, s: 22, d: 0.5, dr: 8 },
        { e: "❓", x: 2, y: 72, s: 16, d: 2, dr: 11 },
      ].map((f, i) => (
        <div key={i} style={{
          position: "fixed", left: `${f.x}%`, top: `${f.y}%`,
          fontSize: f.s, opacity: 0.12, pointerEvents: "none", zIndex: 0,
          animation: `floatY ${f.dr}s ${f.d}s ease-in-out infinite`,
        }}>{f.e}</div>
      ))}

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh" }}>

        {/* TOP STRIP */}
        <div style={{
          background: "#1a1a1a", padding: "12px 32px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          opacity: headerVis ? 1 : 0, transition: "opacity 0.5s",
        }}>
          <button onClick={() => navigate("/")} style={{
            background: "linear-gradient(90deg,#F5F0E8,#f0a070)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            border: "none", cursor: "pointer",
            fontSize: 22, fontWeight: 800, letterSpacing: "-1px",
            fontFamily: "'Syne',sans-serif",
          }}>ReasonIX</button>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {sources.length > 0 && (
              <span style={{ fontSize: 11, color: "rgba(245,240,232,0.4)", fontFamily: "'DM Sans',sans-serif" }}>
                {sources.length} source{sources.length > 1 ? "s" : ""} · {totalChunks} chunks
              </span>
            )}
            <button onClick={() => setPanelOpen(o => !o)} style={{
              background: panelOpen ? "#E85D04" : "rgba(245,240,232,0.08)",
              border: "none", borderRadius: 10, color: "#F5F0E8",
              padding: "8px 18px", fontSize: 12, fontWeight: 700, cursor: "pointer",
              fontFamily: "'DM Sans',sans-serif", transition: "all 0.25s", letterSpacing: "0.04em",
            }}>
              {panelOpen ? "✕ Close" : "+ Add Sources"}
            </button>
            {sources.length > 0 && (
              <button onClick={handleClear} style={{
                background: "none", border: "1px solid rgba(239,68,68,0.3)",
                borderRadius: 10, color: "rgba(252,165,165,0.7)",
                padding: "8px 14px", fontSize: 12, cursor: "pointer",
                fontFamily: "'DM Sans',sans-serif", transition: "all 0.2s",
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(239,68,68,0.7)"; e.currentTarget.style.color = "#fca5a5"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(239,68,68,0.3)"; e.currentTarget.style.color = "rgba(252,165,165,0.7)"; }}>
                Clear
              </button>
            )}
            <button onClick={() => navigate("/input")} style={{
              background: "none", border: "1px solid rgba(245,240,232,0.15)",
              borderRadius: 10, color: "rgba(245,240,232,0.4)",
              padding: "8px 14px", fontSize: 12, cursor: "pointer",
              fontFamily: "'DM Sans',sans-serif",
            }}>← Upload</button>
          </div>
        </div>

        {/* BODY */}
        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

          {/* Upload side panel */}
          {panelOpen && (
            <div style={{
              width: 300, flexShrink: 0, padding: 24, overflowY: "auto",
              background: "#fff", borderRight: "2px solid #EDE8DF",
              animation: "popIn 0.35s ease both",
            }}>
              <UploadPanel onNewResults={applyResult} onClose={() => setPanelOpen(false)} />
            </div>
          )}

          {/* Main content */}
          <main style={{ flex: 1, overflowY: "auto", padding: "36px 40px", width: "100%" }}>

            {/* Empty state */}
            {sources.length === 0 && (
              <div style={{
                display: "flex", flexDirection: "column", alignItems: "center",
                justifyContent: "center", minHeight: "60vh", textAlign: "center", gap: 24,
                animation: "fadeUp 0.7s ease both",
              }}>
                <div style={{ fontSize: 72, filter: "drop-shadow(0 8px 24px rgba(232,93,4,0.2))" }}>🔍</div>
                <div>
                  <h2 style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-1px", marginBottom: 12, fontFamily: "'Syne',sans-serif" }}>Nothing here yet</h2>
                  <p style={{ fontSize: 15, color: "#888", maxWidth: 360, lineHeight: 1.7, fontFamily: "'DM Sans',sans-serif", fontWeight: 300 }}>
                    Go to the upload page or click{" "}
                    <button onClick={() => setPanelOpen(true)} style={{ background: "none", border: "none", color: "#E85D04", cursor: "pointer", fontSize: 15, fontWeight: 500, fontFamily: "'DM Sans',sans-serif", padding: 0, textDecoration: "underline" }}>
                      Add Sources
                    </button>{" "}above.
                  </p>
                </div>
                <button onClick={() => navigate("/input")} style={{
                  background: "#1a1a1a", border: "none", color: "#F5F0E8",
                  borderRadius: 14, padding: "14px 36px", fontSize: 15, fontWeight: 700,
                  cursor: "pointer", fontFamily: "'Syne',sans-serif",
                  boxShadow: "0 8px 32px rgba(0,0,0,0.15)", transition: "all 0.3s",
                  letterSpacing: "0.04em",
                }}
                  onMouseEnter={e => e.currentTarget.style.transform = "translateY(-3px)"}
                  onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}>
                  Upload Sources →
                </button>
              </div>
            )}

            {sources.length > 0 && (
              <div>
                {/* Source tabs */}
                <div style={{
                  display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 36,
                  padding: "16px", background: "#fff", borderRadius: 18,
                  boxShadow: "0 2px 20px rgba(0,0,0,0.06)",
                }}>
                  {sources.length > 1 && (
                    <button onClick={() => setActiveTab("combined")} style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "12px 20px",
                      background: activeTab === "combined" ? "#1a1a1a" : "transparent",
                      border: "none", borderRadius: 12, cursor: "pointer",
                      transition: "all 0.3s cubic-bezier(0.34,1.2,0.64,1)",
                      transform: activeTab === "combined" ? "scale(1.03)" : "scale(1)",
                      boxShadow: activeTab === "combined" ? "0 6px 20px rgba(0,0,0,0.15)" : "none",
                    }}>
                      <span style={{ fontSize: 18 }}>🔗</span>
                      <div style={{ textAlign: "left" }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: activeTab === "combined" ? "#fff" : "#555", fontFamily: "'Syne',sans-serif", transition: "color 0.3s" }}>All Sources</div>
                        <div style={{ fontSize: 10, color: activeTab === "combined" ? "#E85D04" : "#aaa", fontFamily: "'DM Sans',sans-serif" }}>Combined analysis</div>
                      </div>
                    </button>
                  )}
                  {sources.map(s => (
                    <SourceTab key={s.id} source={s} active={activeTab === s.id} onClick={() => setActiveTab(s.id)} />
                  ))}
                </div>

                {/* Analysis content — single column, full width */}
                {activeTab === "combined" && (
                  combined
                    ? <>
                      <div style={{ marginBottom: 28, animation: "fadeUp 0.5s ease both" }}>
                        <p style={{ fontSize: 11, letterSpacing: "0.14em", fontWeight: 600, color: "#E85D04", textTransform: "uppercase", fontFamily: "'DM Sans',sans-serif", marginBottom: 8 }}>Combined Analysis</p>
                        <h2 style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.5px", fontFamily: "'Syne',sans-serif" }}>
                          All {sources.length} sources, compared.
                        </h2>
                      </div>
                      {renderAnalysis(combined, 0)}
                    </>
                    : <div style={{ padding: "60px 0", textAlign: "center", color: "#bbb", fontFamily: "'DM Sans',sans-serif", fontSize: 15 }}>
                      Combined view needs 2+ sources.
                    </div>
                )}

                {activeTab !== "combined" && activeSrc && (
                  <>
                    <div style={{ marginBottom: 28, animation: "fadeUp 0.5s ease both" }}>
                      <p style={{ fontSize: 11, letterSpacing: "0.14em", fontWeight: 600, color: "#0077B6", textTransform: "uppercase", fontFamily: "'DM Sans',sans-serif", marginBottom: 8 }}>Individual Analysis</p>
                      <h2 style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.5px", fontFamily: "'Syne',sans-serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {activeSrc.name}
                      </h2>
                    </div>
                    {renderAnalysis(activeSrc.analysis, 0)}
                  </>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
