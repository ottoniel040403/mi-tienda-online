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

export default function Home() {
 const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState("Todos");
  const [menuOpen, setMenuOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportFaqs, setSupportFaqs] = useState<Array<{id:number;question:string;answer:string}>>([]);
  const [supportLoading, setSupportLoading] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  useEffect(() => {
    if (!supportOpen || supportFaqs.length) return;
    let active = true; setSupportLoading(true);
    fetch("/api/faqs", { credentials: "same-origin" }).then(async response => await response.json() as {success?:boolean;faqs?:Array<{id:number;question:string;answer:string}>}).then(data => { if (active && data.success) setSupportFaqs(data.faqs ?? []); }).catch(() => { if (active) setSupportFaqs([]); }).finally(() => { if (active) setSupportLoading(false); });
    return () => { active = false; };
  }, [supportOpen, supportFaqs.length]);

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

  async function requestWalletCreation() {
    setWalletRequestMessage("");
    const cleanPhone = walletPhone.replace(/\D/g, "");
    if (walletName.trim().length < 2 || cleanPhone.length < 7 || !/^\d{6}$/.test(walletPin)) {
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
      const data = await response.json() as { success?: boolean; message?: string; error?: string; whatsapp?: string; requestId?: number };
      if (!response.ok || !data.success) throw new Error(data.message || data.error || "No se pudo enviar la solicitud.");
      setWalletRequestMessage(data.message || "Solicitud enviada. La tienda debe aprobar tu cuenta.");
      if (data.whatsapp) {
        const digits = data.whatsapp.replace(/\D/g, "");
        const message = `Solicitud de creación de billetera #${data.requestId}\nNombre: ${walletName.trim()}\nTeléfono del cliente: ${walletPhone}\nEl cliente solicita aprobación manual de su billetera de recompensas.`;
        window.location.href = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
      }
    } catch (error) {
      setWalletRequestMessage(error instanceof Error ? error.message : "Error enviando la solicitud.");
    } finally {
      setWalletRequestLoading(false);
    }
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

        <div className="catalog-controls header-search-controls">
          <div className="search-box">
            <Search size={20} />
            <input type="search" placeholder="¿Qué producto estás buscando?" aria-label="Buscar productos" value={search} onChange={(event) => setSearch(event.target.value)} />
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
              <div style={{ margin: "4px 0 16px", padding: "15px", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px" }}>
                <h3 style={{ margin: "0 0 7px", color: "#166534" }}>¿No tienes cuenta? Créala aquí</h3>
                <p style={{ margin: "0 0 12px", color: "#475569", fontSize: "13px" }}>Completa tu nombre, teléfono y PIN. La tienda revisará y aprobará tu solicitud antes de activar la cuenta.</p>
                <label htmlFor="wallet-register-name" style={{ display: "block", fontWeight: 600, marginBottom: "6px" }}>Nombre completo</label>
                <input id="wallet-register-name" value={walletName} onChange={e => setWalletName(e.target.value)} placeholder="Tu nombre completo" autoComplete="name" style={{ width: "100%", padding: "12px", border: "1px solid #d1d5db", borderRadius: "9px", marginBottom: "10px", boxSizing: "border-box" }} />
                <button type="button" onClick={requestWalletCreation} disabled={walletRequestLoading} style={{ width: "100%", padding: "12px", background: "#fff", color: "#166534", border: "1px solid #16a34a", borderRadius: "9px", fontWeight: 700, cursor: "pointer", opacity: walletRequestLoading ? 0.7 : 1 }}>{walletRequestLoading ? "Enviando solicitud..." : "Crear cuenta / Solicitar aprobación"}</button>
                {walletRequestMessage && <p role="status" style={{ color: "#166534", background: "#fff", padding: "10px", borderRadius: "8px", fontSize: "13px", margin: "10px 0 0" }}>{walletRequestMessage}</p>}
              </div>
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
        .store-header { display:flex; align-items:center; gap:28px; }
        .header-search-controls { flex:1 1 480px; max-width:560px; margin:0 auto; }
        .header-search-controls .search-box { width:100%; }
        .homepage-ad-fallback { width:min(1280px,calc(100% - 40px)); height:auto; min-height:0; margin:22px auto 28px; border-radius:20px; overflow:hidden; background:#006b35; }
        .homepage-ad-fallback img { display:block; width:100%; height:auto; aspect-ratio:1165/303; object-fit:cover; }
        @media(max-width:760px) {
          .store-header { flex-wrap:wrap; gap:8px; }
          .header-search-controls { order:3; flex:1 0 100%; max-width:none; margin:8px 0 0; }
          .homepage-ad-fallback { width:calc(100% - 28px); margin:14px auto 22px; }
        }
        .catalog-section { max-width: 1280px; margin-left: auto; margin-right: auto; }
        .category-list { display:grid !important; grid-template-columns:repeat(9,minmax(0,1fr)); gap:10px !important; margin-top:14px; }
        .category-button { min-height:92px !important; padding:10px 6px !important; border:1px solid #e1e8e2 !important; border-radius:16px !important; background:#fff !important; color:#111 !important; box-shadow:0 3px 8px rgba(0,0,0,.09) !important; display:flex !important; flex-direction:column; align-items:center; justify-content:center; gap:7px; font-size:12px !important; font-weight:750 !important; white-space:normal !important; text-align:center; }
        .category-button::before { display:block; font-size:27px; line-height:1; }
        .category-button:nth-child(1)::before { content:"▦"; color:#087638; font-size:32px; }
        .category-button:nth-child(2)::before { content:"🧺"; }
        .category-button:nth-child(3)::before { content:"🍾"; }
        .category-button:nth-child(4)::before { content:"🧴"; }
        .category-button:nth-child(5)::before { content:"🧽"; }
        .category-button:nth-child(6)::before { content:"🧻"; }
        .category-button:nth-child(7)::before { content:"🍌"; }
        .category-button:nth-child(8)::before { content:"🥩"; }
        .category-button:nth-child(9)::before { content:"▦"; color:#087638; font-size:32px; }
        .category-button.active { background:#087638 !important; color:#fff !important; border-color:#087638 !important; }
        .category-button.active::before { color:#fff !important; }
        .homepage-ad-fallback { width:min(1280px,calc(100% - 40px)); height:auto; min-height:0; margin:22px auto 28px; border-radius:20px; overflow:hidden; background:#006b35; }
        .homepage-ad-fallback img { display:block; width:100%; height:auto; aspect-ratio:1165/303; object-fit:cover; }
        @media(max-width:900px) { .category-list { grid-template-columns:repeat(5,minmax(0,1fr)); } }
        @media(max-width:600px) { .category-list { grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px !important; } .category-button { min-height:82px !important; font-size:11px !important; } }
        .store-container { background: #f7faf7; }

      `}</style>
      <section className="homepage-ad-banner homepage-ad-fallback" aria-label="Ofertas especiales para tu hogar">
        <img
          src="/mercado-san-luis-banner-aprobado.webp"
          alt="Ofertas especiales para tu hogar: arroz, leche, aceite, café, frutas y productos de uso diario"
          loading="eager"
          fetchPriority="high"
        />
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



      <div style={{ position: "fixed", right: 20, bottom: 20, zIndex: 10000 }}>
        {supportOpen && <section aria-label="Centro de soporte" style={{ width: "min(360px, calc(100vw - 32px))", maxHeight: "min(70vh, 560px)", overflowY: "auto", marginBottom: 12, background: "#fff", border: "1px solid #dce8df", borderRadius: 16, boxShadow: "0 12px 38px rgba(0,0,0,.2)", padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12 }}><strong style={{ color: "#126b37", fontSize: 17 }}>¿Cómo podemos ayudarte?</strong><button type="button" onClick={() => setSupportOpen(false)} aria-label="Cerrar soporte" style={{ border: 0, background: "transparent", color: "#166534", fontSize: 22 }}>×</button></div>
          <p style={{ color: "#64748b", fontSize: 13, margin: "0 0 12px" }}>Preguntas frecuentes</p>
          {supportLoading ? <p>Cargando preguntas...</p> : supportFaqs.length === 0 ? <p style={{ color: "#64748b", fontSize: 13 }}>No hay preguntas disponibles en este momento.</p> : supportFaqs.map(faq => <div key={faq.id} style={{ borderTop: "1px solid #e5e7eb", padding: "10px 0" }}><button type="button" onClick={() => setExpandedFaq(expandedFaq === faq.id ? null : faq.id)} aria-expanded={expandedFaq === faq.id} style={{ width: "100%", textAlign: "left", border: 0, background: "transparent", color: "#14532d", fontWeight: 700, padding: 0, cursor: "pointer" }}>{faq.question}</button>{expandedFaq === faq.id && <p style={{ color: "#374151", fontSize: 13, lineHeight: 1.55, margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{faq.answer}</p>}</div>)}
        </section>}
        <button type="button" onClick={() => setSupportOpen(value => !value)} style={{ border: 0, borderRadius: 999, background: "#087638", color: "#fff", padding: "13px 18px", fontWeight: 800, boxShadow: "0 5px 18px rgba(0,0,0,.2)", cursor: "pointer" }}>{supportOpen ? "Cerrar soporte" : "¿Necesitas ayuda?"}</button>
      </div>

      <footer className="store-footer">
        <strong>Mercado San Luis</strong>
        <p>Gracias por confiar en nosotros.</p>
      </footer>
    </main>
  );
}
