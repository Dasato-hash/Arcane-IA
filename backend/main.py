# main.py
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from groq import Groq
import os
from dotenv import load_dotenv
from io import BytesIO
import PyPDF2
import logging

# Importar motor RAG
from rag import ingest_pdf, search_context

load_dotenv()

logger = logging.getLogger("uvicorn.error")

app = FastAPI(title="Arcane-IA Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------
# 🧠 MEMORIA CONVERSACIONAL
# -----------------------------
CONVERSATION_MEMORY = []
MAX_MEMORY = 3

# -----------------------------
# 🤖 Cliente Groq
# -----------------------------
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# Texto PDF global
PDF_TEXT = ""

# -----------------------------
# Modelos
# -----------------------------
class Query(BaseModel):
    question: str


# -----------------------------
# 🔍 Clasificador simple de área
# -----------------------------
def detect_area(question: str):
    q = question.lower()

    if any(k in q for k in ["hack", "ciber", "pentest", "exploit", "malware", "phishing"]):
        return "Ciberseguridad"

    if any(k in q for k in ["red", "router", "switch", "ip", "subnet", "dhcp", "vlan"]):
        return "Redes y Telecomunicaciones"

    if any(k in q for k in ["codigo", "program", "compilar", "python", "java", "c#", "error"]):
        return "Programación"

    if any(k in q for k in ["sql", "query", "tabla", "postgres", "mysql"]):
        return "Bases de Datos"

    return "Ingeniería de Sistemas"


# -----------------------------
# 📝 Modo documentación técnica
# -----------------------------
def needs_documentation(question: str):
    q = question.lower()
    return any(k in q for k in [
        "documenta", "informe", "pasos", "procedimiento",
        "reporte", "configuración", "tutorial"
    ])


# -----------------------------
# 📄 Extraer texto PDF
# -----------------------------
def extract_text_from_pdf(file_bytes: bytes) -> str:
    try:
        reader = PyPDF2.PdfReader(BytesIO(file_bytes))
        return "\n\n".join([page.extract_text() or "" for page in reader.pages])
    except Exception:
        logger.exception("Error extrayendo texto del PDF")
        return ""


# -----------------------------
# 🧠 Prompt global
# -----------------------------
BASE_PROMPT = """
Eres Arcane-IA, un asistente experto en {area} dentro del campo de Ingeniería de Sistemas.

Tu trabajo es:
- Explicar conceptos complejos de forma clara.
- Dar pasos prácticos.
- Dar ejemplos reales.
- Ser profesional, preciso y técnico.
- Usar el contexto del PDF y el RAG cuando exista.

--- MEMORIA DE CONVERSACIÓN ---
{memory}
----------------------------------

--- CONTEXTO RAG ---
{rag_context}
----------------------------------

--- PDF COMPLETO (fallback) ---
{pdf_content}
----------------------------------

{extra}

Pregunta del usuario:
{question}

Responde con detalle.
"""


# -----------------------------
# 🩺 health
# -----------------------------
@app.get("/health")
def health():
    return {"status": "ok"}


# -----------------------------
# 📤 upload PDF
# -----------------------------
@app.post("/upload_pdf")
async def upload_pdf(file: UploadFile = File(...)):
    global PDF_TEXT

    if "pdf" not in file.content_type:
        return {"error": "Debe ser un PDF"}

    content = await file.read()

    # Guardar archivo
    os.makedirs("./uploaded_pdfs", exist_ok=True)
    pdf_path = f"./uploaded_pdfs/{file.filename}"
    with open(pdf_path, "wb") as f:
        f.write(content)

    # Entrenar RAG
    ingest_pdf(pdf_path)

    # Fallback
    PDF_TEXT = extract_text_from_pdf(content)

    snippet = PDF_TEXT[:3500] + ("..." if len(PDF_TEXT) > 3500 else "")

    return {
        "message": "PDF cargado y procesado",
        "characters": len(PDF_TEXT),
        "snippet": snippet
    }


# -----------------------------
# 🧠 ask
# -----------------------------
@app.post("/ask")
def ask_agent(data: Query):
    global PDF_TEXT

    question = data.question.strip()
    if not question:
        return {"error": "Pregunta vacía"}

    # 1. Área detectada
    area = detect_area(question)

    # 2. ¿Modo documentación?
    extra = ""
    if needs_documentation(question):
        extra = ("Además, genera documentación técnica estructurada: secciones claras, "
                 "pasos numerados, explicaciones y recomendaciones finales.")

    # 3. Memoria conversacional → juntar últimas interacciones
    memory_text = "\n".join(CONVERSATION_MEMORY[-MAX_MEMORY:])

    # 4. RAG
    rag_context = search_context(question)

    # 5. PDF fallback
    pdf_content = PDF_TEXT[:4000] if PDF_TEXT else "No hay PDF cargado."

    # 6. Construir prompt
    prompt = BASE_PROMPT.format(
        area=area,
        extra=extra,
        question=question,
        pdf_content=pdf_content,
        rag_context=rag_context,
        memory=memory_text
    )

    # 7. Llamada al modelo
    try:
        chat = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "system", "content": prompt}]
        )
        answer = chat.choices[0].message.content
    except Exception as e:
        logger.exception("Error llamando al modelo Groq")
        answer = f"Error generando la respuesta: {str(e)}"

    # 8. Guardar memoria
    CONVERSATION_MEMORY.append(f"Usuario: {question}\nAsistente: {answer}")

    return {
        "answer": answer,
        "area_detected": area,
        "rag_used": rag_context[:200],
        "pdf_loaded": bool(PDF_TEXT)
    }


# -----------------------------
# 🗑 limpiar PDF
# -----------------------------
@app.post("/clear_pdf")
def clear_pdf():
    global PDF_TEXT
    PDF_TEXT = ""
    return {"message": "PDF limpiado correctamente"}
