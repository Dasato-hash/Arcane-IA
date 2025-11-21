import "./Register.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const handleRegister = (e) => {
    e.preventDefault();

    if (password !== confirm) {
      alert("Las contraseñas no coinciden");
      return;
    }

    // Aquí luego conectamos con el backend
    console.log("Registrando:", username, password);

    navigate("/");
  };

  return (
    <div className="register-container">
      <div className="register-box">
        <h2 className="register-title">Crear cuenta</h2>

        <input
          className="register-input"
          placeholder="Usuario"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />

        <input
          className="register-input"
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <input
          className="register-input"
          type="password"
          placeholder="Confirmar contraseña"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />

        <button className="register-btn" onClick={handleRegister}>
          Registrarse
        </button>

        <div className="login-link">
          <a href="/">Volver al inicio</a>
        </div>
      </div>
    </div>
  );
}

export default Register;
