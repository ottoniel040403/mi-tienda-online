import { useMemo, useState } from "react";
import {
  ShoppingBasket, Search, UserRound, Truck, ShieldCheck, Plus, Minus,
  X, Trash2, ArrowRight, CheckCircle2
} from "lucide-react";

const categories = [
  "Todos", "Alimentos", "Bebidas", "Aseo personal",
  "Productos de limpieza", "Productos para el hogar", "Otros productos"
];

const products = [
  { id: 1, name: "Arroz (ejemplo)", category: "Alimentos", price: 2.50, unit: "unidad", emoji: "🍚" },
  { id: 2, name: "Pasta (ejemplo)", category: "Alimentos", price: 1.75, unit: "paquete", emoji: "🍝" },
  { id: 3, name: "Galletas (ejemplo)", category: "Alimentos", price: 2.25, unit: "paquete", emoji: "🍪" },
  { id: 4, name: "Agua (ejemplo)", category: "Bebidas", price: 1.00, unit: "botella", emoji: "💧" },
  { id: 5, name: "Jugo (ejemplo)", category: "Bebidas", price: 2.00, unit: "unidad", emoji: "🧃" },
  { id: 6, name: "Jabón (ejemplo)", category: "Aseo personal", price: 1.50, unit: "unidad", emoji: "🧼" },
  { id: 7, name: "Champú (ejemplo)", category: "Aseo personal", price: 4.50, unit: "botella", emoji: "🧴" },
  { id: 8, name: "Detergente (ejemplo)", category: "Productos de limpieza", price: 5.00, unit: "unidad", emoji: "🫧" },
  { id: 9, name: "Limpiador (ejemplo)", category: "Productos de limpieza", price: 3.75, unit: "botella", emoji: "🧽" },
  { id: 10, name: "Toallas (ejemplo)", category: "Productos para el hogar", price: 6.00, unit: "paquete", emoji: "🧻" },
  { id: 11, name: "Bolsa reutilizable (ejemplo)", category: "Otros productos", price: 2.00, unit: "unidad", emoji: "🛍️" },
  { id: 12, name: "Café (ejemplo)", category: "Alimentos", price: 4.25, unit: "paquete", emoji: "☕" }
];

type CartItem = { productId: number; quantity: number };

