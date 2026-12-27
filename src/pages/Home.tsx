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
  "Frutas y Verduras",
  "Carnes",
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
          <img
            className="store-brand-logo"
            src="/mercado-san-luis-logo.png"
            alt="Mercado San Luis"
          />
          <div className="store-brand-copy">
            <h1>Mercado San Luis</h1>
            <small>Todo lo que necesitas</small>
          </div>
        </div>

        <div className="search-box header-search">
          <Search size={20} />
          <input type="search" placeholder="¿Qué producto estás buscando?" aria-label="Buscar productos" value={search} onChange={(event) => setSearch(event.target.value)} />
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





      <style>{`
        .logo-area { display:flex; align-items:center; gap:12px; flex:0 0 auto; }
        .store-brand-logo { display:block; width:78px; height:66px; object-fit:contain; flex:0 0 auto; }
        .store-brand-copy h1 { margin:0; color:#064d20; font-size:25px; line-height:1.05; font-weight:900; letter-spacing:-.6px; }
        .store-brand-copy small { display:block; margin-top:4px; color:#333; font-size:13px; }
        @media (max-width:680px) {
          .logo-area { gap:7px; }
          .store-brand-logo { width:48px; height:46px; }
          .store-brand-copy h1 { font-size:16px; letter-spacing:-.3px; }
          .store-brand-copy small { font-size:9px; margin-top:2px; }
        }
        .store-benefits-top {
          width: min(1280px, calc(100% - 40px));
          margin: 12px auto 18px;
          padding: 12px 18px;
          display: grid;
          grid-template-columns: 1fr auto 1fr auto 1fr;
          align-items: center;
          gap: 18px;
          box-sizing: border-box;
          border: 1px solid #b7e4c0;
          border-radius: 18px;
          background: linear-gradient(100deg, #e2f9e8, #d2f3dc);
          color: #064b25;
          box-shadow: 0 4px 14px rgba(22, 101, 52, .07);
        }
        .store-benefit-item { display: flex; align-items: center; justify-content: center; gap: 12px; min-width: 0; }
        .store-benefit-icon { width: 48px; height: 48px; flex: 0 0 48px; display: grid; place-items: center; border-radius: 14px; color: #00852f; background: #fff; box-shadow: 0 2px 8px rgba(22, 101, 52, .10); }
        .store-benefit-item strong { display: block; font-size: 15px; line-height: 1.2; font-weight: 800; }
        .store-benefit-item small { display: block; margin-top: 4px; color: #486653; font-size: 12px; line-height: 1.3; }
        .store-benefit-separator { width: 1px; height: 38px; background: #9dccaa; }
        @media (max-width: 680px) {
          .store-benefits-top { width: calc(100% - 28px); margin: 10px auto 14px; padding: 10px 8px; gap: 5px; border-radius: 14px; }
          .store-benefit-item { flex-direction: column; text-align: center; gap: 5px; }
          .store-benefit-icon { width: 36px; height: 36px; flex-basis: 36px; border-radius: 11px; }
          .store-benefit-icon svg { width: 22px; height: 22px; }
          .store-benefit-item strong { font-size: 10px; line-height: 1.15; }
          .store-benefit-item small { font-size: 9px; line-height: 1.2; margin-top: 3px; }
          .store-benefit-separator { height: 48px; }
        }
        @media (min-width: 681px) and (max-width: 900px) {
          .store-benefits-top { gap: 9px; padding: 10px; }
          .store-benefit-item { gap: 7px; }
          .store-benefit-item strong { font-size: 12px; }
          .store-benefit-item small { font-size: 10px; }
          .store-benefit-icon { width: 40px; height: 40px; flex-basis: 40px; }
        }
        @media (min-width: 768px) {
          .homepage-ad-banner {
            width: min(1280px, calc(100% - 40px)) !important;
            max-width: 1280px;
            height: 360px !important;
            min-height: 360px !important;
            margin: 22px auto 42px !important;
            border: 2px solid #087638;
            border-radius: 22px !important;
            background: #006b35 !important;
            box-shadow: 0 14px 32px rgba(0, 92, 43, .20);
          }
          .homepage-ad-banner .homepage-ad-media {
            position: absolute !important;
            right: 0 !important;
            top: 0 !important;
            width: 56% !important;
            height: 100% !important;
            object-fit: contain !important;
            background: #fff !important;
          }
          .homepage-ad-banner .homepage-ad-caption {
            position: absolute !important;
            left: 0 !important; right: auto !important; top: 0 !important; bottom: 0 !important;
            width: 44% !important; height: 100% !important; box-sizing: border-box;
            display: flex !important; flex-direction: column; justify-content: center;
            padding: 38px 44px !important; text-align: left;
            background: linear-gradient(110deg, #006b35 0%, #078443 100%) !important;
          }
          .homepage-ad-banner .homepage-ad-caption h2 {
            color: #ffe600 !important; font-size: clamp(30px, 3vw, 46px) !important;
            line-height: 1.08; font-weight: 900; text-shadow: 0 2px 4px rgba(0,0,0,.18);
          }
          .homepage-ad-banner .homepage-ad-caption p {
            color: #fff !important; font-size: clamp(16px, 1.35vw, 20px) !important;
            line-height: 1.45; font-weight: 650; margin-top: 12px !important;
          }
        }
        @media (max-width: 767px) {
          .homepage-ad-banner {
            width: calc(100% - 28px) !important; height: 330px !important; min-height: 330px !important;
            margin: 14px auto 28px !important; border: 1px solid #087638;
            border-radius: 18px !important; background: #006b35 !important;
            box-shadow: 0 8px 20px rgba(0, 92, 43, .18);
          }
          .homepage-ad-banner .homepage-ad-media {
            position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important;
            object-fit: contain !important; background: #fff !important;
          }
          .homepage-ad-banner .homepage-ad-caption {
            left: 0 !important; right: 0 !important; top: auto !important; bottom: 0 !important;
            padding: 18px 20px !important; background: linear-gradient(transparent, rgba(0,55,27,.96)) !important;
          }
          .homepage-ad-banner .homepage-ad-caption h2 {
            color: #ffe600 !important; font-size: 25px !important; font-weight: 900;
            text-shadow: 0 2px 5px rgba(0,0,0,.35);
          }
          .homepage-ad-banner .homepage-ad-caption p { color: #fff !important; font-weight: 650; }
        }
        .catalog-section { max-width: 1280px; margin-left: auto; margin-right: auto; }
        .store-container { background: #fff; color: #101810; }
        .store-header { width:min(1240px, calc(100% - 40px)); min-height:68px; margin:0 auto; display:flex; align-items:center; gap:28px; padding:7px 0; box-sizing:border-box; }
        .header-search { flex:1 1 480px; max-width:560px; margin:0 auto; height:44px; display:flex; align-items:center; gap:12px; padding:0 15px; border:1px solid #d5ddd7; border-radius:13px; background:#fff; box-shadow:0 2px 7px rgba(0,0,0,.08); color:#333; box-sizing:border-box; }
        .header-search input { width:100%; border:0; outline:0; background:transparent; font-size:15px; color:#17251b; }
        .header-actions { display:flex; align-items:center; gap:14px; flex:0 0 auto; }
        .icon-button { border:1px solid #e0e6e1; background:#fff; border-radius:12px; min-height:44px; }
        .cart-button { background:#07852b !important; color:#fff !important; border:0 !important; padding:0 18px !important; font-weight:800; }
        .store-benefits-top { width:min(1180px, calc(100% - 40px)); margin:5px auto 16px; padding:7px 18px; border-radius:16px; background:#e8f9e9; }
        .store-benefit-icon { width:48px; height:48px; border-radius:50%; border:1px solid #d6efd9; }
        .homepage-ad-banner { width:min(1180px,calc(100% - 40px)) !important; height:300px !important; min-height:300px !important; margin:0 auto 14px !important; border-radius:20px !important; }
        .homepage-ad-banner .homepage-ad-media { object-fit:cover !important; background:#006b35 !important; }
        .hero-section { width:min(1180px,calc(100% - 40px)); min-height:300px; margin:0 auto 16px; border-radius:20px; background:linear-gradient(110deg,#005b2b,#078b39); color:white; }
        .hero-content h2 { color:#ffe600; }
        .catalog-section { width:min(1180px,calc(100% - 40px)); margin:0 auto; }
        .section-heading .eyebrow { display:none; }
        .section-heading h2 { margin:0; color:#075c24; font-size:29px; font-weight:900; }
        .section-heading p { margin:1px 0 9px; color:#4b554e; }
        .category-list { display:grid; grid-template-columns:repeat(9,minmax(0,1fr)); gap:9px; margin:8px 0 18px; }
        .category-button { min-height:82px; padding:9px 5px; border:1px solid #e0e6e1; border-radius:15px; background:#fff; color:#111; box-shadow:0 3px 8px rgba(0,0,0,.10); font-weight:750; font-size:13px; }
        .category-button::before { display:block; font-size:27px; line-height:1.2; margin-bottom:4px; }
        .category-button:nth-child(1)::before,.category-button:nth-child(9)::before { content:'▦'; color:#07852d; }
        .category-button:nth-child(2)::before { content:'🧺'; }
        .category-button:nth-child(3)::before { content:'🍾'; }
        .category-button:nth-child(4)::before { content:'🧴'; }
        .category-button:nth-child(5)::before { content:'🧽'; }
        .category-button:nth-child(6)::before { content:'🧻'; }
        .category-button:nth-child(7)::before { content:'🍌'; }
        .category-button:nth-child(8)::before { content:'🥩'; }
        .category-button.active { background:linear-gradient(145deg,#078c2b,#00651e); color:#fff; border-color:#07852d; }
        @media(max-width:900px) { .category-list { grid-template-columns:repeat(5,minmax(0,1fr)); } }
        @media(max-width:680px) {
          .store-header { width:calc(100% - 24px); gap:8px; min-height:60px; }
          .header-search { order:3; flex-basis:100%; max-width:none; height:40px; margin:0 0 4px; }
          .store-header { flex-wrap:wrap; }
          .header-actions { margin-left:auto; gap:7px; }
          .store-benefits-top { width:calc(100% - 24px); margin:7px auto 12px; }
          .homepage-ad-banner { width:calc(100% - 24px) !important; height:210px !important; min-height:210px !important; }
          .catalog-section { width:calc(100% - 24px); }
          .section-heading h2 { font-size:23px; }
          .category-list { grid-template-columns:repeat(3,minmax(0,1fr)); gap:7px; }
          .category-button { min-height:70px; font-size:11px; }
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
        <strong>Mercado San Luis</strong>
        <p>Gracias por confiar en nosotros.</p>
      </footer>
    </main>
  );
}
