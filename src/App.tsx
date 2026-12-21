import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Search, ShoppingCart, Plus, Minus, Trash2, X, Menu, Package,
  ClipboardList, Truck, Settings, Users, BarChart3, AlertTriangle,
  CheckCircle2, Clock, RefreshCw, LogOut, ChevronDown, Save, Edit3,
  Ban, Check, MessageCircle, Wallet, Boxes, FileText
} from "lucide-react";
import "./App.css";

/**
 * Tienda online - interfaz funcional de catálogo, reservas y administración.
 *
 * IMPORTANTE:
 * Versión de demostración sin base de datos, sin cuentas y sin localStorage.
 * Los datos existen únicamente en la memoria de React mientras la página
 * permanece abierta. Al actualizar o cerrar la página se reinician.
 * No usar para gestionar pedidos o inventario reales.
 */

type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  imageUrl: string;
  active: boolean;
  featured: boolean;
  offerPrice: number | null;
};

type CartLine = { productId: string; quantity: number };

type OrderStatus =
  | "Nuevo" | "Pendiente" | "Preparando" | "Listo para reparto"
  | "Asignado" | "En camino" | "Entregado" | "No entregado" | "Cancelado";

type Order = {
  id: string;
  number: string;
  createdAt: string;
  customerName: string;
  phone: string;
  address: string;
  locality: string;
  references: string;
  deliveryInstructions: string;
  contactMethod: string;
  deliveryDate: string;
  items: { productId: string; name: string; quantity: number; unitPrice: number; unitCost: number }[];
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: "Efectivo al recibir";
  status: OrderStatus;
  driverId: string;
  customerCode: string;
  deliveredAt: string;
  cashExpected: number;
  cashDeclared: number | null;
  cashReceived: number | null;
  cashDifferenceNote: string;
};

type Driver = {
  id: string;
  name: string;
  phone: string;
  active: boolean;
  shiftActive: boolean;
};

type StoreSettings = {
  storeName: string;
  whatsapp: string;
  phone: string;
  address: string;
  hours: string;
  cutoff: string;
  timezone: string;
  currency: string;
  shipping: number;
  deliveryEstimate: string;
};

type Tab = "dashboard" | "products" | "orders" | "inventory" | "drivers" | "cash" | "customers" | "reports" | "settings";

const CATEGORIES = [
  "Alimentos", "Bebidas", "Aseo personal", "Productos de limpieza",
  "Productos para el hogar", "Higiene y cuidado personal", "Otros productos"
];

const initialProducts: Product[] = [
  { id: "p1", name: "Arroz", category: "Alimentos", description: "Arroz para el consumo diario.", price: 2.49, cost: 1.65, stock: 25, minStock: 5, imageUrl: "", active: true, featured: true, offerPrice: null },
  { id: "p2", name: "Agua embotellada", category: "Bebidas", description: "Agua para toda la familia.", price: 1, cost: 0.5, stock: 40, minStock: 8, imageUrl: "", active: true, featured: true, offerPrice: null },
  { id: "p3", name: "Jabón de baño", category: "Aseo personal", description: "Jabón para uso diario.", price: 1.75, cost: 1.1, stock: 18, minStock: 4, imageUrl: "", active: true, featured: false, offerPrice: null },
  { id: "p4", name: "Detergente", category: "Productos de limpieza", description: "Detergente para la ropa.", price: 4.5, cost: 3.2, stock: 12, minStock: 3, imageUrl: "", active: true, featured: false, offerPrice: null },
  { id: "p5", name: "Papel toalla", category: "Productos para el hogar", description: "Paquete de papel toalla.", price: 3.25, cost: 2.2, stock: 14, minStock: 3, imageUrl: "", active: true, featured: false, offerPrice: null }
];

const initialSettings: StoreSettings = {
  storeName: "Mi Tienda", whatsapp: "", phone: "", address: "",
  hours: "Lunes a sábado, 8:00 a. m. - 6:00 p. m.",
  cutoff: "16:00", timezone: "America/Puerto_Rico", currency: "USD",
  shipping: 0, deliveryEstimate: "Entrega según disponibilidad"
};

