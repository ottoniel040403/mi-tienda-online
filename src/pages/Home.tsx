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
  } | null>(null);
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
  };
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

      setWalletData(data.wallet);
      setWalletTransactions(data.transactions || []);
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
                  href="#recompensas"
                  onClick={() => setMenuOpen(false)}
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
                  Mis recompensas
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

     <section
        id="recompensas"
        style={{
          margin: "40px 0",
          padding: "28px 22px",
          background: "#f0fdf4",
          border: "1px solid #bbf7d0",
          borderRadius: "18px"
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "22px" }}>
          <span style={{ fontSize: "32px" }}>🎁</span>

          <h2 style={{ color: "#166534", margin: "8px 0" }}>
            Mi billetera de recompensas
          </h2>

          <p style={{ color: "#4b5563", margin: 0 }}>
            Consulta los créditos que has acumulado con tus compras.
          </p>
        </div>

        <div style={{ maxWidth: "420px", margin: "0 auto" }}>
          <label
            htmlFor="wallet-phone"
            style={{ display: "block", fontWeight: 600, marginBottom: "6px" }}
          >
            Número de teléfono
          </label>

          <input
            id="wallet-phone"
            type="tel"
            value={walletPhone}
            onChange={(event) => setWalletPhone(event.target.value)}
            placeholder="Introduce tu teléfono"
            style={{
              width: "100%",
              padding: "13px",
              border: "1px solid #d1d5db",
              borderRadius: "9px",
              marginBottom: "15px",
              boxSizing: "border-box"
            }}
          />

          <label
            htmlFor="wallet-pin"
            style={{ display: "block", fontWeight: 600, marginBottom: "6px" }}
          >
            PIN de 6 dígitos
          </label>

          <input
            id="wallet-pin"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            value={walletPin}
            onChange={(event) => setWalletPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="••••••"
            autoComplete="off"
            style={{
              width: "100%",
              padding: "13px",
              border: "1px solid #d1d5db",
              borderRadius: "9px",
              marginBottom: "16px",
              boxSizing: "border-box"
            }}
          />

          <div style={{ margin: "4px 0 16px", padding: "15px", background: "#ffffff", border: "1px solid #bbf7d0", borderRadius: "10px" }}>
            <h3 style={{ margin: "0 0 8px", color: "#166534" }}>¿No tienes billetera? Solicita una</h3>
            <p style={{ margin: "0 0 12px", color: "#4b5563", fontSize: "13px" }}>La solicitud llegará al WhatsApp de la tienda. El administrador debe aprobarla antes de activar tu cuenta.</p>
            <label htmlFor="wallet-register-name" style={{ display: "block", fontWeight: 600, marginBottom: "6px" }}>Nombre completo</label>
            <input id="wallet-register-name" value={walletName} onChange={e => setWalletName(e.target.value)} placeholder="Tu nombre" style={{ width: "100%", padding: "12px", border: "1px solid #d1d5db", borderRadius: "9px", marginBottom: "10px", boxSizing: "border-box" }} />
            <button type="button" onClick={requestWalletCreation} disabled={walletRequestLoading} style={{ width: "100%", padding: "12px", background: "#ffffff", color: "#166534", border: "1px solid #16a34a", borderRadius: "9px", fontWeight: 700, cursor: "pointer" }}>{walletRequestLoading ? "Enviando solicitud..." : "Solicitar creación de billetera"}</button>
            {walletRequestMessage && <p role="status" style={{ color: "#166534", fontSize: "13px", marginBottom: 0 }}>{walletRequestMessage}</p>}
          </div>

          <button
            type="button"
            onClick={checkCustomerWallet}
            disabled={walletLoading || !walletPhone.trim() || !/^\d{6}$/.test(walletPin)}
            style={{
              width: "100%",
              padding: "14px",
              background: "#16a34a",
              color: "#ffffff",
              border: "none",
              borderRadius: "9px",
              fontWeight: 700,
              cursor: "pointer",
              opacity: walletLoading ? 0.7 : 1
            }}
          >
            {walletLoading ? "Consultando..." : "Consultar mis recompensas"}
          </button>

          {walletError && (
            <p style={{ color: "#dc2626", marginTop: "14px" }}>
              {walletError}
            </p>
          )}

          {walletData && (
            <div
              style={{
                marginTop: "22px",
                padding: "20px",
                background: "#ffffff",
                borderRadius: "12px",
                border: "1px solid #bbf7d0"
              }}
            >
              <p style={{ margin: "0 0 8px", color: "#4b5563" }}>
                Hola, {walletData.customerName}
              </p>

              <p style={{ margin: 0, color: "#166534" }}>
                Tu saldo disponible:
              </p>

              <h2 style={{ margin: "6px 0 18px", color: "#166534" }}>
                {(walletData.balanceCents / 100).toFixed(2)} CUP
              </h2>

              <h3 style={{ marginBottom: "10px" }}>
                Movimientos recientes
              </h3>

              {walletTransactions.length === 0 ? (
                <p style={{ color: "#6b7280" }}>
                  Todavía no tienes movimientos de recompensas.
                </p>
              ) : (
                walletTransactions.map((transaction, index) => (
                  <div
                    key={`${transaction.created_at}-${index}`}
                    style={{
                      padding: "10px 0",
                      borderTop: "1px solid #e5e7eb"
                    }}
                  >
                    <strong>
                      {transaction.transaction_type === "earned"
                        ? "Crédito ganado"
                        : transaction.transaction_type === "spent"
                          ? "Pago con recompensas"
                          : "Movimiento"}
                    </strong>

                    <p style={{ margin: "4px 0", color: "#166534" }}>
                      {(transaction.amount_cents / 100).toFixed(2)} CUP
                    </p>

                    <small style={{ color: "#6b7280" }}>
                      {transaction.description} · {transaction.created_at}
                    </small>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </section>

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
