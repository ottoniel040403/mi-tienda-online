import { useEffect, useState, type FormEvent } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Tags,
  Warehouse,
  Users,
  BarChart3,
  Settings,
  Menu,
  X,
  LogOut,
  RefreshCw,
  Plus,
  ChevronRight,
  AlertTriangle,
  TrendingUp,
  Boxes,
  Truck
} from "lucide-react";

interface SessionResponse {
  success?: boolean;
  authenticated?: boolean;
  email?: string;
  error?: string;
  message?: string;
}

interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  cost: number;
  categoryId: number | null;
  category: string | null;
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
  success?: boolean;
  products?: Product[];
  error?: string;
  message?: string;
}

interface CategoriesResponse {
  success?: boolean;
  categories?: Category[];
  error?: string;
  message?: string;
}

interface MutationResponse {
  success?: boolean;
  error?: string;
  message?: string;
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
  note?: string;
  notes?: string;
  performed_by?: string;
  created_at: string;
}

interface MovementsResponse {
  success?: boolean;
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

interface OrderItem {
  id?: number;
  product_id?: number;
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
  locality?: string;
  delivery_notes?: string;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  payment_method: string;
  status: string;
  created_at: string;
  items: OrderItem[];
}

interface OrdersResponse {
  success?: boolean;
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

type AdminSection =
  | "overview"
  | "orders"
  | "products"
  | "categories"
  | "inventory"
  | "customers"
  | "reports"
  | "settings";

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

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: "14px",
  padding: "20px",
  marginBottom: "18px",
  boxShadow: "0 2px 8px rgba(15, 23, 42, 0.035)"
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

function formatMoney(cents: number): string {
  return `$${((cents ?? 0) / 100).toFixed(2)}`;
}

function parseDeliveryNotes(value?: string): DeliveryNotes {
  if (!value) return {};

  try {
    return JSON.parse(value) as DeliveryNotes;
  } catch {
    return {};
  }
}

function formatDate(value: string): string {
  if (!value) return "—";

  const date = new Date(
    value.includes("T") ? value : value.replace(" ", "T")
  );

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("es", {
    year: "numeric",
    month: "short",
    day: "numeric",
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
  const [notice, setNotice] = useState("");

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingCategoryId, setEditingCategoryId] =
    useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [categoryForm, setCategoryForm] =
    useState<CategoryForm>(emptyCategoryForm);

  const [movements, setMovements] = useState<Movement[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [savingMovement, setSavingMovement] = useState(false);
  const [movementForm, setMovementForm] =
    useState<MovementForm>(emptyMovementForm);
  const [movementFilter, setMovementFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderFilter, setOrderFilter] = useState("all");
  const [selectedOrderId, setSelectedOrderId] =
    useState<number | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] = useState("new");
  const [savingOrderStatus, setSavingOrderStatus] = useState(false);

  const [activeSection, setActiveSection] =
    useState<AdminSection>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const selectSection = (section: AdminSection) => {
    setActiveSection(section);
    setSidebarOpen(false);
    setError("");
    setNotice("");
  };

  const navigation = [
    {
      id: "overview" as AdminSection,
      label: "Resumen",
      icon: LayoutDashboard
    },
    {
      id: "orders" as AdminSection,
      label: "Pedidos",
      icon: ShoppingBag
    },
    {
      id: "products" as AdminSection,
      label: "Productos",
      icon: Package
    },
    {
      id: "categories" as AdminSection,
      label: "Categorías",
      icon: Tags
    },
    {
      id: "inventory" as AdminSection,
      label: "Inventario",
      icon: Warehouse
    },
    {
      id: "customers" as AdminSection,
      label: "Clientes",
      icon: Users
    },
    {
      id: "reports" as AdminSection,
      label: "Reportes",
      icon: BarChart3
    },
    {
      id: "settings" as AdminSection,
      label: "Configuración",
      icon: Settings
    }
  ];

  // En la siguiente parte continúan las funciones y conexiones con el servidor.
  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/admin/session", {
          credentials: "include"
        });

        const data = await response.json() as SessionResponse;

        if (!mounted) return;

