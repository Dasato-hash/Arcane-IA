import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import "../App.css";

function Chat() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? JSON.parse(saved) : false;
  });
  const [chatHistory, setChatHistory] = useState(() => {
    const saved = localStorage.getItem('chatHistory');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentChatId, setCurrentChatId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [temperature, setTemperature] = useState(0.7);
  
  const chatEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [input]);

  // Apply dark mode to body and save preference
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
  }, [darkMode]);

  // Save chat to history
  useEffect(() => {
    if (messages.length > 0 && currentChatId) {
      const updatedHistory = chatHistory.map(chat => 
        chat.id === currentChatId 
          ? { ...chat, messages, updatedAt: new Date().toISOString() }
          : chat
      );
      setChatHistory(updatedHistory);
      localStorage.setItem('chatHistory', JSON.stringify(updatedHistory));
    }
  }, [messages, currentChatId]);

  const sendQuestion = async () => {
    if (!input.trim()) return;

    const userMessage = { sender: "user", text: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    // Create new chat if needed
    if (!currentChatId && messages.length === 0) {
      const newChat = {
        id: Date.now(),
        title: input.slice(0, 30) + (input.length > 30 ? '...' : ''),
        messages: [userMessage],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      setChatHistory(prev => [newChat, ...prev]);
      setCurrentChatId(newChat.id);
    }

    try {
      const res = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          question: userMessage.text,
          temperature: temperature 
        }),
      });

      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: data.answer },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Error conectando con el servidor 😢" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://127.0.0.1:8000/upload_pdf", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      // Mostrar el contenido del PDF como mensaje
      setMessages(prev => [
        ...prev,
        { sender: "bot", text: `📄 **Contenido del PDF cargado:**\n\n${data.content}` }
      ]);

    } catch (err) {
      setMessages(prev => [
        ...prev,
        { sender: "bot", text: "Error subiendo el PDF 😢" }
      ]);
    } finally {
      setLoading(false);
      // Limpiar el input file para permitir subir el mismo archivo otra vez
      e.target.value = '';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendQuestion();
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setCurrentChatId(null);
  };

  const loadChat = (chatId) => {
    const chat = chatHistory.find(c => c.id === chatId);
    if (chat) {
      setMessages(chat.messages);
      setCurrentChatId(chatId);
    }
  };

  const deleteChat = (chatId, e) => {
    e.stopPropagation();
    const updatedHistory = chatHistory.filter(chat => chat.id !== chatId);
    setChatHistory(updatedHistory);
    localStorage.setItem('chatHistory', JSON.stringify(updatedHistory));
    if (currentChatId === chatId) {
      startNewChat();
    }
  };

  const clearAllChats = () => {
    if (window.confirm('¿Estás seguro de eliminar todo el historial?')) {
      setChatHistory([]);
      localStorage.setItem('chatHistory', JSON.stringify([]));
      startNewChat();
    }
  };

  const quickPrompts = [
    { icon: "🐍", text: "Optimiza mi código Python", prompt: "¿Cómo puedo optimizar este código Python?" },
    { icon: "🐛", text: "Debug mi código", prompt: "Ayúdame a encontrar y solucionar este error:" },
    { icon: "📚", text: "Explica concepto", prompt: "Explícame este concepto técnico de forma simple:" },
    { icon: "🔒", text: "Seguridad web", prompt: "¿Cuáles son las mejores prácticas de seguridad para?" },
    { icon: "⚡", text: "Mejores prácticas", prompt: "¿Cuáles son las mejores prácticas para?" },
    { icon: "🎨", text: "Diseño UI/UX", prompt: "Dame consejos de diseño UI/UX para:" },
  ];

  return (
    <div className={`app ${darkMode ? 'dark' : ''}`}>
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-left">
          <button 
            className="menu-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Toggle sidebar"
          >
            ☰
          </button>
          <div className="navbar-logo">
            <span className="navbar-logo-icon">✨</span>
            <span className="navbar-logo-text">ARCANE IA</span>
          </div>
        </div>
        <div className="navbar-right">
          <button 
            className="navbar-btn"
            onClick={() => setSettingsOpen(!settingsOpen)}
            title="Configuración"
          >
            ⚙️
          </button>
          <button 
            className="navbar-btn"
            onClick={() => setDarkMode(!darkMode)}
            title={darkMode ? "Modo claro" : "Modo oscuro"}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </nav>

      {/* Settings Panel */}
      {settingsOpen && (
        <div className="settings-overlay" onClick={() => setSettingsOpen(false)}>
          <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
            <div className="settings-header">
              <h3>⚙️ Configuración</h3>
              <button onClick={() => setSettingsOpen(false)}>✕</button>
            </div>
            <div className="settings-content">
              <div className="setting-item">
                <label>
                  <span>Temperatura de IA</span>
                  <span className="setting-value">{temperature}</span>
                </label>
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.1" 
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                />
                <p className="setting-hint">
                  Menor = Respuestas precisas | Mayor = Respuestas creativas
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="app-body">
        {/* Sidebar */}
        <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
          <button className="new-chat-btn" onClick={startNewChat}>
            <span className="icon">💬</span>
            <span>Nueva conversación</span>
          </button>

          <div className="quick-prompts">
            <h4>🚀 Atajos Rápidos</h4>
            {quickPrompts.map((prompt, i) => (
              <button 
                key={i}
                className="quick-prompt-btn"
                onClick={() => setInput(prompt.prompt)}
                title={prompt.text}
              >
                <span className="icon">{prompt.icon}</span>
                <span>{prompt.text}</span>
              </button>
            ))}
          </div>

          <div className="chat-history-section">
            <div className="history-header">
              <h4>💾 Historial</h4>
              {chatHistory.length > 0 && (
                <button 
                  className="clear-all-btn"
                  onClick={clearAllChats}
                  title="Limpiar todo"
                >
                  🗑️
                </button>
              )}
            </div>
            <div className="chat-history">
              {chatHistory.length === 0 ? (
                <p className="empty-history">No hay conversaciones guardadas</p>
              ) : (
                chatHistory.map(chat => (
                  <div 
                    key={chat.id}
                    className={`history-item ${currentChatId === chat.id ? 'active' : ''}`}
                    onClick={() => loadChat(chat.id)}
                  >
                    <div className="history-item-content">
                      <span className="history-icon">💬</span>
                      <span className="history-title">{chat.title}</span>
                    </div>
                    <button 
                      className="delete-chat-btn"
                      onClick={(e) => deleteChat(chat.id, e)}
                      title="Eliminar chat"
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>

        {/* Main Chat Area */}
        <main className="main-content">
          <div className="chat-container">
            <div className="chatBox">
              {messages.length === 0 ? (
                <div className="welcome-screen">
                  <div className="welcome-icon">✨</div>
                  <h2 className="welcome-title">Bienvenido a Arcane-IA</h2>
                  <p className="welcome-subtitle">Tu asistente técnico inteligente y poderoso</p>
                  
                  <div className="suggestions">
                    <button 
                      className="suggestion-card"
                      onClick={() => setInput("¿Cómo puedo optimizar mi código Python?")}
                    >
                      <span className="suggestion-icon">🐍</span>
                      <span>Optimizar código Python</span>
                    </button>
                    <button 
                      className="suggestion-card"
                      onClick={() => setInput("Explícame qué es React y para qué sirve")}
                    >
                      <span className="suggestion-icon">⚛️</span>
                      <span>¿Qué es React?</span>
                    </button>
                    <button 
                      className="suggestion-card"
                      onClick={() => setInput("¿Cuáles son las mejores prácticas de seguridad web?")}
                    >
                      <span className="suggestion-icon">🔒</span>
                      <span>Seguridad web</span>
                    </button>
                    <button 
                      className="suggestion-card"
                      onClick={() => setInput("Ayúdame a debuggear un error de JavaScript")}
                    >
                      <span className="suggestion-icon">🐛</span>
                      <span>Debug JavaScript</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((msg, i) => (
                    <div
                      key={i}
                      className={`message-wrapper ${msg.sender === "user" ? "user-wrapper" : "ai-wrapper"}`}
                    >
                      <div className="message-avatar">
                        {msg.sender === "user" ? "👤" : "✨"}
                      </div>
                      <div className={`message ${msg.sender === "user" ? "user" : "ai"}`}>
                        {msg.sender === "bot" ? (
                          <div className="message-content">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                code({ node, inline, className, children, ...props }) {
                                  const match = /language-(\w+)/.exec(className || "");
                                  return !inline && match ? (
                                    <SyntaxHighlighter
                                      style={oneDark}
                                      language={match[1]}
                                      PreTag="div"
                                      {...props}
                                    >
                                      {String(children).replace(/\n$/, "")}
                                    </SyntaxHighlighter>
                                  ) : (
                                    <code className={className} {...props}>
                                      {children}
                                    </code>
                                  );
                                },
                              }}
                            >
                              {msg.text}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <div className="message-content">{msg.text}</div>
                        )}
                      </div>
                    </div>
                  ))}

                  {loading && (
                    <div className="message-wrapper ai-wrapper">
                      <div className="message-avatar">✨</div>
                      <div className="message ai">
                        <div className="typing-indicator">
                          <span></span>
                          <span></span>
                          <span></span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
              
              <div ref={chatEndRef} />
            </div>

            <div className="input-container">
              <div className="inputArea">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Escribe tu mensaje aquí..."
                  disabled={loading}
                  rows="1"
                />

                {/* Input oculto para PDF */}
                <input
                  type="file"
                  accept="application/pdf"
                  id="pdfUpload"
                  style={{ display: "none" }}
                  onChange={handlePdfUpload}
                  disabled={loading}
                />

                <button 
                  className="upload-btn"
                  onClick={() => document.getElementById("pdfUpload").click()}
                  title="Subir PDF"
                  disabled={loading}
                >
                  📄
                </button>

                <button 
                  className="send-btn" 
                  onClick={sendQuestion} 
                  disabled={loading || !input.trim()}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
                  </svg>
                </button>
              </div>
              <p className="input-hint">
                <span>Presiona <kbd>Enter</kbd> para enviar, <kbd>Shift + Enter</kbd> para nueva línea</span>
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default Chat;