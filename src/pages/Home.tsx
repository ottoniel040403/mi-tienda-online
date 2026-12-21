import {
  ShoppingCart,
  Search,
  Menu,
  Truck,
  Clock,
  ShieldCheck
} from "lucide-react";

import ProductCatalog from "./ProductCatalog";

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
    <main className="store-container">

      <header className="store-header">
        <div className="logo-area">
          <span className="logo-icon">T</span>
          <div>
            <h1>
              Tienda <span>Online</span>
            </h1>
            <small>Todo lo que necesitas</small>
          </div>
        </div>

        <div className="header-actions">
          <button className="icon-button" aria-label="Menú">
            <Menu size={20} />
          </button>

          <button className="icon-button cart-button">
            <ShoppingCart size={20} />
            <span>Carrito</span>
          </button>
        </div>
      </header>

      <section className="catalog-controls">
        <div className="search-box">
          <Search size={20} />
          <input
            type="search"
            placeholder="¿Qué producto estás buscando?"
            aria-label="Buscar productos"
          />
        </div>
      </section>

      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-label">
            TU TIENDA DE CONFIANZA
          </span>

          <h2>
            Todo lo que necesitas, en un solo lugar.
          </h2>

          <p>
            Alimentos, bebidas, limpieza y productos
            para tu hogar.
          </p>

          <a href="#categorias" className="hero-button">
            Explorar productos
          </a>
        </div>

        <div className="hero-image" aria-hidden="true">
          🛍️
        </div>
      </section>

      <section id="categorias" className="catalog-section">
        <div className="section-heading">
          <span className="eyebrow">
            NUESTRO CATÁLOGO
          </span>
          <h2>Compra por categoría</h2>
          <p>Encuentra todo lo que necesitas.</p>
        </div>

        <div className="category-list">
          {categories.map((category) => (
            <button
              className="category-button"
              key={category}
              type="button"
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <ProductCatalog />

      <section className="benefits">
        <div className="benefit">
          <Truck size={28} />
          <div>
            <strong>Entrega a domicilio</strong>
            <small>Recibe tus compras en casa.</small>
          </div>
        </div>

        <div className="benefit">
          <Clock size={28} />
          <div>
            <strong>Pedidos fáciles</strong>
            <small>Reserva tus productos en minutos.</small>
          </div>
        </div>

        <div className="benefit">
          <ShieldCheck size={28} />
          <div>
            <strong>Pago al recibir</strong>
            <small>Paga en efectivo cuando llegue.</small>
          </div>
        </div>
      </section>

      <footer className="store-footer">
        <strong>Tienda Online</strong>
        <p>Gracias por confiar en nosotros.</p>
      </footer>

    </main>
  );
}
