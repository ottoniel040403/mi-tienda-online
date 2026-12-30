import { useEffect, useState } from "react";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  ShoppingBag
} from "lucide-react";

import Checkout, {
  type CustomerReservation,
  type CheckoutItem
} from "./Checkout";

import ReservationConfirmation from "./ReservationConfirmation";

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  imageUrl: string | null;
  featured: boolean;
  emoji: string;
}

interface ProductCatalogProps {
  searchValue?: string;
  onSearchValueChange?: (value: string) => void;
  selectedCategoryValue?: string;
  onSelectedCategoryChange?: (value: string) => void;
}

interface ApiProduct {
  id: number;
  name: string;
  description?: string | null;
  price?: number;
  price_cents?: number;
  category?: string | null;
  stock?: number;
  available_stock?: number;
  imageUrl?: string | null;
  image_url?: string | null;
  featured?: boolean | number;
}

interface ApiResponse {
  success?: boolean;
  total?: number;
  products?: ApiProduct[];
  message?: string;
  error?: string;
}

interface OrderApiResponse {
  success?: boolean;
  message?: string;
  error?: string;
  orderNumber?: string;
  order_number?: string;
  orderId?: number | string;
  order_id?: number | string;
  id?: number | string;
  order?: {
    orderNumber?: string;
    order_number?: string;
    id?: number | string;
  };
}

const formatPrice = (price: number) =>
  `$${price.toFixed(2)}`;

function getProductEmoji(category: string): string {
  const emojis: Record<string, string> = {
    "Alimentos": "🍚",
    "Bebidas": "🥤",
    "Aseo personal": "🧼",
    "Productos de limpieza": "🫧",
    "Productos para el hogar": "🏠",
    "Otros productos": "📦"
  };

  return emojis[category] ?? "🛍️";
}

function normalizeProduct(product: ApiProduct): Product {
  const price =
    typeof product.price === "number"
      ? product.price
      : (product.price_cents ?? 0) / 100;

  const category = product.category ?? "Otros productos";

  return {
    id: Number(product.id),
    name: product.name,
    description: product.description ?? "",
    price,
    category,
    stock: Number(
      product.stock ?? product.available_stock ?? 0
    ),
    imageUrl: product.imageUrl ?? product.image_url ?? null,
    featured: Boolean(product.featured),
    emoji: getProductEmoji(category)
  };
}

