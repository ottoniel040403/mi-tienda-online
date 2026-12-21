import {
  ShoppingCart,
  Search,
  Menu,
  Truck,
  Clock,
  ShieldCheck
} from "lucide-react";

const categories = [
  "Alimentos",
  "Bebidas",
  "Aseo personal",
  "Limpieza",
  "Hogar",
  "Otros productos"
];

export default function Home() {
  return (
    <main>
      <header className="header">
        <div className="brand">
          <span className="brand-icon">T</span>
          <div>
            <strong>Tienda Online</strong>
            <small>Todo lo que necesitas</small>
          </div>
        </div>

        <button className="icon-button" aria-label="Menú">
          <Menu />
        </button>

        <button className="cart-button">
          <ShoppingCart size={20} />
          <span>Carrito</span>
        </button>
      </header>

      <section className="search-area">
        <div className="search-box">
          <Search size={20} />
          <input
            type="search"
            placeholder="¿Qué producto estás buscando?"
          />
        </div>
      </section>

      <section className="hero">
        <div className="hero-content">
          <span className="hero-label">TU TIENDA DE CONFIANZA</span>
          <h1>Todo lo que necesitas, en un solo lugar.</h1>
          <p>
            Alimentos, bebidas, limpieza y productos
            para tu hogar.
          </p>
          <a href="#categorias" className="hero-button">
            Explorar productos
          </a>
        </div>
      </section>

      <section id="categorias" className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">NUESTRO CATÁLOGO</span>
            <h2>Compra por categoría</h2>
          </div>
        </div>

        <div className="categories">
          {categories.map((category) => (
            <button
              className="category-card"
              key={category}
            >
              {category}
              <span>Explorar →</span>
            </button>
          ))}
        </div>
      </section>

      <section className="benefits">
        <div>
          <Truck />
          <strong>Entrega a domicilio</strong>
          <span>Recibe tus compras en casa.</span>
        </div>

        <div>
          <Clock />
          <strong>Pedidos fáciles</strong>
          <span>Reserva tus productos en minutos.</span>
        </div>

        <div>
          <ShieldCheck />
          <strong>Pago al recibir</strong>
          <span>Paga en efectivo cuando llegue.</span>
        </div>
      </section>

      <footer>
        <strong>Tienda Online</strong>
        <p>Gracias por confiar en nosotros.</p>
      </footer>
    </main>
  );
}
