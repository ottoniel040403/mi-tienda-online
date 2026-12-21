import { useState } from "react";
import {
  ShoppingBag,
  Search,
  Menu,
  MapPin,
  Clock,
  Truck,
  Plus,
  Minus,
  X,
  Trash2,
  ArrowRight,
  PackageCheck
} from "lucide-react";
import "./App.css";

type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  emoji: string;
};

const products: Product[] = [
  { id: 1, name: "Arroz", description: "Arroz de consumo diario", price: 2.50, category: "Alimentos", emoji: "🍚" },
  { id: 2, name: "Leche", description: "Leche para toda la familia", price: 3.25, category: "Alimentos", emoji: "🥛" },
  { id: 3, name: "Agua", description: "Agua embotellada", price: 1.00, category: "Bebidas", emoji: "💧" },
  { id: 4, name: "Jabón", description: "Jabón para uso personal", price: 2.00, category: "Aseo personal", emoji: "🧼" },
  { id: 5, name: "Detergente", description: "Para lavar la ropa", price: 4.50, category: "Limpieza", emoji: "🧴" },
  { id: 6, name: "Papel higiénico", description: "Producto para el hogar", price: 3.75, category: "Hogar", emoji: "🧻" }
];

const categories = [
  "Todos",
  "Alimentos",
  "Bebidas",
  "Aseo personal",
  "Limpieza",
  "Hogar"
];

const money = (amount: number) => `$${amount.toFixed(2)}`;

