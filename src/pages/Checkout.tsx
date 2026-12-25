import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  MapPin,
  User,
  CalendarDays,
  ShoppingBag
} from "lucide-react";

export interface CheckoutItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

export interface CustomerReservation {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  municipality: string;
  references: string;
  instructions: string;
  contactPreference: string;
  deliveryDate: string;
  paymentMethod: "Efectivo al recibir" | "Saldo de recompensas";
  walletPin?: string;
  items: CheckoutItem[];
  subtotal: number;
}

interface CheckoutProps {
  items: CheckoutItem[];
  subtotal: number;
  onBack: () => void;
  onReserve: (reservation: CustomerReservation) => void;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function calculateDeliveryDate(): string {
  const now = new Date();
  const delivery = new Date(now);

  if (now.getHours() >= 16) {
    delivery.setDate(delivery.getDate() + 1);
  }

  if (delivery.getDay() === 0) {
    delivery.setDate(delivery.getDate() + 1);
  }

  return formatLocalDate(delivery);
}

function formatDeliveryDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);

  const localDate = new Date(year, month - 1, day, 12);

  return localDate.toLocaleDateString("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

export default function Checkout({
  items,
  subtotal,
  onBack,
  onReserve
}: CheckoutProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [references, setReferences] = useState("");
  const [instructions, setInstructions] = useState("");
  const [contactPreference, setContactPreference] =
    useState("WhatsApp");

  const [formError, setFormError] = useState("");
  const [currentStep, setCurrentStep] = useState(1);
  const [walletPin, setWalletPin] = useState("");
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cash_on_delivery" | "rewards_wallet">("cash_on_delivery");
  const [walletMessage, setWalletMessage] = useState("");
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletTransactions, setWalletTransactions] = useState<
    Array<{
      transaction_type: string;
      amount_cents: number;
      description: string;
      created_at: string;
    }>
  >([]);

  async function consultWallet() {
    setWalletMessage("");
    setWalletBalance(null);
    setWalletTransactions([]);

    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 7) {
      setWalletMessage("Escribe primero un número de teléfono válido.");
      return;
    }
    if (!/^\d{6}$/.test(walletPin)) {
      setWalletMessage("Introduce tu PIN de 6 dígitos.");
      return;
    }

    setWalletLoading(true);
    try {
      const response = await fetch("/api/customer/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, pin: walletPin })
      });
      const data = await response.json() as {
        success?: boolean;
        message?: string;
        error?: string;
        wallet?: { balanceCents?: number };
        transactions?: Array<{
          transaction_type: string;
          amount_cents: number;
          description: string;
          created_at: string;
        }>;
      };

      if (!response.ok || !data.success) {
        throw new Error(data.message || data.error || "No se pudo consultar la billetera.");
      }

      setWalletBalance(Number(data.wallet?.balanceCents ?? 0));
      setWalletTransactions(Array.isArray(data.transactions) ? data.transactions : []);
      setWalletMessage("Billetera consultada correctamente.");
    } catch (error) {
      setWalletMessage(
        error instanceof Error ? error.message : "Error consultando la billetera."
      );
    } finally {
      setWalletLoading(false);
    }
  }

  async function createWalletPin() {
    setWalletMessage("");
    const phoneDigits = phone.replace(/\D/g, "");

    if (phoneDigits.length < 7) {
      setWalletMessage("Escribe primero un número de teléfono válido.");
      return;
    }
    if (!/^\d{6}$/.test(walletPin)) {
      setWalletMessage("El PIN debe tener exactamente 6 dígitos.");
      return;
    }

    setWalletLoading(true);
    try {
      const response = await fetch("/api/customer/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          customerName: `${firstName.trim()} ${lastName.trim()}`.trim() || "Cliente",
          pin: walletPin
        })
      });
      const data = await response.json() as {
        success?: boolean;
        message?: string;
        error?: string;
        whatsapp?: string;
        requestId?: number;
      };

      if (!response.ok || !data.success) {
        throw new Error(data.message || data.error || "No se pudo enviar la solicitud.");
      }

      setWalletMessage(data.message || "Solicitud enviada. Espera la aprobación de la tienda.");
      if (data.whatsapp) {
        const adminPhone = data.whatsapp.replace(/\D/g, "");
        const message = `Solicitud de creación de billetera #${data.requestId}\nCliente: ${firstName.trim()} ${lastName.trim()}\nTeléfono: ${phone}\nSolicito aprobación manual de mi billetera de recompensas.`;
        window.location.href = `https://wa.me/${adminPhone}?text=${encodeURIComponent(message)}`;
      } else {
        setWalletMessage((data.message || "Solicitud enviada.") + " Configura el WhatsApp de la tienda en Administración > Configuración.");
      }
    } catch (error) {
      setWalletMessage(
        error instanceof Error ? error.message : "Error creando el PIN."
      );
    } finally {
      setWalletLoading(false);
    }
  }

  const deliveryDate = calculateDeliveryDate();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (items.length === 0) {
      setFormError("Tu carrito está vacío.");
      return;
    }

    if (paymentMethod === "rewards_wallet") {
      if (walletBalance === null) {
        setFormError("Primero consulta tu billetera con tu teléfono y PIN.");
        return;
      }
      if (walletBalance < Math.round(subtotal * 100)) {
        setFormError("Tu saldo no cubre ni siquiera el subtotal. Selecciona efectivo al recibir.");
        return;
      }
      if (!/^\d{6}$/.test(walletPin)) {
        setFormError("Introduce tu PIN de 6 dígitos para confirmar el pago.");
        return;
      }
    }

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !municipality.trim()
    ) {
      setFormError("Completa todos los campos obligatorios.");
      return;
    }

    const phoneDigits = phone.replace(/\D/g, "");

    if (phoneDigits.length < 7) {
      setFormError("Introduce un número de teléfono válido.");
      return;
    }

    const reservation: CustomerReservation = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      municipality: municipality.trim(),
      references: references.trim(),
      instructions: instructions.trim(),
      contactPreference,
      deliveryDate,
      paymentMethod: paymentMethod === "rewards_wallet" ? "Saldo de recompensas" : "Efectivo al recibir",
      walletPin: paymentMethod === "rewards_wallet" ? walletPin : undefined,
      items: [...items],
      subtotal
    };

    onReserve(reservation);
  }

  const inputStyle = {
    width: "100%",
    padding: "13px 14px",
    border: "1px solid #dce4dd",
    borderRadius: "10px",
    fontSize: "15px",
    background: "#fff",
    color: "#26352b",
    outline: "none",
    boxSizing: "border-box" as const
  };

  const labelStyle = {
    display: "block",
    marginBottom: "7px",
    fontWeight: 600,
    fontSize: "14px",
    color: "#35463a"
  };

  return (
    <section
      id="checkout"
      style={{
        maxWidth: "850px",
        margin: "35px auto",
        padding: "20px",
        color: "#26352b"
      }}
    >
      <button
        type="button"
        onClick={onBack}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          border: 0,
          background: "transparent",
          color: "#16834d",
          fontWeight: 600,
          cursor: "pointer",
          marginBottom: "22px"
        }}
      >
        <ArrowLeft size={19} />
        Volver al carrito
      </button>

      <div style={{ marginBottom: "25px" }}>
        <span
          style={{
            color: "#16834d",
            fontSize: "12px",
            fontWeight: 700,
            letterSpacing: "1.5px"
          }}
        >
          FINALIZAR RESERVA
        </span>

        <h2 style={{ fontSize: "28px", margin: "8px 0" }}>
          Datos de entrega
        </h2>

        <p style={{ color: "#69766d", margin: 0 }}>
          Completa tus datos para que podamos llevar tu pedido.
          No necesitas crear una cuenta.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        {formError && (
          <div
            role="alert"
            style={{
              padding: "13px 15px",
              marginBottom: "18px",
              borderRadius: "10px",
              border: "1px solid #e4aeae",
              background: "#fff7f7",
              color: "#a33b3b",
              fontSize: "14px"
            }}
          >
            {formError}
          </div>
        )}

        <div style={{ marginBottom: "22px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", marginBottom: "10px" }}>
            {["Compra", "Tus datos", "Dirección", "Pago"].map((label, index) => {
              const number = index + 1;
              const active = currentStep === number;
              const complete = currentStep > number;
              return (
                <div key={label} style={{ flex: 1, textAlign: "center", minWidth: 0 }}>
                  <div style={{ width: "30px", height: "30px", margin: "0 auto 6px", borderRadius: "50%", display: "grid", placeItems: "center", background: active || complete ? "#16834d" : "#edf1ed", color: active || complete ? "#fff" : "#69766d", fontWeight: 700, fontSize: "13px" }}>
                    {complete ? "✓" : number}
                  </div>
                  <span style={{ fontSize: "12px", fontWeight: active ? 700 : 500, color: active ? "#16834d" : "#69766d", whiteSpace: "nowrap" }}>{label}</span>
                </div>
              );
            })}
          </div>
          <div style={{ height: "5px", background: "#edf1ed", borderRadius: "99px", overflow: "hidden" }}>
            <div style={{ width: `${currentStep * 25}%`, height: "100%", background: "#16834d", borderRadius: "99px", transition: "width .2s ease" }} />
          </div>
        </div>

        {currentStep === 1 && (
          <>
        <div
          style={{
            background: "#fff",
            border: "1px solid #e5ebe6",
            borderRadius: "14px",
            padding: "20px",
            marginBottom: "20px"
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            <ShoppingBag
              size={19}
              style={{ verticalAlign: "middle" }}
            />{" "}
            Resumen de tu pedido
          </h3>

          {items.map((item) => (
            <div
              key={item.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "12px",
                padding: "9px 0",
                borderBottom: "1px solid #edf0ed"
              }}
            >
              <span>
                {item.name} × {item.quantity}
              </span>

              <strong>
                ${(item.price * item.quantity).toFixed(2)}
              </strong>
            </div>
          ))}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: "18px",
              fontSize: "19px"
            }}
          >
            <strong>Subtotal</strong>
            <strong>${subtotal.toFixed(2)}</strong>
          </div>

          <p style={{ color: "#69766d", fontSize: "13px" }}>
            El costo de entrega, si corresponde, se confirmará
            antes de finalizar el pedido. Para pagar con recompensas,
            el saldo debe cubrir también ese costo. El servidor verificará
            el total definitivo antes de descontar cualquier saldo.
          </p>

        </div>

            <div style={{ marginTop: "18px", padding: "14px", background: "#f7fbf8", borderRadius: "10px", color: "#526257", fontSize: "13px" }}>
              Revisa los productos y las cantidades antes de continuar.
            </div>
          </>
        )}

        {currentStep === 2 && (
          <>
        <div
          style={{
            background: "#fff",
            border: "1px solid #e5ebe6",
            borderRadius: "14px",
            padding: "20px",
            marginBottom: "20px"
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            <User size={19} style={{ verticalAlign: "middle" }} />{" "}
            Información personal
          </h3>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "16px"
            }}
          >
            <div>
              <label style={labelStyle}>Nombre *</label>
              <input
                style={inputStyle}
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                placeholder="Tu nombre"
                required
                maxLength={100}
                autoComplete="given-name"
              />
            </div>

            <div>
              <label style={labelStyle}>Apellidos *</label>
              <input
                style={inputStyle}
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                placeholder="Tus apellidos"
                required
                maxLength={100}
                autoComplete="family-name"
              />
            </div>

            <div>
              <label style={labelStyle}>Teléfono *</label>
              <input
                style={inputStyle}
                type="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setWalletBalance(null);
                  setWalletTransactions([]);
                  setWalletMessage("Vuelve a consultar la billetera para verificar este teléfono.");
                }}
                placeholder="Número de contacto"
                required
                maxLength={30}
                autoComplete="tel"
              />
            </div>

            <div>
              <label style={labelStyle}>Preferencia de contacto</label>
              <select
                style={inputStyle}
                value={contactPreference}
                onChange={(event) =>
                  setContactPreference(event.target.value)
                }
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Llamada telefónica">
                  Llamada telefónica
                </option>
                <option value="Cualquiera">Cualquiera</option>
              </select>
            </div>
          </div>
        </div>

          </>
        )}

        {currentStep === 3 && (
          <>
        <div
          style={{
            background: "#fff",
            border: "1px solid #e5ebe6",
            borderRadius: "14px",
            padding: "20px",
            marginBottom: "20px"
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            <MapPin size={19} style={{ verticalAlign: "middle" }} />{" "}
            Dirección de entrega
          </h3>

          <div style={{ display: "grid", gap: "16px" }}>
            <div>
              <label style={labelStyle}>Dirección completa *</label>
              <input
                style={inputStyle}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Calle, número, edificio o casa"
                required
                maxLength={500}
                autoComplete="street-address"
              />
            </div>

            <div>
              <label style={labelStyle}>
                Municipio o localidad *
              </label>
              <input
                style={inputStyle}
                value={municipality}
                onChange={(event) =>
                  setMunicipality(event.target.value)
                }
                placeholder="Indica tu municipio"
                required
                maxLength={150}
              />
            </div>

            <div>
              <label style={labelStyle}>Puntos de referencia</label>
              <textarea
                style={{
                  ...inputStyle,
                  minHeight: "75px",
                  resize: "vertical"
                }}
                value={references}
                onChange={(event) => setReferences(event.target.value)}
                placeholder="Ejemplo: casa frente al parque..."
                maxLength={1000}
              />
            </div>

            <div>
              <label style={labelStyle}>
                Instrucciones para el repartidor
              </label>
              <textarea
                style={{
                  ...inputStyle,
                  minHeight: "75px",
                  resize: "vertical"
                }}
                value={instructions}
                onChange={(event) =>
                  setInstructions(event.target.value)
                }
                placeholder="Indicaciones adicionales..."
                maxLength={1000}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            background: "#f2f8f3",
            border: "1px solid #dcebdd",
            borderRadius: "14px",
            padding: "20px",
            marginBottom: "20px"
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            <CalendarDays
              size={19}
              style={{ verticalAlign: "middle" }}
            />{" "}
            Información de entrega
          </h3>

          <p style={{ marginBottom: "8px" }}>
            Fecha estimada:
          </p>

          <strong
            style={{
              fontSize: "18px",
              color: "#16834d",
              textTransform: "capitalize"
            }}
          >
            {formatDeliveryDate(deliveryDate)}
          </strong>

          <p style={{ color: "#69766d", fontSize: "13px" }}>
            Los pedidos realizados antes de las 4:00 p. m.
            tienen entrega estimada para el mismo día.
            Después de esa hora, para el día siguiente.
            Los domingos se trasladan al lunes.
          </p>

          <p style={{ color: "#69766d", fontSize: "13px" }}>
            La fecha es provisional y podrá ser confirmada o
            modificada por la tienda.
          </p>
        </div>

          </>
        )}

        {currentStep === 4 && (
          <>
        <div
          style={{
            background: "#f7fbf8",
            border: "1px solid #dcebdd",
            borderRadius: "14px",
            padding: "20px",
            marginBottom: "20px"
          }}
        >
          <h3 style={{ marginTop: 0, color: "#26352b" }}>
            Billetera de recompensas
          </h3>
          <p style={{ color: "#69766d", fontSize: "13px", marginTop: 0 }}>
            Consulta tus recompensas acumuladas. La tienda acredita el 2 % de las compras cuando el pedido se marca como entregado.
          </p>

          <label style={labelStyle}>PIN de 6 dígitos</label>
          <input
            style={inputStyle}
            type="password"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            value={walletPin}
            onChange={(event) => setWalletPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="••••••"
            autoComplete="off"
          />

          <button
            type="button"
            onClick={consultWallet}
            disabled={walletLoading}
            style={{
              width: "100%",
              padding: "12px",
              marginTop: "10px",
              border: 0,
              borderRadius: "10px",
              background: "#16834d",
              color: "#fff",
              fontWeight: 700,
              cursor: walletLoading ? "wait" : "pointer"
            }}
          >
            {walletLoading ? "Consultando..." : "Consultar mi saldo"}
          </button>

          {walletBalance !== null && (
            <div
              style={{
                marginTop: "14px",
                padding: "15px",
                borderRadius: "10px",
                background: "#fff",
                border: "1px solid #dcebdd"
              }}
            >
              <span style={{ color: "#69766d", fontSize: "13px" }}>
                Saldo disponible
              </span>
              <div style={{ fontSize: "28px", fontWeight: 800, color: "#16834d" }}>
                ${(walletBalance / 100).toFixed(2)}
              </div>
              {walletTransactions.length > 0 && (
                <div style={{ marginTop: "12px" }}>
                  <strong style={{ fontSize: "13px" }}>Movimientos recientes</strong>
                  {walletTransactions.slice(0, 5).map((transaction, index) => (
                    <div
                      key={`${transaction.created_at}-${index}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "10px",
                        padding: "8px 0",
                        borderBottom: "1px solid #edf0ed",
                        fontSize: "13px"
                      }}
                    >
                      <span>{transaction.description || transaction.transaction_type}</span>
                      <strong>${(transaction.amount_cents / 100).toFixed(2)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <details style={{ marginTop: "16px" }}>
            <summary style={{ cursor: "pointer", color: "#16834d", fontWeight: 600 }}>
              ¿Todavía no tienes PIN? Crear mi PIN
            </summary>
            <p style={{ color: "#69766d", fontSize: "13px" }}>
              Envía una solicitud al administrador. La billetera se activará cuando la tienda la apruebe.
            </p>
            <button
              type="button"
              onClick={createWalletPin}
              disabled={walletLoading}
              style={{
                width: "100%",
                padding: "12px",
                marginTop: "10px",
                border: "1px solid #16834d",
                borderRadius: "10px",
                background: "#fff",
                color: "#16834d",
                fontWeight: 700,
                cursor: walletLoading ? "wait" : "pointer"
              }}
            >
              {walletLoading ? "Enviando..." : "Solicitar creación de billetera"}
            </button>
          </details>

          {walletMessage && (
            <p role="status" style={{ marginBottom: 0, fontSize: "13px", color: "#35463a" }}>
              {walletMessage}
            </p>
          )}

          <p style={{ color: "#69766d", fontSize: "12px", marginBottom: 0 }}>
            Para pagar con recompensas, tu saldo debe cubrir el pedido completo. No se puede combinar saldo y efectivo.
          </p>
        </div>

          <div style={{ background: "#fff", border: "1px solid #e5ebe6", borderRadius: "14px", padding: "20px", marginBottom: "20px" }}>
            <h3 style={{ marginTop: 0 }}>Método de pago</h3>
            <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", padding: "13px", border: "1px solid #dce4dd", borderRadius: "10px", marginBottom: "9px", cursor: "pointer" }}>
              <input type="radio" name="paymentMethod" checked={paymentMethod === "cash_on_delivery"} onChange={() => setPaymentMethod("cash_on_delivery")} />
              <span><strong>Efectivo al recibir</strong><br /><small style={{ color: "#69766d" }}>Pagarás el total cuando recibas el pedido.</small></span>
            </label>
            <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", padding: "13px", border: "1px solid #dce4dd", borderRadius: "10px", cursor: "pointer", opacity: walletBalance !== null && walletBalance >= Math.round(subtotal * 100) ? 1 : 0.7 }}>
              <input type="radio" name="paymentMethod" checked={paymentMethod === "rewards_wallet"} onChange={() => setPaymentMethod("rewards_wallet")} />
              <span><strong>Pagar el pedido completo con recompensas</strong><br /><small style={{ color: "#69766d" }}>El saldo debe cubrir el subtotal y el envío final.</small></span>
            </label>
            {paymentMethod === "rewards_wallet" && (
              <div style={{ marginTop: "12px", padding: "13px", background: "#f7fbf8", borderRadius: "10px" }}>
                <strong>Confirmar con tu PIN</strong>
                <input style={{ ...inputStyle, marginTop: "8px" }} type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={walletPin} onChange={(event) => setWalletPin(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="PIN de 6 dígitos" autoComplete="off" />
                {walletBalance === null ? <p style={{ color: "#a33b3b", fontSize: "12px" }}>Consulta primero tu saldo con tu teléfono y PIN.</p> : walletBalance < Math.round(subtotal * 100) ? <p style={{ color: "#a33b3b", fontSize: "12px" }}>Tu saldo no cubre el subtotal. Elige efectivo al recibir.</p> : <p style={{ color: "#16834d", fontSize: "12px" }}>Tu saldo cubre el subtotal. El envío se añadirá al total y el servidor verificará el saldo antes de cobrar.</p>}
              </div>
            )}
          </div>
          </>
        )}

        <div style={{ display: "flex", gap: "12px", marginTop: "18px" }}>
          {currentStep > 1 && (
            <button type="button" onClick={() => { setFormError(""); setCurrentStep(currentStep - 1); }} style={{ flex: 1, padding: "15px", border: "1px solid #cfdacf", borderRadius: "11px", background: "#fff", color: "#35463a", fontWeight: 700, cursor: "pointer" }}>
              Atrás
            </button>
          )}
          {currentStep < 4 ? (
            <button type="button" onClick={() => {
              setFormError("");
              if (currentStep === 2 && (!firstName.trim() || !lastName.trim() || !phone.trim() || phone.replace(/\D/g, "").length < 7)) {
                setFormError("Completa tu nombre, apellidos y un teléfono válido para continuar."); return;
              }
              if (currentStep === 3 && (!address.trim() || !municipality.trim())) {
                setFormError("Completa la dirección y el municipio para continuar."); return;
              }
              setCurrentStep(currentStep + 1);
            }} style={{ flex: 2, padding: "15px", border: 0, borderRadius: "11px", background: "#16834d", color: "#fff", fontWeight: 700, cursor: "pointer" }}>
              Continuar
            </button>
          ) : (
            <button type="submit" disabled={items.length === 0} style={{ flex: 2, padding: "16px", border: 0, borderRadius: "11px", background: items.length > 0 ? "#16834d" : "#9ba99f", color: "#fff", fontSize: "16px", fontWeight: 700, cursor: items.length > 0 ? "pointer" : "not-allowed" }}>
              Confirmar y registrar mi pedido
            </button>
          )}
        </div>

        <p style={{ textAlign: "center", color: "#7b867e", fontSize: "12px", marginTop: "14px" }}>
          Tus datos se utilizarán para gestionar la entrega de tu pedido.
        </p>
      </form>
    </section>
  );
}
