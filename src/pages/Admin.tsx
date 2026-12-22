import { useEffect, useState, type FormEvent } from "react";

interface SessionResponse {
  success: boolean;
  authenticated?: boolean;
  email?: string;
  error?: string;
  message?: string;
}

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  cost: number;
  categoryId: number | null;
  category: string;
  stock: number;
  minimumStock: number;
  imageUrl: string | null;
  featured: boolean;
  active: boolean;
}

interface Category {
  id: number;
  name: string;
  slug: string;
  active?: number;
  product_count?: number;
  created_at?: string;
}

interface ProductForm {
  name: string;
  description: string;
  price: string;
  cost: string;
  categoryId: string;
  stock: string;
  minimumStock: string;
  imageUrl: string;
  featured: boolean;
  active: boolean;
}

interface ProductsResponse {
  success: boolean;
  products?: Product[];
  error?: string;
  message?: string;
}

interface CategoriesResponse {
  success: boolean;
  categories?: Category[];
  error?: string;
  message?: string;
}

interface MutationResponse {
  success: boolean;
  error?: string;
  message?: string;
  id?: number;
}

interface CategoryForm {
  name: string;
}

type MovementType =
  | "entry"
  | "exit"
  | "sale"
  | "return"
  | "damaged"
  | "expired"
  | "adjustment";

interface Movement {
  id: number;
  product_id: number;
  product_name?: string;
  movement_type: MovementType;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  note?: string | null;
  notes?: string | null;
  performed_by?: string | null;
  created_at: string;
}

interface MovementsResponse {
  success: boolean;
  total?: number;
  movements?: Movement[];
  error?: string;
  message?: string;
}

interface MovementForm {
  productId: string;
  movementType: MovementType;
  quantity: string;
  note: string;
  adjustmentDirection: "increase" | "decrease";
}

/* PEDIDOS */

interface OrderItem {
  id?: number;
  product_id?: number | null;
  product_name?: string;
  quantity: number;
  unit_price_cents: number;
}

interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  locality?: string | null;
  delivery_notes?: string | null;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  payment_method: string;
  status: string;
  created_at: string;
  items: OrderItem[];
}

interface OrdersResponse {
  success: boolean;
  orders?: Order[];
  error?: string;
  message?: string;
}

interface DeliveryNotes {
  references?: string;
  instructions?: string;
  contactPreference?: string;
  deliveryDate?: string;
}

const emptyForm: ProductForm = {
  name: "",
  description: "",
  price: "",
  cost: "0",
  categoryId: "",
  stock: "0",
  minimumStock: "0",
  imageUrl: "",
  featured: false,
  active: true
};

const emptyCategoryForm: CategoryForm = {
  name: ""
};

const emptyMovementForm: MovementForm = {
  productId: "",
  movementType: "entry",
  quantity: "1",
  note: "",
  adjustmentDirection: "increase"
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px",
  marginTop: "6px",
  border: "1px solid #d1d5db",
  borderRadius: "8px",
  fontSize: "15px",
  background: "#ffffff"
};

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: "16px",
  fontWeight: 600,
  color: "#374151"
};

const primaryButton: React.CSSProperties = {
  padding: "12px 18px",
  border: "none",
  borderRadius: "8px",
  background: "#15803d",
  color: "#ffffff",
  fontWeight: 600,
  cursor: "pointer"
};

const movementLabels: Record<MovementType, string> = {
  entry: "Entrada de mercancía",
  exit: "Salida de mercancía",
  sale: "Venta",
  return: "Devolución",
  damaged: "Producto dañado",
  expired: "Producto vencido",
  adjustment: "Ajuste de inventario"
};

const orderStatusLabels: Record<string, string> = {
  new: "Nuevo",
  pending: "Pendiente",
  preparing: "Preparando",
  ready: "Listo para reparto",
  assigned: "Asignado",
  on_the_way: "En camino",
  delivered: "Entregado",
  not_delivered: "No entregado",
  cancelled: "Cancelado"
};

function formatMoney(cents: number | undefined) {
  return `$${((cents ?? 0) / 100).toFixed(2)}`;
}

