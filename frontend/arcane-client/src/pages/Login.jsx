import "./Login.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleGuest = () => {
    navigate("/chat");
  };

  const handleLogin = (e) => {
    e.preventDefault();
    navigate("/chat");
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h2 className="login-title">Arcane-IA</h2>

        <input
          className="login-input"
          placeholder="Usuario"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <input
          className="login-input"
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button className="login-btn" onClick={handleLogin}>
          Iniciar sesión
        </button>

        <button className="guest-btn" onClick={handleGuest}>
          Entrar como invitado
        </button>

        <div className="register-link">
          <a href="/register">Crear cuenta</a>
        </div>
      </div>
    </div>
  );
}

export default Login;
