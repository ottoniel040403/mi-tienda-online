import {
  CheckCircle2,
  ShoppingBag,
  MapPin,
  CalendarDays,
  Banknote,
  MessageCircle,
  ArrowLeft,
  PackageCheck
} from "lucide-react";

import type { CustomerReservation } from "./Checkout";

interface ReservationConfirmationProps {
  reservation: CustomerReservation;
  orderNumber: string;
  onBack: () => void;
  onEdit: () => void;
}

function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

function formatDate(date: string): string {
  if (!date) return "Pendiente de confirmar";

  const [year, month, day] = date.split("-").map(Number);

  if (!year || !month || !day) return date;

  return new Date(year, month - 1, day, 12).toLocaleDateString(
    "es",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  );
}

export default function ReservationConfirmation({
  reservation,
  orderNumber,
  onBack,
  onEdit
}: ReservationConfirmationProps) {
  const customerName =
    `${reservation.firstName} ${reservation.lastName}`.trim();

  const whatsappMessage = [
    "Hola, quiero compartir los detalles de mi pedido.",
    "",
    `Número de pedido: ${orderNumber}`,
    `Cliente: ${customerName}`,
    `Teléfono: ${reservation.phone}`,
    `Dirección: ${reservation.address}`,
    `Municipio: ${reservation.municipality}`,
    `Referencias: ${reservation.references || "No indicadas"}`,
    `Instrucciones: ${reservation.instructions || "Ninguna"}`,
    "",
    "Productos:"
  ];

  reservation.items.forEach((item) => {
    whatsappMessage.push(
      `- ${item.name} x ${item.quantity}: ${formatPrice(
        item.price * item.quantity
      )}`
    );
  });

  whatsappMessage.push(
    "",
    `Subtotal: ${formatPrice(reservation.subtotal)}`,
    `Entrega estimada: ${formatDate(reservation.deliveryDate)}`,
    `Forma de pago: ${reservation.paymentMethod}` ,
    "",
    "Quedo pendiente de la confirmación de mi pedido."
  );

  const messageText = whatsappMessage.join("\n");
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(messageText)}`;
  const smsUrl = `sms:56433122?body=${encodeURIComponent(messageText)}`;
  const isPendingOffline = orderNumber.startsWith("PEND-");

  return (
    <main
      style={{
        maxWidth: "760px",
        margin: "35px auto",
        padding: "20px",
        color: "#26352b",
        fontFamily: "Arial, sans-serif"
      }}
    >
      <section
        style={{
          background: "#fff",
          border: "1px solid #e3ebe4",
          borderRadius: "18px",
          padding: "28px 22px",
          boxShadow: "0 5px 20px rgba(0,0,0,0.04)"
        }}
      >
        <div
          style={{
            textAlign: "center",
            marginBottom: "28px"
          }}
        >
          <CheckCircle2
            size={65}
            color="#16834d"
            strokeWidth={1.7}
          />

          <h1
            style={{
              fontSize: "27px",
              margin: "15px 0 8px"
            }}
          >
            {isPendingOffline ? "Pedido guardado en este teléfono" : "¡Pedido registrado!"}
          </h1>

          <p
            style={{
              color: "#69766d",
              lineHeight: 1.6,
              margin: 0
            }}
          >
            Hemos recibido tu solicitud. La tienda deberá
            confirmar los detalles de tu entrega.
          </p>
        </div>

        <div
          style={{
            background: "#f0f8f2",
            border: "1px solid #d8eadc",
            borderRadius: "13px",
            padding: "18px",
            textAlign: "center",
            marginBottom: "24px"
          }}
        >
          <p
            style={{
              margin: "0 0 7px",
              color: "#69766d",
              fontSize: "13px"
            }}
          >
            NÚMERO DE PEDIDO
          </p>

          <strong
            style={{
              fontSize: "27px",
              color: "#16834d",
              wordBreak: "break-word"
            }}
          >
            {orderNumber}
          </strong>
        </div>

        <div
          style={{
            display: "grid",
            gap: "17px",
            marginBottom: "25px"
          }}
        >
          <div>
            <h3 style={{ margin: "0 0 10px" }}>
              <PackageCheck
                size={19}
                style={{ verticalAlign: "middle" }}
              />{" "}
              Datos del cliente
            </h3>

            <p style={{ margin: "5px 0" }}>
              <strong>Nombre:</strong> {customerName}
            </p>

            <p style={{ margin: "5px 0" }}>
              <strong>Teléfono:</strong> {reservation.phone}
            </p>
          </div>

          <div>
            <h3 style={{ margin: "0 0 10px" }}>
              <MapPin
                size={19}
                style={{ verticalAlign: "middle" }}
              />{" "}
              Dirección de entrega
            </h3>

            <p style={{ margin: "5px 0" }}>
              {reservation.address}
            </p>

            <p style={{ margin: "5px 0" }}>
              {reservation.municipality}
            </p>

            {reservation.references && (
              <p style={{ margin: "5px 0", color: "#69766d" }}>
                Referencias: {reservation.references}
              </p>
            )}

            {reservation.instructions && (
              <p style={{ margin: "5px 0", color: "#69766d" }}>
                Instrucciones: {reservation.instructions}
              </p>
            )}
          </div>

          <div>
            <h3 style={{ margin: "0 0 10px" }}>
              <CalendarDays
                size={19}
                style={{ verticalAlign: "middle" }}
              />{" "}
              Entrega estimada
            </h3>

            <p
              style={{
                textTransform: "capitalize",
                margin: 0,
                color: "#16834d",
                fontWeight: 700
              }}
            >
              {formatDate(reservation.deliveryDate)}
            </p>
          </div>
        </div>

        <div
          style={{
            borderTop: "1px solid #e5ebe6",
            paddingTop: "20px"
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            <ShoppingBag
              size={19}
              style={{ verticalAlign: "middle" }}
            />{" "}
            Productos reservados
          </h3>

          {reservation.items.map((item) => (
            <div
              key={item.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "12px",
                padding: "10px 0",
                borderBottom: "1px solid #edf0ed"
              }}
            >
              <span>
                {item.name} × {item.quantity}
              </span>

              <strong>
                {formatPrice(item.price * item.quantity)}
              </strong>
            </div>
          ))}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: "18px",
              fontSize: "20px"
            }}
          >
            <strong>Subtotal</strong>
            <strong style={{ color: "#16834d" }}>
              {formatPrice(reservation.subtotal)}
            </strong>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            background: "#f5f8f4",
            borderRadius: "12px",
            padding: "15px",
            marginTop: "22px"
          }}
        >
          {reservation.paymentMethod === "Saldo de recompensas" ? (
            <CheckCircle2 size={27} color="#16834d" />
          ) : (
            <Banknote size={27} color="#16834d" />
          )}

          <div>
            <strong>{reservation.paymentMethod}</strong>
            <p
              style={{
                margin: "4px 0 0",
                fontSize: "13px",
                color: "#69766d"
              }}
            >
              {reservation.paymentMethod === "Saldo de recompensas"
                ? "El pedido se paga completo con tu saldo de recompensas."
                : "No necesitas realizar ningún pago por Internet; pagarás al recibir el pedido."}
            </p>
          </div>
        </div>

        <div
          style={{
            background: "#fff8e9",
            border: "1px solid #f0dfb8",
            borderRadius: "11px",
            padding: "14px",
            marginTop: "18px",
            fontSize: "13px",
            lineHeight: 1.6,
            color: "#765c27"
          }}
        >
          {isPendingOffline
            ? "Este pedido todavía no llegó a la tienda. Envía el SMS al 56433122 cuando tengas señal celular. La tienda deberá confirmarlo."
            : "Tu pedido está registrado y pendiente de confirmación por parte de la tienda. La fecha de entrega es estimada."}
        </div>

        <a
          href={smsUrl}
          style={{
            display: "flex", justifyContent: "center", alignItems: "center",
            width: "100%", boxSizing: "border-box", padding: "15px",
            marginTop: "22px", borderRadius: "11px", background: "#1769aa",
            color: "#fff", textDecoration: "none", fontWeight: 700
          }}
        >
          Enviar pedido por SMS al 56433122
        </a>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: "9px",
            width: "100%",
            boxSizing: "border-box",
            padding: "15px",
            marginTop: "22px",
            borderRadius: "11px",
            background: "#16834d",
            color: "#fff",
            textDecoration: "none",
            fontWeight: 700
          }}
        >
          <MessageCircle size={20} />
          Compartir pedido por WhatsApp
        </a>

        <button
          type="button"
          onClick={onEdit}
          style={{
            width: "100%",
            padding: "13px",
            marginTop: "10px",
            border: "1px solid #dce4dd",
            borderRadius: "10px",
            background: "#fff",
            color: "#245c3b",
            fontWeight: 600,
            cursor: "pointer"
          }}
        >
          Volver a los datos de entrega
        </button>

        <button
          type="button"
          onClick={onBack}
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: "8px",
            width: "100%",
            padding: "13px",
            marginTop: "8px",
            border: "none",
            background: "transparent",
            color: "#69766d",
            cursor: "pointer"
          }}
        >
          <ArrowLeft size={17} />
          Volver a la tienda
        </button>
      </section>
    </main>
  );
}
