import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  MapPin,
  Phone,
  User,
  CalendarDays,
  Banknote,
  MessageCircle,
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
  paymentMethod: "Efectivo al recibir";
  items: CheckoutItem[];
  subtotal: number;
}

interface CheckoutProps {
  items: CheckoutItem[];
  subtotal: number;
  onBack: () => void;
  onReserve: (reservation: CustomerReservation) => void;
}

function calculateDeliveryDate() {
  const now = new Date();
  const delivery = new Date(now);

  if (
    now.getHours() >= 16
  ) {
    delivery.setDate(delivery.getDate() + 1);
  }

  // Evitar programar entregas en domingo.
  if (delivery.getDay() === 0) {
    delivery.setDate(delivery.getDate() + 1);
  }

  return delivery.toISOString().split("T")[0];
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
  const [contactPreference, setContactPreference] = useState("WhatsApp");

  const deliveryDate = calculateDeliveryDate();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (items.length === 0) {
      return;
    }

    onReserve({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      municipality: municipality.trim(),
      references: references.trim(),
      instructions: instructions.trim(),
      contactPreference,
      deliveryDate,
      paymentMethod: "Efectivo al recibir",
      items,
      subtotal
    });
  }

  const inputStyle = {
    width: "100%",
    padding: "13px 14px",
    border: "1px solid #dce4dd",
    borderRadius: "10px",
    fontSize: "15px",
    background: "#fff",
    color: "#26352b",
    outline: "none"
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
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Tu nombre"
                required
                autoComplete="given-name"
              />
            </div>

            <div>
              <label style={labelStyle}>Apellidos *</label>
              <input
                style={inputStyle}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Tus apellidos"
                required
                autoComplete="family-name"
              />
            </div>

            <div>
              <label style={labelStyle}>Teléfono *</label>
              <input
                style={inputStyle}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Número de contacto"
                required
                autoComplete="tel"
              />
            </div>

            <div>
              <label style={labelStyle}>Preferencia de contacto</label>
              <select
                style={inputStyle}
                value={contactPreference}
                onChange={(e) => setContactPreference(e.target.value)}
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Llamada telefónica">Llamada telefónica</option>
                <option value="Cualquiera">Cualquiera</option>
              </select>
            </div>
          </div>
        </div>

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
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Calle, número, edificio o casa"
                required
                autoComplete="street-address"
              />
            </div>

            <div>
              <label style={labelStyle}>Municipio o localidad *</label>
              <input
                style={inputStyle}
                value={municipality}
                onChange={(e) => setMunicipality(e.target.value)}
                placeholder="Indica tu municipio"
                required
              />
            </div>

            <div>
              <label style={labelStyle}>Puntos de referencia</label>
              <textarea
                style={{ ...inputStyle, minHeight: "75px", resize: "vertical" }}
                value={references}
                onChange={(e) => setReferences(e.target.value)}
                placeholder="Ejemplo: casa frente al parque..."
              />
            </div>

            <div>
              <label style={labelStyle}>
                Instrucciones para el repartidor
              </label>
              <textarea
                style={{ ...inputStyle, minHeight: "75px", resize: "vertical" }}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Indicaciones adicionales..."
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
            <CalendarDays size={19} style={{ verticalAlign: "middle" }} />{" "}
            Información de entrega
          </h3>

          <p style={{ marginBottom: "8px" }}>
            Fecha estimada:
          </p>

          <strong style={{ fontSize: "18px", color: "#16834d" }}>
            {new Date(deliveryDate + "T12:00:00").toLocaleDateString(
              "es",
              {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
              }
            )}
          </strong>

          <p style={{ color: "#69766d", fontSize: "13px" }}>
            La fecha es provisional y podrá ser confirmada o modificada
            por la tienda.
          </p>
        </div>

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
            <ShoppingBag size={19} style={{ verticalAlign: "middle" }} />{" "}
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
            El costo de entrega, si corresponde, se confirmará antes
            de finalizar el pedido.
          </p>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "13px",
              background: "#f7f9f6",
              borderRadius: "10px"
            }}
          >
            <Banknote size={23} color="#16834d" />
            <div>
              <strong>Pago en efectivo al recibir</strong>
              <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#69766d" }}>
                No se realizan pagos en línea.
              </p>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={items.length === 0}
          style={{
            width: "100%",
            padding: "16px",
            border: 0,
            borderRadius: "11px",
            background: items.length > 0 ? "#16834d" : "#9ba99f",
            color: "#fff",
            fontSize: "16px",
            fontWeight: 700,
            cursor: items.length > 0 ? "pointer" : "not-allowed"
          }}
        >
          <MessageCircle
            size={19}
            style={{ verticalAlign: "middle", marginRight: "8px" }}
          />
          Continuar con mi reserva
        </button>

        <p
          style={{
            textAlign: "center",
            color: "#7b867e",
            fontSize: "12px",
            marginTop: "14px"
          }}
        >
          Tus datos se utilizarán para gestionar la entrega de tu pedido.
        </p>
      </form>
    </section>
  );
}
