import { useMemo, useState } from "react";
import { Search, ShoppingCart, Plus, Check } from "lucide-react";

const categories = [
  "Todos",
  "Alimentos",
  "Bebidas",
  "Aseo personal",
  "Limpieza",
  "Hogar",
  "Otros productos"
];

const products = [
  { id: 1, name: "Arroz", description: "Arroz de consumo diario", price: 2.50, category: "Alimentos", stock: 20, icon: "🍚" },
  { id: 2, name: "Aceite vegetal", description: "Aceite para cocinar", price: 4.25, category: "Alimentos", stock: 15, icon: "🫒" },
  { id: 3, name: "Leche", description: "Leche para toda la familia", price: 2.75, category: "Bebidas", stock: 12, icon: "🥛" },
  { id: 4, name: "Agua", description: "Agua para consumo diario", price: 1.00, category: "Bebidas", stock: 30, icon: "💧" },
  { id: 5, name: "Jabón de baño", description: "Jabón para higiene personal", price: 1.50, category: "Aseo personal", stock: 18, icon: "🧼" },
  { id: 6, name: "Champú", description: "Champú para el cuidado del cabello", price: 3.75, category: "Aseo personal", stock: 10, icon: "🧴" },
  { id: 7, name: "Detergente", description: "Detergente para lavar la ropa", price: 5.00, category: "Limpieza", stock: 8, icon: "🫧" },
  { id: 8, name: "Escoba", description: "Artículo para limpieza del hogar", price: 4.50, category: "Hogar", stock: 6, icon: "🧹" }
];

export default function ProductCatalog() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");
  const [cart, setCart] = useState<Record<number, number>>({});

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        category === "Todos" || product.category === category;

      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.description.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [search, category]);

  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0
  );

  const cartTotal = products.reduce(
    (total, product) =>
      total + product.price * (cart[product.id] || 0),
    0
  );

  function addToCart(id: number) {
    setCart((current) => ({
      ...current,
      [id]: (current[id] || 0) + 1
    }));
  }

  return (
    <section className="catalog-section" id="catalogo">
      <div className="catalog-heading">
        <div>
          <span className="catalog-eyebrow">NUESTRO CATÁLOGO</span>
          <h2>Explora nuestros productos</h2>
          <p>Encuentra lo que necesitas para tu día a día.</p>
        </div>

        <div className="catalog-cart">
          <ShoppingCart size={21} />
          <span>{cartCount}</span>
        </div>
      </div>

      <div className="catalog-search">
        <Search size={20} />
        <input
          type="search"
          placeholder="¿Qué producto estás buscando?"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Buscar productos"
        />
      </div>

      <div className="catalog-filters">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={category === item ? "filter-active" : ""}
            onClick={() => setCategory(item)}
            aria-pressed={category === item}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="catalog-results">
        <h3>
          {category === "Todos" ? "Todos los productos" : category}
        </h3>
        <span>{filteredProducts.length} productos</span>
      </div>

      {filteredProducts.length > 0 ? (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <article className="product-card" key={product.id}>
              <div className="product-image">
                <span>{product.icon}</span>
                {product.stock <= 6 && (
                  <small className="low-stock">Pocas unidades</small>
                )}
              </div>

              <div className="product-information">
                <span className="product-category">
                  {product.category}
                </span>
                <h4>{product.name}</h4>
                <p>{product.description}</p>

                <div className="product-bottom">
                  <strong>${product.price.toFixed(2)}</strong>
                  <button
                    type="button"
                    onClick={() => addToCart(product.id)}
                    disabled={product.stock <= 0}
                    aria-label={`Añadir ${product.name} al carrito`}
                  >
                    {cart[product.id] ? (
                      <Check size={17} />
                    ) : (
                      <Plus size={17} />
                    )}
                    {cart[product.id] ? cart[product.id] : "Añadir"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <span>🔎</span>
          <h3>No encontramos productos</h3>
          <p>Prueba con otro nombre o selecciona otra categoría.</p>
        </div>
      )}

      {cartCount > 0 && (
        <div className="catalog-cart-summary">
          <div>
            <strong>{cartCount} artículos en el carrito</strong>
            <span>Total provisional: ${cartTotal.toFixed(2)}</span>
          </div>
          <span className="cart-summary-icon">
            <ShoppingCart size={20} />
          </span>
        </div>
      )}

      <p className="catalog-demo-note">
        Catálogo de prueba. Los precios y las existencias son ejemplos
        y todavía no representan el inventario real de la tienda.
      </p>
    </section>
  );
}
