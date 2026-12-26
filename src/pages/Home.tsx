import { useEffect, useState } from "react";
import {
  ShoppingCart,
  Search,
  Menu,
  Truck,
  ShieldCheck,
  Percent,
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

interface HomepageAd { id: number; title: string | null; description: string | null; media_url: string; media_type: "image" | "video"; link_url: string | null; sort_order: number; active: number; }

export default function Home() {
  const [homepageAds, setHomepageAds] = useState<HomepageAd[]>([]);
  const [adIndex, setAdIndex] = useState(0);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/ads", { cache: "no-store", headers: { Accept: "application/json" } }).then(r => r.json() as Promise<{ success?: boolean; ads?: HomepageAd[] }>).then((data) => {
      if (!cancelled && data.success) setHomepageAds(data.ads ?? []);
    }).catch(() => { /* La portada original permanece como alternativa. */ });
    return () => { cancelled = true; };
  }, []);
 const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState("Todos");
  const [menuOpen, setMenuOpen] = useState(false);

  const [walletPhone, setWalletPhone] = useState("");
  const [walletPin, setWalletPin] = useState("");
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

  function traducirEstadoPedido(estado: string): string {
    const normalizado = estado.trim().toLowerCase();
    const traducciones: Record<string, string> = {
      pending: "Pendiente",
      processing: "En preparación",
      preparing: "En preparación",
      confirmed: "Confirmado",
      accepted: "Aceptado",
      ready: "Listo para entregar",
      shipped: "En camino",
      out_for_delivery: "En camino",
      delivered: "Entregado",
      completed: "Completado",
      cancelled: "Cancelado",
      canceled: "Cancelado",
      rejected: "Rechazado"
    };
    return traducciones[normalizado] || estado;
  }

  function fechaPedidoEnEspanol(fecha: string): string {
    const date = new Date(fecha);
    if (Number.isNaN(date.getTime())) return fecha;
    return date.toLocaleString("es-ES", {
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: false
    });
  }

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

      <section className="store-benefits-top" aria-label="Ventajas de la tienda">
        <div className="store-benefit-item">
          <span className="store-benefit-icon"><Truck size={27} /></span>
          <div><strong>Entrega el mismo día</strong><small>Recibe tu pedido en horas.</small></div>
        </div>
        <div className="store-benefit-separator" aria-hidden="true" />
        <div className="store-benefit-item">
          <span className="store-benefit-icon"><ShieldCheck size={27} /></span>
          <div><strong>Pago al recibir</strong><small>Paga en efectivo cuando llegue.</small></div>
        </div>
        <div className="store-benefit-separator" aria-hidden="true" />
        <div className="store-benefit-item">
          <span className="store-benefit-icon"><Percent size={27} /></span>
          <div><strong>Ofertas especiales</strong><small>Descuentos todos los días.</small></div>
        </div>
      </section>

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
                    <div style={{display:"flex",justifyContent:"space-between",gap:"10px",flexWrap:"wrap"}}><strong>{order.order_number}</strong><span style={{color:"#166534",fontWeight:600}}>{traducirEstadoPedido(order.status)}</span></div>
                    <small style={{color:"#64748b"}}>{fechaPedidoEnEspanol(order.created_at)}</small><p style={{margin:"7px 0"}}>{order.items.map(item=>`${item.product_name} × ${item.quantity}`).join(", ")}</p>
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


      <style>{`
        :root { --store-green:#087b2e; --store-dark:#064d20; --store-yellow:#ffe600; }
        * { box-sizing:border-box; }
        .store-container { min-height:100vh; background:#fff !important; color:#101810; font-family:Arial,Helvetica,sans-serif; }
        .store-header { width:100%; min-height:68px; margin:0; padding:9px max(4.8%,calc((100% - 1280px)/2)); display:flex; align-items:center; justify-content:space-between; gap:24px; background:#fff; border-bottom:1px solid #e4e9e4; box-shadow:0 2px 8px rgba(0,0,0,.05); position:relative; z-index:20; }
        .logo-area { display:flex; align-items:center; gap:14px; flex:0 0 auto; }
        .logo-icon { width:54px; height:54px; display:grid; place-items:center; border-radius:13px; background:linear-gradient(145deg,#079b31,#00621e); color:#fff; font-size:30px; font-weight:900; box-shadow:0 3px 8px #0002; }
        .logo-area h1 { margin:0; color:#063e1b; font-size:25px; line-height:1.05; font-weight:900; letter-spacing:-.7px; }
        .logo-area h1 span { color:#087b2e; } .logo-area small { display:block; margin-top:4px; color:#333; font-size:14px; }
        .header-actions { display:flex; align-items:center; gap:14px; }
        .icon-button { min-height:44px; display:flex; align-items:center; justify-content:center; gap:9px; padding:10px 15px; border:1px solid #dce5dd; border-radius:12px; background:#fff; color:#075b25; font-weight:800; cursor:pointer; box-shadow:0 2px 6px #0000000d; }
        .cart-button { background:linear-gradient(135deg,#079a30,#00621e); color:#fff; border:0; padding:12px 18px; }
        .store-benefits-top { width:min(1280px,calc(100% - 40px)); margin:8px auto 16px; padding:10px 18px; display:grid; grid-template-columns:1fr auto 1fr auto 1fr; align-items:center; gap:18px; border:1px solid #a8dfb4; border-radius:18px; background:linear-gradient(100deg,#eaffed,#dff8e4); color:#071b0c; box-shadow:0 3px 9px #006b3510; }
        .store-benefit-item { display:flex; align-items:center; justify-content:center; gap:12px; min-width:0; }
        .store-benefit-icon { width:50px; height:50px; flex:0 0 50px; display:grid; place-items:center; border-radius:50%; color:#00852f; background:#fff; border:1px solid #d2eed7; box-shadow:0 2px 7px #006b3517; }
        .store-benefit-item strong { display:block; font-size:16px; line-height:1.2; font-weight:900; } .store-benefit-item small { display:block; margin-top:4px; color:#26352a; font-size:13px; line-height:1.25; }
        .store-benefit-separator { width:1px; height:38px; background:#36864b; }
        .catalog-controls { width:min(520px,calc(100% - 40px)); margin:10px auto 14px; }
        .search-box { display:flex; align-items:center; gap:12px; padding:11px 15px; background:#fff; border:1px solid #cfd8d0; border-radius:13px; box-shadow:0 2px 7px #0000000b; color:#37443a; }
        .search-box input { width:100%; border:0; outline:0; background:transparent; color:#17251a; font-size:15px; }
        .homepage-ad-banner { width:min(1280px,calc(100% - 40px)) !important; height:300px !important; min-height:300px !important; margin:16px auto 20px !important; overflow:hidden; border-radius:20px !important; border:1px solid #087638; background:linear-gradient(110deg,#004c20,#087b2e) !important; box-shadow:0 9px 24px #004d2024; }
        .homepage-ad-banner .homepage-ad-media { width:100% !important; height:100% !important; object-fit:cover !important; background:#087b2e !important; }
        .homepage-ad-banner .homepage-ad-caption { position:absolute !important; left:0 !important; top:0 !important; bottom:0 !important; right:auto !important; width:45% !important; padding:32px 42px !important; display:flex; flex-direction:column; justify-content:center; text-align:left; background:linear-gradient(105deg,#004d20f5,#087b2edb) !important; pointer-events:none; }
        .homepage-ad-banner .homepage-ad-caption h2 { margin:0 0 12px !important; color:var(--store-yellow) !important; font-size:clamp(27px,3.2vw,46px) !important; line-height:1.06; font-weight:900; }
        .homepage-ad-banner .homepage-ad-caption p { margin:0 !important; color:#fff !important; font-size:clamp(15px,1.5vw,20px) !important; line-height:1.4; font-weight:700; }
        .homepage-ad-banner > div button { background:#fff; color:#087b2e; font-size:22px; font-weight:900; box-shadow:0 2px 8px #0003; }
        .hero-section { width:min(1280px,calc(100% - 40px)); min-height:300px; margin:16px auto 20px; padding:35px 48px; display:flex; align-items:center; justify-content:space-between; gap:20px; overflow:hidden; border-radius:20px; color:#fff; background:radial-gradient(circle at 85% 20%,#6acb19 0,transparent 18%),linear-gradient(110deg,#004d20,#087b2e); box-shadow:0 9px 24px #004d2024; }
        .hero-content { max-width:620px; position:relative; z-index:1; } .hero-label { display:inline-block; margin-bottom:10px; color:#ffe600; font-size:13px; font-weight:900; letter-spacing:1px; }
        .hero-content h2 { margin:0 0 12px; color:#ffe600; font-size:clamp(32px,4vw,52px); line-height:1.05; font-weight:900; } .hero-content p { max-width:480px; margin:0 0 20px; color:#fff; font-size:18px; line-height:1.4; font-weight:650; }
        .hero-button { display:inline-flex; align-items:center; justify-content:center; padding:13px 24px; border-radius:30px; background:#ffe600; color:#101810; font-weight:900; text-decoration:none; box-shadow:0 3px 8px #0003; } .hero-image { font-size:clamp(90px,12vw,160px); filter:drop-shadow(0 8px 8px #0004); }
        .catalog-section { width:min(1280px,calc(100% - 40px)); max-width:1280px; margin:0 auto 22px; } .section-heading { margin:0 0 10px; }
        .section-heading .eyebrow { color:#087b2e; font-size:12px; font-weight:900; letter-spacing:.7px; } .section-heading h2 { margin:0; color:#064d20; font-size:30px; line-height:1.12; font-weight:900; letter-spacing:-.5px; } .section-heading p { margin:4px 0 0; color:#465047; font-size:16px; }
        .category-list { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:10px; margin-top:12px; }
        .category-button { min-height:78px; padding:12px 10px; border:1px solid #e0e6e1; border-radius:15px; background:#fff; color:#111; font-weight:800; font-size:14px; box-shadow:0 3px 8px #00000012; cursor:pointer; transition:transform .15s,box-shadow .15s; }
        .category-button:hover { transform:translateY(-2px); box-shadow:0 6px 13px #00000018; } .category-button.active { background:linear-gradient(145deg,#079b31,#00621e); border-color:#087b2e; color:#fff; }
        .store-footer { margin-top:40px; padding:28px 20px; text-align:center; background:#064d20; color:#fff; } .store-footer p { margin:6px 0 0; color:#e1f5e5; }
        @media (max-width:900px) { .store-header { padding:9px 20px; gap:12px; } .logo-area h1 { font-size:21px; } .category-list { grid-template-columns:repeat(4,minmax(0,1fr)); } .homepage-ad-banner { height:270px !important; min-height:270px !important; } }
        @media (max-width:600px) {
          .store-header { min-height:60px; padding:8px 12px; gap:8px; } .logo-area { gap:8px; } .logo-icon { width:42px; height:42px; border-radius:10px; font-size:24px; }
          .logo-area h1 { font-size:17px; letter-spacing:-.3px; } .logo-area small { font-size:11px; margin-top:2px; } .header-actions { gap:6px; } .icon-button { min-height:40px; padding:8px 10px; border-radius:10px; } .cart-button { padding:9px 11px; } .cart-button span { display:none; }
          .store-benefits-top { width:calc(100% - 24px); margin:8px auto 12px; padding:9px 5px; gap:4px; border-radius:13px; } .store-benefit-item { flex-direction:column; text-align:center; gap:5px; } .store-benefit-icon { width:34px; height:34px; flex-basis:34px; } .store-benefit-icon svg { width:20px; height:20px; } .store-benefit-item strong { font-size:10px; line-height:1.15; } .store-benefit-item small { font-size:8px; line-height:1.15; margin-top:2px; } .store-benefit-separator { height:42px; }
          .catalog-controls { width:calc(100% - 24px); margin:8px auto 12px; } .homepage-ad-banner { width:calc(100% - 24px) !important; height:230px !important; min-height:230px !important; margin:12px auto 18px !important; border-radius:14px !important; } .homepage-ad-banner .homepage-ad-media { object-fit:cover !important; }
          .homepage-ad-banner .homepage-ad-caption { width:58% !important; padding:16px 14px !important; background:linear-gradient(100deg,#004d20f5,#087b2e99) !important; } .homepage-ad-banner .homepage-ad-caption h2 { font-size:23px !important; margin-bottom:7px !important; } .homepage-ad-banner .homepage-ad-caption p { font-size:12px !important; }
          .hero-section { width:calc(100% - 24px); min-height:230px; padding:22px 18px; border-radius:14px; } .hero-content h2 { font-size:28px; } .hero-content p { font-size:14px; } .hero-image { font-size:70px; }
          .catalog-section { width:calc(100% - 24px); margin-bottom:18px; } .section-heading h2 { font-size:24px; } .section-heading p { font-size:13px; } .category-list { grid-template-columns:repeat(4,minmax(0,1fr)); gap:7px; } .category-button { min-height:66px; padding:8px 4px; border-radius:11px; font-size:10px; }
        }
      `}</style>
      {homepageAds.length > 0 ? (
        <section className="homepage-ad-banner" aria-label="Publicidad de la tienda" style={{ position: "relative", width: "100%", minHeight: 180, margin: "18px 0 28px", overflow: "hidden", borderRadius: 18, background: "#f4f7f4" }}>
          {(() => { const ad = homepageAds[adIndex % homepageAds.length]; const media = ad.media_type === "image" ? <img src={ad.media_url} alt={ad.title || "Publicidad"} className="homepage-ad-media" style={{ display: "block", width: "100%", height: "clamp(180px, 26vw, 320px)", objectFit: "contain" }} /> : <video src={ad.media_url} controls playsInline className="homepage-ad-media" style={{ display: "block", width: "100%", height: "clamp(180px, 26vw, 320px)", objectFit: "contain" }} />; return <>{ad.link_url ? <a href={ad.link_url} style={{ display: "block", color: "inherit", textDecoration: "none" }}>{media}</a> : media}{(ad.title || ad.description) && <div className="homepage-ad-caption" style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "18px 22px", color: "white", background: "linear-gradient(transparent,rgba(0,0,0,.78))", pointerEvents: "none" }}>{ad.title && <h2 style={{ margin: "18px 0 4px" }}>{ad.title}</h2>}{ad.description && <p style={{ margin: 0 }}>{ad.description}</p>}</div>}</>; })()}
          {homepageAds.length > 1 && <div style={{ position: "absolute", right: 12, top: 12, display: "flex", gap: 8 }}><button type="button" aria-label="Publicidad anterior" onClick={() => setAdIndex(i => (i - 1 + homepageAds.length) % homepageAds.length)} style={{ padding: "8px 12px", border: 0, borderRadius: 8, cursor: "pointer" }}>‹</button><button type="button" aria-label="Publicidad siguiente" onClick={() => setAdIndex(i => (i + 1) % homepageAds.length)} style={{ padding: "8px 12px", border: 0, borderRadius: 8, cursor: "pointer" }}>›</button></div>}
        </section>
      ) : (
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
      )}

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


      <footer className="store-footer">
        <strong>Tienda Online</strong>
        <p>Gracias por confiar en nosotros.</p>
      </footer>
    </main>
  );
}
