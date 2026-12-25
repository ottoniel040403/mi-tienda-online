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

const PRODUCT_CACHE_KEY = "tienda-online-products-v1";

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
  const [isOnline, setIsOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [usingCachedProducts, setUsingCachedProducts] = useState(false);

  const [cart, setCart] = useState<CheckoutItem[]>([]);
  const [localSelectedCategory, setLocalSelectedCategory] =
    useState("Todos");
  const [localSearch, setLocalSearch] = useState("");

  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  const [reservation, setReservation] =
    useState<CustomerReservation | null>(null);

  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderNumber, setOrderNumber] = useState("");

  async function loadProducts() {
    try {
      setLoading((current) => products.length === 0 ? true : current);
      setLoadError("");

      const response = await fetch("/api/products", {
        method: "GET",
        headers: {
          Accept: "application/json"
        }
      });

      let data: unknown;

      try {
        data = await response.json();
      } catch {
        throw new Error(
          "El servidor no devolvió una respuesta JSON válida."
        );
      }

      if (!response.ok) {
        const errorData = data as ApiResponse;

        throw new Error(
          errorData.error ||
          errorData.message ||
          `Error del servidor: ${response.status}`
        );
      }

      let apiProducts: ApiProduct[];

      // El servidor puede devolver directamente una lista:
      // [{ id: 1, name: "Arroz", ... }]
      if (Array.isArray(data)) {
        apiProducts = data as ApiProduct[];
      } else {
        // También aceptamos la respuesta en formato:
        // { success: true, products: [...] }
        const objectData = data as ApiResponse;

        if (objectData.success === false) {
          throw new Error(
            objectData.error ||
            objectData.message ||
            "El servidor indicó que no se pudieron cargar los productos."
          );
        }

        if (Array.isArray(objectData.products)) {
          apiProducts = objectData.products;
        } else {
          throw new Error(
            "El servidor no devolvió una lista de productos válida."
          );
        }
      }

      const normalized = apiProducts.map(normalizeProduct);
      setProducts(normalized);
      setUsingCachedProducts(false);
      try {
        localStorage.setItem(PRODUCT_CACHE_KEY, JSON.stringify(normalized));
      } catch (cacheError) {
        console.warn("No se pudo guardar el catálogo para uso sin conexión.", cacheError);
      }
    } catch (error) {
      let cachedProducts: Product[] = [];
      try {
        const cached = localStorage.getItem(PRODUCT_CACHE_KEY);
        if (cached) cachedProducts = JSON.parse(cached) as Product[];
      } catch (cacheError) {
        console.warn("No se pudo leer el catálogo guardado.", cacheError);
      }
      if (cachedProducts.length > 0) {
        setProducts(cachedProducts);
        setUsingCachedProducts(true);
        setLoadError("");
      } else {
        setLoadError(
          error instanceof Error
            ? error.message
            : "No se pudieron cargar los productos."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    try {
      const cached = localStorage.getItem(PRODUCT_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as Product[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setProducts(parsed);
          setUsingCachedProducts(true);
          setLoading(false);
        }
      }
    } catch (error) {
      console.warn("No se pudo recuperar el catálogo guardado.", error);
    }
    void loadProducts();

    const handleOnline = () => { setIsOnline(true); void loadProducts(); };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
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
      setCheckoutError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al registrar tu pedido."
      );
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
      {!isOnline && (
        <div role="status" style={{ margin: "12px 0", padding: "12px 14px", borderRadius: "10px", background: "#fff4dc", color: "#76520b", fontSize: "14px" }}>
          Estás sin conexión. {usingCachedProducts ? "Mostrando el último catálogo guardado en este dispositivo." : "No hay un catálogo guardado en este dispositivo."}
        </div>
      )}
      {isOnline && usingCachedProducts && (
        <div role="status" style={{ margin: "12px 0", padding: "10px 14px", borderRadius: "10px", background: "#eef7ef", color: "#245c3b", fontSize: "13px" }}>
          Catálogo guardado disponible; comprobando actualizaciones…
        </div>
      )}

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
                "repeat(auto-fill, minmax(155px, 1fr))",
              gap: "16px"
            }}
          >
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                style={{
                  border: "1px solid #e4eae5",
                  borderRadius: "15px",
                  padding: "15px",
                  background: "white",
                  boxShadow: "0 3px 12px rgba(0,0,0,0.04)"
                }}
              >
                <div
                  style={{
                    height: "115px",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    background: "#f3f7f3",
                    borderRadius: "11px",
                    overflow: "hidden",
                    fontSize: "55px",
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
                    product.emoji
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
                    fontSize: "19px",
                    fontWeight: 700,
                    color: "#245c3b",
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
                  onClick={() => addToCart(product)}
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
                    background: "#245c3b",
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
                    background: "#245c3b",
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
