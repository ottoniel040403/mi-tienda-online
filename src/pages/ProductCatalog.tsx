import { useMemo, useState } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  X,
  Check,
  ArrowRight
} from "lucide-react";

import Checkout, {
  type CustomerReservation
} from "./Checkout";

const categories = [
  "Todos",
  "Alimentos",
  "Bebidas",
  "Aseo personal",
  "Limpieza",
  "Hogar",
  "Otros productos"
];

const products = [
  { id: 1, name: "Arroz", description: "Arroz de consumo diario", price: 2.50, category: "Alimentos", stock: 20, icon: "🍚" },
  { id: 2, name: "Aceite vegetal", description: "Aceite para cocinar", price: 4.25, category: "Alimentos", stock: 15, icon: "🫒" },
  { id: 3, name: "Leche", description: "Leche para toda la familia", price: 2.75, category: "Bebidas", stock: 12, icon: "🥛" },
  { id: 4, name: "Agua", description: "Agua para consumo diario", price: 1.00, category: "Bebidas", stock: 30, icon: "💧" },
  { id: 5, name: "Jabón de baño", description: "Jabón para higiene personal", price: 1.50, category: "Aseo personal", stock: 18, icon: "🧼" },
  { id: 6, name: "Champú", description: "Champú para el cuidado del cabello", price: 3.75, category: "Aseo personal", stock: 10, icon: "🧴" },
  { id: 7, name: "Detergente", description: "Detergente para lavar la ropa", price: 5.00, category: "Limpieza", stock: 8, icon: "🫧" },
  { id: 8, name: "Escoba", description: "Artículo para limpieza del hogar", price: 4.50, category: "Hogar", stock: 6, icon: "🧹" }
];