export default function App() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [order, setOrder] = useState<{ number: string; total: number } | null>(null);
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "", locality: "", notes: "" });

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = selectedCategory === "Todos" || product.category === selectedCategory;
    return matchesCategory && product.name.toLowerCase().includes(search.toLowerCase());
  }), [selectedCategory, search]);

  const cartItems = cart.map((item) => ({ ...item, product: products.find((p) => p.id === item.productId)! }));
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const money = (amount: number) => `$${amount.toFixed(2)}`;

  function addToCart(productId: number) {
    setCart((current) => {
      const found = current.find((item) => item.productId === productId);
      return found
        ? current.map((item) => item.productId === productId ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { productId, quantity: 1 }];
    });
    setOrder(null);
  }

  function changeQuantity(productId: number, amount: number) {
    setCart((current) => current.map((item) =>
      item.productId === productId ? { ...item, quantity: item.quantity + amount } : item
    ).filter((item) => item.quantity > 0));
  }

  function updateCustomer(field: keyof typeof customer, value: string) {
    setCustomer((current) => ({ ...current, [field]: value }));
  }

  function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart.length) return;
    setOrder({ number: `RES-${Date.now().toString().slice(-6)}`, total: subtotal });
    setCart([]);
    setCheckoutOpen(false);
    setCartOpen(false);
    setCustomer({ name: "", phone: "", address: "", locality: "", notes: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app">
      <div className="top">TU TIENDA DE CONFIANZA · RESERVAS Y ENTREGA A DOMICILIO</div>
      <header>
        <a className="brand" href="#"><ShoppingBasket /> Mi tienda<span>.</span></a>
        <nav><a href="#categorias">Categorías</a><a href="#catalogo">Productos</a><a href="#entregas">Entregas</a><a href="#contacto">Contacto</a></nav>
        <div className="actions">
          <a className="header-search" href="#catalogo" aria-label="Buscar"><Search /></a>
          <UserRound className="user-icon" />
          <button className="cart-button" onClick={() => setCartOpen(true)}><ShoppingBasket /> Carrito <span className="cart-count">{itemCount}</span></button>
        </div>
      </header>

      <main>
        {order && <section className="success-message"><CheckCircle2 size={25} /><div><b>¡Solicitud de demostración preparada!</b><span>Referencia {order.number}. Total: {money(order.total)}. Este pedido todavía no se guarda ni se envía a la tienda.</span></div><button onClick={() => setOrder(null)} aria-label="Cerrar"><X /></button></section>}
        <section className="hero">
          <div><small>TODO LO QUE NECESITAS, EN UN SOLO LUGAR</small><h1>Tu compra diaria,<br /><em>más fácil.</em></h1><p>Explora nuestros productos, prepara tu carrito y solicita tu reserva para recibirla en casa.</p><a className="cta" href="#catalogo">Explorar productos <ArrowRight size={17} /></a></div>
          <div className="art"><div className="circle" /><div className="basket"><ShoppingBasket size={100} /></div><b>Entrega a domicilio</b></div>
        </section>

        <section className="benefits" id="entregas"><div><Truck /><b>Entrega a domicilio</b></div><div><ShieldCheck /><b>Pago en efectivo al recibir</b></div><div><ShoppingBasket /><b>Compra sencilla</b></div></section>

        <section className="categories" id="categorias">
          <small>ENCUENTRA LO QUE BUSCAS</small><h2>Explora nuestras categorías</h2>
          <div className="grid">{categories.filter((c) => c !== "Todos").map((category, index) => (
            <button className={`category-card ${selectedCategory === category ? "selected" : ""}`} key={category}
              onClick={() => { setSelectedCategory(category); document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" }); }}>
              <small>0{index + 1}</small><h3>{category}</h3><span>↗</span>
            </button>
          ))}</div>
        </section>

        <section className="catalog-section" id="catalogo">
          <div className="section-heading"><div><small>COMPRA FÁCIL Y RÁPIDA</small><h2>Nuestros productos</h2></div>
            <label className="search-box"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar productos..." /></label>
          </div>
          <div className="category-filters">{categories.map((category) => <button key={category} className={selectedCategory === category ? "active" : ""} onClick={() => setSelectedCategory(category)}>{category}</button>)}</div>
          <div className="product-grid">
            {visibleProducts.map((product) => <article className="product-card" key={product.id}>
              <div className="product-visual"><span>{product.emoji}</span><small>DEMO</small></div>
              <div className="product-info"><small>{product.category}</small><h3>{product.name}</h3><p>Producto de ejemplo</p>
                <div className="product-bottom"><b>{money(product.price)}</b><button onClick={() => addToCart(product.id)}><Plus size={17} /> Añadir</button></div>
              </div>
            </article>)}
            {visibleProducts.length === 0 && <p className="empty-state">No encontramos productos con esa búsqueda.</p>}
          </div>
          <p className="demo-note">Los nombres y precios mostrados son ejemplos provisionales. Se sustituirán por los productos reales de tu tienda.</p>
        </section>
      </main>

      <footer id="contacto"><b>Mi tienda.</b><span>Catálogo y reservas a domicilio.</span><small>Versión inicial de demostración. Los pedidos todavía no se guardan en una base de datos.</small></footer>

      {cartOpen && <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
        <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
          <div className="drawer-heading"><div><small>RESUMEN DE COMPRA</small><h2>Tu carrito ({itemCount})</h2></div><button className="icon-button" onClick={() => setCartOpen(false)}><X /></button></div>
          {cartItems.length === 0 ? <div className="empty-cart"><ShoppingBasket size={45} /><b>Tu carrito está vacío</b><span>Agrega algunos productos para comenzar.</span><button onClick={() => setCartOpen(false)}>Seguir comprando</button></div> :
            <><div className="cart-lines">{cartItems.map((item) => <div className="cart-line" key={item.productId}>
              <div className="cart-emoji">{item.product.emoji}</div><div className="cart-line-info"><b>{item.product.name}</b><span>{money(item.product.price)} / {item.product.unit}</span>
                <div className="quantity-control"><button onClick={() => changeQuantity(item.productId, -1)}><Minus size={14} /></button><b>{item.quantity}</b><button onClick={() => changeQuantity(item.productId, 1)}><Plus size={14} /></button></div>
              </div><div className="cart-line-end"><b>{money(item.product.price * item.quantity)}</b><button onClick={() => setCart((current) => current.filter((x) => x.productId !== item.productId))} aria-label="Eliminar"><Trash2 size={16} /></button></div>
            </div>)}</div>
            <div className="cart-summary"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Entrega</span><span>Se confirmará</span></div><div className="total"><b>Total estimado</b><b>{money(subtotal)}</b></div>
              <p>El pago se realiza en efectivo al recibir. El costo de entrega se confirmará antes de aceptar el pedido.</p>
              <button className="checkout-button" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}>Continuar con la reserva <ArrowRight size={17} /></button>
            </div></>}
        </aside>
      </div>}

      {checkoutOpen && <div className="drawer-backdrop" onClick={() => setCheckoutOpen(false)}>
        <section className="checkout-modal" onClick={(e) => e.stopPropagation()}>
          <div className="drawer-heading"><div><small>ÚLTIMO PASO</small><h2>Datos para la reserva</h2></div><button className="icon-button" onClick={() => setCheckoutOpen(false)}><X /></button></div>
          <form onSubmit={submitOrder}>
            <label>Nombre y apellidos<input required value={customer.name} onChange={(e) => updateCustomer("name", e.target.value)} placeholder="Tu nombre completo" /></label>
            <label>Teléfono<input required type="tel" value={customer.phone} onChange={(e) => updateCustomer("phone", e.target.value)} placeholder="Número de contacto" /></label>
            <label>Dirección completa<input required value={customer.address} onChange={(e) => updateCustomer("address", e.target.value)} placeholder="Calle, número y dirección" /></label>
            <label>Localidad / municipio<input required value={customer.locality} onChange={(e) => updateCustomer("locality", e.target.value)} placeholder="Tu localidad" /></label>
            <label>Referencias o instrucciones<textarea value={customer.notes} onChange={(e) => updateCustomer("notes", e.target.value)} placeholder="Indicaciones para la entrega (opcional)" rows={3} /></label>
            <div className="checkout-total"><span>Total estimado · pago al recibir</span><b>{money(subtotal)}</b></div>
            <p className="form-disclaimer">Esta versión crea una referencia de demostración. La reserva no se enviará a la tienda hasta conectar el sistema de pedidos.</p>
            <button className="checkout-button" type="submit">Preparar reserva <ArrowRight size={17} /></button>
          </form>
        </section>
      </div>}
    </div>
  );
}