function parseDeliveryNotes(value?: string | null): DeliveryNotes {
  if (!value) return {};

  try {
    const parsed = JSON.parse(value);

    if (typeof parsed === "object" && parsed !== null) {
      return parsed as DeliveryNotes;
    }
  } catch {
    // Si el contenido no es JSON, no se muestran detalles adicionales.
  }

  return {};
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value.replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("es", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [categoryForm, setCategoryForm] =
    useState<CategoryForm>(emptyCategoryForm);

  // INVENTARIO

  const [movements, setMovements] = useState<Movement[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [savingMovement, setSavingMovement] = useState(false);
  const [movementForm, setMovementForm] =
    useState<MovementForm>(emptyMovementForm);
  const [movementFilter, setMovementFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");

  // PEDIDOS

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderFilter, setOrderFilter] = useState("all");
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  // NUEVO: CONTROL DEL CAMBIO DE ESTADO DEL PEDIDO

  const [orderStatusDraft, setOrderStatusDraft] = useState("new");
  const [savingOrderStatus, setSavingOrderStatus] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/admin/session", {
          method: "GET",
          credentials: "same-origin"
        });

        const data: SessionResponse = await response.json();

        if (!active) return;

        if (data.success && data.authenticated) {
          setAuthenticated(true);
          setAdminEmail(data.email ?? "");
        }
      } catch {
        if (active) {
          setError("No se pudo comprobar la sesión. Comprueba tu conexión.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadProducts();
      loadMovements();
      loadOrders();
    }
  }, [authenticated]);

  async function loadProducts() {
    setLoadingProducts(true);
    setError("");

    try {
      const [productsResponse, categoriesResponse] = await Promise.all([
        fetch("/api/admin/products", {
          credentials: "same-origin"
        }),
        fetch("/api/admin/categories", {
          credentials: "same-origin"
        })
      ]);

      const productsData: ProductsResponse = await productsResponse.json();
      const categoriesData: CategoriesResponse = await categoriesResponse.json();

      if (!productsResponse.ok || !productsData.success) {
        throw new Error(
          productsData.error ??
          productsData.message ??
          "No se pudieron cargar los productos."
        );
      }

      if (!categoriesResponse.ok || !categoriesData.success) {
        throw new Error(
          categoriesData.error ??
          categoriesData.message ??
          "No se pudieron cargar las categorías."
        );
      }

      setProducts(productsData.products ?? []);
      setCategories(categoriesData.categories ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al consultar la información."
      );
    } finally {
      setLoadingProducts(false);
    }
  }

  // CONSULTAR PEDIDOS

  async function loadOrders() {
    setLoadingOrders(true);

    try {
      const response = await fetch("/api/admin/orders", {
        method: "GET",
        credentials: "same-origin"
      });

      const data: OrdersResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ??
          data.message ??
          "No se pudieron cargar los pedidos."
        );
      }

      setOrders(data.orders ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los pedidos."
      );
    } finally {
      setLoadingOrders(false);
    }
  }

  // NUEVO: GUARDAR EL ESTADO DEL PEDIDO SELECCIONADO

  async function updateOrderStatus() {
    if (selectedOrderId === null) return;

    setError("");
    setNotice("");
    setSavingOrderStatus(true);

    try {
      const response = await fetch(
        `/api/admin/orders/${selectedOrderId}/status`,
        {
          method: "PATCH",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            status: orderStatusDraft
          })
        }
      );

      const data: MutationResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ??
          data.message ??
          "No se pudo actualizar el estado del pedido."
        );
      }

      setNotice("Estado del pedido actualizado correctamente.");

      await loadOrders();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar el estado del pedido."
      );
    } finally {
      setSavingOrderStatus(false);
    }
  }

  // HISTORIAL DE MOVIMIENTOS

  async function loadMovements() {
    setLoadingMovements(true);

    try {
      const response = await fetch(
        "/api/admin/inventory/movements?limit=100",
        { credentials: "same-origin" }
      );

      const data: MovementsResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ??
          data.message ??
          "No se pudo cargar el historial de inventario."
        );
      }

      setMovements(data.movements ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar el historial de inventario."
      );
    } finally {
      setLoadingMovements(false);
    }
  }
  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoggingIn(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });

      const data: SessionResponse = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error ?? "No se pudo iniciar sesión.");
        return;
      }

      setAuthenticated(true);
      setAdminEmail(email.trim().toLowerCase());
      setPassword("");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    setError("");

    try {
      const response = await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin"
      });

      const data: SessionResponse = await response.json();

      if (!response.ok || !data.success) {
        setError("No se pudo cerrar la sesión.");
        return;
      }

      setAuthenticated(false);
      setAdminEmail("");
      setEmail("");
      setPassword("");
      setProducts([]);
      setCategories([]);
      setMovements([]);
      setOrders([]);
      setSelectedOrderId(null);
      setOrderStatusDraft("new");
    } catch {
      setError("No se pudo conectar con el servidor.");
    }
  }

  function updateForm<K extends keyof ProductForm>(
    field: K,
    value: ProductForm[K]
  ) {
    setForm((current) => ({
      ...current,
      [field]: value
    }));
  }

  function startNewProduct() {
    const activeCategories = categories.filter(
      (category) => category.active === 1
    );

    setEditingId(null);
    setForm({
      ...emptyForm,
      categoryId: activeCategories[0]
        ? String(activeCategories[0].id)
        : ""
    });
    setNotice("");
    setError("");
    setShowForm(true);
  }

  function startEditing(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description ?? "",
      price: String(product.price),
      cost: String(product.cost ?? 0),
      categoryId: product.categoryId === null
        ? ""
        : String(product.categoryId),
      stock: String(product.stock),
      minimumStock: String(product.minimumStock ?? 0),
      imageUrl: product.imageUrl ?? "",
      featured: product.featured,
      active: product.active
    });
    setNotice("");
    setError("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const price = Number(form.price);
    const cost = Number(form.cost);
    const stock = Number(form.stock);
    const minimumStock = Number(form.minimumStock);

    if (
      !form.name.trim() ||
      form.price.trim() === "" ||
      form.stock.trim() === "" ||
      !Number.isFinite(price) ||
      !Number.isFinite(cost) ||
      !Number.isInteger(stock) ||
      !Number.isInteger(minimumStock) ||
      price < 0 ||
      cost < 0 ||
      stock < 0 ||
      minimumStock < 0
    ) {
      setError("Revisa el nombre, los precios y las cantidades.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description,
      price,
      cost,
      categoryId: form.categoryId
        ? Number(form.categoryId)
        : null,
      stock,
      minimumStock,
      imageUrl: form.imageUrl.trim() || null,
      featured: form.featured,
      active: form.active
    };

    setSaving(true);

    try {
      const editing = editingId !== null;

      const response = await fetch(
        editing
          ? `/api/admin/products/${editingId}`
          : "/api/admin/products",
        {
          method: editing ? "PUT" : "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const data: MutationResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ??
          data.message ??
          "No se pudo guardar el producto."
        );
      }

      setNotice(
        editing
          ? "Producto actualizado correctamente."
          : "Producto creado correctamente."
      );

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar el producto."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deactivateProduct(product: Product) {
    const confirmed = window.confirm(
      `¿Quieres desactivar el producto "${product.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/products/${product.id}`,
        {
          method: "DELETE",
          credentials: "same-origin"
        }
      );

      const data: MutationResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ?? data.message ?? "No se pudo desactivar el producto."
        );
      }

      setNotice("Producto desactivado correctamente.");
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo desactivar el producto."
      );
    }
  }

  // CATEGORÍAS

  function startNewCategory() {
    setEditingCategoryId(null);
    setCategoryForm(emptyCategoryForm);
    setShowCategoryForm(true);
    setNotice("");
    setError("");
  }

  function startEditingCategory(category: Category) {
    setEditingCategoryId(category.id);
    setCategoryForm({ name: category.name });
    setShowCategoryForm(true);
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelCategoryForm() {
    setShowCategoryForm(false);
    setEditingCategoryId(null);
    setCategoryForm(emptyCategoryForm);
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = categoryForm.name.trim();

    if (!name || name.length > 100) {
      setError("Introduce un nombre de categoría válido (máximo 100 caracteres).");
      return;
    }

    setSavingCategory(true);
    setError("");
    setNotice("");

    try {
      const editing = editingCategoryId !== null;

      const response = await fetch(
        editing
          ? `/api/admin/categories/${editingCategoryId}`
          : "/api/admin/categories",
        {
          method: editing ? "PUT" : "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ name })
        }
      );

      const data: MutationResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ??
          data.message ??
          "No se pudo guardar la categoría."
        );
      }

      setNotice(
        editing
          ? "Categoría actualizada correctamente."
          : "Categoría creada correctamente."
      );

      cancelCategoryForm();
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la categoría."
      );
    } finally {
      setSavingCategory(false);
    }
  }

  async function toggleCategory(category: Category) {
    const isActive = category.active === 1;

    const confirmed = window.confirm(
      isActive
        ? `¿Quieres desactivar la categoría "${category.name}"? Los productos asociados se conservarán, pero dejarán de aparecer en el catálogo público.`
        : `¿Quieres activar nuevamente la categoría "${category.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        isActive
          ? `/api/admin/categories/${category.id}`
          : `/api/admin/categories/${category.id}/activate`,
        {
          method: isActive ? "DELETE" : "PATCH",
          credentials: "same-origin"
        }
      );

      const data: MutationResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ??
          data.message ??
          "No se pudo cambiar el estado de la categoría."
        );
      }

      setNotice(
        isActive
          ? "Categoría desactivada correctamente."
          : "Categoría activada correctamente."
      );

      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cambiar el estado de la categoría."
      );
    }
  }
  // MOVIMIENTOS DE INVENTARIO

  async function saveMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const productId = Number(movementForm.productId);
    const quantity = Number(movementForm.quantity);

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      setError("Selecciona un producto e introduce una cantidad entera mayor que cero.");
      return;
    }

    if (
      movementForm.movementType === "adjustment" &&
      !movementForm.adjustmentDirection
    ) {
      setError("Selecciona si el ajuste aumenta o disminuye el inventario.");
      return;
    }

    setSavingMovement(true);

    try {
      const payload = {
        productId,
        movementType: movementForm.movementType,
        quantity,
        note: movementForm.note.trim(),
        ...(movementForm.movementType === "adjustment"
          ? { adjustmentDirection: movementForm.adjustmentDirection }
          : {})
      };

      const response = await fetch("/api/admin/inventory/movements", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data: MutationResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ??
          data.message ??
          "No se pudo registrar el movimiento."
        );
      }

      setNotice("Movimiento de inventario registrado correctamente.");
      setMovementForm(emptyMovementForm);

      await Promise.all([loadProducts(), loadMovements()]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo registrar el movimiento."
      );
    } finally {
      setSavingMovement(false);
    }
  }

  const activeProducts = products.filter((product) => product.active);
  const inactiveProducts = products.filter((product) => !product.active);

  const lowStockProducts = activeProducts.filter(
    (product) => product.stock <= product.minimumStock
  );

  const activeCategories = categories.filter(
    (category) => category.active === 1
  );

  const filteredMovements = movements.filter((movement) => {
    const matchesType =
      movementFilter === "all" ||
      movement.movement_type === movementFilter;

    const matchesProduct =
      productFilter === "all" ||
      String(movement.product_id) === productFilter;

    return matchesType && matchesProduct;
  });

  const filteredOrders = orders.filter((order) =>
    orderFilter === "all" || order.status === orderFilter
  );

  const newOrdersCount = orders.filter(
    (order) => order.status === "new"
  ).length;

  function formatMovementDate(dateValue: string) {
    const date = new Date(dateValue.replace(" ", "T"));

    if (Number.isNaN(date.getTime())) return dateValue;

    return date.toLocaleString("es", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function movementProductName(movement: Movement) {
    return movement.product_name ??
      products.find((product) => product.id === movement.product_id)?.name ??
      `Producto #${movement.product_id}`;
  }

  if (loading) {
    return (
      <main style={{
        maxWidth: "500px",
        margin: "60px auto",
        padding: "24px",
        textAlign: "center"
      }}>
        <p>Comprobando acceso...</p>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main style={{
        maxWidth: "440px",
        margin: "50px auto",
        padding: "28px",
        background: "#ffffff",
        borderRadius: "14px",
        boxShadow: "0 4px 24px rgba(0,0,0,0.08)"
      }}>
        <h1 style={{ color: "#166534", marginTop: 0 }}>
          Administración
        </h1>

        <p style={{ color: "#6b7280" }}>
          Acceso exclusivo para el administrador de la tienda.
        </p>

        <form onSubmit={handleLogin}>
          <label style={labelStyle}>
            Correo electrónico
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Correo del administrador"
              autoComplete="username"
              required
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Contraseña"
              autoComplete="current-password"
              required
              style={inputStyle}
            />
          </label>

          {error && (
            <p role="alert" style={{ color: "#dc2626" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            style={{
              ...primaryButton,
              width: "100%",
              opacity: loggingIn ? 0.7 : 1
            }}
          >
            {loggingIn ? "Comprobando..." : "Iniciar sesión"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main style={{
      maxWidth: "1100px",
      margin: "0 auto",
      padding: "24px 16px 50px",
      color: "#1f2937"
    }}>
      <header style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "16px",
        marginBottom: "28px"
      }}>
        <div>
          <h1 style={{
            color: "#166534",
            margin: "0 0 6px",
            fontSize: "28px"
          }}>
            Panel de administración
          </h1>
          <p style={{ margin: 0, color: "#6b7280" }}>
            Sesión iniciada como {adminEmail}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          style={{
            ...primaryButton,
            background: "#dc2626"
          }}
        >
          Cerrar sesión
        </button>
      </header>

      {error && (
        <div role="alert" style={{
          background: "#fef2f2",
          color: "#b91c1c",
          padding: "13px",
          borderRadius: "8px",
          marginBottom: "16px"
        }}>
          {error}
        </div>
      )}

      {notice && (
        <div role="status" style={{
          background: "#f0fdf4",
          color: "#166534",
          padding: "13px",
          borderRadius: "8px",
          marginBottom: "16px"
        }}>
          {notice}
        </div>
      )}

      {/* RESUMEN */}

      <section style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        gap: "12px",
        marginBottom: "28px"
      }}>
        {[
          { label: "Productos activos", value: activeProducts.length },
          { label: "Productos inactivos", value: inactiveProducts.length },
          { label: "Stock bajo", value: lowStockProducts.length },
          { label: "Categorías activas", value: activeCategories.length },
          { label: "Pedidos recibidos", value: orders.length },
          { label: "Pedidos nuevos", value: newOrdersCount }
        ].map((item) => (
          <div key={item.label} style={{
            background: "#ffffff",
            border: "1px solid #e5e7eb",
            borderRadius: "12px",
            padding: "18px"
          }}>
            <p style={{
              margin: "0 0 8px",
              color: "#6b7280",
              fontSize: "13px"
            }}>
              {item.label}
            </p>
            <strong style={{
              fontSize: "28px",
              color: "#166534"
            }}>
              {item.value}
            </strong>
          </div>
        ))}
      </section>

      {/* PEDIDOS RECIBIDOS */}

      <section style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "24px"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px"
        }}>
          <div>
            <h2 style={{
              margin: "0 0 5px",
              color: "#166534"
            }}>
              Pedidos recibidos
            </h2>
            <p style={{
              margin: 0,
              color: "#6b7280",
              fontSize: "14px"
            }}>
              Consulta las solicitudes realizadas por tus clientes.
            </p>
          </div>

          <button
            type="button"
            onClick={loadOrders}
            disabled={loadingOrders}
            style={{
              ...primaryButton,
              background: "#2563eb",
              opacity: loadingOrders ? 0.7 : 1
            }}
          >
            {loadingOrders ? "Actualizando..." : "Actualizar pedidos"}
          </button>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "12px",
          marginBottom: "18px"
        }}>
          <label style={labelStyle}>
            Filtrar pedidos
            <select
              value={orderFilter}
              onChange={(event) => setOrderFilter(event.target.value)}
              style={inputStyle}
            >
              <option value="all">Todos los pedidos</option>
              {Object.entries(orderStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {loadingOrders ? (
          <p>Cargando pedidos...</p>
        ) : filteredOrders.length === 0 ? (
          <p style={{
            color: "#6b7280",
            background: "#f9fafb",
            padding: "16px",
            borderRadius: "8px"
          }}>
            {orders.length === 0
              ? "Todavía no hay pedidos registrados."
              : "No hay pedidos que coincidan con el filtro seleccionado."}
          </p>
        ) : (
          <div style={{
            display: "grid",
            gap: "14px"
          }}>
            {filteredOrders.map((order) => {
              const notes = parseDeliveryNotes(order.delivery_notes);
              const isSelected = selectedOrderId === order.id;

              return (
                <article
                  key={order.id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: "12px",
                    padding: "16px",
                    background: isSelected ? "#f0fdf4" : "#ffffff"
                  }}
                >
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: "12px"
                  }}>
                    <div>
                      <h3 style={{
                        margin: "0 0 6px",
                        color: "#166534"
                      }}>
                        Pedido {order.order_number || `#${order.id}`}
                      </h3>

                      <p style={{
                        margin: "0 0 5px",
                        color: "#6b7280",
                        fontSize: "13px"
                      }}>
                        Recibido: {formatDate(order.created_at)}
                      </p>

                      <strong>{order.customer_name}</strong>

                      <p style={{
                        margin: "5px 0",
                        fontSize: "14px"
                      }}>
                        Teléfono: {order.customer_phone}
                      </p>
                    </div>

                    <div style={{
                      textAlign: "right"
                    }}>
                      <span style={{
                        display: "inline-block",
                        padding: "6px 10px",
                        borderRadius: "20px",
                        background: order.status === "new"
                          ? "#dbeafe"
                          : order.status === "delivered"
                            ? "#dcfce7"
                            : order.status === "cancelled"
                              ? "#fee2e2"
                              : "#f3f4f6",
                        color: order.status === "new"
                          ? "#1d4ed8"
                          : order.status === "delivered"
                            ? "#166534"
                            : order.status === "cancelled"
                              ? "#b91c1c"
                              : "#374151",
                        fontSize: "12px",
                        fontWeight: 700
                      }}>
                        {orderStatusLabels[order.status] ?? order.status}
                      </span>

                      <p style={{
                        margin: "10px 0 0",
                        fontSize: "19px",
                        fontWeight: 700,
                        color: "#166534"
                      }}>
                        {formatMoney(order.total_cents)}
                      </p>
                    </div>
                  </div>

                  <div style={{
                    borderTop: "1px solid #e5e7eb",
                    marginTop: "14px",
                    paddingTop: "12px"
                  }}>
                    <p style={{
                      margin: "0 0 5px",
                      fontWeight: 600,
                      fontSize: "14px"
                    }}>
                      Dirección de entrega
                    </p>

                    <p style={{
                      margin: 0,
                      color: "#4b5563",
                      fontSize: "14px"
                    }}>
                      {order.delivery_address}
                      {order.locality ? `, ${order.locality}` : ""}
                    </p>
                  </div>

                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px",
                    marginTop: "14px"
                  }}>
                    <p style={{
                      margin: 0,
                      fontSize: "13px",
                      color: "#6b7280"
                    }}>
                      Pago: {order.payment_method === "cash_on_delivery"
                        ? "Efectivo al recibir"
                        : order.payment_method}
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedOrderId(null);
                        } else {
                          setSelectedOrderId(order.id);
                          setOrderStatusDraft(order.status);
                        }
                      }}
                      style={{
                        ...primaryButton,
                        background: isSelected ? "#6b7280" : "#2563eb",
                        padding: "9px 14px",
                        fontSize: "13px"
                      }}
                    >
                      {isSelected ? "Ocultar detalles" : "Ver detalles"}
                    </button>
                  </div>

                  {isSelected && (
                    <div style={{
                      marginTop: "16px",
                      padding: "16px",
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "10px"
                    }}>
                      <h4 style={{
                        margin: "0 0 12px",
                        color: "#166534"
                      }}>
                        Detalles del pedido
                      </h4>

                      {/* NUEVO: CAMBIAR ESTADO DEL PEDIDO */}

                      <div style={{
                        background: "#f9fafb",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        padding: "14px",
                        marginBottom: "18px"
                      }}>
                        <label style={{
                          ...labelStyle,
                          marginBottom: "12px"
                        }}>
                          Estado del pedido
                          <select
                            value={orderStatusDraft}
                            onChange={(event) =>
                              setOrderStatusDraft(event.target.value)
                            }
                            style={inputStyle}
                          >
                            {Object.entries(orderStatusLabels).map(
                              ([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              )
                            )}
                          </select>
                        </label>

                        <button
                          type="button"
                          onClick={updateOrderStatus}
                          disabled={savingOrderStatus}
                          style={{
                            ...primaryButton,
                            opacity: savingOrderStatus ? 0.7 : 1
                          }}
                        >
                          {savingOrderStatus
                            ? "Guardando..."
                            : "Guardar estado"}
                        </button>
                      </div>

                      <p style={{ fontSize: "14px" }}>
                        <strong>Número de pedido:</strong>{" "}
                        {order.order_number || order.id}
                      </p>

                      <p style={{ fontSize: "14px" }}>
                        <strong>Cliente:</strong> {order.customer_name}
                      </p>

                      <p style={{ fontSize: "14px" }}>
                        <strong>Teléfono:</strong> {order.customer_phone}
                      </p>

                      <p style={{ fontSize: "14px" }}>
                        <strong>Dirección:</strong> {order.delivery_address}
                      </p>

                      {order.locality && (
                        <p style={{ fontSize: "14px" }}>
                          <strong>Municipio o localidad:</strong>{" "}
                          {order.locality}
                        </p>
                      )}

                      {notes.references && (
                        <p style={{ fontSize: "14px" }}>
                          <strong>Referencias:</strong> {notes.references}
                        </p>
                      )}

                      {notes.instructions && (
                        <p style={{ fontSize: "14px" }}>
                          <strong>Instrucciones de entrega:</strong>{" "}
                          {notes.instructions}
                        </p>
                      )}

                      {notes.contactPreference && (
                        <p style={{ fontSize: "14px" }}>
                          <strong>Preferencia de contacto:</strong>{" "}
                          {notes.contactPreference}
                        </p>
                      )}

                      {notes.deliveryDate && (
                        <p style={{ fontSize: "14px" }}>
                          <strong>Fecha solicitada de entrega:</strong>{" "}
                          {notes.deliveryDate}
                        </p>
                      )}

                      <h4 style={{
                        margin: "20px 0 10px",
                        color: "#166534"
                      }}>
                        Productos solicitados
                      </h4>

                      {!order.items || order.items.length === 0 ? (
                        <p style={{
                          color: "#6b7280",
                          fontSize: "14px"
                        }}>
                          No se encontraron artículos para este pedido.
                        </p>
                      ) : (
                        <div style={{ overflowX: "auto" }}>
                          <table style={{
                            width: "100%",
                            borderCollapse: "collapse",
                            fontSize: "13px"
                          }}>
                            <thead>
                              <tr style={{
                                background: "#f3f4f6",
                                textAlign: "left"
                              }}>
                                <th style={{ padding: "10px" }}>Producto</th>
                                <th style={{ padding: "10px" }}>Cantidad</th>
                                <th style={{ padding: "10px" }}>Precio</th>
                                <th style={{ padding: "10px" }}>Importe</th>
                              </tr>
                            </thead>

                            <tbody>
                              {order.items.map((item, index) => (
                                <tr key={item.id ?? index}>
                                  <td style={{
                                    padding: "10px",
                                    borderBottom: "1px solid #e5e7eb"
                                  }}>
                                    {item.product_name ?? "Producto"}
                                  </td>

                                  <td style={{
                                    padding: "10px",
                                    borderBottom: "1px solid #e5e7eb"
                                  }}>
                                    {item.quantity}
                                  </td>

                                  <td style={{
                                    padding: "10px",
                                    borderBottom: "1px solid #e5e7eb"
                                  }}>
                                    {formatMoney(item.unit_price_cents)}
                                  </td>

                                  <td style={{
                                    padding: "10px",
                                    borderBottom: "1px solid #e5e7eb",
                                    fontWeight: 600
                                  }}>
                                    {formatMoney(
                                      item.unit_price_cents * item.quantity
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <div style={{
                        maxWidth: "320px",
                        marginLeft: "auto",
                        marginTop: "16px",
                        fontSize: "14px"
                      }}>
                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: "8px"
                        }}>
                          <span>Subtotal:</span>
                          <strong>{formatMoney(order.subtotal_cents)}</strong>
                        </div>

                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: "8px"
                        }}>
                          <span>Envío:</span>
                          <strong>{formatMoney(order.shipping_cents)}</strong>
                        </div>

                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          borderTop: "1px solid #d1d5db",
                          paddingTop: "10px",
                          fontSize: "17px",
                          color: "#166534"
                        }}>
                          <strong>Total:</strong>
                          <strong>{formatMoney(order.total_cents)}</strong>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <p style={{
          color: "#6b7280",
          fontSize: "12px",
          marginTop: "14px"
        }}>
          Se muestran los pedidos devueltos por el servidor, hasta el límite
          configurado actualmente.
        </p>
      </section>

      {/* GESTIÓN DE CATEGORÍAS */}

      <section style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "24px"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px"
        }}>
          <div>
            <h2 style={{ margin: "0 0 5px", color: "#166534" }}>
              Gestión de categorías
            </h2>
            <p style={{ margin: 0, color: "#6b7280", fontSize: "14px" }}>
              Crea, edita y administra las categorías de la tienda.
            </p>
          </div>

          <button
            type="button"
            onClick={startNewCategory}
            style={primaryButton}
          >
            Nueva categoría
          </button>
        </div>

        {showCategoryForm && (
          <form
            onSubmit={saveCategory}
            style={{
              background: "#f9fafb",
              padding: "16px",
              borderRadius: "10px",
              marginBottom: "18px"
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              {editingCategoryId !== null
                ? "Editar categoría"
                : "Crear categoría"}
            </h3>

            <label style={labelStyle}>
              Nombre de la categoría
              <input
                type="text"
                value={categoryForm.name}
                onChange={(event) =>
                  setCategoryForm({ name: event.target.value })
                }
                placeholder="Ej. Alimentos"
                maxLength={100}
                required
                style={inputStyle}
              />
            </label>

            <div style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap"
            }}>
              <button
                type="submit"
                disabled={savingCategory}
                style={{
                  ...primaryButton,
                  opacity: savingCategory ? 0.7 : 1
                }}
              >
                {savingCategory ? "Guardando..." : "Guardar categoría"}
              </button>

              <button
                type="button"
                onClick={cancelCategoryForm}
                style={{
                  ...primaryButton,
                  background: "#6b7280"
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "12px"
        }}>
          {categories.map((category) => {
            const isActive = category.active === 1;

            return (
              <div
                key={category.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: "10px",
                  padding: "14px",
                  background: isActive ? "#ffffff" : "#f9fafb"
                }}
              >
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "8px",
                  alignItems: "center"
                }}>
                  <strong>{category.name}</strong>

                  <span style={{
                    fontSize: "12px",
                    color: isActive ? "#15803d" : "#dc2626",
                    fontWeight: 600
                  }}>
                    {isActive ? "Activa" : "Inactiva"}
                  </span>
                </div>

                <p style={{
                  fontSize: "12px",
                  color: "#6b7280",
                  margin: "8px 0 12px"
                }}>
                  ID: {category.id}
                </p>

                <div style={{
                  display: "flex",
                  gap: "8px",
                  flexWrap: "wrap"
                }}>
                  <button
                    type="button"
                    onClick={() => startEditingCategory(category)}
                    style={{
                      ...primaryButton,
                      padding: "8px 12px",
                      background: "#2563eb",
                      fontSize: "13px"
                    }}
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleCategory(category)}
                    style={{
                      ...primaryButton,
                      padding: "8px 12px",
                      background: isActive ? "#dc2626" : "#15803d",
                      fontSize: "13px"
                    }}
                  >
                    {isActive ? "Desactivar" : "Activar"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {categories.length === 0 && (
          <p style={{ color: "#6b7280" }}>
            Todavía no hay categorías registradas.
          </p>
        )}
      </section>

      {/* GESTIÓN DE INVENTARIO */}

      <section style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "24px"
      }}>
        <h2 style={{
          color: "#166534",
          marginTop: 0
        }}>
          Gestión de inventario
        </h2>

        <p style={{
          color: "#6b7280",
          fontSize: "14px"
        }}>
          Registra entradas, salidas, ventas, devoluciones y ajustes de existencias.
        </p>

        <form onSubmit={saveMovement}>
          <label style={labelStyle}>
            Producto
            <select
              value={movementForm.productId}
              onChange={(event) =>
                setMovementForm((current) => ({
                  ...current,
                  productId: event.target.value
                }))
              }
              required
              style={inputStyle}
            >
              <option value="">Selecciona un producto</option>

              {activeProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — Stock actual: {product.stock}
                </option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            Tipo de movimiento
            <select
              value={movementForm.movementType}
              onChange={(event) =>
                setMovementForm((current) => ({
                  ...current,
                  movementType: event.target.value as MovementType
                }))
              }
              style={inputStyle}
            >
              {Object.entries(movementLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          {movementForm.movementType === "adjustment" && (
            <label style={labelStyle}>
              Dirección del ajuste
              <select
                value={movementForm.adjustmentDirection}
                onChange={(event) =>
                  setMovementForm((current) => ({
                    ...current,
                    adjustmentDirection: event.target.value as
                      "increase" | "decrease"
                  }))
                }
                style={inputStyle}
              >
                <option value="increase">Aumentar existencias</option>
                <option value="decrease">Disminuir existencias</option>
              </select>
            </label>
          )}

          <label style={labelStyle}>
            Cantidad
            <input
              type="number"
              min="1"
              step="1"
              value={movementForm.quantity}
              onChange={(event) =>
                setMovementForm((current) => ({
                  ...current,
                  quantity: event.target.value
                }))
              }
              required
              style={inputStyle}
            />
          </label>

          <label style={labelStyle}>
            Nota o descripción (opcional)
            <textarea
              value={movementForm.note}
              onChange={(event) =>
                setMovementForm((current) => ({
                  ...current,
                  note: event.target.value
                }))
              }
              placeholder="Ej. Compra de mercancía al proveedor"
              rows={3}
              style={{
                ...inputStyle,
                resize: "vertical"
              }}
            />
          </label>

          <button
            type="submit"
            disabled={savingMovement || activeProducts.length === 0}
            style={{
              ...primaryButton,
              opacity: savingMovement || activeProducts.length === 0
                ? 0.6
                : 1
            }}
          >
            {savingMovement
              ? "Registrando movimiento..."
              : "Registrar movimiento"}
          </button>

          {activeProducts.length === 0 && (
            <p style={{ color: "#dc2626", fontSize: "13px" }}>
              Necesitas tener productos activos para registrar movimientos.
            </p>
          )}
        </form>
      </section>

      {/* ESTADO ACTUAL DEL INVENTARIO */}

      <section style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "24px"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "16px"
        }}>
          <h2 style={{
            color: "#166534",
            margin: 0
          }}>
            Estado actual del inventario
          </h2>

          <button
            type="button"
            onClick={loadProducts}
            disabled={loadingProducts}
            style={{
              ...primaryButton,
              background: "#2563eb"
            }}
          >
            {loadingProducts ? "Actualizando..." : "Actualizar"}
          </button>
        </div>

        {loadingProducts ? (
          <p>Cargando inventario...</p>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
            gap: "12px"
          }}>
            {activeProducts.map((product) => {
              const isLow = product.stock <= product.minimumStock;

              return (
                <div
                  key={product.id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: "10px",
                    padding: "14px",
                    background: isLow ? "#fff7ed" : "#f9fafb"
                  }}
                >
                  <strong>{product.name}</strong>

                  <p style={{
                    margin: "8px 0",
                    color: "#6b7280",
                    fontSize: "13px"
                  }}>
                    Stock mínimo: {product.minimumStock}
                  </p>

                  <p style={{
                    margin: "4px 0",
                    fontSize: "22px",
                    fontWeight: 700,
                    color: isLow ? "#dc2626" : "#15803d"
                  }}>
                    {product.stock} unidades
                  </p>

                  <span style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: isLow ? "#c2410c" : "#15803d"
                  }}>
                    {isLow ? "Stock bajo" : "Existencias suficientes"}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {activeProducts.length === 0 && !loadingProducts && (
          <p style={{ color: "#6b7280" }}>
            No hay productos activos en el inventario.
          </p>
        )}
      </section>

      {/* HISTORIAL DE MOVIMIENTOS */}

      <section style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "24px"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "16px"
        }}>
          <div>
            <h2 style={{
              color: "#166534",
              margin: "0 0 5px"
            }}>
              Historial de movimientos
            </h2>

            <p style={{
              color: "#6b7280",
              fontSize: "13px",
              margin: 0
            }}>
              Consulta los cambios realizados en las existencias.
            </p>
          </div>

          <button
            type="button"
            onClick={loadMovements}
            disabled={loadingMovements}
            style={{
              ...primaryButton,
              background: "#2563eb"
            }}
          >
            {loadingMovements ? "Cargando..." : "Actualizar historial"}
          </button>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "12px",
          marginBottom: "18px"
        }}>
          <label style={labelStyle}>
            Filtrar por movimiento
            <select
              value={movementFilter}
              onChange={(event) => setMovementFilter(event.target.value)}
              style={inputStyle}
            >
              <option value="all">Todos los movimientos</option>

              {Object.entries(movementLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label style={labelStyle}>
            Filtrar por producto
            <select
              value={productFilter}
              onChange={(event) => setProductFilter(event.target.value)}
              style={inputStyle}
            >
              <option value="all">Todos los productos</option>

              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loadingMovements ? (
          <p>Cargando historial...</p>
        ) : filteredMovements.length === 0 ? (
          <p style={{
            color: "#6b7280",
            background: "#f9fafb",
            padding: "16px",
            borderRadius: "8px"
          }}>
            No hay movimientos que coincidan con los filtros seleccionados.
          </p>
        ) : (
          <div style={{
            overflowX: "auto",
            width: "100%"
          }}>
            <table style={{
              width: "100%",
              minWidth: "650px",
              borderCollapse: "collapse",
              fontSize: "13px"
            }}>
              <thead>
                <tr style={{
                  background: "#f3f4f6",
                  textAlign: "left"
                }}>
                  {[
                    "Fecha",
                    "Producto",
                    "Movimiento",
                    "Cantidad",
                    "Stock anterior",
                    "Stock nuevo",
                    "Responsable",
                    "Nota"
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: "12px 10px",
                        borderBottom: "1px solid #e5e7eb",
                        whiteSpace: "nowrap"
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredMovements.map((movement) => (
                  <tr key={movement.id}>
                    <td style={{
                      padding: "12px 10px",
                      borderBottom: "1px solid #e5e7eb",
                      whiteSpace: "nowrap"
                    }}>
                      {formatMovementDate(movement.created_at)}
                    </td>

                    <td style={{
                      padding: "12px 10px",
                      borderBottom: "1px solid #e5e7eb"
                    }}>
                      {movementProductName(movement)}
                    </td>

                    <td style={{
                      padding: "12px 10px",
                      borderBottom: "1px solid #e5e7eb"
                    }}>
                      {movementLabels[movement.movement_type] ??
                        movement.movement_type}
                    </td>

                    <td style={{
                      padding: "12px 10px",
                      borderBottom: "1px solid #e5e7eb"
                    }}>
                      {movement.quantity}
                    </td>

                    <td style={{
                      padding: "12px 10px",
                      borderBottom: "1px solid #e5e7eb"
                    }}>
                      {movement.previous_stock}
                    </td>

                    <td style={{
                      padding: "12px 10px",
                      borderBottom: "1px solid #e5e7eb",
                      fontWeight: 700
                    }}>
                      {movement.new_stock}
                    </td>

                    <td style={{
                      padding: "12px 10px",
                      borderBottom: "1px solid #e5e7eb"
                    }}>
                      {movement.performed_by ?? "—"}
                    </td>

                    <td style={{
                      padding: "12px 10px",
                      borderBottom: "1px solid #e5e7eb"
                    }}>
                      {movement.note ?? movement.notes ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p style={{
          color: "#6b7280",
          fontSize: "12px",
          marginTop: "14px"
        }}>
          Mostrando hasta 100 movimientos recientes. Los filtros se aplican
          sobre los movimientos cargados.
        </p>
      </section>

      {/* GESTIÓN DE PRODUCTOS */}

      <section style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "24px"
      }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px"
        }}>
          <div>
            <h2 style={{
              color: "#166534",
              margin: "0 0 5px"
            }}>
              Gestión de productos
            </h2>

            <p style={{
              color: "#6b7280",
              fontSize: "14px",
              margin: 0
            }}>
              Administra los productos, precios, costes y existencias.
            </p>
          </div>

          <button
            type="button"
            onClick={startNewProduct}
            style={primaryButton}
          >
            Nuevo producto
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={saveProduct}
            style={{
              background: "#f9fafb",
              padding: "18px",
              borderRadius: "10px",
              marginBottom: "22px"
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              {editingId !== null ? "Editar producto" : "Crear producto"}
            </h3>

            <label style={labelStyle}>
              Nombre del producto
              <input
                type="text"
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
                required
                style={inputStyle}
              />
            </label>

            <label style={labelStyle}>
              Descripción
              <textarea
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
                rows={3}
                style={{
                  ...inputStyle,
                  resize: "vertical"
                }}
              />
            </label>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px"
            }}>
              <label style={labelStyle}>
                Precio de venta
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => updateForm("price", event.target.value)}
                  required
                  style={inputStyle}
                />
              </label>

              <label style={labelStyle}>
                Coste de compra
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.cost}
                  onChange={(event) => updateForm("cost", event.target.value)}
                  required
                  style={inputStyle}
                />
              </label>

              <label style={labelStyle}>
                Existencias
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(event) => updateForm("stock", event.target.value)}
                  required
                  style={inputStyle}
                />
              </label>

              <label style={labelStyle}>
                Stock mínimo
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.minimumStock}
                  onChange={(event) =>
                    updateForm("minimumStock", event.target.value)
                  }
                  required
                  style={inputStyle}
                />
              </label>
            </div>

            <label style={labelStyle}>
              Categoría
              <select
                value={form.categoryId}
                onChange={(event) =>
                  updateForm("categoryId", event.target.value)
                }
                style={inputStyle}
              >
                <option value="">Sin categoría</option>

                {activeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={labelStyle}>
              Dirección de la imagen del producto
              <input
                type="url"
                value={form.imageUrl}
                onChange={(event) =>
                  updateForm("imageUrl", event.target.value)
                }
                placeholder="https://..."
                style={inputStyle}
              />
            </label>

            {form.imageUrl.trim() && (
              <div style={{ marginBottom: "16px" }}>
                <p style={{
                  fontSize: "13px",
                  color: "#6b7280"
                }}>
                  Vista previa:
                </p>

                <img
                  src={form.imageUrl}
                  alt="Vista previa del producto"
                  style={{
                    width: "120px",
                    height: "120px",
                    objectFit: "contain",
                    borderRadius: "8px",
                    background: "#ffffff",
                    border: "1px solid #e5e7eb"
                  }}
                />
              </div>
            )}

            <label style={{
              ...labelStyle,
              display: "flex",
              alignItems: "center",
              gap: "10px"
            }}>
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(event) =>
                  updateForm("featured", event.target.checked)
                }
              />
              Producto destacado
            </label>

            <label style={{
              ...labelStyle,
              display: "flex",
              alignItems: "center",
              gap: "10px"
            }}>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) =>
                  updateForm("active", event.target.checked)
                }
              />
              Producto activo
            </label>

            <div style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap"
            }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  ...primaryButton,
                  opacity: saving ? 0.7 : 1
                }}
              >
                {saving ? "Guardando..." : "Guardar producto"}
              </button>

              <button
                type="button"
                onClick={cancelForm}
                style={{
                  ...primaryButton,
                  background: "#6b7280"
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {loadingProducts ? (
          <p>Cargando productos...</p>
        ) : products.length === 0 ? (
          <p style={{ color: "#6b7280" }}>
            Todavía no hay productos registrados.
          </p>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "14px"
          }}>
            {products.map((product) => (
              <article
                key={product.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: "12px",
                  padding: "14px",
                  background: "#ffffff",
                  opacity: product.active ? 1 : 0.65
                }}
              >
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    style={{
                      width: "100%",
                      height: "150px",
                      objectFit: "contain",
                      background: "#f9fafb",
                      borderRadius: "8px",
                      marginBottom: "12px"
                    }}
                  />
                ) : (
                  <div style={{
                    height: "150px",
                    background: "#f3f4f6",
                    borderRadius: "8px",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    color: "#9ca3af",
                    marginBottom: "12px"
                  }}>
                    Sin imagen
                  </div>
                )}

                <h3 style={{
                  margin: "0 0 8px",
                  color: "#166534"
                }}>
                  {product.name}
                </h3>

                <p style={{
                  color: "#6b7280",
                  fontSize: "13px",
                  margin: "0 0 8px"
                }}>
                  {product.category || "Sin categoría"}
                </p>

                <p style={{
                  fontSize: "13px",
                  color: "#6b7280"
                }}>
                  {product.description || "Sin descripción"}
                </p>

                <p style={{ margin: "6px 0" }}>
                  Precio: <strong>${product.price.toFixed(2)}</strong>
                </p>

                <p style={{ margin: "6px 0" }}>
                  Coste: <strong>${product.cost.toFixed(2)}</strong>
                </p>

                <p style={{ margin: "6px 0" }}>
                  Existencias: <strong>{product.stock}</strong>
                </p>

                <p style={{
                  fontSize: "12px",
                  color: product.active ? "#15803d" : "#dc2626",
                  fontWeight: 600
                }}>
                  {product.active ? "Activo" : "Inactivo"}
                  {product.featured ? " · Destacado" : ""}
                </p>

                <div style={{
                  display: "flex",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginTop: "12px"
                }}>
                  <button
                    type="button"
                    onClick={() => startEditing(product)}
                    style={{
                      ...primaryButton,
                      background: "#2563eb",
                      padding: "9px 12px",
                      fontSize: "13px"
                    }}
                  >
                    Editar
                  </button>

                  {product.active && (
                    <button
                      type="button"
                      onClick={() => deactivateProduct(product)}
                      style={{
                        ...primaryButton,
                        background: "#dc2626",
                        padding: "9px 12px",
                        fontSize: "13px"
                      }}
                    >
                      Desactivar
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
