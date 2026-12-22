import { useEffect, useState } from "react";

interface SessionResponse {
  success: boolean;
  authenticated?: boolean;
  email?: string;
  error?: string;
  message?: string;
}

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/admin/session", {
          method: "GET",
          credentials: "same-origin"
        });

        const data: SessionResponse = await response.json();

        if (!active) return;

        if (data.success && data.authenticated) {
          setAuthenticated(true);
          setAdminEmail(data.email ?? "");
        }
      } catch {
        if (active) {
          setError("No se pudo comprobar la sesión. Comprueba tu conexión.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoggingIn(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          password
        })
      });

      const data: SessionResponse = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error ?? "No se pudo iniciar sesión.");
        return;
      }

      setAuthenticated(true);
      setAdminEmail(email.trim().toLowerCase());
      setPassword("");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    setError("");

    try {
      const response = await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin"
      });

      const data: SessionResponse = await response.json();

      if (!response.ok || !data.success) {
        setError("No se pudo cerrar la sesión.");
        return;
      }

      setAuthenticated(false);
      setAdminEmail("");
      setEmail("");
      setPassword("");
    } catch {
      setError("No se pudo conectar con el servidor.");
    }
  }

  if (loading) {
    return (
      <main style={{
        maxWidth: "500px",
        margin: "60px auto",
        padding: "24px",
        textAlign: "center"
      }}>
        <p>Comprobando acceso...</p>
      </main>
    );
  }

  if (authenticated) {
    return (
      <main style={{
        maxWidth: "900px",
        margin: "40px auto",
        padding: "24px"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px"
        }}>
          <div>
            <h1>Panel de administración</h1>
            <p>Sesión iniciada como: {adminEmail}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: "12px 20px",
              border: "none",
              borderRadius: "8px",
              background: "#dc2626",
              color: "#ffffff",
              cursor: "pointer"
            }}
          >
            Cerrar sesión
          </button>
        </div>

        {error && (
          <p role="alert" style={{ color: "#dc2626" }}>
            {error}
          </p>
        )}

        <section style={{
          marginTop: "32px",
          padding: "24px",
          border: "1px solid #e5e7eb",
          borderRadius: "12px"
        }}>
          <h2>Bienvenido a la administración</h2>
          <p>
            La autenticación del administrador está conectada.
            Ahora podremos desarrollar las herramientas de gestión
            de productos, categorías, inventario y pedidos.
          </p>
          <p>
            Las funciones de administración todavía están pendientes
            de implementación.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main style={{
      maxWidth: "500px",
      margin: "40px auto",
      padding: "24px"
    }}>
      <h1>Administración</h1>

      <p>Acceso exclusivo para el administrador de la tienda.</p>

      <form onSubmit={handleLogin}>
        <div style={{ marginBottom: "16px" }}>
          <label htmlFor="admin-email">
            Correo electrónico
          </label>

          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Correo del administrador"
            autoComplete="username"
            required
            style={{
              display: "block",
              width: "100%",
              boxSizing: "border-box",
              padding: "12px",
              marginTop: "6px"
            }}
          />
        </div>

        <div style={{ marginBottom: "16px" }}>
          <label htmlFor="admin-password">
            Contraseña
          </label>

          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Contraseña"
            autoComplete="current-password"
            required
            style={{
              display: "block",
              width: "100%",
              boxSizing: "border-box",
              padding: "12px",
              marginTop: "6px"
            }}
          />
        </div>

        {error && (
          <p role="alert" style={{ color: "#dc2626" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loggingIn}
          style={{
            width: "100%",
            padding: "13px",
            border: "none",
            borderRadius: "8px",
            background: loggingIn ? "#9ca3af" : "#15803d",
            color: "#ffffff",
            cursor: loggingIn ? "not-allowed" : "pointer"
          }}
        >
          {loggingIn ? "Comprobando..." : "Iniciar sesión"}
        </button>
      </form>

      <p style={{ marginTop: "20px", color: "#666" }}>
        Acceso protegido para administradores.
      </p>
    </main>
  );
}