function money(value: number, currency = "USD") {
  return new Intl.NumberFormat("es", { style: "currency", currency }).format(value || 0);
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function nextDeliveryDate(cutoff: string, timezone: string) {
  const now = new Date();
  const localTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).format(now);
  const [hour, minute] = localTime.split(":").map(Number);
  const [cutHour, cutMinute] = cutoff.split(":").map(Number);
  const date = new Date(now);
  if (hour * 60 + minute >= cutHour * 60 + cutMinute) date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

const orderStatuses: OrderStatus[] = [
  "Nuevo", "Pendiente", "Preparando", "Listo para reparto",
  "Asignado", "En camino", "Entregado", "No entregado", "Cancelado"
];

export default function App() {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [notice, setNotice] = useState("");
  const [orderFilter, setOrderFilter] = useState("Todos");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [driverFormOpen, setDriverFormOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [orderSearch, setOrderSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [customerForm, setCustomerForm] = useState({
    customerName: "", phone: "", address: "", locality: "", references: "", deliveryInstructions: "", contactMethod: "WhatsApp"
  });
  const [productForm, setProductForm] = useState<Product>({
    id: "", name: "", category: CATEGORIES[0], description: "", price: 0,
    cost: 0, stock: 0, minStock: 0, imageUrl: "", active: true, featured: false, offerPrice: null
  });
  const [driverForm, setDriverForm] = useState<Driver>({
    id: "", name: "", phone: "", active: true, shiftActive: false
  });

  const visibleProducts = useMemo(() => products.filter(p =>
    p.active &&
    (category === "Todos" || p.category === category) &&
    `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase())
  ), [products, category, search]);

  const cartLines = cart.map(line => ({
    ...line, product: products.find(p => p.id === line.productId)
  })).filter(line => line.product) as (CartLine & { product: Product })[];

  const subtotal = cartLines.reduce((sum, line) =>
    sum + (line.product.offerPrice && line.product.offerPrice > 0 ? line.product.offerPrice : line.product.price) * line.quantity, 0);
  const total = subtotal + Number(settings.shipping || 0);
  const lowStock = products.filter(p => p.active && p.stock <= p.minStock);
  const deliveredOrders = orders.filter(o => o.status === "Entregado");
  const collectedTotal = deliveredOrders.reduce((sum, o) => sum + (o.cashReceived ?? 0), 0);
  const estimatedProfit = deliveredOrders.reduce((sum, o) =>
    sum + o.items.reduce((s, item) => s + (item.unitPrice - item.unitCost) * item.quantity, 0), 0);

  function notify(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4500);
  }

  function addToCart(product: Product) {
    const current = cart.find(line => line.productId === product.id)?.quantity || 0;
    if (product.stock <= current) return notify("No hay más unidades disponibles de este producto.");
    setCart(old => {
      const found = old.find(line => line.productId === product.id);
      return found
        ? old.map(line => line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line)
        : [...old, { productId: product.id, quantity: 1 }];
    });
    notify(`${product.name} añadido al carrito.`);
  }

  function changeQuantity(productId: string, delta: number) {
    setCart(old => old.map(line => {
      if (line.productId !== productId) return line;
      const product = products.find(p => p.id === productId);
      return { ...line, quantity: Math.max(0, Math.min(product?.stock || 0, line.quantity + delta)) };
    }).filter(line => line.quantity > 0));
  }

  function submitReservation() {
    if (!cartLines.length) return notify("Añade productos antes de reservar.");
    if (!customerForm.customerName.trim() || !customerForm.phone.trim() ||
        !customerForm.address.trim() || !customerForm.locality.trim()) {
      return notify("Completa nombre, teléfono, dirección y localidad.");
    }
    const unavailable = cartLines.find(line => line.quantity > (products.find(p => p.id === line.productId)?.stock || 0));
    if (unavailable) return notify(`Stock insuficiente: ${unavailable.product.name}.`);
    const items = cartLines.map(line => ({
      productId: line.productId, name: line.product.name, quantity: line.quantity,
      unitPrice: line.product.offerPrice || line.product.price, unitCost: line.product.cost
    }));
    const order: Order = {
      id: newId(), number: `PED-${Date.now().toString().slice(-7)}`,
      createdAt: new Date().toISOString(), customerName: customerForm.customerName.trim(),
      phone: customerForm.phone.trim(), address: customerForm.address.trim(),
      locality: customerForm.locality.trim(), references: customerForm.references.trim(),
      deliveryInstructions: customerForm.deliveryInstructions.trim(), contactMethod: customerForm.contactMethod, deliveryDate: nextDeliveryDate(settings.cutoff, settings.timezone),
      items, subtotal, shipping: Number(settings.shipping || 0), total,
      paymentMethod: "Efectivo al recibir", status: "Nuevo", driverId: "",
      customerCode: Math.floor(100000 + Math.random() * 900000).toString(),
      deliveredAt: "", cashExpected: total, cashDeclared: null, cashReceived: null, cashDifferenceNote: ""
    };
    setOrders(old => [order, ...old]);
    setProducts(old => old.map(p => {
      const line = items.find(item => item.productId === p.id);
      return line ? { ...p, stock: Math.max(0, p.stock - line.quantity) } : p;
    }));
    const text = [
      `Hola, deseo confirmar mi reserva ${order.number}:`,
      ...items.map(item => `${item.quantity} x ${item.name} — ${money(item.quantity * item.unitPrice, settings.currency)}`),
      `Subtotal: ${money(order.subtotal, settings.currency)}`,
      `Envío: ${money(order.shipping, settings.currency)}`,
      `Total: ${money(order.total, settings.currency)}`,
      `Nombre: ${order.customerName}`, `Teléfono: ${order.phone}`,
      `Dirección: ${order.address}, ${order.locality}`,
      `Referencias: ${order.references || "Ninguna"}`,
      `Instrucciones de entrega: ${order.deliveryInstructions || "Ninguna"}`,
      `Entrega estimada: ${order.deliveryDate}`,
      "Pago: efectivo al recibir."
    ].join("\n");
    setCart([]);
    setCheckoutOpen(false);
    setCartOpen(false);
    setCustomerForm({ customerName: "", phone: "", address: "", locality: "", references: "", deliveryInstructions: "", contactMethod: "WhatsApp" });
    notify(`Reserva ${order.number} registrada en este dispositivo.`);
    if (settings.whatsapp.trim()) {
      const number = settings.whatsapp.replace(/\D/g, "");
      window.open(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    }
  }

  function saveProduct() {
    if (!productForm.name.trim() || productForm.price < 0 || productForm.stock < 0) {
      return notify("Revisa el nombre, precio y existencia del producto.");
    }
    if (editingProduct) {
      setProducts(old => old.map(p => p.id === editingProduct.id ? { ...productForm, id: editingProduct.id } : p));
      notify("Producto actualizado.");
    } else {
      setProducts(old => [{ ...productForm, id: newId() }, ...old]);
      notify("Producto añadido al catálogo.");
    }
    setProductFormOpen(false);
    setEditingProduct(null);
  }

  function openNewProduct() {
    setEditingProduct(null);
    setProductForm({ id: "", name: "", category: CATEGORIES[0], description: "", price: 0, cost: 0, stock: 0, minStock: 0, imageUrl: "", active: true, featured: false, offerPrice: null });
    setProductFormOpen(true);
  }

  function editProduct(product: Product) {
    setEditingProduct(product);
    setProductForm({ ...product });
    setProductFormOpen(true);
  }

  function adjustStock(productId: string, amount: number) {
    setProducts(old => old.map(p => p.id === productId ? { ...p, stock: Math.max(0, p.stock + amount) } : p));
  }

  function saveDriver() {
    if (!driverForm.name.trim() || !driverForm.phone.trim()) return notify("Escribe el nombre y teléfono del repartidor.");
    if (editingDriver) setDrivers(old => old.map(d => d.id === editingDriver.id ? { ...driverForm, id: editingDriver.id } : d));
    else setDrivers(old => [...old, { ...driverForm, id: newId() }]);
    setDriverFormOpen(false);
    setEditingDriver(null);
    notify("Datos del repartidor guardados en este dispositivo.");
  }

  function updateOrder(orderId: string, changes: Partial<Order>) {
    setOrders(old => old.map(order => order.id === orderId ? { ...order, ...changes } : order));
    setSelectedOrder(current => current?.id === orderId ? { ...current, ...changes } : current);
  }

  function assignDriver(order: Order, driverId: string) {
    updateOrder(order.id, { driverId, status: driverId ? "Asignado" : "Listo para reparto" });
  }

  function recordDelivery(order: Order, delivered: boolean) {
    const code = window.prompt("Introduce el código de confirmación del cliente:");
    if (code !== order.customerCode) return notify("Código incorrecto. No se confirmó la entrega.");
    updateOrder(order.id, {
      status: delivered ? "Entregado" : "No entregado",
      deliveredAt: delivered ? new Date().toISOString() : ""
    });
    notify(delivered ? "Entrega registrada en este dispositivo." : "Pedido marcado como no entregado.");
  }

  function exportOrders() {
    const rows = [
      ["Número", "Fecha", "Cliente", "Teléfono", "Dirección", "Estado", "Total", "Repartidor", "Efectivo recibido"],
      ...orders.map(o => [
        o.number, o.createdAt, o.customerName, o.phone, `${o.address}, ${o.locality}`,
        o.status, o.total, drivers.find(d => d.id === o.driverId)?.name || "", o.cashReceived ?? ""
      ])
    ];
    const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = "pedidos-tienda.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  const filteredOrders = orders.filter(order =>
    (orderFilter === "Todos" || order.status === orderFilter) &&
    `${order.number} ${order.customerName} ${order.phone}`.toLowerCase().includes(orderSearch.toLowerCase())
  );

  function navButton(key: Tab, label: string, Icon: typeof Package) {
    return (
      <button className={`admin-nav-item ${tab === key ? "selected" : ""}`} onClick={() => setTab(key)} key={key}>
        <Icon size={17} /> <span>{label}</span>
      </button>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => { setAdminOpen(false); setCategory("Todos"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          <span className="brand-mark"><Package size={23} /></span>
          <span>{settings.storeName || "Mi Tienda"}</span>
        </button>
        <div className="topbar-search">
          <Search size={18} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar productos..." />
        </div>
        <div className="topbar-actions">
          <button className="icon-button" aria-label="Abrir carrito" onClick={() => setCartOpen(true)}>
            <ShoppingCart size={20} /><span className="cart-count">{cart.reduce((s, l) => s + l.quantity, 0)}</span>
          </button>
          <button className="admin-entry" onClick={() => { setAdminOpen(true); setTab("dashboard"); }}>
            <Menu size={18} /><span>Administrar</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">TODO LO QUE NECESITAS, EN UN SOLO LUGAR</span>
            <h1>Compra fácil. Recibe en casa.</h1>
            <p>Explora nuestro catálogo y reserva tus productos. Paga en efectivo al recibir.</p>
            <button className="primary" onClick={() => document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" })}>Ver productos</button>
          </div>
          <div className="hero-art"><Package size={92} strokeWidth={1.1} /></div>
        </section>

        <section className="store-benefits">
          <div><Truck size={21} /><span><b>Entrega a domicilio</b><small>Consulta disponibilidad</small></span></div>
          <div><Wallet size={21} /><span><b>Pagas al recibir</b><small>Sin pagos online</small></span></div>
          <div><Clock size={21} /><span><b>Reservas sencillas</b><small>En pocos pasos</small></span></div>
        </section>

        <section className="catalog" id="catalogo">
          <div className="section-heading">
            <div><span className="eyebrow">NUESTRO CATÁLOGO</span><h2>Productos destacados</h2></div>
            <span className="muted">{visibleProducts.length} productos</span>
          </div>
          <div className="category-list">
            {["Todos", ...CATEGORIES].map(item =>
              <button key={item} className={category === item ? "category-chip active" : "category-chip"} onClick={() => setCategory(item)}>{item}</button>
            )}
          </div>
          {visibleProducts.length ? (
            <div className="products">
              {visibleProducts.map(product => {
                const price = product.offerPrice && product.offerPrice > 0 ? product.offerPrice : product.price;
                return (
                  <article className="product" key={product.id}>
                    <div className="product-image">
                      {product.imageUrl
                        ? <img src={product.imageUrl} alt={product.name} />
                        : <div className="product-placeholder"><Package size={42} /><span>Foto del producto</span></div>}
                      {product.featured && <span className="product-badge">Destacado</span>}
                      {product.stock <= 0 && <span className="product-badge sold-out">Agotado</span>}
                    </div>
                    <div className="product-info">
                      <small>{product.category}</small>
                      <h3>{product.name}</h3>
                      <p>{product.description}</p>
                      <div className="product-bottom">
                        <div><b>{money(price, settings.currency)}</b>{product.offerPrice ? <del>{money(product.price, settings.currency)}</del> : null}</div>
                        <button className="add-button" disabled={product.stock <= 0} onClick={() => addToCart(product)}><Plus size={18} /> Añadir</button>
                      </div>
                      <small className="stock-label">{product.stock > 0 ? `${product.stock} disponibles` : "Sin existencias"}</small>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : <div className="empty-state">No encontramos productos con esa búsqueda.</div>}
        </section>
      </main>

      <footer className="footer">
        <div><b>{settings.storeName}</b><p>{settings.address || "Tu tienda de productos diarios."}</p></div>
        <div><p>{settings.hours}</p><p>{settings.phone}</p></div>
        {settings.whatsapp && <a href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"><MessageCircle size={17} /> WhatsApp</a>}
      </footer>

      {notice && <div className="notice"><CheckCircle2 size={18} />{notice}<button onClick={() => setNotice("")}><X size={16} /></button></div>}

      {cartOpen && <div className="scrim" onMouseDown={e => { if (e.target === e.currentTarget) setCartOpen(false); }}>
        <aside className="drawer">
          <div className="drawer-header"><h2>Tu carrito</h2><button className="icon-button" onClick={() => setCartOpen(false)}><X /></button></div>
          {cartLines.length ? <>
            <div className="drawer-lines">
              {cartLines.map(line => <div className="cart-line" key={line.productId}>
                <div className="cart-thumb">{line.product.imageUrl ? <img src={line.product.imageUrl} alt="" /> : <Package />}</div>
                <div className="cart-line-info"><b>{line.product.name}</b><small>{money(line.product.offerPrice || line.product.price, settings.currency)}</small>
                  <div className="quantity-control"><button onClick={() => changeQuantity(line.productId, -1)}><Minus size={14} /></button><span>{line.quantity}</span><button onClick={() => changeQuantity(line.productId, 1)}><Plus size={14} /></button></div>
                </div>
                <button className="remove-button" onClick={() => setCart(old => old.filter(item => item.productId !== line.productId))}><Trash2 size={17} /></button>
              </div>)}
            </div>
            <div className="drawer-total"><div><span>Subtotal</span><b>{money(subtotal, settings.currency)}</b></div><div><span>Envío</span><b>{money(settings.shipping, settings.currency)}</b></div><div className="grand-total"><span>Total</span><b>{money(total, settings.currency)}</b></div>
              <button className="primary full" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}>Continuar con la reserva</button>
              <button className="secondary full" onClick={() => setCart([])}>Vaciar carrito</button>
            </div>
          </> : <div className="empty-state">Tu carrito está vacío.</div>}
        </aside>
      </div>}

      {checkoutOpen && createPortal(<div className="modal-wrap checkout-modal-wrap"><div className="modal">
        <div className="modal-heading"><div><span className="eyebrow">ÚLTIMO PASO</span><h2>Finalizar reserva</h2></div><button className="icon-button" onClick={() => setCheckoutOpen(false)}><X /></button></div>
        <p className="muted">Completa los datos para que podamos llevarte tu pedido.</p>
        <div className="form-grid">
          <label className="field">Nombre y apellidos<input required autoComplete="name" value={customerForm.customerName} onChange={e => setCustomerForm({ ...customerForm, customerName: e.target.value })} /></label>
          <label className="field">Número de teléfono<input required type="tel" autoComplete="tel" value={customerForm.phone} onChange={e => setCustomerForm({ ...customerForm, phone: e.target.value })} /></label>
          <label className="field full-field">Dirección completa<input required autoComplete="street-address" value={customerForm.address} onChange={e => setCustomerForm({ ...customerForm, address: e.target.value })} /></label>
          <label className="field">Localidad / municipio<input required autoComplete="address-level2" value={customerForm.locality} onChange={e => setCustomerForm({ ...customerForm, locality: e.target.value })} /></label>
          <label className="field">¿Cómo prefieres que te contactemos?<select value={customerForm.contactMethod} onChange={e => setCustomerForm({ ...customerForm, contactMethod: e.target.value })}><option>WhatsApp</option><option>Llamada</option><option>SMS</option></select></label>
          <label className="field full-field">Referencias para encontrar tu dirección<textarea placeholder="Ej.: casa azul, portón negro, al lado de..." value={customerForm.references} onChange={e => setCustomerForm({ ...customerForm, references: e.target.value })} /></label>
          <label className="field full-field">Instrucciones especiales para el repartidor<textarea placeholder="Ej.: llamar al llegar, dejar el pedido en la puerta..." value={customerForm.deliveryInstructions} onChange={e => setCustomerForm({ ...customerForm, deliveryInstructions: e.target.value })} /></label>
        </div>
        <div className="checkout-summary"><span>Forma de pago</span><b>Efectivo al recibir</b><small>No se realiza ningún cobro por internet.</small><span>Total del pedido a entregar</span><b>{money(total, settings.currency)}</b><small>Entrega estimada: {nextDeliveryDate(settings.cutoff, settings.timezone)}</small></div>
        <button className="primary full" onClick={submitReservation}>Confirmar reserva</button>
      </div></div>, document.body)}

      {adminOpen && <div className="admin-shell">
        <aside className="admin-sidebar">
          <div className="admin-brand"><span className="brand-mark"><Package /></span><b>Administración</b><button onClick={() => setAdminOpen(false)}><X /></button></div>
          <nav>
            {navButton("dashboard", "Resumen", BarChart3)}
            {navButton("products", "Productos", Package)}
            {navButton("orders", "Pedidos", ClipboardList)}
            {navButton("inventory", "Inventario", Boxes)}
            {navButton("drivers", "Repartidores", Truck)}
            {navButton("cash", "Control de efectivo", Wallet)}
            {navButton("customers", "Clientes", Users)}
            {navButton("reports", "Informes", FileText)}
            {navButton("settings", "Configuración", Settings)}
          </nav>
          <div className="admin-sidebar-bottom">
            <span className="local-warning"><AlertTriangle size={15} /> Datos temporales: se reinician al actualizar</span>
            <button className="admin-nav-item" onClick={() => setAdminOpen(false)}><LogOut size={17} /> Volver a la tienda</button>
          </div>
        </aside>

        <section className="admin-main">
          <header className="admin-topbar"><div><small>Panel de control</small><h1>{({ dashboard: "Resumen", products: "Productos", orders: "Pedidos", inventory: "Inventario", drivers: "Repartidores", cash: "Control de efectivo", customers: "Clientes", reports: "Informes", settings: "Configuración" } as Record<Tab, string>)[tab]}</h1></div><button className="secondary" onClick={() => notify("Los cambios están activos mientras esta página permanezca abierta.")}><RefreshCw size={16} /> Estado</button></header>

          {tab === "dashboard" && <div className="admin-content">
            <div className="warning"><AlertTriangle size={18} /><span><b>Modo local:</b> este panel no tiene inicio de sesión ni protección de servidor. No lo uses para operar con datos reales hasta conectar Supabase Auth y políticas RLS.</span></div>
            <div className="stats-grid">
              <div className="stat-card"><span>Pedidos registrados</span><b>{orders.length}</b><small>En este dispositivo</small></div>
              <div className="stat-card"><span>Pedidos entregados</span><b>{deliveredOrders.length}</b><small>Marcados como entregados</small></div>
              <div className="stat-card"><span>Efectivo registrado</span><b>{money(collectedTotal, settings.currency)}</b><small>Solo entregas con cobro anotado</small></div>
              <div className="stat-card"><span>Ganancia estimada</span><b>{money(estimatedProfit, settings.currency)}</b><small>Costes registrados en productos</small></div>
            </div>
            <div className="admin-two-col">
              <div className="admin-card"><div className="card-heading"><h3>Pedidos recientes</h3><button onClick={() => setTab("orders")}>Ver todos</button></div>
                {orders.slice(0, 5).map(order => <div className="compact-row" key={order.id}><div><b>{order.number}</b><small>{order.customerName}</small></div><span className="status-pill">{order.status}</span><b>{money(order.total, settings.currency)}</b></div>)}
                {!orders.length && <p className="muted">Todavía no hay reservas.</p>}
              </div>
              <div className="admin-card"><div className="card-heading"><h3>Alertas de inventario</h3><button onClick={() => setTab("inventory")}>Revisar</button></div>
                {lowStock.map(product => <div className="compact-row" key={product.id}><div><b>{product.name}</b><small>{product.category}</small></div><span className="low-stock">{product.stock} unidades</span></div>)}
                {!lowStock.length && <p className="muted">No hay alertas de stock mínimo.</p>}
              </div>
            </div>
          </div>}

          {tab === "products" && <div className="admin-content">
            <div className="toolbar"><input placeholder="Buscar producto..." value={search} onChange={e => setSearch(e.target.value)} /><button className="primary" onClick={openNewProduct}><Plus size={17} /> Añadir producto</button></div>
            <div className="admin-card table-card"><div className="table-scroll"><table><thead><tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Coste</th><th>Stock</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
              {products.filter(p => `${p.name} ${p.category}`.toLowerCase().includes(search.toLowerCase())).map(p => <tr key={p.id}><td><div className="table-product">{p.imageUrl ? <img src={p.imageUrl} alt="" /> : <Package size={22} />}<b>{p.name}</b></div></td><td>{p.category}</td><td>{money(p.price, settings.currency)}</td><td>{money(p.cost, settings.currency)}</td><td>{p.stock}</td><td>{p.active ? "Activo" : "Oculto"}</td><td><button className="table-action" onClick={() => editProduct(p)}><Edit3 size={16} /></button><button className="table-action" onClick={() => setProducts(old => old.map(x => x.id === p.id ? { ...x, active: !x.active } : x))}>{p.active ? <Ban size={16} /> : <Check size={16} />}</button></td></tr>)}
            </tbody></table></div></div>
          </div>}

          {tab === "orders" && <div className="admin-content">
            <div className="toolbar"><input placeholder="Buscar por número, cliente o teléfono..." value={orderSearch} onChange={e => setOrderSearch(e.target.value)} /><select value={orderFilter} onChange={e => setOrderFilter(e.target.value)}><option>Todos</option>{orderStatuses.map(s => <option key={s}>{s}</option>)}</select><button className="secondary" onClick={exportOrders}>Exportar CSV</button></div>
            <div className="orders-list">{filteredOrders.map(order => <div className="order-row" key={order.id} onClick={() => setSelectedOrder(order)}><div><b>{order.number}</b><small>{order.customerName} · {order.phone}</small><small>{order.address}, {order.locality}</small></div><span className="status-pill">{order.status}</span><b>{money(order.total, settings.currency)}</b><ChevronDown size={17} /></div>)}
              {!filteredOrders.length && <div className="empty-state">No hay pedidos que coincidan.</div>}</div>
            {selectedOrder && <div className="admin-card order-detail">
              <div className="card-heading"><h3>{selectedOrder.number}</h3><button onClick={() => setSelectedOrder(null)}><X size={18} /></button></div>
              <p><b>{selectedOrder.customerName}</b> · {selectedOrder.phone}</p><p>{selectedOrder.address}, {selectedOrder.locality}</p><p>Referencias: {selectedOrder.references || "Ninguna"}</p><p>Instrucciones de entrega: {selectedOrder.deliveryInstructions || "Ninguna"}</p><p>Fecha solicitada: {selectedOrder.deliveryDate} · Pago: efectivo al recibir</p>
              <ul>{selectedOrder.items.map((item, i) => <li key={i}>{item.quantity} × {item.name} — {money(item.quantity * item.unitPrice, settings.currency)}</li>)}</ul>
              <h3>Total: {money(selectedOrder.total, settings.currency)}</h3>
              <div className="form-grid">
                <label className="field">Estado<select value={selectedOrder.status} onChange={e => updateOrder(selectedOrder.id, { status: e.target.value as OrderStatus })}>{orderStatuses.map(s => <option key={s}>{s}</option>)}</select></label>
                <label className="field">Repartidor<select value={selectedOrder.driverId} onChange={e => assignDriver(selectedOrder, e.target.value)}><option value="">Sin asignar</option>{drivers.filter(d => d.active).map(d => <option value={d.id} key={d.id}>{d.name}</option>)}</select></label>
              </div>
              <div className="code-box">Código de entrega del cliente: <b>{selectedOrder.customerCode}</b></div>
              {selectedOrder.driverId && <p>Repartidor: {drivers.find(d => d.id === selectedOrder.driverId)?.name || "No disponible"}</p>}
              {selectedOrder.status !== "Entregado" && selectedOrder.status !== "Cancelado" && <div className="button-row"><button className="primary" onClick={() => recordDelivery(selectedOrder, true)}>Confirmar entrega con código</button><button className="secondary" onClick={() => recordDelivery(selectedOrder, false)}>No entregado</button></div>}
            </div>}
          </div>}

          {tab === "inventory" && <div className="admin-content">
            <div className="warning"><Boxes size={18} /><span>Ajusta las existencias manualmente. En esta versión no existe un libro de movimientos protegido ni sincronización de inventario.</span></div>
            <div className="admin-card table-card"><div className="table-scroll"><table><thead><tr><th>Producto</th><th>Existencias</th><th>Mínimo</th><th>Estado</th><th>Ajustar</th></tr></thead><tbody>
              {products.map(p => <tr key={p.id}><td><b>{p.name}</b></td><td>{p.stock}</td><td>{p.minStock}</td><td>{p.stock <= p.minStock ? <span className="low-stock">Stock bajo</span> : "Disponible"}</td><td><div className="quantity-control"><button onClick={() => adjustStock(p.id, -1)}><Minus size={14} /></button><button onClick={() => adjustStock(p.id, 1)}><Plus size={14} /></button></div></td></tr>)}
            </tbody></table></div></div>
          </div>}

          {tab === "drivers" && <div className="admin-content">
            <div className="toolbar"><p className="muted">Cuentas de repartidor de demostración local; no son accesos autenticados.</p><button className="primary" onClick={() => { setEditingDriver(null); setDriverForm({ id: "", name: "", phone: "", active: true, shiftActive: false }); setDriverFormOpen(true); }}><Plus size={17} /> Añadir repartidor</button></div>
            <div className="admin-card">{drivers.map(driver => <div className="compact-row" key={driver.id}><div><b>{driver.name}</b><small>{driver.phone}</small></div><span>{driver.active ? "Activo" : "Desactivado"} · {driver.shiftActive ? "En jornada" : "Fuera de jornada"}</span><button className="table-action" onClick={() => { setEditingDriver(driver); setDriverForm({ ...driver }); setDriverFormOpen(true); }}><Edit3 size={16} /></button><button className="table-action" onClick={() => setDrivers(old => old.map(d => d.id === driver.id ? { ...d, active: !d.active } : d))}>{driver.active ? <Ban size={16} /> : <Check size={16} />}</button></div>)}
              {!drivers.length && <p className="muted">Aún no hay repartidores.</p>}</div>
          </div>}

          {tab === "cash" && <div className="admin-content">
            <div className="warning"><Wallet size={18} /><span>Registra el efectivo declarado y recibido. El cierre de caja aún no tiene auditoría de servidor.</span></div>
            <div className="admin-card table-card"><div className="table-scroll"><table><thead><tr><th>Pedido</th><th>Repartidor</th><th>Esperado</th><th>Declarado</th><th>Recibido</th><th>Diferencia / nota</th></tr></thead><tbody>
              {deliveredOrders.map(order => <tr key={order.id}><td>{order.number}</td><td>{drivers.find(d => d.id === order.driverId)?.name || "—"}</td><td>{money(order.cashExpected, settings.currency)}</td><td><input className="small-input" type="number" min="0" value={order.cashDeclared ?? ""} onChange={e => updateOrder(order.id, { cashDeclared: e.target.value === "" ? null : Number(e.target.value) })} /></td><td><input className="small-input" type="number" min="0" value={order.cashReceived ?? ""} onChange={e => updateOrder(order.id, { cashReceived: e.target.value === "" ? null : Number(e.target.value) })} /></td><td><input className="small-input" placeholder="Nota" value={order.cashDifferenceNote} onChange={e => updateOrder(order.id, { cashDifferenceNote: e.target.value })} /></td></tr>)}
            </tbody></table></div>{!deliveredOrders.length && <p className="muted">Los pedidos entregados aparecerán aquí.</p>}</div>
          </div>}

          {tab === "customers" && <div className="admin-content"><div className="admin-card table-card"><div className="table-scroll"><table><thead><tr><th>Cliente</th><th>Teléfono</th><th>Pedidos</th><th>Total reservado</th><th>Última reserva</th></tr></thead><tbody>
            {Array.from(new Map(orders.map(o => [o.phone, o])).values()).map(customer => {
              const history = orders.filter(o => o.phone === customer.phone);
              return <tr key={customer.phone}><td><b>{customer.customerName}</b></td><td>{customer.phone}</td><td>{history.length}</td><td>{money(history.reduce((s, o) => s + o.total, 0), settings.currency)}</td><td>{new Date(customer.createdAt).toLocaleDateString("es")}</td></tr>;
            })}
          </tbody></table></div>{!orders.length && <p className="muted">Los clientes aparecerán después de recibir reservas.</p>}</div></div>}

          {tab === "reports" && <div className="admin-content"><div className="stats-grid"><div className="stat-card"><span>Ventas entregadas</span><b>{money(deliveredOrders.reduce((s, o) => s + o.total, 0), settings.currency)}</b></div><div className="stat-card"><span>Coste estimado vendido</span><b>{money(deliveredOrders.reduce((s, o) => s + o.items.reduce((a, i) => a + i.unitCost * i.quantity, 0), 0), settings.currency)}</b></div><div className="stat-card"><span>Ganancia bruta estimada</span><b>{money(estimatedProfit, settings.currency)}</b></div><div className="stat-card"><span>Por cobrar registrado</span><b>{money(orders.filter(o => o.status !== "Entregado" && o.status !== "Cancelado").reduce((s, o) => s + o.total, 0), settings.currency)}</b></div></div><div className="admin-card"><h3>Exportar información</h3><p className="muted">Descarga el listado de pedidos en formato CSV para abrirlo en Excel.</p><button className="primary" onClick={exportOrders}>Exportar pedidos CSV</button></div></div>}

          {tab === "settings" && <div className="admin-content"><div className="admin-card settings-card"><h3>Datos del negocio</h3>
            <div className="form-grid">
              <label className="field">Nombre de la tienda<input value={settings.storeName} onChange={e => setSettings({ ...settings, storeName: e.target.value })} /></label>
              <label className="field">WhatsApp con código de país<input value={settings.whatsapp} onChange={e => setSettings({ ...settings, whatsapp: e.target.value })} placeholder="Ej. 1787..." /></label>
              <label className="field">Teléfono<input value={settings.phone} onChange={e => setSettings({ ...settings, phone: e.target.value })} /></label>
              <label className="field">Dirección del negocio<input value={settings.address} onChange={e => setSettings({ ...settings, address: e.target.value })} /></label>
              <label className="field">Horario<input value={settings.hours} onChange={e => setSettings({ ...settings, hours: e.target.value })} /></label>
              <label className="field">Hora límite de pedidos<input type="time" value={settings.cutoff} onChange={e => setSettings({ ...settings, cutoff: e.target.value })} /></label>
              <label className="field">Zona horaria IANA<input value={settings.timezone} onChange={e => setSettings({ ...settings, timezone: e.target.value })} /></label>
              <label className="field">Moneda (código ISO)<input value={settings.currency} onChange={e => setSettings({ ...settings, currency: e.target.value.toUpperCase() })} /></label>
              <label className="field">Coste de envío<input type="number" min="0" value={settings.shipping} onChange={e => setSettings({ ...settings, shipping: Number(e.target.value) })} /></label>
              <label className="field">Tiempo estimado de entrega<input value={settings.deliveryEstimate} onChange={e => setSettings({ ...settings, deliveryEstimate: e.target.value })} /></label>
            </div>
            <p className="muted">Los cambios son temporales y se perderán al actualizar o cerrar la página.</p>
          </div></div>}
        </section>
      </div>}

      {productFormOpen && createPortal(<div className="modal-wrap admin-form-modal"><div className="modal wide-modal">
        <div className="modal-heading"><h2>{editingProduct ? "Editar producto" : "Nuevo producto"}</h2><button className="icon-button" onClick={() => setProductFormOpen(false)}><X /></button></div>
        <div className="form-grid">
          <label className="field">Nombre<input value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} /></label>
          <label className="field">Categoría<select value={productForm.category} onChange={e => setProductForm({ ...productForm, category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="field full-field">Descripción<textarea value={productForm.description} onChange={e => setProductForm({ ...productForm, description: e.target.value })} /></label>
          <label className="field">Precio de venta<input type="number" min="0" step="0.01" value={productForm.price} onChange={e => setProductForm({ ...productForm, price: Number(e.target.value) })} /></label>
          <label className="field">Coste de compra<input type="number" min="0" step="0.01" value={productForm.cost} onChange={e => setProductForm({ ...productForm, cost: Number(e.target.value) })} /></label>
          <label className="field">Existencias<input type="number" min="0" value={productForm.stock} onChange={e => setProductForm({ ...productForm, stock: Number(e.target.value) })} /></label>
          <label className="field">Stock mínimo<input type="number" min="0" value={productForm.minStock} onChange={e => setProductForm({ ...productForm, minStock: Number(e.target.value) })} /></label>
          <label className="field">Precio de oferta (opcional)<input type="number" min="0" step="0.01" value={productForm.offerPrice ?? ""} onChange={e => setProductForm({ ...productForm, offerPrice: e.target.value === "" ? null : Number(e.target.value) })} /></label>
          <label className="field full-field">URL pública de la foto<input value={productForm.imageUrl} onChange={e => setProductForm({ ...productForm, imageUrl: e.target.value })} placeholder="https://..." /></label>
          <label className="check-field"><input type="checkbox" checked={productForm.featured} onChange={e => setProductForm({ ...productForm, featured: e.target.checked })} /> Producto destacado</label>
          <label className="check-field"><input type="checkbox" checked={productForm.active} onChange={e => setProductForm({ ...productForm, active: e.target.checked })} /> Visible en la tienda</label>
        </div>
        <button className="primary full" onClick={saveProduct}><Save size={17} /> Guardar producto</button>
      </div></div>, document.body)}

      {driverFormOpen && createPortal(<div className="modal-wrap admin-form-modal"><div className="modal">
        <div className="modal-heading"><h2>{editingDriver ? "Editar repartidor" : "Nuevo repartidor"}</h2><button className="icon-button" onClick={() => setDriverFormOpen(false)}><X /></button></div>
        <label className="field">Nombre completo<input value={driverForm.name} onChange={e => setDriverForm({ ...driverForm, name: e.target.value })} /></label>
        <label className="field">Teléfono<input value={driverForm.phone} onChange={e => setDriverForm({ ...driverForm, phone: e.target.value })} /></label>
        <label className="check-field"><input type="checkbox" checked={driverForm.active} onChange={e => setDriverForm({ ...driverForm, active: e.target.checked })} /> Repartidor activo</label>
        <label className="check-field"><input type="checkbox" checked={driverForm.shiftActive} onChange={e => setDriverForm({ ...driverForm, shiftActive: e.target.checked })} /> Jornada activa (marcación manual)</label>
        <button className="primary full" onClick={saveDriver}>Guardar repartidor</button>
      </div></div>, document.body)}
    </div>
  );
}