export default function ProductCatalog() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");
  const [cart, setCart] = useState<Record<number, number>>({});
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [reservation, setReservation] =
    useState<CustomerReservation | null>(null);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        category === "Todos" || product.category === category;

      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.description.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [search, category]);

  const cartItems = products.filter(
    (product) => (cart[product.id] || 0) > 0
  );

  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0
  );

  const cartTotal = cartItems.reduce(
    (total, product) =>
      total + product.price * cart[product.id],
    0
  );

  const checkoutItems = cartItems.map((product) => ({
    id: product.id,
    name: product.name,
    price: product.price,
    quantity: cart[product.id]
  }));

  function addToCart(id: number) {
    const product = products.find((item) => item.id === id);

    if (!product) return;

    setCart((current) => {
      const currentQuantity = current[id] || 0;

      if (currentQuantity >= product.stock) {
        return current;
      }

      return {
        ...current,
        [id]: currentQuantity + 1
      };
    });
  }

  function decreaseQuantity(id: number) {
    setCart((current) => {
      const quantity = current[id] || 0;

      if (quantity <= 1) {
        const updated = { ...current };
        delete updated[id];
        return updated;
      }

      return {
        ...current,
        [id]: quantity - 1
      };
    });
  }

  function removeFromCart(id: number) {
    setCart((current) => {
      const updated = { ...current };
      delete updated[id];
      return updated;
    });
  }

  function clearCart() {
    setCart({});
    setShowCart(false);
  }

  function handleReserve(data: CustomerReservation) {
    setReservation(data);
    setShowCheckout(false);
  }

  // Pantalla de revisión de los datos introducidos.
  if (reservation) {
    return (
      <section
        style={{
          maxWidth: "750px",
          margin: "40px auto",
          padding: "24px",
          color: "#26352b"
        }}
      >
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2eae3",
            borderRadius: "16px",
            padding: "25px"
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "25px" }}>
            <Check size={45} color="#16834d" />
            <h2>Datos de reserva preparados</h2>
            <p style={{ color: "#69766d" }}>
              Hemos recibido los datos en esta pantalla para su revisión.
            </p>
          </div>

          <h3>Datos del cliente</h3>
          <p>
            <strong>Nombre:</strong>{" "}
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

          {reservation.references && (
            <p>
              <strong>Referencias:</strong> {reservation.references}
            </p>
          )}

          {reservation.instructions && (
            <p>
              <strong>Instrucciones:</strong> {reservation.instructions}
            </p>
          )}

          <h3>Productos</h3>

          {reservation.items.map((item) => (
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

          <h3>
            Subtotal: ${reservation.subtotal.toFixed(2)}
          </h3>

          <p>
            <strong>Pago:</strong> {reservation.paymentMethod}
          </p>

          <p>
            <strong>Fecha estimada:</strong>{" "}
            {reservation.deliveryDate}
          </p>

          <div
            style={{
              background: "#fff7e8",
              border: "1px solid #f0dfbd",
              borderRadius: "10px",
              padding: "14px",
              marginTop: "20px",
              fontSize: "14px"
            }}
          >
            Importante: estos datos todavía no se han guardado en
            la base de datos ni se han enviado a la tienda.
            La confirmación definitiva se implementará en la
            siguiente etapa.
          </div>

          <button
            type="button"
            onClick={() => {
              setReservation(null);
              setShowCheckout(true);
            }}
            style={{
              width: "100%",
              padding: "14px",
              marginTop: "20px",
              border: "1px solid #dce4dd",
              borderRadius: "10px",
              background: "#fff",
              color: "#16834d",
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            Volver a revisar mis datos
          </button>

          <button
            type="button"
            onClick={() => {
              setReservation(null);
              setShowCheckout(false);
              setCart({});
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            style={{
              width: "100%",
              padding: "14px",
              marginTop: "10px",
              border: 0,
              borderRadius: "10px",
              background: "#16834d",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            Volver a la tienda
          </button>
        </div>
      </section>
    );
  }

  // Mostrar formulario de reserva.
  if (showCheckout) {
    return (
      <Checkout
        items={checkoutItems}
        subtotal={cartTotal}
        onBack={() => setShowCheckout(false)}
        onReserve={handleReserve}
      />
    );
  }

  return (
    <section className="catalog-section" id="catalogo">
      <div className="catalog-heading">
        <div>
          <span className="catalog-eyebrow">NUESTRO CATÁLOGO</span>
          <h2>Explora nuestros productos</h2>
          <p>Encuentra lo que necesitas para tu día a día.</p>
        </div>

        <button
          type="button"
          className="catalog-cart"
          onClick={() => setShowCart(!showCart)}
          aria-label="Abrir carrito"
        >
          <ShoppingCart size={21} />
          <span>{cartCount}</span>
        </button>
      </div>

      <div className="catalog-search">
        <Search size={20} />
        <input
          type="search"
          placeholder="¿Qué producto estás buscando?"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Buscar productos"
        />
      </div>

      <div className="catalog-filters">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={category === item ? "filter-active" : ""}
            onClick={() => setCategory(item)}
            aria-pressed={category === item}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="catalog-results">
        <h3>
          {category === "Todos" ? "Todos los productos" : category}
        </h3>
        <span>{filteredProducts.length} productos</span>
      </div>

      {filteredProducts.length > 0 ? (
        <div className="product-grid">
          {filteredProducts.map((product) => {
            const quantity = cart[product.id] || 0;
            const available = product.stock - quantity;

            return (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  <span>{product.icon}</span>

                  {available <= 6 && available > 0 && (
                    <small className="low-stock">
                      Pocas unidades
                    </small>
                  )}

                  {available === 0 && (
                    <small className="low-stock">
                      Límite alcanzado
                    </small>
                  )}
                </div>

                <div className="product-information">
                  <span className="product-category">
                    {product.category}
                  </span>

                  <h4>{product.name}</h4>
                  <p>{product.description}</p>

                  <div className="product-bottom">
                    <strong>${product.price.toFixed(2)}</strong>

                    <button
                      type="button"
                      onClick={() => addToCart(product.id)}
                      disabled={available <= 0}
                      aria-label={`Añadir ${product.name} al carrito`}
                    >
                      {quantity > 0 ? (
                        <Check size={17} />
                      ) : (
                        <Plus size={17} />
                      )}

                      {available <= 0
                        ? "Máximo"
                        : quantity > 0
                          ? quantity
                          : "Añadir"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="catalog-empty">
          <span>🔎</span>
          <h3>No encontramos productos</h3>
          <p>Prueba con otro nombre o selecciona otra categoría.</p>
        </div>
      )}

      {cartCount > 0 && (
        <div className="catalog-cart-summary">
          <div>
            <strong>{cartCount} artículos en el carrito</strong>
            <span>Total provisional: ${cartTotal.toFixed(2)}</span>
          </div>

          <button
            type="button"
            className="cart-summary-icon"
            onClick={() => setShowCart(!showCart)}
            aria-label="Ver carrito"
          >
            <ShoppingCart size={20} />
          </button>
        </div>
      )}

      {showCart && (
        <div
          style={{
            marginTop: "20px",
            padding: "20px",
            background: "#ffffff",
            border: "1px solid #e5eae6",
            borderRadius: "14px",
            boxShadow: "0 5px 20px rgba(0,0,0,0.06)"
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
              marginBottom: "18px"
            }}
          >
            <h3 style={{ margin: 0 }}>Tu carrito de compras</h3>

            <button
              type="button"
              onClick={() => setShowCart(false)}
              aria-label="Cerrar carrito"
              style={{
                border: 0,
                background: "transparent",
                cursor: "pointer"
              }}
            >
              <X size={22} />
            </button>
          </div>

          {cartItems.length === 0 ? (
            <p>Tu carrito está vacío.</p>
          ) : (
            <>
              {cartItems.map((product) => (
                <div
                  key={product.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    padding: "14px 0",
                    borderBottom: "1px solid #edf0ed"
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong>
                      {product.icon} {product.name}
                    </strong>
                    <p style={{ margin: "5px 0", color: "#647067" }}>
                      ${product.price.toFixed(2)} por unidad
                    </p>
                    <strong>
                      ${(product.price * cart[product.id]).toFixed(2)}
                    </strong>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "9px"
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => decreaseQuantity(product.id)}
                      aria-label={`Disminuir ${product.name}`}
                    >
                      <Minus size={16} />
                    </button>

                    <strong>{cart[product.id]}</strong>

                    <button
                      type="button"
                      onClick={() => addToCart(product.id)}
                      disabled={cart[product.id] >= product.stock}
                      aria-label={`Aumentar ${product.name}`}
                    >
                      <Plus size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label={`Eliminar ${product.name}`}
                      style={{
                        color: "#bd3535",
                        border: 0,
                        background: "transparent"
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: "20px",
                  fontSize: "18px"
                }}
              >
                <strong>Subtotal</strong>
                <strong>${cartTotal.toFixed(2)}</strong>
              </div>

              <p style={{ color: "#69756d", fontSize: "13px" }}>
                El costo de entrega se calculará durante la reserva.
              </p>

              <button
                type="button"
                onClick={clearCart}
                style={{
                  width: "100%",
                  padding: "12px",
                  marginTop: "12px",
                  border: "1px solid #d9dfda",
                  borderRadius: "9px",
                  background: "#fff",
                  color: "#a33232",
                  cursor: "pointer"
                }}
              >
                Vaciar carrito
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowCart(false);
                  setShowCheckout(true);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                style={{
                  width: "100%",
                  padding: "15px",
                  marginTop: "12px",
                  border: 0,
                  borderRadius: "10px",
                  background: "#16834d",
                  color: "#fff",
                  fontSize: "15px",
                  fontWeight: 700,
                  cursor: "pointer"
                }}
              >
                Continuar con la reserva
                <ArrowRight
                  size={18}
                  style={{ verticalAlign: "middle", marginLeft: "8px" }}
                />
              </button>
            </>
          )}
        </div>
      )}

      <p className="catalog-demo-note">
        Catálogo de prueba. Los precios y las existencias son ejemplos
        y todavía no representan el inventario real de la tienda.
      </p>
    </section>
  );
}
