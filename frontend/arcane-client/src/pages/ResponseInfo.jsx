import React from "react";

export default function ResponseInfo({ area, ragUsed, pdfLoaded }) {
  return (
    <div style={{
      marginTop: "15px",
      padding: "12px",
      borderRadius: "12px",
      background: "#1c1c1c",
      color: "#fff",
      fontSize: "14px"
    }}>
      <p><strong>🔎 Área detectada:</strong> {area}</p>
      <p><strong>📘 RAG usado:</strong> {ragUsed ? "Sí, encontró contexto" : "No se usó RAG"}</p>
      <p><strong>📄 PDF cargado:</strong> {pdfLoaded ? "Sí ✔" : "No ❌"}</p>
    </div>
  );
}
