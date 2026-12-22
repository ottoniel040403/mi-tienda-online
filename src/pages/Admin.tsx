import { useState } from "react";

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <main style={{ maxWidth: "500px", margin: "40px auto", padding: "24px" }}>
      Administración
      Acceso al panel de administración de la tienda.

      <form
        onSubmit={(event) => {
          event.preventDefault();
          alert("El sistema de autenticación todavía está pendiente de configuración.");
        }}
      >
        <div style={{ marginBottom: "16px" }}>
          <label htmlFor="admin-email">Correo electrónico</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Correo del administrador"
            required
            style={{ display: "block", width: "100%", padding: "12px", marginTop: "6px" }}
          />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label htmlFor="admin-password">Contraseña</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Contraseña"
            required
            style={{ display: "block", width: "100%", padding: "12px", marginTop: "6px" }}
          />
        </div>

        <button type="submit" style={{ padding: "12px 24px" }}>
          Iniciar sesión
        </button>
      </form>

      <p>Acceso exclusivo para administradores.</p>
    </main>
  );
}
