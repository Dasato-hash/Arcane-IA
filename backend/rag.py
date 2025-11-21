# rag.py
import os
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader

VECTOR_DIR = "vectordb"


# -------------------------------------
# 🧠 1. INGESTAR PDF Y GUARDAR EMBEDDINGS
# -------------------------------------
def ingest_pdf(pdf_path: str):
    if not os.path.exists(pdf_path):
        raise FileNotFoundError("El PDF no existe en la ruta dada.")

    # Leer PDF
    reader = PdfReader(pdf_path)
    full_text = ""

    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            full_text += page_text + "\n"

    # Splitter
    splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=100)
    chunks = splitter.split_text(full_text)

    # Embeddings
    embeddings = OpenAIEmbeddings(model="text-embedding-3-small")

    # Crear/actualizar Chroma
    vectordb = Chroma.from_texts(
        texts=chunks,
        embedding=embeddings,
        persist_directory=VECTOR_DIR
    )
    vectordb.persist()

    return True


# -------------------------------------
# 🔍 2. BUSCAR CONTEXTO EN EL VECTORSTORE
# -------------------------------------
def search_context(query: str) -> str:
    try:
        vectordb = Chroma(
            persist_directory=VECTOR_DIR,
            embedding_function=OpenAIEmbeddings(model="text-embedding-3-small")
        )
    except Exception:
        return ""

    docs = vectordb.similarity_search(query, k=4)

    if not docs:
        return ""

    context = "\n\n".join([d.page_content for d in docs])
    return context
