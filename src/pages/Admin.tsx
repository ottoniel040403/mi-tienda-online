import { useState } from “react”;

export default function Admin() {
const [email, setEmail] = useState(””);
const [password, setPassword] = useState(””);

const [loggedIn, setLoggedIn] = useState(false);

if (!loggedIn) {
return (
Administración
Acceso al panel de administración de la tienda

      <form
        onSubmit={(event) => {
          event.preventDefault();
          alert("La autenticación todavía no está configurada.");
        }}
      >
        <label>Correo electrónico</label>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Correo del administrador"
          required
        />
        <label>Contraseña</label>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Contraseña"
          required
        />
        <button type="submit">Iniciar sesión</button>
      </form>
      <p>Acceso exclusivo para administradores.</p>
    </section>
  </main>
);

}

return (
Panel de administración
Bienvenido al administrador de la tienda.

  <section className="admin-grid">
    <article>
      <h2>Productos</h2>
      <p>Administrar catálogo y existencias.</p>
    </article>
    <article>
      <h2>Categorías</h2>
      <p>Organizar los productos.</p>
    </article>
    <article>
      <h2>Pedidos</h2>
      <p>Consultar y gestionar reservas.</p>
    </article>
    <article>
      <h2>Inventario</h2>
      <p>Controlar las existencias.</p>
    </article>
  </section>
  <button onClick={() => setLoggedIn(false)}>
    Cerrar sesión
  </button>
</main>

);
}