        if (response.ok && data.authenticated) {
          setAuthenticated(true);
          setAdminEmail(data.email ?? "");
        } else {
          setAuthenticated(false);
        }
      } catch {
        if (mounted) {
          setAuthenticated(false);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    checkSession();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!authenticated) return;

    loadProducts();
    loadOrders();
    loadMovements();
  }, [authenticated]);

  async function loadProducts() {
    setLoadingProducts(true);

    try {
      const response = await fetch("/api/admin/products", {
        credentials: "include"
      });

      const data = await response.json() as ProductsResponse;

      if (!response.ok) {
        throw new Error(data.error || data.message || "No se pudieron cargar los productos.");
      }

      setProducts(data.products ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al cargar los productos."
      );
    } finally {
      setLoadingProducts(false);
    }

    try {
      const response = await fetch("/api/admin/categories", {
        credentials: "include"
      });

      const data = await response.json() as CategoriesResponse;

      if (!response.ok) {
        throw new Error(data.error || data.message || "No se pudieron cargar las categorías.");
      }

      setCategories(data.categories ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al cargar las categorías."
      );
    }
  }

  async function loadOrders() {
    setLoadingOrders(true);

    try {
      const response = await fetch("/api/admin/orders", {
        credentials: "include"
      });

      const data = await response.json() as OrdersResponse;

      if (!response.ok) {
        throw new Error(data.error || data.message || "No se pudieron cargar los pedidos.");
      }

      setOrders(data.orders ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al cargar los pedidos."
      );
    } finally {
      setLoadingOrders(false);
    }
  }

  async function loadMovements() {
    setLoadingMovements(true);

    try {
      const response = await fetch(
        "/api/admin/inventory/movements?limit=100",
        {
          credentials: "include"
        }
      );

      const data = await response.json() as MovementsResponse;

      if (!response.ok) {
        throw new Error(data.error || data.message || "No se pudo cargar el historial.");
      }

      setMovements(data.movements ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al cargar los movimientos."
      );
    } finally {
      setLoadingMovements(false);
    }
  }

  async function updateOrderStatus() {
    if (selectedOrderId === null) return;

    setSavingOrderStatus(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/orders/${selectedOrderId}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            status: orderStatusDraft
          })
        }
      );

      const data = await response.json() as MutationResponse;

      if (!response.ok || data.success === false) {
        throw new Error(
          data.error || data.message || "No se pudo actualizar el pedido."
        );
      }

      setNotice("El estado del pedido se actualizó correctamente.");
      await loadOrders();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al actualizar el pedido."
      );
    } finally {
      setSavingOrderStatus(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoggingIn(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          password
        })
      });

      const data = await response.json() as SessionResponse;

      if (!response.ok || data.success === false) {
        throw new Error(
          data.error || data.message || "No se pudo iniciar sesión."
        );
      }

      setAuthenticated(true);
      setAdminEmail(data.email ?? email);
      setPassword("");
      setNotice("Sesión iniciada correctamente.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al iniciar sesión."
      );
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    setError("");
    setNotice("");

    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "include"
      });
    } catch {
      // La sesión local se cierra aunque falle la petición.
    }

    setAuthenticated(false);
    setAdminEmail("");
    setProducts([]);
    setCategories([]);
    setOrders([]);
    setMovements([]);
    setActiveSection("overview");
    setSidebarOpen(false);
  }

  function updateForm<K extends keyof ProductForm>(
    field: K,
    value: ProductForm[K]
  ) {
    setForm(current => ({
      ...current,
      [field]: value
    }));
  }

  function startNewProduct() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
    setNotice("");
  }

  function startEditing(product: Product) {
    setEditingId(product.id);

    setForm({
      name: product.name,
      description: product.description ?? "",
      price: String(product.price),
      cost: String(product.cost),
      categoryId: product.categoryId
        ? String(product.categoryId)
        : "",
      stock: String(product.stock),
      minimumStock: String(product.minimumStock),
      imageUrl: product.imageUrl ?? "",
      featured: Boolean(product.featured),
      active: Boolean(product.active)
    });

    setShowForm(true);
    setError("");
    setNotice("");
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    const price = Number(form.price);
    const cost = Number(form.cost);
    const stock = Number(form.stock);
    const minimumStock = Number(form.minimumStock);

    if (
      !Number.isFinite(price) ||
      !Number.isFinite(cost) ||
      !Number.isInteger(stock) ||
      !Number.isInteger(minimumStock) ||
      price < 0 ||
      cost < 0 ||
      stock < 0 ||
      minimumStock < 0
    ) {
      setError("Comprueba que los precios y las cantidades sean válidos.");
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price,
      cost,
      categoryId: form.categoryId
        ? Number(form.categoryId)
        : null,
      stock,
      minimumStock,
      imageUrl: form.imageUrl.trim(),
      featured: form.featured,
      active: form.active
    };

    try {
      const isEditing = editingId !== null;

      const response = await fetch(
        isEditing
          ? `/api/admin/products/${editingId}`
          : "/api/admin/products",
        {
          method: isEditing ? "PUT" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json() as MutationResponse;

      if (!response.ok || data.success === false) {
        throw new Error(
          data.error || data.message || "No se pudo guardar el producto."
        );
      }

      setNotice(
        isEditing
          ? "Producto actualizado correctamente."
          : "Producto creado correctamente."
      );

      cancelForm();
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al guardar el producto."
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
          credentials: "include"
        }
      );

      const data = await response.json() as MutationResponse;

      if (!response.ok || data.success === false) {
        throw new Error(
          data.error || data.message || "No se pudo desactivar el producto."
        );
      }

      setNotice("Producto desactivado correctamente.");
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al desactivar el producto."
      );
    }
  }

  function startNewCategory() {
    setEditingCategoryId(null);
    setCategoryForm(emptyCategoryForm);
    setShowCategoryForm(true);
    setError("");
    setNotice("");
  }

  function startEditingCategory(category: Category) {
    setEditingCategoryId(category.id);
    setCategoryForm({
      name: category.name
    });
    setShowCategoryForm(true);
    setError("");
    setNotice("");
  }

  function cancelCategoryForm() {
    setShowCategoryForm(false);
    setEditingCategoryId(null);
    setCategoryForm(emptyCategoryForm);
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = categoryForm.name.trim();

    if (!name) {
      setError("Escribe el nombre de la categoría.");
      return;
    }

    setSavingCategory(true);
    setError("");
    setNotice("");

    try {
      const isEditing = editingCategoryId !== null;

      const response = await fetch(
        isEditing
          ? `/api/admin/categories/${editingCategoryId}`
          : "/api/admin/categories",
        {
          method: isEditing ? "PUT" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name
          })
        }
      );

      const data = await response.json() as MutationResponse;

      if (!response.ok || data.success === false) {
        throw new Error(
          data.error || data.message || "No se pudo guardar la categoría."
        );
      }

      setNotice(
        isEditing
          ? "Categoría actualizada correctamente."
          : "Categoría creada correctamente."
      );

      cancelCategoryForm();
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al guardar la categoría."
      );
    } finally {
      setSavingCategory(false);
    }
  }

  async function toggleCategory(category: Category) {
    const isActive = category.active === 1;

    const confirmed = window.confirm(
      isActive
        ? `¿Quieres desactivar la categoría "${category.name}"?`
        : `¿Quieres activar la categoría "${category.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/categories/${category.id}/activate`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            active: !isActive
          })
        }
      );

      const data = await response.json() as MutationResponse;

      if (!response.ok || data.success === false) {
        throw new Error(
          data.error || data.message || "No se pudo cambiar la categoría."
        );
      }

      setNotice(
        isActive
          ? "Categoría desactivada."
          : "Categoría activada."
      );

      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al cambiar la categoría."
      );
    }
  }

  async function saveMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const quantity = Number(movementForm.quantity);
    const productId = Number(movementForm.productId);

    if (
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      !Number.isInteger(productId) ||
      productId <= 0
    ) {
      setError("Selecciona un producto e introduce una cantidad válida.");
      return;
    }

    setSavingMovement(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        "/api/admin/inventory/movements",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            productId,
            movementType: movementForm.movementType,
            quantity,
            note: movementForm.note.trim(),
            adjustmentDirection: movementForm.adjustmentDirection
          })
        }
      );

      const data = await response.json() as MutationResponse;

      if (!response.ok || data.success === false) {
        throw new Error(
          data.error || data.message || "No se pudo registrar el movimiento."
        );
      }

      setNotice("Movimiento de inventario registrado correctamente.");
      setMovementForm(emptyMovementForm);

      await Promise.all([
        loadProducts(),
        loadMovements()
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error al registrar el movimiento."
      );
    } finally {
      setSavingMovement(false);
    }
  }

  // En la parte 3 continúan los cálculos, filtros y presentación del panel.
  const activeProducts = products.filter(product => product.active);

  const inactiveProducts = products.filter(product => !product.active);

  const lowStockProducts = activeProducts.filter(
    product => product.stock <= product.minimumStock
  );

  const activeCategories = categories.filter(
    category => category.active === 1
  );

  const newOrdersCount = orders.filter(
    order => order.status === "new"
  ).length;

  const filteredOrders = orders.filter(order => {
    if (orderFilter === "all") return true;
    return order.status === orderFilter;
  });

  const filteredMovements = movements.filter(movement => {
    const matchesType =
      movementFilter === "all" ||
      movement.movement_type === movementFilter;

    const matchesProduct =
      productFilter === "all" ||
      String(movement.product_id) === productFilter;

    return matchesType && matchesProduct;
  });

  function formatMovementDate(value: string): string {
    return formatDate(value);
  }

  function movementProductName(movement: Movement): string {
    if (movement.product_name) {
      return movement.product_name;
    }

    const product = products.find(
      item => item.id === movement.product_id
    );

    return product?.name ?? `Producto #${movement.product_id}`;
  }

  const sectionTitles: Record<AdminSection, string> = {
    overview: "Resumen general",
    orders: "Gestión de pedidos",
    products: "Gestión de productos",
    categories: "Categorías",
    inventory: "Control de inventario",
    customers: "Gestión de clientes",
    reports: "Reportes y estadísticas",
    settings: "Configuración de la tienda"
  };

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: "12px",
        background: "#f8fafc",
        color: "#166534"
      }}>
        <RefreshCw size={32} />
        <strong>Comprobando acceso al panel...</strong>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <main style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        background: "linear-gradient(135deg, #dcfce7, #f8fafc)"
      }}>
        <section style={{
          width: "100%",
          maxWidth: "420px",
          background: "#ffffff",
          padding: "28px",
          borderRadius: "16px",
          boxShadow: "0 12px 35px rgba(0,0,0,0.08)"
        }}>
          <div style={{
            width: "58px",
            height: "58px",
            borderRadius: "15px",
            background: "#15803d",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
            marginBottom: "18px"
          }}>
            <ShoppingBag size={30} />
          </div>

          <h1 style={{
            margin: "0 0 8px",
            color: "#166534",
            fontSize: "25px"
          }}>
            Administración
          </h1>

          <p style={{
            color: "#6b7280",
            marginBottom: "24px"
          }}>
            Inicia sesión para administrar tu tienda.
          </p>

          {error && (
            <div style={{
              padding: "12px",
              background: "#fee2e2",
              color: "#b91c1c",
              borderRadius: "8px",
              marginBottom: "16px",
              fontSize: "14px"
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <label style={labelStyle}>
              Correo electrónico
              <input
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                autoComplete="username"
                required
                style={inputStyle}
                placeholder="admin@mitienda.com"
              />
            </label>

            <label style={labelStyle}>
              Contraseña
              <input
                type="password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                style={inputStyle}
                placeholder="Introduce tu contraseña"
              />
            </label>

            <button
              type="submit"
              disabled={loggingIn}
              style={{
                ...primaryButton,
                width: "100%",
                padding: "14px",
                opacity: loggingIn ? 0.7 : 1
              }}
            >
              {loggingIn ? "Iniciando sesión..." : "Entrar al panel"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-layout">
      <style>{`
        * {
          box-sizing: border-box;
        }

        .admin-layout {
          min-height: 100vh;
          background: #f8fafc;
          color: #1f2937;
          font-family: Arial, Helvetica, sans-serif;
        }

        .admin-sidebar {
          position: fixed;
          left: 0;
          top: 0;
          bottom: 0;
          width: 250px;
          background: #ffffff;
          border-right: 1px solid #e5e7eb;
          z-index: 30;
          display: flex;
          flex-direction: column;
        }

        .admin-brand {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 23px 18px;
          border-bottom: 1px solid #e5e7eb;
        }

        .admin-brand-icon {
          width: 43px;
          height: 43px;
          border-radius: 12px;
          background: #15803d;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .admin-brand-title {
          font-size: 17px;
          font-weight: 800;
          color: #166534;
        }

        .admin-brand-subtitle {
          font-size: 11px;
          color: #9ca3af;
          margin-top: 3px;
        }

        .admin-nav {
          padding: 17px 11px;
          overflow-y: auto;
          flex: 1;
        }

        .admin-nav-button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 13px;
          margin-bottom: 5px;
          border: none;
          border-radius: 9px;
          background: transparent;
          color: #64748b;
          font-size: 14px;
          font-weight: 600;
          text-align: left;
          cursor: pointer;
          transition: background 0.2s, color 0.2s;
        }

        .admin-nav-button:hover {
          background: #f0fdf4;
          color: #15803d;
        }

        .admin-nav-button.active {
          background: #dcfce7;
          color: #166534;
        }

        .admin-nav-soon {
          margin-left: auto;
          font-size: 9px;
          color: #9ca3af;
          background: #f3f4f6;
          padding: 3px 5px;
          border-radius: 5px;
        }

        .admin-sidebar-bottom {
          padding: 14px;
          border-top: 1px solid #e5e7eb;
        }

        .admin-logout {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px;
          background: #fff1f2;
          color: #be123c;
          border: none;
          border-radius: 9px;
          font-weight: 700;
          cursor: pointer;
        }

        .admin-main {
          margin-left: 250px;
          min-height: 100vh;
          padding: 26px;
          max-width: 1800px;
        }

        .admin-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 25px;
        }

        .admin-page-title {
          margin: 0;
          color: #166534;
          font-size: 25px;
        }

        .admin-page-subtitle {
          color: #9ca3af;
          font-size: 13px;
          margin: 6px 0 0;
        }

        .admin-menu-button {
          display: none;
          border: 1px solid #e5e7eb;
          background: #ffffff;
          color: #166534;
          padding: 10px;
          border-radius: 9px;
          cursor: pointer;
        }

        .admin-stat-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 20px;
        }

        .admin-stat-card {
          background: #ffffff;
          padding: 19px;
          border-radius: 12px;
          border: 1px solid #e5e7eb;
        }

        .admin-stat-card p {
          color: #64748b;
          font-size: 13px;
          margin: 0 0 9px;
        }

        .admin-stat-card strong {
          font-size: 27px;
          color: #166534;
        }

        .admin-section-heading {
          color: #166534;
          margin: 0 0 10px;
          font-size: 19px;
        }

        .admin-muted {
          color: #6b7280;
          font-size: 13px;
          line-height: 1.6;
        }

        .admin-action-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-bottom: 18px;
        }

        .admin-secondary-button {
          padding: 10px 14px;
          background: #ffffff;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          color: #374151;
          font-weight: 600;
          cursor: pointer;
        }

        .admin-secondary-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .admin-alert {
          padding: 12px 15px;
          border-radius: 9px;
          margin-bottom: 16px;
          font-size: 13px;
        }

        .admin-overlay {
          display: none;
        }

        @media (max-width: 950px) {
          .admin-sidebar {
            transform: translateX(-100%);
            transition: transform 0.25s ease;
          }

          .admin-sidebar.open {
            transform: translateX(0);
          }

          .admin-main {
            margin-left: 0;
            padding: 18px;
          }

          .admin-menu-button {
            display: flex;
          }

          .admin-overlay {
            display: block;
            position: fixed;
            inset: 0;
            background: rgba(15, 23, 42, 0.45);
            z-index: 20;
          }

          .admin-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 520px) {
          .admin-main {
            padding: 13px;
          }

          .admin-stat-grid {
            gap: 9px;
          }

          .admin-stat-card {
            padding: 13px;
          }

          .admin-stat-card strong {
            font-size: 23px;
          }

          .admin-page-title {
            font-size: 20px;
          }

          .admin-section-heading {
            font-size: 17px;
          }

          .admin-main section {
            padding: 15px !important;
          }
        }
      `}</style>
      <div className="admin-shell">
        <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="sidebar-brand">
            <div className="brand-icon">
              <ShoppingBag size={23} />
            </div>
            <div>
              <strong>Mi Tienda</strong>
              <small>Administración</small>
            </div>
            <button
              className="mobile-close"
              onClick={() => setSidebarOpen(false)}
              aria-label="Cerrar menú"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="sidebar-nav">
            <span className="nav-caption">MENÚ PRINCIPAL</span>

            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  className={`nav-item ${
                    activeSection === item.id ? "active" : ""
                  }`}
                  onClick={() => selectSection(item.id)}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>

                  {item.id === "orders" && newOrdersCount > 0 && (
                    <span className="nav-count">{newOrdersCount}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="sidebar-bottom">
            <div className="admin-user">
              <div className="user-avatar">
                {(adminEmail || "A").charAt(0).toUpperCase()}
              </div>
              <div className="user-info">
                <strong>Administrador</strong>
                <small>{adminEmail}</small>
              </div>
            </div>

            <button className="logout-button" onClick={handleLogout}>
              <LogOut size={18} />
              Cerrar sesión
            </button>
          </div>
        </aside>

        {sidebarOpen && (
          <div
            className="sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <section className="admin-content">
          <header className="admin-topbar">
            <div className="topbar-left">
              <button
                className="mobile-menu-button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Abrir menú"
              >
                <Menu size={22} />
              </button>

              <div>
                <h1>{sectionTitles[activeSection]}</h1>
                <p>Panel de control de tu tienda</p>
              </div>
            </div>

            <button
              className="refresh-button"
              onClick={() => {
                loadProducts();
                loadOrders();
                loadMovements();
              }}
              title="Actualizar información"
            >
              <RefreshCw size={17} />
              <span>Actualizar</span>
            </button>
          </header>

          {error && (
            <div className="alert alert-error">
              <AlertTriangle size={18} />
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Cerrar">
                <X size={17} />
              </button>
            </div>
          )}

          {notice && (
            <div className="alert alert-success">
              <span>{notice}</span>
              <button onClick={() => setNotice("")} aria-label="Cerrar">
                <X size={17} />
              </button>
            </div>
          )}

          {activeSection === "overview" && (
            <div className="section-content">
              <div className="welcome-card">
                <div>
                  <span className="welcome-label">RESUMEN GENERAL</span>
                  <h2>¡Bienvenido a tu tienda!</h2>
                  <p>
                    Desde aquí puedes controlar tus productos, pedidos e
                    inventario.
                  </p>
                </div>
                <div className="welcome-icon">
                  <LayoutDashboard size={38} />
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon blue">
                    <Package size={22} />
                  </div>
                  <div>
                    <span>Productos activos</span>
                    <strong>{activeProducts.length}</strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <ShoppingBag size={22} />
                  </div>
                  <div>
                    <span>Pedidos recibidos</span>
                    <strong>{orders.length}</strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">
                    <Truck size={22} />
                  </div>
                  <div>
                    <span>Pedidos nuevos</span>
                    <strong>{newOrdersCount}</strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <Tags size={22} />
                  </div>
                  <div>
                    <span>Categorías activas</span>
                    <strong>{activeCategories.length}</strong>
                  </div>
                </div>
              </div>

              <div className="dashboard-grid">
                <div className="panel-card">
                  <div className="panel-heading">
                    <div>
                      <h3>Pedidos recientes</h3>
                      <p>Últimos pedidos recibidos</p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => selectSection("orders")}
                    >
                      Ver todos <ChevronRight size={16} />
                    </button>
                  </div>

                  {orders.length === 0 ? (
                    <div className="empty-state">
                      <ShoppingBag size={30} />
                      <p>Todavía no hay pedidos registrados.</p>
                    </div>
                  ) : (
                    <div className="recent-orders">
                      {orders.slice(0, 5).map((order) => (
                        <div className="recent-order" key={order.id}>
                          <div>
                            <strong>
                              {order.order_number || `Pedido #${order.id}`}
                            </strong>
                            <small>{order.customer_name}</small>
                          </div>
                          <div className="recent-order-right">
                            <strong>{formatMoney(order.total_cents)}</strong>
                            <span className="status-text">
                              {orderStatusLabels[order.status] || order.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="panel-card">
                  <div className="panel-heading">
                    <div>
                      <h3>Inventario bajo</h3>
                      <p>Productos que necesitan atención</p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => selectSection("inventory")}
                    >
                      Ver inventario <ChevronRight size={16} />
                    </button>
                  </div>

                  {lowStockProducts.length === 0 ? (
                    <div className="empty-state">
                      <Boxes size={30} />
                      <p>No hay productos con inventario bajo.</p>
                    </div>
                  ) : (
                    <div className="low-stock-list">
                      {lowStockProducts.slice(0, 6).map((product) => (
                        <div className="low-stock-item" key={product.id}>
                          <div>
                            <strong>{product.name}</strong>
                            <small>
                              Mínimo: {product.minStock ?? 0}
                            </small>
                          </div>
                          <span className="stock-warning">
                            {product.stock} disponibles
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeSection === "orders" && (
            <div className="section-content">
              <div className="section-toolbar">
                <div>
                  <h2>Gestión de pedidos</h2>
                  <p>Consulta y actualiza los pedidos de tus clientes.</p>
                </div>

                <select
                  style={inputStyle}
                  value={orderFilter}
                  onChange={(event) => setOrderFilter(event.target.value)}
                >
                  <option value="all">Todos los pedidos</option>
                  <option value="new">Nuevos</option>
                  <option value="pending">Pendientes</option>
                  <option value="preparing">Preparando</option>
                  <option value="ready">Listos para reparto</option>
                  <option value="assigned">Asignados</option>
                  <option value="on_the_way">En camino</option>
                  <option value="delivered">Entregados</option>
                  <option value="not_delivered">No entregados</option>
                  <option value="cancelled">Cancelados</option>
                </select>
              </div>

              {loading ? (
                <div className="empty-state">Cargando pedidos...</div>
              ) : filteredOrders.length === 0 ? (
                <div className="empty-state">
                  <ShoppingBag size={35} />
                  <p>No hay pedidos para mostrar.</p>
                </div>
              ) : (
                <div className="orders-list">
                  {filteredOrders.map((order) => {
                    const expanded = selectedOrderId === order.id;

                    return (
                      <div className="order-card" key={order.id}>
                        <button
                          className="order-card-header"
                          onClick={() =>
                            setSelectedOrderId(expanded ? null : order.id)
                          }
                        >
                          <div>
                            <strong>
                              {order.order_number || `Pedido #${order.id}`}
                            </strong>
                            <small>
                              {order.customer_name} · {formatDate(order.created_at)}
                            </small>
                          </div>

                          <div className="order-header-right">
                            <strong>{formatMoney(order.total_cents)}</strong>
                            <span className="order-status">
                              {orderStatusLabels[order.status] || order.status}
                            </span>
                            <ChevronRight
                              size={19}
                              style={{
                                transform: expanded ? "rotate(90deg)" : "none"
                              }}
                            />
                          </div>
                        </button>

                        {expanded && (
                          <div className="order-details">
                            <div className="detail-grid">
                              <div>
                                <span>Teléfono</span>
                                <strong>{order.customer_phone || "No indicado"}</strong>
                              </div>
                              <div>
                                <span>Dirección</span>
                                <strong>{order.address || "No indicada"}</strong>
                              </div>
                              <div>
                                <span>Municipio / localidad</span>
                                <strong>{order.locality || "No indicado"}</strong>
                              </div>
                              <div>
                                <span>Referencia</span>
                                <strong>{order.address_reference || "Sin referencia"}</strong>
                              </div>
                            </div>

                            <h4>Productos del pedido</h4>

                            <div className="order-items">
                              {order.items?.map((item, index) => (
                                <div
                                  className="order-item"
                                  key={`${order.id}-${item.product_id}-${index}`}
                                >
                                  <span>
                                    {item.product_name} × {item.quantity}
                                  </span>
                                  <strong>
                                    {formatMoney(item.line_total_cents)}
                                  </strong>
                                </div>
                              ))}
                            </div>

                            <div className="order-total">
                              <span>Total del pedido</span>
                              <strong>{formatMoney(order.total_cents)}</strong>
                            </div>

                            <div className="order-status-editor">
                              <label style={labelStyle}>
                                Actualizar estado del pedido
                              </label>

                              <select
                                style={inputStyle}
                                value={statusDraft}
                                onChange={(event) =>
                                  setStatusDraft(event.target.value)
                                }
                              >
                                <option value="">Seleccionar estado</option>
                                <option value="new">Nuevo</option>
                                <option value="pending">Pendiente</option>
                                <option value="preparing">Preparando</option>
                                <option value="ready">Listo para reparto</option>
                                <option value="assigned">Asignado</option>
                                <option value="on_the_way">En camino</option>
                                <option value="delivered">Entregado</option>
                                <option value="not_delivered">No entregado</option>
                                <option value="cancelled">Cancelado</option>
                              </select>

                              <button
                                style={primaryButton}
                                disabled={
                                  savingStatus ||
                                  !statusDraft ||
                                  statusDraft === order.status
                                }
                                onClick={updateOrderStatus}
                              >
                                {savingStatus ? "Guardando..." : "Guardar estado"}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeSection === "products" && (
            <div className="section-content">
              <div className="section-toolbar">
                <div>
                  <h2>Productos</h2>
                  <p>Administra el catálogo de tu tienda.</p>
                </div>

                {!showProductForm && (
                  <button
                    style={primaryButton}
                    onClick={startNewProduct}
                  >
                    <Plus size={17} /> Nuevo producto
                  </button>
                )}
              </div>

              {showProductForm && (
                <div className="panel-card form-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>{editingProductId ? "Editar producto" : "Nuevo producto"}</h3>
                      <p>Completa la información del producto.</p>
                    </div>
                    <button
                      className="icon-button"
                      onClick={cancelForm}
                      aria-label="Cerrar formulario"
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <form onSubmit={saveProduct}>
                    <div className="form-grid">
                      <label style={labelStyle}>
                        Nombre del producto *
                        <input
                          style={inputStyle}
                          value={form.name}
                          onChange={(event) =>
                            updateForm("name", event.target.value)
                          }
                          required
                        />
                      </label>

                      <label style={labelStyle}>
                        Categoría
                        <select
                          style={inputStyle}
                          value={form.categoryId}
                          onChange={(event) =>
                            updateForm("categoryId", event.target.value)
                          }
                        >
                          <option value="">Sin categoría</option>
                          {categories
                            .filter((category) => category.active === 1)
                            .map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name}
                              </option>
                            ))}
                        </select>
                      </label>

                      <label style={labelStyle}>
                        Precio de venta *
                        <input
                          style={inputStyle}
                          type="number"
                          min="0"
                          step="0.01"
                          value={form.price}
                          onChange={(event) =>
                            updateForm("price", event.target.value)
                          }
                          required
                        />
                      </label>

                      <label style={labelStyle}>
                        Costo del producto
                        <input
                          style={inputStyle}
                          type="number"
                          min="0"
                          step="0.01"
                          value={form.cost}
                          onChange={(event) =>
                            updateForm("cost", event.target.value)
                          }
                        />
                      </label>

                      <label style={labelStyle}>
                        Existencias
                        <input
                          style={inputStyle}
                          type="number"
                          min="0"
                          value={form.stock}
                          onChange={(event) =>
                            updateForm("stock", event.target.value)
                          }
                        />
                      </label>

                      <label style={labelStyle}>
                        Stock mínimo
                        <input
                          style={inputStyle}
                          type="number"
                          min="0"
                          value={form.minStock}
                          onChange={(event) =>
                            updateForm("minStock", event.target.value)
                          }
                        />
                      </label>

                      <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
                        URL de la imagen
                        <input
                          style={inputStyle}
                          type="url"
                          value={form.imageUrl}
                          onChange={(event) =>
                            updateForm("imageUrl", event.target.value)
                          }
                          placeholder="https://..."
                        />
                      </label>

                      <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
                        Descripción
                        <textarea
                          style={{ ...inputStyle, minHeight: 90 }}
                          value={form.description}
                          onChange={(event) =>
                            updateForm("description", event.target.value)
                          }
                        />
                      </label>
                    </div>

                    <div className="form-checkboxes">
                      <label>
                        <input
                          type="checkbox"
                          checked={form.featured}
                          onChange={(event) =>
                            updateForm("featured", event.target.checked)
                          }
                        />
                        Producto destacado
                      </label>

                      <label>
                        <input
                          type="checkbox"
                          checked={form.active}
                          onChange={(event) =>
                            updateForm("active", event.target.checked)
                          }
                        />
                        Producto activo
                      </label>
                    </div>

                    <div className="form-actions">
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={cancelForm}
                      >
                        Cancelar
                      </button>

                      <button
                        type="submit"
                        style={primaryButton}
                        disabled={saving}
                      >
                        {saving ? "Guardando..." : "Guardar producto"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {loading ? (
                <div className="empty-state">Cargando productos...</div>
              ) : products.length === 0 ? (
                <div className="empty-state">
                  <Package size={35} />
                  <p>Todavía no hay productos registrados.</p>
                </div>
              ) : (
                <div className="products-grid">
                  {products.map((product) => (
                    <div className="product-card" key={product.id}>
                      {product.imageUrl ? (
                        <img
                          className="product-image"
                          src={product.imageUrl}
                          alt={product.name}
                        />
                      ) : (
                        <div className="product-image-placeholder">
                          <Package size={34} />
                        </div>
                      )}

                      <div className="product-card-body">
                        <div className="product-card-title">
                          <h3>{product.name}</h3>
                          <span
                            className={
                              product.active ? "active-label" : "inactive-label"
                            }
                          >
                            {product.active ? "Activo" : "Inactivo"}
                          </span>
                        </div>

                        <p>{product.description || "Sin descripción"}</p>

                        <div className="product-price">
                          {formatMoney(Math.round(product.price * 100))}
                        </div>

                        <div className="product-meta">
                          <span>Stock: {product.stock}</span>
                          <span>Costo: {formatMoney(Math.round(product.cost * 100))}</span>
                        </div>

                        <div className="product-actions">
                          <button
                            className="secondary-button"
                            onClick={() => startEditing(product)}
                          >
                            Editar
                          </button>

                          <button
                            className="danger-button"
                            onClick={() => deactivateProduct(product.id)}
                          >
                            Desactivar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {activeSection === "categories" && (
            <div className="section-content">
              <div className="section-toolbar">
                <div>
                  <h2>Categorías</h2>
                  <p>Organiza los productos de tu tienda.</p>
                </div>

                {!showCategoryForm && (
                  <button
                    style={primaryButton}
                    onClick={startNewCategory}
                  >
                    <Plus size={17} /> Nueva categoría
                  </button>
                )}
              </div>

              {showCategoryForm && (
                <div className="panel-card form-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>
                        {editingCategoryId
                          ? "Editar categoría"
                          : "Crear categoría"}
                      </h3>
                      <p>Escribe el nombre de la categoría.</p>
                    </div>
                    <button
                      className="icon-button"
                      onClick={cancelCategoryForm}
                      aria-label="Cerrar formulario"
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <form onSubmit={saveCategory}>
                    <label style={labelStyle}>
                      Nombre de la categoría *
                      <input
                        style={inputStyle}
                        value={categoryForm.name}
                        onChange={(event) =>
                          setCategoryForm({
                            ...categoryForm,
                            name: event.target.value
                          })
                        }
                        required
                      />
                    </label>

                    <div className="form-actions">
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={cancelCategoryForm}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        style={primaryButton}
                        disabled={savingCategory}
                      >
                        {savingCategory ? "Guardando..." : "Guardar categoría"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="panel-card">
                {categories.length === 0 ? (
                  <div className="empty-state">
                    <Tags size={35} />
                    <p>No hay categorías registradas.</p>
                  </div>
                ) : (
                  <div className="category-list">
                    {categories.map((category) => (
                      <div className="category-item" key={category.id}>
                        <div className="category-info">
                          <div className="category-icon">
                            <Tags size={20} />
                          </div>
                          <div>
                            <strong>{category.name}</strong>
                            <small>
                              {category.product_count ?? 0} productos
                            </small>
                          </div>
                        </div>

                        <div className="category-actions">
                          <span
                            className={
                              category.active === 1
                                ? "active-label"
                                : "inactive-label"
                            }
                          >
                            {category.active === 1 ? "Activa" : "Inactiva"}
                          </span>

                          <button
                            className="secondary-button"
                            onClick={() => startEditingCategory(category)}
                          >
                            Editar
                          </button>

                          <button
                            className="secondary-button"
                            onClick={() =>
                              toggleCategory(
                                category.id,
                                category.active === 1
                              )
                            }
                          >
                            {category.active === 1 ? "Desactivar" : "Activar"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === "inventory" && (
            <div className="section-content">
              <div className="section-toolbar">
                <div>
                  <h2>Control de inventario</h2>
                  <p>Registra entradas, salidas y ajustes de productos.</p>
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon blue">
                    <Package size={22} />
                  </div>
                  <div>
                    <span>Productos activos</span>
                    <strong>{activeProducts.length}</strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">
                    <AlertTriangle size={22} />
                  </div>
                  <div>
                    <span>Stock bajo</span>
                    <strong>{lowStockProducts.length}</strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <Warehouse size={22} />
                  </div>
                  <div>
                    <span>Productos inactivos</span>
                    <strong>{inactiveProducts.length}</strong>
                  </div>
                </div>
              </div>

              <div className="panel-card form-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Registrar movimiento</h3>
                    <p>Selecciona el producto y el tipo de movimiento.</p>
                  </div>
                </div>

                <form onSubmit={saveMovement}>
                  <div className="form-grid">
                    <label style={labelStyle}>
                      Producto *
                      <select
                        style={inputStyle}
                        value={movementForm.productId}
                        onChange={(event) =>
                          setMovementForm({
                            ...movementForm,
                            productId: event.target.value
                          })
                        }
                        required
                      >
                        <option value="">Seleccionar producto</option>
                        {activeProducts.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name} — Stock: {product.stock}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label style={labelStyle}>
                      Tipo de movimiento *
                      <select
                        style={inputStyle}
                        value={movementForm.movementType}
                        onChange={(event) =>
                          setMovementForm({
                            ...movementForm,
                            movementType: event.target.value as MovementType
                          })
                        }
                        required
                      >
                        <option value="entry">Entrada de mercancía</option>
                        <option value="exit">Salida de mercancía</option>
                        <option value="sale">Venta</option>
                        <option value="return">Devolución</option>
                        <option value="damaged">Producto dañado</option>
                        <option value="expired">Producto vencido</option>
                        <option value="adjustment">Ajuste de inventario</option>
                      </select>
                    </label>

                    <label style={labelStyle}>
                      Cantidad *
                      <input
                        style={inputStyle}
                        type="number"
                        min="0"
                        step="1"
                        value={movementForm.quantity}
                        onChange={(event) =>
                          setMovementForm({
                            ...movementForm,
                            quantity: event.target.value
                          })
                        }
                        required
                      />
                    </label>

                    {movementForm.movementType === "adjustment" && (
                      <label style={labelStyle}>
                        Dirección del ajuste
                        <select
                          style={inputStyle}
                          value={movementForm.adjustmentDirection}
                          onChange={(event) =>
                            setMovementForm({
                              ...movementForm,
                              adjustmentDirection: event.target.value
                            })
                          }
                        >
                          <option value="increase">Aumentar existencias</option>
                          <option value="decrease">Disminuir existencias</option>
                        </select>
                      </label>
                    )}

                    <label style={{ ...labelStyle, gridColumn: "1 / -1" }}>
                      Nota o motivo
                      <textarea
                        style={{ ...inputStyle, minHeight: 75 }}
                        value={movementForm.note}
                        onChange={(event) =>
                          setMovementForm({
                            ...movementForm,
                            note: event.target.value
                          })
                        }
                        placeholder="Escribe una observación..."
                      />
                    </label>
                  </div>

                  <div className="form-actions">
                    <button
                      type="submit"
                      style={primaryButton}
                      disabled={savingMovement}
                    >
                      {savingMovement
                        ? "Registrando..."
                        : "Registrar movimiento"}
                    </button>
                  </div>
                </form>
              </div>

              <div className="panel-card">
                <div className="panel-heading">
                  <div>
                    <h3>Existencias actuales</h3>
                    <p>Consulta las cantidades disponibles.</p>
                  </div>
                </div>

                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Stock actual</th>
                        <th>Stock mínimo</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeProducts.map((product) => {
                        const minimum = product.minStock ?? 0;
                        const low = product.stock <= minimum;

                        return (
                          <tr key={product.id}>
                            <td>{product.name}</td>
                            <td>{product.stock}</td>
                            <td>{minimum}</td>
                            <td>
                              <span
                                className={
                                  low ? "inactive-label" : "active-label"
                                }
                              >
                                {low ? "Stock bajo" : "Disponible"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel-card">
                <div className="panel-heading">
                  <div>
                    <h3>Historial de movimientos</h3>
                    <p>Movimientos de inventario registrados.</p>
                  </div>

                  <select
                    style={inputStyle}
                    value={movementFilter}
                    onChange={(event) =>
                      setMovementFilter(event.target.value)
                    }
                  >
                    <option value="all">Todos los movimientos</option>
                    <option value="entry">Entradas</option>
                    <option value="exit">Salidas</option>
                    <option value="sale">Ventas</option>
                    <option value="return">Devoluciones</option>
                    <option value="damaged">Dañados</option>
                    <option value="expired">Vencidos</option>
                    <option value="adjustment">Ajustes</option>
                  </select>
                </div>

                {filteredMovements.length === 0 ? (
                  <div className="empty-state">
                    <Warehouse size={30} />
                    <p>No hay movimientos para mostrar.</p>
                  </div>
                ) : (
                  <div className="movement-list">
                    {filteredMovements.map((movement) => (
                      <div className="movement-item" key={movement.id}>
                        <div>
                          <strong>
                            {movementProductName(movement.product_id)}
                          </strong>
                          <small>
                            {movementLabels[movement.movement_type] ||
                              movement.movement_type}
                            {" · "}
                            {formatMovementDate(movement.created_at)}
                          </small>
                          {movement.note && <small>{movement.note}</small>}
                        </div>

                        <div className="movement-quantity">
                          <strong>
                            {movement.previous_stock} → {movement.new_stock}
                          </strong>
                          <small>
                            {movement.quantity} unidades
                          </small>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === "customers" && (
            <div className="section-content">
              <div className="section-toolbar">
                <div>
                  <h2>Clientes</h2>
                  <p>
                    Clientes identificados a partir de los pedidos disponibles.
                  </p>
                </div>
              </div>

              <div className="panel-card">
                <div className="panel-heading">
                  <div>
                    <h3>Registro de clientes</h3>
                    <p>
                      La información se obtiene de los pedidos cargados desde
                      el servidor.
                    </p>
                  </div>
                </div>

                {orders.length === 0 ? (
                  <div className="empty-state">
                    <Users size={35} />
                    <p>Los clientes aparecerán cuando recibas pedidos.</p>
                  </div>
                ) : (
                  <div className="customer-list">
                    {Array.from(
                      orders.reduce((map, order) => {
                        const key =
                          order.customer_phone ||
                          `${order.customer_name}-${order.address}`;

                        const current = map.get(key) || {
                          name: order.customer_name,
                          phone: order.customer_phone || "",
                          address: order.address || "",
                          locality: order.locality || "",
                          count: 0,
                          total: 0
                        };

                        current.count += 1;
                        current.total += order.total_cents || 0;

                        map.set(key, current);
                        return map;
                      }, new Map<string, {
                        name: string;
                        phone: string;
                        address: string;
                        locality: string;
                        count: number;
                        total: number;
                      }>())
                    ).map(([key, customer]) => (
                      <div className="customer-item" key={key}>
                        <div className="customer-avatar">
                          <Users size={20} />
                        </div>

                        <div className="customer-main">
                          <strong>{customer.name}</strong>
                          <small>{customer.phone || "Sin teléfono"}</small>
                          <small>
                            {customer.address}
                            {customer.locality
                              ? ` · ${customer.locality}`
                              : ""}
                          </small>
                        </div>

                        <div className="customer-summary">
                          <strong>{customer.count} pedidos</strong>
                          <small>
                            Total solicitado: {formatMoney(customer.total)}
                          </small>

                          {customer.phone && (
                            <div className="customer-links">
                              <a href={`tel:${customer.phone}`}>
                                Llamar
                              </a>
                              <a
                                href={`https://wa.me/${customer.phone.replace(
                                  /\D/g,
                                  ""
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                WhatsApp
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === "reports" && (
            <div className="section-content">
              <div className="section-toolbar">
                <div>
                  <h2>Reportes</h2>
                  <p>Resumen de los pedidos y productos cargados.</p>
                </div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon blue">
                    <ShoppingBag size={22} />
                  </div>
                  <div>
                    <span>Pedidos registrados</span>
                    <strong>{orders.length}</strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <TrendingUp size={22} />
                  </div>
                  <div>
                    <span>Total solicitado</span>
                    <strong>
                      {formatMoney(
                        orders.reduce(
                          (sum, order) => sum + (order.total_cents || 0),
                          0
                        )
                      )}
                    </strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">
                    <Truck size={22} />
                  </div>
                  <div>
                    <span>Pedidos entregados</span>
                    <strong>
                      {orders.filter(
                        (order) => order.status === "delivered"
                      ).length}
                    </strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <AlertTriangle size={22} />
                  </div>
                  <div>
                    <span>Pedidos cancelados</span>
                    <strong>
                      {orders.filter(
                        (order) => order.status === "cancelled"
                      ).length}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="panel-card">
                <div className="panel-heading">
                  <div>
                    <h3>Pedidos por estado</h3>
                    <p>Distribución de los pedidos disponibles.</p>
                  </div>
                </div>

                <div className="report-status-list">
                  {Object.entries(orderStatusLabels).map(([status, label]) => {
                    const count = orders.filter(
                      (order) => order.status === status
                    ).length;

                    return (
                      <div className="report-status-item" key={status}>
                        <span>{label}</span>
                        <strong>{count}</strong>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="panel-card">
                <div className="panel-heading">
                  <div>
                    <h3>Productos con stock bajo</h3>
                    <p>Productos que necesitan reposición.</p>
                  </div>
                </div>

                {lowStockProducts.length === 0 ? (
                  <div className="empty-state">
                    <Boxes size={30} />
                    <p>No hay productos con stock bajo.</p>
                  </div>
                ) : (
                  <div className="low-stock-list">
                    {lowStockProducts.map((product) => (
                      <div className="low-stock-item" key={product.id}>
                        <strong>{product.name}</strong>
                        <span className="stock-warning">
                          {product.stock} disponibles
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="panel-card">
                <div className="panel-heading">
                  <div>
                    <h3>Exportar pedidos</h3>
                    <p>Descarga los pedidos disponibles en formato CSV.</p>
                  </div>

                  <button
                    style={primaryButton}
                    disabled={orders.length === 0}
                    onClick={() => {
                      const headers = [
                        "Numero de pedido",
                        "Cliente",
                        "Telefono",
                        "Direccion",
                        "Localidad",
                        "Estado",
                        "Total en centavos",
                        "Fecha"
                      ];

                      const rows = orders.map((order) => [
                        order.order_number || order.id,
                        order.customer_name,
                        order.customer_phone || "",
                        order.address || "",
                        order.locality || "",
                        order.status,
                        order.total_cents,
                        order.created_at
                      ]);

                      const escapeCsv = (value: unknown) =>
                        `"${String(value ?? "").replace(/"/g, '""')}"`;

                      const csv = [
                        headers.map(escapeCsv).join(","),
                        ...rows.map((row) =>
                          row.map(escapeCsv).join(",")
                        )
                      ].join("\n");

                      const blob = new Blob(
                        ["\uFEFF", csv],
                        { type: "text/csv;charset=utf-8;" }
                      );

                      const url = URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = "pedidos-tienda.csv";
                      link.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    Descargar CSV
                  </button>
                </div>
              </div>

              <div className="info-note">
                Los importes reflejan el total solicitado en los pedidos
                cargados. No representan necesariamente efectivo cobrado.
                Tampoco se calcula beneficio histórico, porque para hacerlo
                correctamente se necesita guardar el costo de cada producto
                en el momento de cada venta.
              </div>
            </div>
          )}

          {activeSection === "settings" && (
            <div className="section-content">
              <div className="section-toolbar">
                <div>
                  <h2>Configuración de la tienda</h2>
                  <p>Información general y preferencias del negocio.</p>
                </div>
              </div>

              <div className="panel-card">
                <div className="panel-heading">
                  <div>
                    <h3>Configuración general</h3>
                    <p>
                      Aquí se conectarán los datos de configuración de la
                      tienda.
                    </p>
                  </div>
                  <Settings size={23} />
                </div>

                <div className="info-note">
                  La configuración todavía no está conectada al almacenamiento
                  del servidor. Para guardar de forma permanente el nombre de
                  la tienda, logotipo, teléfono, WhatsApp, dirección, horarios,
                  hora límite de pedidos y opciones de entrega, primero
                  necesitamos revisar el archivo worker.ts y las tablas
                  disponibles en la base de datos.
                </div>

                <p className="settings-message">
                  No se mostrarán cambios como guardados hasta que el servidor
                  confirme que se almacenaron correctamente.
                </p>
              </div>
            </div>
          )}

          <footer className="admin-footer">
            Panel de administración · Gestión de tu tienda
          </footer>
        </section>
      </div>
    </main>
  );
}