export default function ProductCatalog({
  searchValue,
  onSearchValueChange,
  selectedCategoryValue,
  onSelectedCategoryChange
}: ProductCatalogProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [cart, setCart] = useState<CheckoutItem[]>([]);
  const [localSelectedCategory, setLocalSelectedCategory] =
    useState("Todos");
  const [localSearch, setLocalSearch] = useState("");

  const [showCart, setShowCart] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);

  const [reservation, setReservation] =
    useState<CustomerReservation | null>(null);

  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderNumber, setOrderNumber] = useState("");

  async function loadProducts() {
    const cacheKey = "tienda_catalog_products_v1";
    try {
      setLoadError("");
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as Product[];
        if (Array.isArray(parsed) && parsed.length) {
          setProducts(parsed);
          setLoading(false);
        }
      }
    } catch {
      // Ignore an invalid local cache and try the server.
    }

    if (!navigator.onLine) {
      setLoading(false);
      if (products.length === 0) {
        setLoadError("Sin conexión. Abre la tienda con Internet al menos una vez para guardar el catálogo.");
      }
      return;
    }

    try {
      setLoading(products.length === 0);
      const response = await fetch("/api/products", {
        method: "GET",
        headers: { Accept: "application/json" }
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const errorData = data as ApiResponse;
        throw new Error(errorData.error || errorData.message || `Error del servidor: ${response.status}`);
      }
      let apiProducts: ApiProduct[];
      if (Array.isArray(data)) {
        apiProducts = data as ApiProduct[];
      } else {
        const objectData = data as ApiResponse;
        if (objectData.success === false) throw new Error(objectData.error || objectData.message || "No se pudieron cargar los productos.");
        if (!Array.isArray(objectData.products)) throw new Error("El servidor no devolvió una lista válida.");
        apiProducts = objectData.products;
      }
      const normalized = apiProducts.map(normalizeProduct);
      setProducts(normalized);
      localStorage.setItem(cacheKey, JSON.stringify(normalized));
    } catch (error) {
      if (products.length === 0) setLoadError(error instanceof Error ? error.message : "No se pudieron cargar los productos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  const search = searchValue ?? localSearch;

  const selectedCategory =
    selectedCategoryValue ?? localSelectedCategory;

  const isSearchControlled = searchValue !== undefined;
  const isCategoryControlled =
    selectedCategoryValue !== undefined;

  function handleSearchChange(value: string) {
    if (isSearchControlled) {
      onSearchValueChange?.(value);
    } else {
      setLocalSearch(value);
    }
  }

  function handleCategoryChange(value: string) {
    if (isCategoryControlled) {
      onSelectedCategoryChange?.(value);
    } else {
      setLocalSelectedCategory(value);
    }
  }

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === "Todos" ||
      product.category === selectedCategory;

    const normalizedSearch = search.trim().toLowerCase();

    const matchesSearch =
      product.name.toLowerCase().includes(normalizedSearch) ||
      product.description.toLowerCase().includes(normalizedSearch);

    return matchesCategory && matchesSearch;
  });

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  function addToCart(product: Product) {
    if (product.stock <= 0) {
      alert("Este producto no tiene existencias disponibles.");
      return;
    }

    const existingItem = cart.find(
      (item) => item.id === product.id
    );

    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        alert("No hay más unidades disponibles de este producto.");
        return;
      }

      setCart((current) =>
        current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );

      return;
    }

    setCart((current) => [
      ...current,
      {
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1
      }
    ]);
  }

  function increaseQuantity(id: number) {
    const product = products.find((item) => item.id === id);
    const cartItem = cart.find((item) => item.id === id);

    if (!product || !cartItem) return;

    if (cartItem.quantity >= product.stock) {
      alert("Has alcanzado las unidades disponibles.");
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }

  function decreaseQuantity(id: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(id: number) {
    setCart((current) =>
      current.filter((item) => item.id !== id)
    );
  }

  async function handleReserve(data: CustomerReservation) {
    if (submittingOrder) return;

    if (cart.length === 0) {
      setCheckoutError("Tu carrito está vacío.");
      return;
    }

    // Offline orders are accepted locally only for cash on delivery.
    // The SMS is the transport to the store; the server has not confirmed this order.
    if (!navigator.onLine) {
      if (data.paymentMethod !== "Efectivo al recibir") {
        setCheckoutError("El pago con recompensas necesita conexión. Selecciona efectivo al recibir.");
        return;
      }
      const localId = `PEND-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const pending = {
        localOrderNumber: localId,
        status: "pending_sms",
        createdAt: new Date().toISOString(),
        reservation: { ...data, items: [...cart] }
      };
      try {
        const key = "tienda_pending_orders_v1";
        const existing = JSON.parse(localStorage.getItem(key) || "[]") as unknown[];
        localStorage.setItem(key, JSON.stringify([...existing, pending]));
      } catch {
        setCheckoutError("No se pudo guardar el pedido en este teléfono. Libera espacio e inténtalo otra vez.");
        return;
      }
      setOrderNumber(localId);
      setReservation({ ...data, items: [...cart] });
      setShowCheckout(false);
      setShowCart(false);
      return;
    }

    try {
      setSubmittingOrder(true);
      setCheckoutError("");

      const orderPayload = {
        customerName: `${data.firstName} ${data.lastName}`.trim(),
        phone: data.phone,
        address: data.address,
        locality: data.municipality,
        references: data.references || "",
        instructions: data.instructions || "",
        contactPreference: data.contactPreference || "",
        deliveryDate: data.deliveryDate || "",
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity
        }))
      };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        credentials: "same-origin",
        body: JSON.stringify(orderPayload)
      });

      let result: OrderApiResponse;

      try {
        result = await response.json();
      } catch {
        throw new Error(
          "El servidor no devolvió una respuesta válida."
        );
      }

      if (!response.ok || result.success === false) {
        throw new Error(
          result.error ||
          result.message ||
          `No se pudo registrar el pedido. Código: ${response.status}`
        );
      }

      const generatedOrderNumber =
        result.orderNumber ??
        result.order_number ??
        result.order?.orderNumber ??
        result.order?.order_number ??
        result.orderId ??
        result.order_id ??
        result.order?.id ??
        result.id ??
        "";

      if (!generatedOrderNumber) {
        throw new Error(
          "El servidor respondió, pero no devolvió el número del pedido. No vuelvas a enviarlo hasta comprobar si quedó registrado."
        );
      }

      setOrderNumber(String(generatedOrderNumber));
      setReservation({
        ...data,
        items: [...cart]
      });
      setShowCheckout(false);
      setShowCart(false);
    } catch (error) {
      if (!navigator.onLine && data.paymentMethod === "Efectivo al recibir") {
        const localId = `PEND-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        const pending = { localOrderNumber: localId, status: "pending_sms", createdAt: new Date().toISOString(), reservation: { ...data, items: [...cart] } };
        try {
          const key = "tienda_pending_orders_v1";
          const existing = JSON.parse(localStorage.getItem(key) || "[]") as unknown[];
          localStorage.setItem(key, JSON.stringify([...existing, pending]));
          setOrderNumber(localId);
          setReservation({ ...data, items: [...cart] });
          setShowCheckout(false);
          setShowCart(false);
        } catch {
          setCheckoutError("Se perdió la conexión y no se pudo guardar el pedido en este teléfono.");
        }
      } else {
        setCheckoutError(error instanceof Error ? error.message : "Ocurrió un error al registrar tu pedido.");
      }
    } finally {
      setSubmittingOrder(false);
    }
  }

  if (reservation) {
    return (
      <ReservationConfirmation
        reservation={reservation}
        orderNumber={orderNumber}
        onBack={() => {
          setReservation(null);
          setOrderNumber("");
          setCart([]);
          void loadProducts();
        }}
        onEdit={() => {
          setReservation(null);
          setOrderNumber("");
          setCheckoutError("");
          setShowCheckout(true);
        }}
      />
    );
  }

  if (showCheckout) {
    return (
      <div>
        {checkoutError && (
          <div
            role="alert"
            style={{
              maxWidth: "650px",
              margin: "15px auto",
              padding: "13px 16px",
              borderRadius: "10px",
              border: "1px solid #e4aeae",
              background: "#fff7f7",
              color: "#a33b3b"
            }}
          >
            <strong>No se pudo completar la reserva.</strong>
            <p style={{ margin: "6px 0 0", fontSize: "14px" }}>
              {checkoutError}
            </p>
          </div>
        )}

        {submittingOrder && (
          <div
            style={{
              maxWidth: "650px",
              margin: "15px auto",
              padding: "13px",
              textAlign: "center",
              color: "#245c3b",
              background: "#f0faf2",
              borderRadius: "10px"
            }}
          >
            Registrando tu pedido. Por favor, espera y no cierres esta página...
          </div>
        )}

        <div
          style={{
            opacity: submittingOrder ? 0.65 : 1,
            pointerEvents: submittingOrder ? "none" : "auto"
          }}
        >
          <Checkout
            items={cart}
            subtotal={cartTotal}
            onBack={() => {
              if (!submittingOrder) {
                setCheckoutError("");
                setShowCheckout(false);
              }
            }}
            onReserve={handleReserve}
          />
        </div>
      </div>
    );
  }

  return (
    <main
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "24px 16px 50px",
        color: "#26352b",
        fontFamily: "Arial, sans-serif"
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "15px",
          flexWrap: "wrap",
          marginBottom: "25px"
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "28px" }}>
            Nuestra tienda
          </h1>

          <p style={{ color: "#718074", marginTop: "7px" }}>
            Encuentra todo lo que necesitas para tu hogar.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCart(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "9px",
            background: "#245c3b",
            color: "white",
            border: "none",
            borderRadius: "12px",
            padding: "13px 18px",
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          <ShoppingCart size={20} />
          Carrito ({cartCount})
        </button>
      </header>

      {!isSearchControlled && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            border: "1px solid #dce4dd",
            borderRadius: "12px",
            padding: "12px 15px",
            marginBottom: "20px"
          }}
        >
          <input
            type="search"
            value={search}
            onChange={(event) =>
              handleSearchChange(event.target.value)
            }
            placeholder="Buscar productos..."
            style={{
              border: "none",
              outline: "none",
              width: "100%",
              fontSize: "15px",
              background: "transparent"
            }}
          />
        </div>
      )}

      {!isCategoryControlled && (
        <div
          style={{
            display: "flex",
            gap: "9px",
            overflowX: "auto",
            paddingBottom: "15px",
            marginBottom: "15px"
          }}
        >
          {[
            "Todos",
            "Alimentos",
            "Bebidas",
            "Aseo personal",
            "Productos de limpieza",
            "Productos para el hogar",
            "Otros productos"
          ].map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => handleCategoryChange(category)}
              style={{
                flexShrink: 0,
                padding: "10px 15px",
                borderRadius: "30px",
                border: "1px solid #245c3b",
                background:
                  selectedCategory === category
                    ? "#245c3b"
                    : "white",
                color:
                  selectedCategory === category
                    ? "white"
                    : "#245c3b",
                cursor: "pointer",
                fontWeight: 600
              }}
            >
              {category}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <p style={{ textAlign: "center", padding: "35px" }}>
          Cargando productos de nuestra tienda...
        </p>
      )}

      {!loading && loadError && (
        <div
          style={{
            textAlign: "center",
            padding: "30px",
            border: "1px solid #e4aeae",
            borderRadius: "12px",
            background: "#fff7f7"
          }}
        >
          <p style={{ color: "#a33b3b" }}>
            No pudimos cargar los productos.
          </p>

          <p style={{ fontSize: "13px", color: "#718074" }}>
            {loadError}
          </p>

          <button
            type="button"
            onClick={() => void loadProducts()}
            style={{
              padding: "11px 18px",
              border: "none",
              borderRadius: "9px",
              background: "#245c3b",
              color: "white",
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            Volver a intentarlo
          </button>
        </div>
      )}

      {!loading && !loadError && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fill, minmax(235px, 1fr))",
              gap: "22px"
            }}
          >
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="shop-product-card"
                role="button"
                tabIndex={0}
                aria-label={`Ver detalles de ${product.name}`}
                onClick={() => setSelectedProduct(product)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedProduct(product);
                  }
                }}
                style={{
                  cursor: "pointer",
                  border: "1px solid #dce9df",
                  borderRadius: "18px",
                  padding: "16px",
                  background: "#ffffff",
                  boxShadow: "0 8px 24px rgba(0,75,39,.10)",
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column"
                }}
              >
                <div
                  style={{
                    height: "220px",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    background: "#ffffff",
                    border: "1px solid #edf2ed",
                    borderRadius: "13px",
                    overflow: "hidden",
                    fontSize: "14px",
                    marginBottom: "13px"
                  }}
                >
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "contain"
                      }}
                    />
                  ) : (
                    <span style={{ color: "#718074", fontWeight: 600 }}>Foto del producto</span>
                  )}
                </div>

                {product.featured && (
                  <span
                    style={{
                      display: "inline-block",
                      color: "#8a641c",
                      background: "#fff3d5",
                      padding: "4px 8px",
                      borderRadius: "20px",
                      fontSize: "11px",
                      marginBottom: "7px"
                    }}
                  >
                    Destacado
                  </span>
                )}

                <h3 style={{ fontSize: "16px", margin: "5px 0" }}>
                  {product.name}
                </h3>

                <p
                  style={{
                    fontSize: "13px",
                    color: "#718074",
                    minHeight: "32px",
                    margin: "5px 0"
                  }}
                >
                  {product.description}
                </p>

                <p
                  style={{
                    fontSize: "22px",
                    fontWeight: 800,
                    color: "#087638",
                    margin: "10px 0"
                  }}
                >
                  {formatPrice(product.price)}
                </p>

                <p style={{ fontSize: "12px", color: "#718074" }}>
                  Disponibles: {product.stock}
                </p>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    addToCart(product);
                  }}
                  disabled={product.stock <= 0}
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "7px",
                    padding: "11px",
                    border: "none",
                    borderRadius: "9px",
                    background: "#087638",
                    color: "white",
                    fontWeight: 700,
                    cursor: product.stock <= 0 ? "not-allowed" : "pointer",
                    opacity: product.stock <= 0 ? 0.5 : 1
                  }}
                >
                  <Plus size={17} />
                  {product.stock <= 0 ? "Agotado" : "Añadir"}
                </button>
              </article>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <p style={{ textAlign: "center", padding: "35px" }}>
              No encontramos productos con esa búsqueda.
            </p>
          )}
        </>
      )}

      <style>{`
        @media (max-width: 620px) {
          #catalogo-productos [aria-labelledby="product-detail-title"] > div:nth-of-type(2) {
            grid-template-columns: 1fr !important;
          }
          #catalogo-productos [aria-labelledby="product-detail-title"] > div:nth-of-type(2) > div:first-child {
            min-height: 190px !important;
          }
          #catalogo-productos [aria-labelledby="product-detail-title"] img {
            height: 190px !important;
          }
        }
        #catalogo-productos > main > div[style*="grid"] { grid-template-columns:repeat(6,minmax(0,1fr)) !important; gap:12px !important; }
        #catalogo-productos .shop-product-card { min-height:0 !important; padding:10px !important; border-radius:16px !important; box-shadow:0 3px 10px rgba(0,0,0,.10) !important; }
        #catalogo-productos .shop-product-card > div:first-child { height:150px !important; border:0 !important; margin-bottom:8px !important; }
        #catalogo-productos .shop-product-card h3 { font-size:14px !important; line-height:1.2 !important; font-weight:750 !important; }
        #catalogo-productos .shop-product-card p { min-height:0 !important; margin:3px 0 !important; }
        @media(max-width:1050px) { #catalogo-productos > main > div[style*="grid"] { grid-template-columns:repeat(4,minmax(0,1fr)) !important; } }
        @media(max-width:680px) {
          #catalogo-productos > main > div[style*="grid"] { grid-template-columns:repeat(2,minmax(0,1fr)) !important; gap:9px !important; }
          #catalogo-productos .shop-product-card { padding:8px !important; }
          #catalogo-productos .shop-product-card > div:first-child { height:125px !important; }
          #catalogo-productos .shop-product-card h3 { font-size:12px !important; }
        }

        @media (max-width: 600px) {
          #catalogo-productos > main { padding: 18px 12px 36px !important; }
          #catalogo-productos .shop-product-card { padding: 11px !important; }
          #catalogo-productos .shop-product-card img { object-fit: contain !important; }
        }
        @media (min-width: 900px) {
          #catalogo-productos .shop-product-card { min-height: 0 !important; }
          #catalogo-productos .shop-product-card > div:first-child { height: 135px !important; }
        }
        @media (max-width: 600px) {
          #catalogo-productos .shop-product-card > div:first-child { height: 135px !important; }
          #catalogo-productos .shop-product-card h3 { font-size: 14px !important; }
          #catalogo-productos .shop-product-card p { overflow-wrap: anywhere; }
        }
      `}</style>

      {selectedProduct && (
        <div
          role="presentation"
          onClick={() => setSelectedProduct(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1100,
            background: "rgba(12, 35, 22, .62)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "18px",
            overflowY: "auto"
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-detail-title"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(100%, 760px)",
              maxHeight: "min(90vh, 820px)",
              overflowY: "auto",
              background: "#ffffff",
              border: "1px solid #dce9df",
              borderRadius: "18px",
              boxShadow: "0 18px 55px rgba(0,0,0,.24)",
              padding: "clamp(16px, 3vw, 26px)",
              boxSizing: "border-box",
              color: "#26352b"
            }}
          >
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              marginBottom: "16px"
            }}>
              <span style={{
                color: "#087638",
                fontSize: "12px",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: ".5px"
              }}>
                Detalles del producto
              </span>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Cerrar detalles del producto"
                style={{
                  width: "36px",
                  height: "36px",
                  border: "1px solid #dce4dd",
                  borderRadius: "50%",
                  background: "#ffffff",
                  color: "#245c3b",
                  fontSize: "23px",
                  lineHeight: 1,
                  cursor: "pointer"
                }}
              >
                ×
              </button>
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.1fr)",
              gap: "clamp(16px, 3vw, 28px)",
              alignItems: "start"
            }}>
              <div style={{
                minHeight: "260px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid #edf2ed",
                borderRadius: "14px",
                background: "#ffffff",
                overflow: "hidden"
              }}>
                {selectedProduct.imageUrl ? (
                  <img
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                    style={{
                      display: "block",
                      width: "100%",
                      height: "260px",
                      objectFit: "contain"
                    }}
                  />
                ) : (
                  <span style={{ color: "#718074", fontWeight: 600 }}>
                    {selectedProduct.emoji} Foto del producto
                  </span>
                )}
              </div>

              <div style={{ minWidth: 0 }}>
                {selectedProduct.featured && (
                  <span style={{
                    display: "inline-block",
                    color: "#8a641c",
                    background: "#fff3d5",
                    padding: "5px 10px",
                    borderRadius: "20px",
                    fontSize: "11px",
                    fontWeight: 700,
                    marginBottom: "9px"
                  }}>
                    Producto destacado
                  </span>
                )}
                <h2 id="product-detail-title" style={{
                  margin: "0 0 10px",
                  color: "#14532d",
                  fontSize: "clamp(21px, 3vw, 28px)",
                  lineHeight: 1.2
                }}>
                  {selectedProduct.name}
                </h2>
                <p style={{
                  margin: "0 0 16px",
                  color: "#087638",
                  fontSize: "26px",
                  fontWeight: 800
                }}>
                  {formatPrice(selectedProduct.price)}
                </p>

                <div style={{
                  borderTop: "1px solid #e7eee8",
                  borderBottom: "1px solid #e7eee8",
                  padding: "13px 0",
                  display: "grid",
                  gap: "11px"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                    <strong style={{ color: "#52665a", fontSize: "13px" }}>Categoría</strong>
                    <span style={{ color: "#26352b", fontSize: "13px", textAlign: "right" }}>{selectedProduct.category}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                    <strong style={{ color: "#52665a", fontSize: "13px" }}>Disponibilidad</strong>
                    <span style={{
                      color: selectedProduct.stock > 0 ? "#087638" : "#b33b3b",
                      fontSize: "13px",
                      fontWeight: 700,
                      textAlign: "right"
                    }}>
                      {selectedProduct.stock > 0 ? `${selectedProduct.stock} unidades` : "Agotado"}
                    </span>
                  </div>
                </div>

                <h3 style={{ margin: "17px 0 7px", color: "#14532d", fontSize: "15px" }}>
                  Descripción y características
                </h3>
                <p style={{
                  margin: 0,
                  color: "#64756a",
                  fontSize: "14px",
                  lineHeight: 1.65,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere"
                }}>
                  {selectedProduct.description.trim() || "Este producto todavía no tiene una descripción detallada."}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    addToCart(selectedProduct);
                    if (selectedProduct.stock > 0) setSelectedProduct(null);
                  }}
                  disabled={selectedProduct.stock <= 0}
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "8px",
                    marginTop: "22px",
                    padding: "13px 16px",
                    border: "none",
                    borderRadius: "10px",
                    background: "#087638",
                    color: "#ffffff",
                    fontWeight: 800,
                    cursor: selectedProduct.stock <= 0 ? "not-allowed" : "pointer",
                    opacity: selectedProduct.stock <= 0 ? .5 : 1
                  }}
                >
                  <Plus size={18} />
                  {selectedProduct.stock <= 0 ? "Producto agotado" : "Agregar al carrito"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {showCart && (
        <div
          onClick={() => setShowCart(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            zIndex: 1000,
            display: "flex",
            justifyContent: "flex-end"
          }}
        >
          <section
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(100%, 430px)",
              height: "100%",
              overflowY: "auto",
              background: "white",
              padding: "22px",
              boxSizing: "border-box"
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <h2>Mi carrito</h2>

              <button
                type="button"
                onClick={() => setShowCart(false)}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "25px",
                  cursor: "pointer"
                }}
              >
                ×
              </button>
            </div>

            {cart.length === 0 ? (
              <div style={{ textAlign: "center", padding: "45px 10px" }}>
                <ShoppingBag size={45} color="#718074" />
                <p>Tu carrito está vacío.</p>
              </div>
            ) : (
              <>
                {cart.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      alignItems: "center",
                      borderBottom: "1px solid #e4eae5",
                      padding: "15px 0"
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <strong>{item.name}</strong>

                      <p style={{ margin: "5px 0", color: "#245c3b" }}>
                        {formatPrice(item.price * item.quantity)}
                      </p>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px"
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => decreaseQuantity(item.id)}
                          aria-label="Disminuir cantidad"
                        >
                          <Minus size={15} />
                        </button>

                        {item.quantity}

                        <button
                          type="button"
                          onClick={() => increaseQuantity(item.id)}
                          aria-label="Aumentar cantidad"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label="Eliminar producto"
                      style={{
                        border: "none",
                        background: "transparent",
                        color: "#b33b3b",
                        cursor: "pointer"
                      }}
                    >
                      <Trash2 size={19} />
                    </button>
                  </div>
                ))}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: "22px",
                    fontSize: "19px",
                    fontWeight: 700
                  }}
                >
                  <span>Subtotal</span>
                  <span>{formatPrice(cartTotal)}</span>
                </div>

                <p style={{ color: "#718074", fontSize: "13px" }}>
                  El pago se realizará en efectivo al recibir el pedido.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setCheckoutError("");
                    setShowCart(false);
                    setShowCheckout(true);
                  }}
                  style={{
                    width: "100%",
                    padding: "15px",
                    marginTop: "15px",
                    border: "none",
                    borderRadius: "10px",
                    background: "#087638",
                    color: "white",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  Continuar con la reserva
                </button>

                <button
                  type="button"
                  onClick={() => setCart([])}
                  style={{
                    width: "100%",
                    padding: "12px",
                    marginTop: "9px",
                    border: "1px solid #dce4dd",
                    borderRadius: "10px",
                    background: "white",
                    color: "#a33b3b",
                    cursor: "pointer"
                  }}
                >
                  Vaciar carrito
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowCart(false)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                marginTop: "20px",
                border: "none",
                background: "transparent",
                color: "#245c3b",
                cursor: "pointer"
              }}
            >
              <ArrowLeft size={17} />
              Seguir comprando
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
