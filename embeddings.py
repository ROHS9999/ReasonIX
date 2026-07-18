from sentence_transformers import SentenceTransformer
import numpy as np
import faiss

# Load model once
model = SentenceTransformer('all-MiniLM-L6-v2')


# Convert text chunks to embeddings
def generate_embeddings(chunks):
    embeddings = model.encode(chunks)
    return np.array(embeddings)


# Store embeddings in FAISS
def create_faiss_index(embeddings):
    dimension = embeddings.shape[1]
    
    index = faiss.IndexFlatL2(dimension)
    index.add(embeddings)
    
    return index


# Search similar chunks
def search_chunks(query, model, index, chunks, top_k=3):
    query_embedding = model.encode([query])
    
    distances, indices = index.search(np.array(query_embedding), top_k)
    
    results = [chunks[i] for i in indices[0]]
    
    return results