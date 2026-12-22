import { useState } from "react";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  Search,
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
  emoji: string;
  featured?: boolean;
}

interface ProductCatalogProps {
  searchValue?: string;
  onSearchValueChange?: (value: string) => void;
  selectedCategoryValue?: string;
  onSelectedCategoryChange?: (value: string) => void;
}

const products: Product[] = [
  {
    id: 1,
    name: "Arroz",
    description: "Arroz de consumo diario",
    price: 2.50,
    category: "Alimentos",
    stock: 30,
    emoji: "🍚",
    featured: true
  },
  {
    id: 2,
    name: "Aceite vegetal",
    description: "Aceite para cocinar",
    price: 4.25,
    category: "Alimentos",
    stock: 20,
    emoji: "🫒"
  },
  {
    id: 3,
    name: "Agua",
    description: "Agua para consumo",
    price: 1.00,
    category: "Bebidas",
    stock: 40,
    emoji: "💧"
  },
  {
    id: 4,
    name: "Refresco",
    description: "Bebida refrescante",
    price: 1.75,
    category: "Bebidas",
    stock: 25,
    emoji: "🥤"
  },
  {
    id: 5,
    name: "Jabón de baño",
    description: "Jabón para la higiene personal",
    price: 1.50,
    category: "Aseo personal",
    stock: 25,
    emoji: "🧼"
  },
  {
    id: 6,
    name: "Champú",
    description: "Champú para el cuidado del cabello",
    price: 3.50,
    category: "Aseo personal",
    stock: 15,
    emoji: "🧴"
  },
  {
    id: 7,
    name: "Detergente",
    description: "Detergente para lavar la ropa",
    price: 3.25,
    category: "Productos de limpieza",
    stock: 20,
    emoji: "🫧"
  },
  {
    id: 8,
    name: "Limpiador multiuso",
    description: "Para la limpieza del hogar",
    price: 2.75,
    category: "Productos de limpieza",
    stock: 18,
    emoji: "🧹"
  },
  {
    id: 9,
    name: "Papel higiénico",
    description: "Producto básico para el hogar",
    price: 3.00,
    category: "Productos para el hogar",
    stock: 30,
    emoji: "🧻"
  },
  {
    id: 10,
    name: "Servilletas",
    description: "Servilletas para uso diario",
    price: 1.25,
    category: "Productos para el hogar",
    stock: 25,
    emoji: "📦"
  }
];

const categories = [
  "Todos",
  "Alimentos",
  "Bebidas",
  "Aseo personal",
  "Productos de limpieza",
  "Productos para el hogar"
];

const formatPrice = (price: number) =>
  `$${price.toFixed(2)}`;

export default function ProductCatalog({
  searchValue,
  onSearchValueChange,
  selectedCategoryValue,
  onSelectedCategoryChange
}: ProductCatalogProps) {
  const [cart, setCart] = useState<CheckoutItem[]>([]);
  const [localSelectedCategory, setLocalSelectedCategory] =
    useState("Todos");
  const [localSearch, setLocalSearch] = useState("");
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [reservation, setReservation] =
    useState<CustomerReservation | null>(null);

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

    const normalizedSearch = search
      .trim()
      .toLowerCase();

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

  function handleReserve(data: CustomerReservation) {
    setReservation(data);
    setShowCheckout(false);
    setShowCart(false);
  }

  if (reservation) {
    return (
      <ReservationConfirmation
        reservation={reservation}
        onBack={() => setReservation(null)}
        onEdit={() => {
          setReservation(null);
          setShowCheckout(true);
        }}
      />
    );
  }

  if (showCheckout) {
    return (
      <Checkout
        items={cart}
        subtotal={cartTotal}
        onBack={() => setShowCheckout(false)}
        onReserve={handleReserve}
      />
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
          <Search size={19} color="#718074" />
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
          {categories.map((category) => (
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
                fontSize: "55px",
                marginBottom: "13px"
              }}
            >
              {product.emoji}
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
              disabled={product.stock === 0}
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
                cursor: "pointer",
                opacity: product.stock === 0 ? 0.5 : 1
              }}
            >
              <Plus size={17} />
              Añadir
            </button>
          </article>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <p style={{ textAlign: "center", padding: "35px" }}>
          No encontramos productos con esa búsqueda.
        </p>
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
