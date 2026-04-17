# ReasonIX 🧠

An AI-powered system that analyses multiple sources, detects contradictions, and generates structured insights using Retrieval-Augmented Generation (RAG) and Large Language Models (LLMs).

---

## 🚀 Features

* Upload PDFs, URLs, and raw text
* Semantic search using embeddings
* Detect contradictions and agreements
* AI-powered reasoning using LLaMA 3.1 (via Groq)
* Clean and modern frontend interface

---

## 🧠 Tech Stack

* **Frontend:** React, Vite, Tailwind CSS
* **Backend:** FastAPI
* **Embeddings:** all-MiniLM-L6-v2
* **Vector Search:** FAISS
* **LLM:** Groq (LLaMA 3.1)

---

## 📂 Project Structure

```
FrontWork/frontend  → React frontend
Backend (root)      → FastAPI + AI pipeline
```

---

## ⚙️ Setup Instructions

### 1️⃣ Backend

```
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

### 2️⃣ Frontend

```
cd FrontWork/frontend
npm install
npm run start
```

---

## 🎯 Use Case

This system helps researchers and students analyse multiple documents and identify conflicting or supporting information across sources.

---

## 👨‍💻 Author

Rohan Swarnkar
