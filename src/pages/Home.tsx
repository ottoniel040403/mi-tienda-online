import { useState } from "react";
import {
  ShoppingCart,
  Search,
  Menu,
  Clock,
  ShieldCheck,
  X,
  Settings
} from "lucide-react";

import ProductCatalog from "./ProductCatalog";

const categories = [
  "Todos",
  "Alimentos",
  "Bebidas",
  "Aseo personal",
  "Productos de limpieza",
  "Productos para el hogar",
  "Otros productos"
];

export default function Home() {
 const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState("Todos");
  const [menuOpen, setMenuOpen] = useState(false);

  const [walletPhone, setWalletPhone] = useState("");
  const [walletPin, setWalletPin] = useState("");
  const [walletName, setWalletName] = useState("");
  const [walletRequestLoading, setWalletRequestLoading] = useState(false);
  const [walletRequestMessage, setWalletRequestMessage] = useState("");
  const [walletData, setWalletData] = useState<{
    customerName: string;
    balanceCents: number;
    phone: string;
  } | null>(null);
  const [customerOrders, setCustomerOrders] = useState<{
    order_number: string; status: string; created_at: string; total_cents: number;
    payment_method: string; delivery_address: string; locality: string;
    items: { product_name: string; quantity: number; unit_price_cents: number }[];
  }[]>([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const [walletTransactions, setWalletTransactions] = useState<
    {
      transaction_type: string;
      amount_cents: number;
      description: string;
      created_at: string;
    }[]
  >([]);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState("");

  async function checkCustomerWallet() {
    setWalletLoading(true);
    setWalletError("");
    setWalletData(null);
    setWalletTransactions([]);
    setCustomerOrders([]);

    try {
      const response = await fetch("/api/customer/wallet", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          phone: walletPhone,
          pin: walletPin
        })
      });

     const data = await response.json() as {
  success: boolean;
  error?: string;
  wallet: {
    customerName: string;
    balanceCents: number;
    phone?: string;
  };
  orders?: {
    order_number: string; status: string; created_at: string; total_cents: number;
    payment_method: string; delivery_address: string; locality: string;
    items: { product_name: string; quantity: number; unit_price_cents: number }[];
  }[];
  transactions?: {
    transaction_type: string;
    amount_cents: number;
    description: string;
    created_at: string;
  }[];
};

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "No se pudo consultar la billetera."
        );
      }

      setWalletData({ ...data.wallet, phone: data.wallet.phone || walletPhone });
      setWalletTransactions(data.transactions || []);
      setCustomerOrders(data.orders || []);
    } catch (error) {
      setWalletError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al consultar las recompensas."
      );
    } finally {
      setWalletLoading(false);
    }
  }


  async function requestWalletCreation() {
    setWalletRequestMessage("");
    if (walletName.trim().length < 2 || walletPhone.replace(/\D/g, "").length < 7 || !/^\d{6}$/.test(walletPin)) {
      setWalletRequestMessage("Introduce tu nombre, un móvil válido y un PIN de 6 dígitos.");
      return;
    }
    setWalletRequestLoading(true);
    try {
      const response = await fetch("/api/customer/wallet-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerName: walletName.trim(), phone: walletPhone, pin: walletPin })
      });
      const data = await response.json() as {success?:boolean;message?:string;error?:string;whatsapp?:string;requestId?:number};
      if (!response.ok || !data.success) throw new Error(data.message || data.error || "No se pudo enviar la solicitud.");
      setWalletRequestMessage(data.message || "Solicitud enviada.");
      if (data.whatsapp) {
        const digits = data.whatsapp.replace(/\D/g, "");
        const message = `Solicitud de creación de billetera #${data.requestId}\nNombre: ${walletName.trim()}\nTeléfono del cliente: ${walletPhone}\nEl cliente solicita aprobación manual de su billetera de recompensas.`;
        window.location.href = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
      } else {
        setWalletRequestMessage((data.message || "Solicitud enviada.") + " Configura el WhatsApp de la tienda en Administración > Configuración para recibir el aviso.");
      }
    } catch (error) {
      setWalletRequestMessage(error instanceof Error ? error.message : "Error enviando la solicitud.");
    } finally {
      setWalletRequestLoading(false);
    }
  }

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
          <div style={{ position: "relative" }}>
            <button
              className="icon-button"
              aria-label="Menú"
              aria-expanded={menuOpen}
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            {menuOpen && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 10px)",
                  right: 0,
                  width: "220px",
                  background: "#ffffff",
                  borderRadius: "12px",
                  padding: "10px",
                  boxShadow: "0 8px 28px rgba(0,0,0,0.16)",
                  border: "1px solid #e5e7eb",
                  zIndex: 9999
                }}
              >
               <a
                  href="#mi-cuenta"
                  onClick={(event) => {
                    event.preventDefault();
                    setMenuOpen(false);
                    setAccountOpen(true);
                    setWalletData(null);
                    setWalletError("");
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "14px",
                    color: "#166534",
                    textDecoration: "none",
                    fontWeight: 700,
                    borderRadius: "8px"
                  }}
                >
                  <span style={{ fontSize: "19px" }}>👤</span>
                  Mi cuenta
                </a>

               <a
                  href="#recompensas"
                  onClick={() => setMenuOpen(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "14px",
                    color: "#166534",
                    textDecoration: "none",
                    fontWeight: 600,
                    borderRadius: "8px"
                  }}
                >
                  <span style={{ fontSize: "19px" }}>🎁</span>
                  Mi cuenta
                </a>

                <a
                  href="/admin"
                  onClick={() => setMenuOpen(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "14px",
                    color: "#1f2937",
                    textDecoration: "none",
                    fontWeight: 600,
                    borderRadius: "8px"
                  }}
                >
                  <Settings size={19} />
                  Administrador
                </a>
              </div>
            )}
          </div>

          <button
            className="icon-button cart-button"
            type="button"
            onClick={() => {
              document
                .getElementById("catalogo-productos")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <ShoppingCart size={20} />
            <span>Ver productos</span>
          </button>
        </div>
      </header>
      {accountOpen && (
        <div role="dialog" aria-modal="true" aria-labelledby="customer-account-title"
          style={{position:"fixed",inset:0,zIndex:10000,background:"rgba(15,23,42,.55)",display:"flex",alignItems:"center",justifyContent:"center",padding:"18px",overflowY:"auto"}}
          onClick={(event)=>{if(event.target===event.currentTarget)setAccountOpen(false);}}>
          <section style={{width:"100%",maxWidth:"560px",maxHeight:"90vh",overflowY:"auto",background:"#fff",borderRadius:"18px",padding:"24px",boxShadow:"0 20px 60px rgba(0,0,0,.25)"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:"12px"}}>
              <div><h2 id="customer-account-title" style={{margin:"0 0 5px",color:"#166534"}}>Mi cuenta</h2>
                <p style={{margin:0,color:"#64748b"}}>Accede con tu móvil y tu PIN de 6 dígitos.</p></div>
              <button type="button" aria-label="Cerrar" onClick={()=>setAccountOpen(false)} style={{border:0,background:"#f1f5f9",borderRadius:"9px",padding:"9px",cursor:"pointer"}}><X size={20}/></button>
            </div>
            <div style={{marginTop:"22px"}}>
              <label htmlFor="wallet-phone" style={{display:"block",fontWeight:600,marginBottom:"6px"}}>Número de móvil</label>
              <input id="wallet-phone" type="tel" value={walletPhone} onChange={e=>setWalletPhone(e.target.value)} placeholder="Introduce tu teléfono" style={{width:"100%",padding:"13px",border:"1px solid #d1d5db",borderRadius:"9px",marginBottom:"15px",boxSizing:"border-box"}}/>
              <label htmlFor="wallet-pin" style={{display:"block",fontWeight:600,marginBottom:"6px"}}>PIN de 6 dígitos</label>
              <input id="wallet-pin" type="password" inputMode="numeric" maxLength={6} value={walletPin} onChange={e=>setWalletPin(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="••••••" autoComplete="off" style={{width:"100%",padding:"13px",border:"1px solid #d1d5db",borderRadius:"9px",marginBottom:"14px",boxSizing:"border-box"}}/>
              <button type="button" onClick={checkCustomerWallet} disabled={walletLoading||!walletPhone.trim()||!/^\d{6}$/.test(walletPin)} style={{width:"100%",padding:"14px",background:"#16803d",color:"#fff",border:0,borderRadius:"9px",fontWeight:700,cursor:"pointer",opacity:walletLoading?0.7:1}}>{walletLoading?"Consultando cuenta...":"Entrar a mi cuenta"}</button>
              {walletError&&<p role="alert" style={{color:"#b91c1c",background:"#fef2f2",padding:"12px",borderRadius:"8px"}}>{walletError}</p>}
              {walletData&&<div style={{marginTop:"20px",display:"grid",gap:"14px"}}>
                <div style={{padding:"17px",background:"#f0fdf4",border:"1px solid #bbf7d0",borderRadius:"12px"}}>
                  <p style={{margin:"0 0 5px",color:"#475569"}}>Información de registro</p><h3 style={{margin:"0 0 5px",color:"#166534"}}>{walletData.customerName}</h3>
                  <p style={{margin:0}}>Móvil: {walletData.phone}</p><p style={{margin:"12px 0 3px",color:"#475569"}}>Saldo disponible</p>
                  <strong style={{fontSize:"25px",color:"#166534"}}>{(walletData.balanceCents/100).toFixed(2)} CUP</strong>
                </div>
                <div style={{padding:"16px",border:"1px solid #e2e8f0",borderRadius:"12px"}}><h3 style={{margin:"0 0 12px"}}>Mis pedidos</h3>
                  {customerOrders.length===0?<p style={{color:"#64748b",margin:0}}>No encontramos pedidos asociados a este móvil.</p>:customerOrders.map((order,index)=><article key={`${order.order_number}-${index}`} style={{padding:"12px 0",borderTop:"1px solid #e2e8f0"}}>
                    <div style={{display:"flex",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}}><strong>{order.order_number}</strong><span style={{color:"#166534",fontWeight:600}}>{order.status}</span></div>
                    <small style={{color:"#64748b"}}>{order.created_at}</small><p style={{margin:"7px 0"}}>{order.items.map(item=>`${item.product_name} × ${item.quantity}`).join(", ")}</p>
                    <strong>Total: {(order.total_cents/100).toFixed(2)} CUP</strong><p style={{margin:"5px 0 0",fontSize:"13px",color:"#64748b"}}>{order.delivery_address}{order.locality?`, ${order.locality}`:""}</p>
                  </article>)}
                </div>
                <div style={{padding:"16px",border:"1px solid #e2e8f0",borderRadius:"12px"}}><h3 style={{margin:"0 0 10px"}}>Movimientos de recompensas</h3>
                  {walletTransactions.length===0?<p style={{color:"#64748b",margin:0}}>Todavía no tienes movimientos.</p>:walletTransactions.map((t,index)=><div key={`${t.created_at}-${index}`} style={{padding:"9px 0",borderTop:"1px solid #e2e8f0"}}>
                    <strong>{t.transaction_type==="earned"?"Crédito ganado":t.transaction_type==="spent"?"Pago con recompensas":"Movimiento"}</strong><p style={{margin:"4px 0",color:"#166534"}}>{(t.amount_cents/100).toFixed(2)} CUP</p><small style={{color:"#64748b"}}>{t.description} · {t.created_at}</small>
                  </div>)}
                </div>
                <button type="button" onClick={()=>{setWalletData(null);setCustomerOrders([]);setWalletTransactions([]);setWalletPin("");}} style={{padding:"11px",background:"#f8fafc",border:"1px solid #cbd5e1",borderRadius:"9px",fontWeight:600}}>Cerrar mi sesión</button>
              </div>}
            </div>
          </section>
        </div>
      )}


      <section className="catalog-controls">
        <div className="search-box">
          <Search size={20} />

          <input
            type="search"
            placeholder="¿Qué producto estás buscando?"
            aria-label="Buscar productos"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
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
              className={`category-button ${
                selectedCategory === category ? "active" : ""
              }`}
              key={category}
              type="button"
              aria-pressed={selectedCategory === category}
              onClick={() => {
                setSelectedCategory(category);

                document
                  .getElementById("catalogo-productos")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <div id="catalogo-productos">
        <ProductCatalog
          searchValue={search}
          onSearchValueChange={setSearch}
          selectedCategoryValue={selectedCategory}
          onSelectedCategoryChange={setSelectedCategory}
        />
      </div>

     <section className="benefits">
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
