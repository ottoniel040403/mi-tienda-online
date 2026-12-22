import {
  CheckCircle2,
  MessageCircle,
  ArrowLeft,
  ShoppingBag
} from "lucide-react";

import type { CustomerReservation } from "./Checkout";

interface ReservationConfirmationProps {
  reservation: CustomerReservation;
  orderNumber?: string;
  onBack: () => void;
  onEdit: () => void;
}

export default function ReservationConfirmation({
  reservation,
  orderNumber,
  onBack,
  onEdit
}: ReservationConfirmationProps) {

  function shareOnWhatsApp() {
    const itemsText = reservation.items
      .map(
        (item) =>
          `• ${item.name} x ${item.quantity} — $${(
            item.price * item.quantity
          ).toFixed(2)}`
      )
      .join("\n");

    const message = `
SOLICITUD DE RESERVA

${orderNumber ? `NÚMERO DE PEDIDO: ${orderNumber}` : "Número de pedido: Pendiente de asignación"}

DATOS DEL CLIENTE
Nombre: ${reservation.firstName} ${reservation.lastName}
Teléfono: ${reservation.phone}
Preferencia de contacto: ${reservation.contactPreference || "No indicada"}

DIRECCIÓN DE ENTREGA
Dirección: ${reservation.address}
Municipio: ${reservation.municipality}
Referencias: ${reservation.references || "No indicadas"}
Instrucciones: ${reservation.instructions || "Ninguna"}

PRODUCTOS
${itemsText}

SUBTOTAL: $${reservation.subtotal.toFixed(2)}

Fecha estimada de entrega: ${reservation.deliveryDate}
Método de pago: Efectivo al recibir.

Esta es una solicitud de reserva pendiente de confirmación por la tienda.
Por favor, confirma la recepción y disponibilidad de los productos.

    `.trim();

    const whatsappUrl =
      `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <section
      style={{
        maxWidth: "700px",
        margin: "35px auto",
        padding: "20px",
        color: "#26352b"
      }}
    >
      <div
        style={{
          background: "#fff",
          border: "1px solid #e3eae4",
          borderRadius: "16px",
          padding: "25px"
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "25px" }}>
          <CheckCircle2 size={52} color="#16834d" />

          <h2>Tu solicitud está preparada</h2>

          <p style={{ color: "#69766d" }}>
            Tu pedido ha sido registrado. Comparte los datos
            por WhatsApp para que la tienda pueda recibir
            y gestionar tu solicitud.
          </p>
        </div>

        {orderNumber && (
          <div
            style={{
              background: "#f2f8f3",
              border: "1px solid #dcebdc",
              borderRadius: "12px",
              padding: "16px",
              marginBottom: "22px",
              textAlign: "center"
            }}
          >
            <span
              style={{
                display: "block",
                color: "#69766d",
                fontSize: "13px",
                marginBottom: "5px"
              }}
            >
              Número de pedido
            </span>

            <strong
              style={{
                color: "#16834d",
                fontSize: "23px"
              }}
            >
              {orderNumber}
            </strong>
          </div>
        )}

        <h3>Datos de entrega</h3>

        <div
          style={{
            background: "#fafcf9",
            borderRadius: "10px",
            padding: "14px",
            marginBottom: "22px",
            lineHeight: 1.7
          }}
        >
          <p>
            <strong>Cliente:</strong>{" "}
            {reservation.firstName} {reservation.lastName}
          </p>

          <p>
            <strong>Teléfono:</strong> {reservation.phone}
          </p>

          <p>
            <strong>Dirección:</strong> {reservation.address}
          </p>

          <p>
            <strong>Municipio:</strong> {reservation.municipality}
          </p>

          <p>
            <strong>Referencias:</strong>{" "}
            {reservation.references || "No indicadas"}
          </p>

          <p>
            <strong>Instrucciones:</strong>{" "}
            {reservation.instructions || "Ninguna"}
          </p>
        </div>

        <h3>
          <ShoppingBag
            size={19}
            style={{ verticalAlign: "middle" }}
          />{" "}
          Resumen de productos
        </h3>

        {reservation.items.map((item) => (
          <div
            key={item.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "12px",
              padding: "11px 0",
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
            marginTop: "20px",
            fontSize: "19px"
          }}
        >
          <strong>Subtotal</strong>
          <strong>${reservation.subtotal.toFixed(2)}</strong>
        </div>

        <div
          style={{
            background: "#f2f8f3",
            borderRadius: "10px",
            padding: "15px",
            marginTop: "20px"
          }}
        >
          <strong>Entrega estimada:</strong>

          <p style={{ margin: "5px 0 15px" }}>
            {reservation.deliveryDate}
          </p>

          <strong>Método de pago:</strong>

          <p style={{ margin: "5px 0" }}>
            Efectivo al recibir
          </p>
        </div>

        <button
          type="button"
          onClick={shareOnWhatsApp}
          style={{
            width: "100%",
            padding: "16px",
            marginTop: "22px",
            border: 0,
            borderRadius: "11px",
            background: "#16834d",
            color: "#fff",
            fontSize: "16px",
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          <MessageCircle
            size={20}
            style={{
              verticalAlign: "middle",
              marginRight: "9px"
            }}
          />
          Compartir solicitud por WhatsApp
        </button>

        <button
          type="button"
          onClick={onEdit}
          style={{
            width: "100%",
            padding: "14px",
            marginTop: "10px",
            border: "1px solid #dce4dd",
            borderRadius: "10px",
            background: "#fff",
            color: "#16834d",
            fontWeight: 600,
            cursor: "pointer"
          }}
        >
          Revisar mis datos
        </button>

        <button
          type="button"
          onClick={onBack}
          style={{
            width: "100%",
            padding: "14px",
            marginTop: "10px",
            border: 0,
            background: "transparent",
            color: "#69766d",
            cursor: "pointer"
          }}
        >
          <ArrowLeft
            size={17}
            style={{
              verticalAlign: "middle",
              marginRight: "6px"
            }}
          />
          Volver a la tienda
        </button>

        <p
          style={{
            color: "#8a6b35",
            background: "#fff8e9",
            padding: "12px",
            borderRadius: "9px",
            fontSize: "12px",
            marginTop: "18px"
          }}
        >
          Tu solicitud ha sido registrada, pero todavía
          está pendiente de confirmación por la tienda.
          Debes compartir el mensaje por WhatsApp y esperar
          la confirmación de disponibilidad y entrega.
        </p>
      </div>
    </section>
  );
}