function App() {
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      category === "Todos" || product.category === category;

    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const cartItems = products.filter(
    (product) => (cart[product.id] || 0) > 0
  );

  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0
  );

  const cartTotal = cartItems.reduce(
    (total, product) => total + product.price * cart[product.id],
    0
  );

  function updateCart(id: number, amount: number) {
    setCart((current) => {
      const next = { ...current };
      const quantity = (next[id] || 0) + amount;

      if (quantity <= 0) {
        delete next[id];
      } else {
        next[id] = quantity;
      }

      return next;
    });
  }

  function clearCart() {
    setCart({});
  }

  return (
    <div className="app">
      <header className="site-header">
        <a className="brand" href="#" aria-label="Ir al inicio">
          <div className="brand-icon">
            <ShoppingBag size={25} />
          </div>
          <div>
            <h1>Mi Tienda</h1>
            <span>Todo lo que necesitas</span>
          </div>
        </a>

        <button
          className="cart-button"
          onClick={() => setIsCartOpen(true)}
        >
          <ShoppingBag size={20} />
          <span>Mi carrito</span>
          <strong>{cartCount}</strong>
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="hero-label">TU COMPRA, MÁS FÁCIL</span>
            <h2>Todo lo que necesitas, hasta tu puerta.</h2>
            <p>
              Encuentra tus productos favoritos y reserva
              cómodamente desde casa.
            </p>
            <a href="#catalogo" className="hero-link">
              Ver productos <ArrowRight size={17} />
            </a>
          </div>
          <div className="hero-emoji">🛒</div>
        </section>

        <section className="benefits">
          <div>
            <Truck size={22} />
            <span>Entrega a domicilio</span>
          </div>
          <div>
            <Clock size={22} />
            <span>Pedidos fáciles</span>
          </div>
          <div>
            <MapPin size={22} />
            <span>Recibe en casa</span>
          </div>
        </section>

        <section className="catalog" id="catalogo">
          <div className="section-heading">
            <div>
              <span className="eyebrow">NUESTRO CATÁLOGO</span>
              <h2>Explora nuestros productos</h2>
            </div>
          </div>

          <div className="search-box">
            <Search size={20} />
            <input
              type="search"
              placeholder="¿Qué estás buscando?"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar productos"
            />
            <Menu size={20} />
          </div>

          <div className="categories">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? "active" : ""}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  <span>{product.emoji}</span>
                </div>

                <div className="product-info">
                  <small>{product.category}</small>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>

                  <div className="product-bottom">
                    <strong>{money(product.price)}</strong>

                    {cart[product.id] ? (
                      <div className="quantity-control">
                        <button
                          onClick={() => updateCart(product.id, -1)}
                          aria-label="Quitar una unidad"
                        >
                          <Minus size={16} />
                        </button>

                        <span>{cart[product.id]}</span>

                        <button
                          onClick={() => updateCart(product.id, 1)}
                          aria-label="Agregar una unidad"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    ) : (
                      <button
                        className="add-button"
                        onClick={() => updateCart(product.id, 1)}
                        aria-label={`Agregar ${product.name}`}
                      >
                        <Plus size={18} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <p className="empty-message">
              No encontramos productos con esa búsqueda.
            </p>
          )}
        </section>

        <section className="checkout-preview">
          <div>
            <span className="eyebrow">TU PEDIDO</span>
            <h2>Tu carrito</h2>
            <p>
              {cartCount} producto(s) seleccionado(s).
              El pago será en efectivo al recibir.
            </p>
          </div>

          <div className="preview-total">
            <strong>{money(cartTotal)}</strong>
            <button onClick={() => setIsCartOpen(true)}>
              Ver carrito <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </main>

      <footer>
        <p>Mi Tienda Online · Compra fácil, recibe en casa.</p>
        <span>Pago en efectivo al recibir.</span>
      </footer>

      {isCartOpen && (
        <div
          className="cart-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsCartOpen(false);
            }
          }}
        >
          <section
            className="cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
          >
            <div className="cart-header">
              <div>
                <span className="eyebrow">TU COMPRA</span>
                <h2 id="cart-title">Mi carrito ({cartCount})</h2>
              </div>

              <button
                className="icon-button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Cerrar carrito"
              >
                <X size={22} />
              </button>
            </div>

            {cartItems.length === 0 ? (
              <div className="cart-empty">
                <div className="empty-bag">
                  <ShoppingBag size={34} />
                </div>

                <h3>Tu carrito está vacío</h3>
                <p>
                  Explora el catálogo y agrega los productos
                  que necesitas.
                </p>

                <button
                  className="primary-action"
                  onClick={() => {
                    setIsCartOpen(false);
                    document.getElementById("catalogo")?.scrollIntoView({
                      behavior: "smooth"
                    });
                  }}
                >
                  Explorar productos
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cartItems.map((product) => (
                    <article className="cart-item" key={product.id}>
                      <div className="cart-item-emoji">
                        {product.emoji}
                      </div>

                      <div className="cart-item-details">
                        <h3>{product.name}</h3>
                        <span>{money(product.price)} por unidad</span>
                        <strong>
                          {money(product.price * cart[product.id])}
                        </strong>
                      </div>

                      <div className="cart-item-actions">
                        <div className="quantity-control">
                          <button
                            onClick={() => updateCart(product.id, -1)}
                          >
                            <Minus size={14} />
                          </button>
                          <span>{cart[product.id]}</span>
                          <button
                            onClick={() => updateCart(product.id, 1)}
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <button
                          className="remove-item"
                          onClick={() =>
                            updateCart(product.id, -cart[product.id])
                          }
                        >
                          <Trash2 size={15} /> Quitar
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <button className="clear-cart" onClick={clearCart}>
                  Vaciar carrito
                </button>

                <div className="cart-summary">
                  <div className="summary-line">
                    <span>Subtotal</span>
                    <strong>{money(cartTotal)}</strong>
                  </div>

                  <div className="summary-line">
                    <span>Entrega</span>
                    <span>Se confirma al reservar</span>
                  </div>

                  <div className="summary-total">
                    <span>Total estimado</span>
                    <strong>{money(cartTotal)}</strong>
                  </div>

                  <div className="cash-note">
                    <PackageCheck size={19} />
                    <span>
                      Reservas sin pago en línea. Pagas en efectivo
                      cuando recibas tu pedido.
                    </span>
                  </div>

                  <button className="primary-action" disabled>
                    Continuar con la reserva
                    <ArrowRight size={18} />
                  </button>

                  <p className="checkout-hint">
                    El formulario de reserva se habilitará en el
                    siguiente paso.
                  </p>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;

