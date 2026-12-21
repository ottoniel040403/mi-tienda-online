import { useState } from "react";
import {
  ShoppingBag,
  Search,
  Menu,
  MapPin,
  Clock,
  Truck,
  Plus,
  Minus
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
  {
    id: 1,
    name: "Arroz",
    description: "Arroz de consumo diario",
    price: 2.50,
    category: "Alimentos",
    emoji: "🍚"
  },
  {
    id: 2,
    name: "Leche",
    description: "Leche para toda la familia",
    price: 3.25,
    category: "Alimentos",
    emoji: "🥛"
  },
  {
    id: 3,
    name: "Agua",
    description: "Agua embotellada",
    price: 1.00,
    category: "Bebidas",
    emoji: "💧"
  },
  {
    id: 4,
    name: "Jabón",
    description: "Jabón para uso personal",
    price: 2.00,
    category: "Aseo personal",
    emoji: "🧼"
  },
  {
    id: 5,
    name: "Detergente",
    description: "Para lavar la ropa",
    price: 4.50,
    category: "Limpieza",
    emoji: "🧴"
  },
  {
    id: 6,
    name: "Papel higiénico",
    description: "Producto para el hogar",
    price: 3.75,
    category: "Hogar",
    emoji: "🧻"
  }
];

const categories = [
  "Todos",
  "Alimentos",
  "Bebidas",
  "Aseo personal",
  "Limpieza",
  "Hogar"
];

function App() {
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<number, number>>({});

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      category === "Todos" || product.category === category;

    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0
  );

  const cartTotal = products.reduce(
    (total, product) =>
      total + product.price * (cart[product.id] || 0),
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

  return (
    <div className="app">
      <header className="site-header">
        <div className="brand">
          <div className="brand-icon">
            <ShoppingBag size={25} />
          </div>
          <div>
            <h1>Mi Tienda</h1>
            <span>Todo lo que necesitas</span>
          </div>
        </div>

        <button className="cart-button">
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
              Ver productos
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
                    <strong>${product.price.toFixed(2)}</strong>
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
                        aria-label={`Agregar ${product.name} al carrito`}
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
          <strong>${cartTotal.toFixed(2)}</strong>
        </section>
      </main>

      <footer>
        <p>Mi Tienda Online · Compra fácil, recibe en casa.</p>
        <span>Pago en efectivo al recibir.</span>
      </footer>
    </div>
  );
}

export default App;


