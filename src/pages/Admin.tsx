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
  Image as ImageIcon,
  ChevronRight
} from "lucide-react";

type AdminSection =
  | "overview"
  | "orders"
  | "offlineOrders"
  | "products"
  | "categories"
  | "inventory"
  | "customers"
  | "wallets"
  | "reports"
  | "settings"
  | "users"
  | "ads"
  | "support";

interface SessionResponse {
  success: boolean;
  authenticated?: boolean;
  email?: string;
  username?: string;
  role?: "owner" | "orders" | "readonly";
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

interface FAQItem { id: number; question: string; answer: string; active: number; sort_order: number; }

interface HomepageAd {
  id: number; title: string | null; description: string | null; media_url: string;
  media_type: "image" | "video"; link_url: string | null; sort_order: number; active: number;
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

interface StoreSettings {
  storeName: string;
  description: string;
  phone: string;
  whatsapp: string;
  address: string;
  currency: string;
  timezone: string;
  openingHours: {
    [day: string]: {
      open: string;
      close: string;
      closed: boolean;
    };
  };
  deliveryFee: number;
  freeShippingMinimum: number;
  sameDayCutoff: string;
  sameDayEnabled: boolean;
  deliveryZones: string;
  preferredContact: string;
  orderNotifications: boolean;
  rewardsEnabled: boolean;
  rewardSpendAmount: number;
  rewardCreditAmount: number;
}

interface StoreSettingsResponse {
  success: boolean;
  settings?: StoreSettings;
  error?: string;
  message?: string;
}

interface MovementForm {
  productId: string;
  movementType: MovementType;
  quantity: string;
  note: string;
  adjustmentDirection: "increase" | "decrease";
  unitCost: string;
  lotNumber: string;
  expirationDate: string;
}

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
  customer_phone?: string | null;
  delivery_address?: string | null;
  // The API also exposes these shorter aliases for compatibility.
  phone?: string | null;
  address?: string | null;
  locality?: string | null;
  references?: string | null;
  delivery_notes?: string | null;
  preferred_contact?: string | null;
  delivery_date?: string | null;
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

const emptyCategoryForm: CategoryForm = { name: "" };

const emptyMovementForm: MovementForm = {
  productId: "",
  movementType: "entry",
  quantity: "1",
  note: "",
  adjustmentDirection: "increase",
  unitCost: "",
  lotNumber: "",
  expirationDate: ""
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px",
  marginTop: "6px",
  border: "1px solid #d1d5db",
  borderRadius: "9px",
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
  padding: "11px 17px",
  border: "none",
  borderRadius: "9px",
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
  marginBottom: "20px"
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
    const parsed: unknown = JSON.parse(value);

    if (typeof parsed === "object" && parsed !== null) {
      return parsed as DeliveryNotes;
    }
  } catch {
    // Las notas pueden ser texto normal y no JSON.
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

interface WalletRequestRow {
  id: number; customer_phone: string; customer_name: string; status: string; created_at: string; reviewed_at?: string | null;
}
interface WalletRow {
  id: number; customer_phone: string; customer_name: string; balance_cents: number; is_blocked: number; created_at: string; updated_at: string;
}
interface WalletsResponse { success: boolean; requests?: WalletRequestRow[]; wallets?: WalletRow[]; error?: string; message?: string; }


export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminRole, setAdminRole] = useState<"owner"|"orders"|"readonly">("owner");
  const [newAdminUsername,setNewAdminUsername]=useState("");
  const [newAdminPassword,setNewAdminPassword]=useState("");
  const [newAdminRole,setNewAdminRole]=useState<"orders"|"readonly">("orders");
  const [adminUsers,setAdminUsers]=useState<Array<{id:number;username:string;role:string;active:number;created_at:string}>>([]);
  const [savingAdminUser,setSavingAdminUser]=useState(false);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [editingFaqId, setEditingFaqId] = useState<number | null>(null);
  const [savingFaq, setSavingFaq] = useState(false);
  const [loadingFaqs, setLoadingFaqs] = useState(false);
  const [ads, setAds] = useState<HomepageAd[]>([]);
  const [loadingAds, setLoadingAds] = useState(false);
  const [savingAd, setSavingAd] = useState(false);
  const [adTitle, setAdTitle] = useState("");
  const [adDescription, setAdDescription] = useState("");
  const [adLink, setAdLink] = useState("");
  const [adOrder, setAdOrder] = useState("0");
  const [adFile, setAdFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [activeSection, setActiveSection] =
    useState<AdminSection>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
  const [productImageFile, setProductImageFile] = useState<File | null>(null);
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
  const [statsPeriod, setStatsPeriod] = useState<"today" | "week" | "month">("today");
  const [selectedOrderId, setSelectedOrderId] =
    useState<number | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] = useState("new");
  const [savingOrderStatus, setSavingOrderStatus] = useState(false);
  const [offlineOrderForm, setOfflineOrderForm] = useState({
    originalOrderNumber: "", customerName: "", phone: "", address: "",
    locality: "", references: "", instructions: "", deliveryDate: "",
    shipping: "0", productId: "", quantity: "1"
  });
  const [offlineItems, setOfflineItems] = useState<Array<{productId:number; quantity:number}>>([]);
  const [savingOfflineOrder, setSavingOfflineOrder] = useState(false);

 const [storeSettings, setStoreSettings] =
    useState<StoreSettings | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [walletRequests, setWalletRequests] = useState<WalletRequestRow[]>([]);
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [loadingWallets, setLoadingWallets] = useState(false);
  const [savingWalletId, setSavingWalletId] = useState<number | null>(null);
 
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
          setAdminEmail(data.username ?? data.email ?? "");
          setAdminRole(data.role ?? "owner");
          if (data.role === "orders" || data.role === "readonly") setActiveSection("orders");
        }
      } catch {
        if (active) {
          setError(
            "No se pudo comprobar la sesión. Comprueba tu conexión."
          );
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
      void loadOrders();
      if (adminRole === "owner") { void loadProducts(); void loadMovements(); void loadSettings(); void loadWallets(); void loadAdminUsers(); void loadAds(); void loadFaqs(); }
    }
  }, [authenticated, adminRole]);


  async function loadFaqs() {
    setLoadingFaqs(true);
    try {
      const response = await fetch("/api/admin/faqs", { credentials: "same-origin" });
      const data = await response.json() as { success: boolean; faqs?: FAQItem[]; error?: string };
      if (!response.ok || !data.success) throw new Error(data.error || "No se pudieron cargar las preguntas.");
      setFaqs(data.faqs ?? []);
    } catch (err) { setError(err instanceof Error ? err.message : "Error cargando preguntas."); }
    finally { setLoadingFaqs(false); }
  }

  async function saveFaq(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingFaq(true);
    try {
      const response = await fetch(editingFaqId ? `/api/admin/faqs/${editingFaqId}` : "/api/admin/faqs", {
        method: editingFaqId ? "PATCH" : "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: faqQuestion.trim(), answer: faqAnswer.trim() })
      });
      const data = await response.json() as { success: boolean; error?: string; message?: string };
      if (!response.ok || !data.success) throw new Error(data.error || "No se pudo guardar la pregunta.");
      setNotice(data.message || "Pregunta guardada."); setFaqQuestion(""); setFaqAnswer(""); setEditingFaqId(null); await loadFaqs();
    } catch (err) { setError(err instanceof Error ? err.message : "Error guardando pregunta."); }
    finally { setSavingFaq(false); }
  }

  async function toggleFaq(faq: FAQItem) {
    try {
      const response = await fetch(`/api/admin/faqs/${faq.id}`, { method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: faq.active ? 0 : 1 }) });
      const data = await response.json() as { success: boolean; error?: string; message?: string };
      if (!response.ok || !data.success) throw new Error(data.error || "No se pudo actualizar la pregunta.");
      setNotice(data.message || "Pregunta actualizada."); await loadFaqs();
    } catch (err) { setError(err instanceof Error ? err.message : "Error actualizando pregunta."); }
  }

  async function loadAds() {
    setLoadingAds(true);
    try {
      const response = await fetch("/api/admin/ads", { credentials: "same-origin" });
      const data = await response.json() as { success: boolean; ads?: HomepageAd[]; error?: string };
      if (!response.ok || !data.success) throw new Error(data.error || "No se pudo cargar la publicidad.");
      setAds(data.ads ?? []);
    } catch (err) { setError(err instanceof Error ? err.message : "Error cargando publicidad."); }
    finally { setLoadingAds(false); }
  }

  async function saveAd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adFile) { setError("Selecciona una imagen o un video."); return; }
    const isImage = adFile.type.startsWith("image/");
    const isVideo = adFile.type.startsWith("video/");
    const allowed = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"];
    if (!allowed.includes(adFile.type)) { setError("Formato no permitido. Usa JPG, PNG, WEBP, MP4 o WEBM."); return; }
    const maxBytes = isVideo ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
    if (adFile.size > maxBytes) { setError(isVideo ? "El video no puede superar 100 MB." : "La imagen no puede superar 10 MB."); return; }
    setSavingAd(true); setError(""); setNotice("");
    try {
      const upload = new FormData(); upload.append("file", adFile); upload.append("upload_preset", "tienda_publicidad");
      const cloud = await fetch("https://api.cloudinary.com/v1_1/dfme2fku/auto/upload", { method: "POST", body: upload });
      const cloudData = await cloud.json() as { secure_url?: string; error?: { message?: string } };
      if (!cloud.ok || !cloudData.secure_url) throw new Error(cloudData.error?.message || "Cloudinary no pudo subir el archivo.");
      const response = await fetch("/api/admin/ads", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: adTitle, description: adDescription, mediaUrl: cloudData.secure_url, mediaType: isImage ? "image" : "video", linkUrl: adLink, sortOrder: Number(adOrder), active: true }) });
      const data = await response.json() as { success: boolean; error?: string; message?: string };
      if (!response.ok || !data.success) throw new Error(data.error || "No se pudo guardar el anuncio en la tienda.");
      setAdTitle(""); setAdDescription(""); setAdLink(""); setAdOrder("0"); setAdFile(null);
      const fileInput = document.getElementById("homepage-ad-file") as HTMLInputElement | null; if (fileInput) fileInput.value = "";
      setNotice("Publicidad subida y guardada correctamente."); await loadAds();
    } catch (err) { setError(err instanceof Error ? err.message : "No se pudo subir la publicidad."); }
    finally { setSavingAd(false); }
  }

  async function updateAd(ad: HomepageAd, changes: Partial<HomepageAd>) {
    const next = { ...ad, ...changes };
    const response = await fetch(`/api/admin/ads/${ad.id}`, { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: next.title, description: next.description, mediaUrl: next.media_url, mediaType: next.media_type, linkUrl: next.link_url, sortOrder: next.sort_order, active: Boolean(next.active) }) });
    const data = await response.json() as { success: boolean; error?: string };
    if (!response.ok || !data.success) { setError(data.error || "No se pudo actualizar el anuncio."); return; }
    setNotice("Anuncio actualizado."); await loadAds();
  }

  async function deleteAd(ad: HomepageAd) {
    if (!window.confirm("¿Eliminar este anuncio de la página de inicio?")) return;
    const response = await fetch(`/api/admin/ads/${ad.id}`, { method: "DELETE", credentials: "same-origin" });
    const data = await response.json() as { success: boolean; error?: string };
    if (!response.ok || !data.success) { setError(data.error || "No se pudo eliminar el anuncio."); return; }
    setNotice("Anuncio eliminado de la tienda. El archivo seguirá en Cloudinary."); await loadAds();
  }

  async function loadWallets() {
    setLoadingWallets(true);
    try {
      const response = await fetch("/api/admin/wallets", { credentials: "same-origin" });
      const data: WalletsResponse = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || data.message || "No se pudieron cargar las billeteras.");
      setWalletRequests(data.requests ?? []);
      setWallets(data.wallets ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando billeteras.");
    } finally { setLoadingWallets(false); }
  }

  async function reviewWalletRequest(id: number, action: "approve" | "reject") {
    setSavingWalletId(id); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/wallet-requests/${id}`, {
        method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action })
      });
      const data: MutationResponse = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || data.message || "No se pudo revisar la solicitud.");
      setNotice(action === "approve" ? "Billetera aprobada correctamente." : "Solicitud rechazada.");
      await loadWallets();
    } catch (err) { setError(err instanceof Error ? err.message : "Error revisando solicitud."); }
    finally { setSavingWalletId(null); }
  }

  async function toggleWalletBlock(wallet: WalletRow) {
    setSavingWalletId(wallet.id); setError(""); setNotice("");
    try {
      const blocked = !Boolean(wallet.is_blocked);
      const response = await fetch(`/api/admin/wallets/${wallet.id}/block`, {
        method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ blocked })
      });
      const data: MutationResponse = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || data.message || "No se pudo cambiar el bloqueo.");
      setNotice(blocked ? "Billetera bloqueada." : "Billetera desbloqueada.");
      await loadWallets();
    } catch (err) { setError(err instanceof Error ? err.message : "Error cambiando bloqueo."); }
    finally { setSavingWalletId(null); }
  }


 async function loadSettings() {
    setLoadingSettings(true);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "GET",
        credentials: "same-origin"
      });

      const data: StoreSettingsResponse = await response.json();

      if (!response.ok || !data.success || !data.settings) {
        throw new Error(
          data.error ??
          data.message ??
          "No se pudo cargar la configuración de la tienda."
        );
      }

      setStoreSettings(data.settings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar la configuración."
      );
    } finally {
      setLoadingSettings(false);
    }
  }

  async function saveSettings() {
    if (!storeSettings) return;

    setError("");
    setNotice("");
    setSavingSettings(true);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(storeSettings)
      });

      const data: StoreSettingsResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ??
          data.message ??
          "No se pudo guardar la configuración."
        );
      }

      if (data.settings) {
        setStoreSettings(data.settings);
      }

      setNotice("Configuración de la tienda guardada correctamente.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar la configuración."
      );
    } finally {
      setSavingSettings(false);
    }
  }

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

      const productsData: ProductsResponse =
        await productsResponse.json();

      const categoriesData: CategoriesResponse =
        await categoriesResponse.json();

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

  async function submitOfflineOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!offlineItems.length) {
      setError("Agrega al menos un producto al pedido.");
      return;
    }
    setSavingOfflineOrder(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/orders/offline", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: offlineOrderForm.customerName,
          phone: offlineOrderForm.phone,
          address: offlineOrderForm.address,
          locality: offlineOrderForm.locality,
          references: offlineOrderForm.references,
          deliveryNotes: [offlineOrderForm.originalOrderNumber ? `Importado desde SMS ${offlineOrderForm.originalOrderNumber}.` : "", offlineOrderForm.instructions].filter(Boolean).join(" "),
          deliveryDate: offlineOrderForm.deliveryDate || null,
          shippingCents: Math.round(Number(offlineOrderForm.shipping || 0) * 100),
          paymentMethod: "cash_on_delivery",
          items: offlineItems
        })
      });
      const data: MutationResponse & { orderNumber?: string } = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || data.message || "No se pudo registrar el pedido.");
      setNotice(`Pedido offline importado correctamente. Nuevo número: ${data.orderNumber || "registrado"}. Referencia recibida: ${offlineOrderForm.originalOrderNumber || "sin número"}.`);
      setOfflineOrderForm({ originalOrderNumber:"", customerName:"", phone:"", address:"", locality:"", references:"", instructions:"", deliveryDate:"", shipping:"0", productId:"", quantity:"1" });
      setOfflineItems([]);
      await Promise.all([loadOrders(), loadProducts()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo importar el pedido.");
    } finally {
      setSavingOfflineOrder(false);
    }
  }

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

  async function loadAdminUsers(){ try { const r=await fetch("/api/admin/users",{credentials:"same-origin"}); const d: any=await r.json(); if(r.ok&&d.success)setAdminUsers(d.users??[]); } catch { setError("No se pudieron cargar los usuarios."); } }
  async function createAdminUser(event:FormEvent<HTMLFormElement>){ event.preventDefault(); setSavingAdminUser(true); setError(""); try { const r=await fetch("/api/admin/users",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:newAdminUsername,password:newAdminPassword,role:newAdminRole})}); const d: any=await r.json(); if(!r.ok||!d.success)throw new Error(d.error||"No se pudo crear el usuario."); setNotice("Usuario creado correctamente."); setNewAdminUsername("");setNewAdminPassword("");await loadAdminUsers(); }catch(e){setError(e instanceof Error?e.message:"Error creando usuario.");}finally{setSavingAdminUser(false);} }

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
        body: JSON.stringify({ username: email, password })
      });

      const data: SessionResponse = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error ?? "No se pudo iniciar sesión.");
        return;
      }

      setAuthenticated(true);
      setAdminEmail(email.trim());
      const sessionResponse = await fetch("/api/admin/session",{credentials:"same-origin"}); const sessionData:SessionResponse=await sessionResponse.json(); setAdminRole(sessionData.role ?? "owner"); if(sessionData.role==="orders"||sessionData.role==="readonly") setActiveSection("orders");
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
      setAdminRole("owner");
      setEmail("");
      setPassword("");
      setProducts([]);
      setCategories([]);
      setMovements([]);
      setOrders([]);
      setSelectedOrderId(null);
      setOrderStatusDraft("new");
      setActiveSection("overview");
    } catch {
      setError("No se pudo conectar con el servidor.");
    }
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
    const available = categories.filter(
      category => category.active === 1
    );

    setEditingId(null);
    setForm({
      ...emptyForm,
      categoryId: available[0] ? String(available[0].id) : ""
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
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setProductImageFile(null);
    const imageInput = document.getElementById("product-image-file") as HTMLInputElement | null;
    if (imageInput) imageInput.value = "";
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
      setError(
        "Revisa el nombre, los precios y las cantidades."
      );
      return;
    }

    setSaving(true);
    let productImageUrl = form.imageUrl.trim();
    if (productImageFile) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(productImageFile.type)) {
        setError("La imagen debe ser JPG, PNG o WEBP.");
        setSaving(false);
        return;
      }
      if (productImageFile.size > 10 * 1024 * 1024) {
        setError("La imagen no puede superar 10 MB.");
        setSaving(false);
        return;
      }
      try {
        const upload = new FormData();
        upload.append("file", productImageFile);
        upload.append("upload_preset", "tienda_publicidad");
        const cloud = await fetch("https://api.cloudinary.com/v1_1/dfme2fku/auto/upload", { method: "POST", body: upload });
        const cloudData = await cloud.json() as { secure_url?: string; error?: { message?: string } };
        if (!cloud.ok || !cloudData.secure_url) throw new Error(cloudData.error?.message || "Cloudinary no pudo subir la imagen.");
        productImageUrl = cloudData.secure_url;
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo subir la imagen.");
        setSaving(false);
        return;
      }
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
      imageUrl: productImageUrl || null,
      featured: form.featured,
      active: form.active
    };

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
          data.error ??
          data.message ??
          "No se pudo desactivar el producto."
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

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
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
      setError(
        "Introduce un nombre de categoría válido (máximo 100 caracteres)."
      );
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
      setError(
        "Selecciona un producto e introduce una cantidad entera mayor que cero."
      );
      return;
    }

    if (
      movementForm.movementType === "adjustment" &&
      !movementForm.adjustmentDirection
    ) {
      setError(
        "Selecciona si el ajuste aumenta o disminuye el inventario."
      );
      return;
    }

    setSavingMovement(true);

    try {
     const isInboundMovement =
        movementForm.movementType === "entry" ||
        movementForm.movementType === "return";

      const payload = {
        productId,
        movementType: movementForm.movementType,
        quantity,
        note: movementForm.note.trim(),
        ...(movementForm.movementType === "adjustment"
          ? {
              adjustmentDirection:
                movementForm.adjustmentDirection
            }
          : {}),
        ...(isInboundMovement
          ? {
              unitCost: movementForm.unitCost.trim(),
              lotNumber: movementForm.lotNumber.trim(),
              expirationDate:
                movementForm.expirationDate || null
            }
          : {})
      };

      const response = await fetch(
        "/api/admin/inventory/movements",
        {
          method: "POST",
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
          "No se pudo registrar el movimiento."
        );
      }

      setNotice(
        "Movimiento de inventario registrado correctamente."
      );

      setMovementForm(emptyMovementForm);

      await Promise.all([
        loadProducts(),
        loadMovements()
      ]);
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

  const activeProducts = products.filter(
    product => product.active
  );

  const inactiveProducts = products.filter(
    product => !product.active
  );

  const lowStockProducts = activeProducts.filter(
    product => product.stock <= product.minimumStock
  );

  const activeCategories = categories.filter(
    category => category.active === 1
  );

  const filteredMovements = movements.filter(movement => {
    const matchesType =
      movementFilter === "all" ||
      movement.movement_type === movementFilter;

    const matchesProduct =
      productFilter === "all" ||
      String(movement.product_id) === productFilter;

    return matchesType && matchesProduct;
  });

  const filteredOrders = orders.filter(order =>
    orderFilter === "all" ||
    order.status === orderFilter
  );

  const newOrdersCount = orders.filter(
    order => order.status === "new"
  ).length;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfWeek.getDate() - 6);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const periodStart = statsPeriod === "today" ? startOfToday : statsPeriod === "week" ? startOfWeek : startOfMonth;
  const periodOrders = orders.filter(order => {
    const orderDate = new Date(order.created_at.replace(" ", "T"));
    return !Number.isNaN(orderDate.getTime()) && orderDate >= periodStart;
  });
  const deliveredOrders = periodOrders.filter(order => order.status === "delivered");
  const pendingOrders = periodOrders.filter(order => !["delivered", "cancelled", "not_delivered"].includes(order.status));
  const totalSales = deliveredOrders.reduce((sum, order) => sum + (order.subtotal_cents ?? 0), 0);
  const estimatedCosts = deliveredOrders.reduce((sum, order) => sum + (order.items ?? []).reduce((itemSum, item) => {
    const product = products.find(current => current.id === item.product_id);
    return itemSum + Math.round((product?.cost ?? 0) * 100) * item.quantity;
  }, 0), 0);
  const estimatedProfit = totalSales - estimatedCosts;
  const topProducts = (() => {
    const sales: Record<string, { name: string; quantity: number }> = {};
    deliveredOrders.forEach(order => (order.items ?? []).forEach(item => {
      const name = item.product_name ?? "Producto sin nombre";
      if (!sales[name]) sales[name] = { name, quantity: 0 };
      sales[name].quantity += item.quantity;
    }));
    return Object.values(sales).sort((x, y) => y.quantity - x.quantity).slice(0, 5);
  })();
  const periodLabel = statsPeriod === "today" ? "Hoy" : statsPeriod === "week" ? "Últimos 7 días" : "Este mes";

  const chartDays = Array.from({ length: statsPeriod === "today" ? 7 : statsPeriod === "week" ? 7 : Math.max(1, Math.min(30, now.getDate())) }, (_, index) => {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (statsPeriod === "month" ? Math.max(1, Math.min(30, now.getDate())) - 1 - index : 6 - index));
    const dayOrders = deliveredOrders.filter(order => {
      const d = new Date(order.created_at.replace(" ", "T"));
      return d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth() && d.getDate() === date.getDate();
    });
    return {
      label: statsPeriod === "today" ? date.toLocaleTimeString("es", { hour: "2-digit" }) : date.toLocaleDateString("es", { day: "numeric", month: "short" }),
      value: dayOrders.reduce((sum, order) => sum + (order.subtotal_cents ?? 0), 0) / 100
    };
  });
  const chartMax = Math.max(1, ...chartDays.map(day => day.value));
  const chartPoints = chartDays.map((day, index) => `${chartDays.length < 2 ? 50 : 18 + index * (264 / (chartDays.length - 1))},${112 - (day.value / chartMax) * 94}`).join(" ");
  const statusCounts = [
    { label: "Entregados", count: deliveredOrders.length, color: "#16a34a" },
    { label: "Pendientes", count: pendingOrders.length, color: "#eab308" },
    { label: "Cancelados", count: periodOrders.filter(order => ["cancelled", "not_delivered"].includes(order.status)).length, color: "#dc2626" }
  ];
  const statusTotal = Math.max(1, statusCounts.reduce((sum, item) => sum + item.count, 0));
  let statusCursor = 0;
  const statusGradient = statusCounts.map(item => {
    const start = statusCursor;
    statusCursor += (item.count / statusTotal) * 100;
    return `${item.color} ${start}% ${statusCursor}%`;
  }).join(", ");
  const categorySales = (() => {
    const totals: Record<string, number> = {};
    deliveredOrders.forEach(order => (order.items ?? []).forEach(item => {
      const product = products.find(p => p.id === item.product_id);
      const category = product?.category || "Otros";
      totals[category] = (totals[category] || 0) + ((item.unit_price_cents || 0) * item.quantity) / 100;
    }));
    return Object.entries(totals).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  })();
  const recentPeriodOrders = [...periodOrders].sort((a, b) => new Date(b.created_at.replace(" ", "T")).getTime() - new Date(a.created_at.replace(" ", "T")).getTime()).slice(0, 5);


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
    return (
      movement.product_name ??
      products.find(
        product => product.id === movement.product_id
      )?.name ??
      `Producto #${movement.product_id}`
    );
  }

  const navigation = [
    {
      id: "overview" as const,
      label: "Resumen",
      icon: LayoutDashboard
    },
    {
      id: "orders" as const,
      label: "Pedidos",
      icon: ShoppingBag,
      badge: newOrdersCount
    },
    { id: "offlineOrders" as const, label: "Agregar pedidos offline", icon: Plus },
    {
      id: "products" as const,
      label: "Productos",
      icon: Package
    },
    {
      id: "categories" as const,
      label: "Categorías",
      icon: Tags
    },
    {
      id: "inventory" as const,
      label: "Inventario",
      icon: Warehouse
    },
    {
      id: "customers" as const,
      label: "Clientes",
      icon: Users,
      soon: true
    },
    { id: "wallets" as const, label: "Billeteras", icon: Users, badge: walletRequests.filter(item => item.status === "pending").length },
   {
      id: "reports" as const,
      label: "Reportes",
      icon: BarChart3
    },
    {
      id: "settings" as const,
      label: "Configuración",
      icon: Settings,
      soon: true
    },
    { id:"ads" as const, label:"Publicidad de inicio", icon:ImageIcon },
    { id:"support" as const, label:"Soporte", icon:Users },
    { id:"users" as const, label:"Gestionar usuarios", icon:Users }
  ];

  const sectionTitles: Record<AdminSection, string> = {
    overview: "Resumen general",
    orders: "Gestión de pedidos",
    offlineOrders: "Agregar pedidos offline",
    products: "Gestión de productos",
    categories: "Gestión de categorías",
    inventory: "Control de inventario",
    customers: "Clientes",
    wallets: "Billeteras de recompensas",
    reports: "Reportes",
    settings: "Configuración",
    users: "Gestionar usuarios",
    ads: "Publicidad de inicio",
    support: "Soporte y preguntas frecuentes"
  };

  function selectSection(section: AdminSection) {
    if (adminRole !== "owner" && section !== "orders") return;
    setActiveSection(section);
    setSidebarOpen(false);
    setError("");
    setNotice("");
  }

  if (loading) {
    return (
      <main style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#f3f6f4",
        color: "#166534"
      }}>
        <div style={{ textAlign: "center" }}>
          <RefreshCw size={30} />
          <p>Comprobando acceso...</p>
        </div>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "20px",
        background: "#f3f6f4"
      }}>
        <div style={{
          width: "100%",
          maxWidth: "430px",
          boxSizing: "border-box",
          background: "#ffffff",
          padding: "30px",
          borderRadius: "18px",
          boxShadow: "0 12px 40px rgba(15, 55, 35, 0.10)"
        }}>
          <div style={{
            width: "54px",
            height: "54px",
            display: "grid",
            placeItems: "center",
            borderRadius: "15px",
            background: "#dcfce7",
            color: "#166534",
            marginBottom: "18px"
          }}>
            <LayoutDashboard size={28} />
          </div>

          <h1 style={{
            color: "#14532d",
            margin: "0 0 8px"
          }}>
            Administración
          </h1>

          <p style={{
            color: "#6b7280",
            marginBottom: "26px"
          }}>
            Acceso privado para el personal autorizado de la tienda.
          </p>

          <form onSubmit={handleLogin}>
            <label style={labelStyle}>
              Nombre de usuario
              <input
                type="text"
                value={email}
                onChange={event => setEmail(event.target.value)}
                placeholder="Usuario"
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
                onChange={event => setPassword(event.target.value)}
                placeholder="Contraseña"
                autoComplete="current-password"
                required
                style={inputStyle}
              />
            </label>

            {error && (
              <p role="alert" style={{
                color: "#b91c1c",
                background: "#fef2f2",
                padding: "12px",
                borderRadius: "8px"
              }}>
                {error}
              </p>
            )}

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
              {loggingIn
                ? "Comprobando..."
                : "Iniciar sesión"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <style>{`
        * {
          box-sizing: border-box;
        }

        .admin-shell {
          min-height: 100vh;
          background: #f3f6f4;
          color: #1f2937;
          font-family: inherit;
        }

        .admin-sidebar {
          position: fixed;
          z-index: 50;
          inset: 0 auto 0 0;
          width: 250px;
          background: #123b2a;
          color: #ffffff;
          display: flex;
          flex-direction: column;
          padding: 24px 15px;
          overflow-y: auto;
          transition: transform .25s ease;
        }

        .admin-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 4px 10px 28px;
        }

        .admin-brand-icon {
          width: 62px;
          height: 54px;
          display: grid;
          place-items: center;
          background: transparent;
          border-radius: 10px;
          flex-shrink: 0;
          overflow: hidden;
        }

        .admin-brand-logo {
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
        }

        .admin-nav {
          display: grid;
          gap: 6px;
        }

        .admin-nav-button {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          border: 0;
          border-radius: 10px;
          padding: 12px 13px;
          color: #d1e7d8;
          background: transparent;
          text-align: left;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
        }

        .admin-nav-button:hover {
          background: rgba(255,255,255,.09);
          color: #ffffff;
        }

        .admin-nav-button.active {
          color: #14532d;
          background: #ffffff;
        }

        .admin-nav-badge {
          margin-left: auto;
          min-width: 22px;
          padding: 3px 7px;
          border-radius: 20px;
          text-align: center;
          background: #dcfce7;
          color: #166534;
          font-size: 11px;
        }

        .admin-nav-soon {
          margin-left: auto;
          color: #a7c5b1;
          font-size: 10px;
          font-weight: 500;
        }

        .admin-main {
          min-height: 100vh;
          margin-left: 250px;
          padding: 28px 32px 50px;
        }

        .admin-topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 28px;
        }

        .admin-mobile-toggle {
          display: none;
          border: 1px solid #d1d5db;
          border-radius: 9px;
          padding: 9px;
          background: #ffffff;
          color: #166534;
          cursor: pointer;
        }

        .admin-overlay {
          display: none;
        }

        .admin-stat-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 22px;
        }

        .admin-stat-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 14px;
          padding: 19px;
        }

        .admin-stat-card p {
          margin: 0 0 10px;
          color: #6b7280;
          font-size: 13px;
        }

        .admin-stat-card strong {
          color: #166534;
          font-size: 29px;
        }

        .admin-section-heading {
          color: #14532d;
          margin: 0 0 6px;
          font-size: 21px;
        }

        .admin-muted {
          color: #6b7280;
          font-size: 14px;
        }

        .admin-action-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 18px;
        }

        .admin-secondary-button {
          border: 0;
          border-radius: 9px;
          padding: 10px 14px;
          background: #2563eb;
          color: white;
          font-weight: 600;
          cursor: pointer;
        }

        .admin-secondary-button:disabled,
        .admin-danger-button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .admin-danger-button {
          border: 0;
          border-radius: 9px;
          padding: 10px 14px;
          background: #dc2626;
          color: white;
          font-weight: 600;
          cursor: pointer;
        }

        /* Visual refresh: stronger contrast, clearer hierarchy and tighter spacing. */
        .admin-shell {
          background: #e9efeb;
          color: #17251d;
        }

        .admin-main {
          max-width: 1800px;
        }

        .admin-topbar {
          padding: 15px 18px;
          margin: 0 0 20px;
          background: #ffffff;
          border: 1px solid #cbd8cf;
          border-left: 5px solid #15803d;
          border-radius: 13px;
          box-shadow: 0 3px 12px rgba(16, 48, 30, .06);
        }

        .admin-section-heading {
          color: #103d27;
          font-weight: 800;
          letter-spacing: -.25px;
        }

        .admin-muted {
          color: #4b5d51;
          line-height: 1.45;
        }

        .admin-stat-card,
        .admin-shell section[style*="background: rgb(255, 255, 255)"],
        .admin-shell section[style*="background: #ffffff"] {
          border-color: #cbd8cf;
          box-shadow: 0 4px 14px rgba(16, 48, 30, .055);
        }

        .admin-stat-card {
          border-top: 4px solid #15803d;
          padding: 16px 18px;
        }

        .admin-stat-card p {
          color: #425348;
          font-weight: 650;
          margin-bottom: 6px;
        }

        .admin-stat-card strong {
          color: #0d572f;
          font-size: 27px;
          line-height: 1.15;
        }

        .admin-shell h2,
        .admin-shell h3 {
          letter-spacing: -.2px;
        }

        .admin-shell h3 {
          color: #17452d;
        }

        .admin-shell input:not([type="checkbox"]):not([type="radio"]),
        .admin-shell select,
        .admin-shell textarea,
        .admin-input {
          border: 1px solid #aebfb2 !important;
          color: #17251d !important;
          background: #ffffff !important;
          border-radius: 8px;
        }

        .admin-shell input:focus,
        .admin-shell select:focus,
        .admin-shell textarea:focus {
          outline: 3px solid rgba(21, 128, 61, .16);
          border-color: #15803d !important;
        }

        .admin-shell label {
          color: #263b2d;
          font-weight: 650;
        }

        .admin-shell table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
          overflow: hidden;
          border: 1px solid #cbd8cf;
          border-radius: 10px;
          background: #ffffff;
          font-size: 13px;
        }

        .admin-shell thead th {
          background: #e5eee8;
          color: #173d29;
          font-weight: 800;
          border-bottom: 2px solid #b9cbbf;
          padding: 11px 12px;
          text-align: left;
          white-space: nowrap;
        }

        .admin-shell tbody td {
          color: #26372c;
          border-bottom: 1px solid #e0e8e2;
          padding: 10px 12px;
          vertical-align: middle;
        }

        .admin-shell tbody tr:nth-child(even) td {
          background: #f7faf8;
        }

        .admin-shell tbody tr:hover td {
          background: #edf7f0;
        }

        .admin-shell tbody tr:last-child td {
          border-bottom: 0;
        }

        .admin-shell button {
          transition: filter .15s ease, transform .15s ease;
        }

        .admin-shell button:hover:not(:disabled) {
          filter: brightness(.96);
        }

        .admin-shell button:focus-visible {
          outline: 3px solid rgba(21, 128, 61, .28);
          outline-offset: 2px;
        }

        .admin-nav-button {
          padding: 10px 12px;
          border-radius: 9px;
        }

        .admin-nav-button.active {
          box-shadow: inset 4px 0 0 #16a34a;
          font-weight: 800;
        }

        .admin-action-row {
          margin-bottom: 13px;
        }


        .admin-analytics-kpis { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; margin:18px 0; }
        .admin-analytics-kpi { border:1px solid #dceee1; border-radius:15px; padding:17px; display:grid; gap:7px; min-width:0; background:#effcf1; }
        .admin-analytics-kpi.customers { background:#fff8dc; border-color:#f7e9ae; }
        .admin-analytics-kpi.products { background:#eaf6ff; border-color:#cde8fb; }
        .admin-analytics-kpi.orders { background:#f5edff; border-color:#e5d6fb; }
        .admin-analytics-kpi span { font-size:13px; font-weight:700; color:#284b35; }
        .admin-analytics-kpi strong { font-size:clamp(21px,2.2vw,30px); color:#14532d; overflow-wrap:anywhere; }
        .admin-analytics-kpi small { color:#587365; font-size:11px; }
        .admin-analytics-grid { display:grid; grid-template-columns:minmax(0,1.45fr) minmax(280px,1fr); gap:14px; }
        .admin-analytics-panel { background:#fff; border:1px solid #e2e8e3; border-radius:15px; padding:17px; min-width:0; box-shadow:0 3px 12px rgba(20,83,45,.045); }
        .admin-analytics-panel-head { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px; }
        .admin-analytics-panel-head h3 { margin:0; color:#14532d; font-size:16px; }
        .admin-analytics-panel-head span { color:#64756a; font-size:11px; white-space:nowrap; }
        .admin-sales-chart { width:100%; height:165px; display:block; overflow:visible; }
        .admin-chart-labels { display:flex; justify-content:space-between; gap:5px; color:#68766d; font-size:10px; }
        .admin-status-layout { display:flex; align-items:center; justify-content:center; gap:18px; flex-wrap:wrap; }
        .admin-status-donut { width:145px; height:145px; border-radius:50%; display:grid; place-items:center; flex-shrink:0; }
        .admin-status-donut > div { width:88px; height:88px; border-radius:50%; background:#fff; display:grid; align-content:center; justify-items:center; }
        .admin-status-donut strong { font-size:22px; color:#142b1d; }
        .admin-status-donut small { color:#64756a; font-size:11px; }
        .admin-status-legend { display:grid; gap:11px; }
        .admin-status-legend > div { display:flex; align-items:center; gap:8px; font-size:12px; }
        .admin-status-legend i { width:11px; height:11px; border-radius:3px; flex-shrink:0; }
        .admin-status-legend span { display:flex; flex-direction:column; gap:2px; color:#53645a; }
        .admin-status-legend b { color:#172b20; }
        .admin-recent-orders { display:grid; }
        .admin-recent-orders > div { display:grid; grid-template-columns:minmax(0,1fr) auto auto; gap:10px; align-items:center; padding:10px 0; border-bottom:1px solid #edf1ed; font-size:12px; }
        .admin-recent-orders > div:last-child { border-bottom:0; }
        .admin-recent-orders span { display:grid; gap:3px; min-width:0; }
        .admin-recent-orders span small { color:#758078; overflow:hidden; text-overflow:ellipsis; }
        .admin-recent-orders > div > strong { color:#14532d; white-space:nowrap; }
        .admin-recent-orders em { font-style:normal; font-size:10px; font-weight:700; padding:5px 8px; border-radius:20px; white-space:nowrap; }
        .admin-recent-orders em.done { color:#166534; background:#dcfce7; }
        .admin-recent-orders em.pending { color:#946200; background:#fef3c7; }
        .admin-recent-orders em.cancelled { color:#991b1b; background:#fee2e2; }
        .admin-category-bars { display:grid; gap:13px; }
        .admin-category-bars > div { display:grid; grid-template-columns:minmax(70px,.8fr) minmax(60px,1.2fr) auto; gap:9px; align-items:center; font-size:11px; }
        .admin-category-bars > div > span { color:#354b3d; overflow-wrap:anywhere; }
        .admin-category-bars > div > div { height:10px; background:#e5e7eb; border-radius:20px; overflow:hidden; }
        .admin-category-bars i { display:block; height:100%; background:linear-gradient(90deg,#0b873d,#55c96e); border-radius:20px; }
        .admin-category-bars b { color:#14532d; white-space:nowrap; }
        @media (max-width: 1050px) { .admin-analytics-kpis { grid-template-columns:repeat(2,minmax(0,1fr)); } .admin-analytics-grid { grid-template-columns:1fr; } }
        @media (max-width: 520px) { .admin-analytics-kpis { gap:8px; } .admin-analytics-kpi { padding:12px; } .admin-analytics-kpi strong { font-size:20px; } .admin-analytics-panel { padding:13px; } .admin-status-layout { gap:12px; } .admin-status-donut { width:120px;height:120px; } .admin-status-donut > div { width:74px;height:74px; } .admin-recent-orders > div { grid-template-columns:minmax(0,1fr) auto; } .admin-recent-orders em { grid-column:2; } }

        @media (max-width: 850px) {
          .admin-main {
            margin-left: 0;
            padding: 18px 15px 40px;
          }

          .admin-sidebar {
            transform: translateX(-100%);
          }

          .admin-sidebar.open {
            transform: translateX(0);
          }

          .admin-overlay.open {
            display: block;
            position: fixed;
            z-index: 40;
            inset: 0;
            background: rgba(0,0,0,.45);
          }

          .admin-mobile-toggle {
            display: inline-grid;
            place-items: center;
          }

          .admin-stat-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .admin-close-menu {
            display: block !important;
          }
        }

        @media (max-width: 480px) {
          .admin-stat-grid {
            grid-template-columns: 1fr 1fr;
            gap: 9px;
          }

          .admin-stat-card {
            padding: 14px;
          }

          .admin-stat-card strong {
            font-size: 24px;
          }

          .admin-topbar {
            align-items: flex-start;
          }
        }
      `}</style>

      <div
        className={`admin-overlay ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <img
              className="admin-brand-logo"
              src="/mercado-san-luis-logo.png"
              alt="Logo de Mercado San Luis"
            />
          </div>

          <div>
            <strong style={{
              display: "block",
              fontSize: "17px",
              letterSpacing: ".2px"
            }}>
              Mercado San Luis
            </strong>

            <span style={{
              color: "#b7d2c0",
              fontSize: "11px"
            }}>
              Panel administrativo
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Cerrar menú"
            style={{
              marginLeft: "auto",
              display: "none",
              border: 0,
              background: "transparent",
              color: "#ffffff"
            }}
            className="admin-close-menu"
          >
            <X size={20} />
          </button>
        </div>

        <p style={{
          color: "#8eae9a",
          fontSize: "10px",
          fontWeight: 700,
          letterSpacing: "1.4px",
          padding: "0 12px",
          margin: "0 0 10px"
        }}>
          MENÚ PRINCIPAL
        </p>

        <nav className="admin-nav">
          {(adminRole === "owner" ? navigation : navigation.filter(item => item.id === "orders")).map(item => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <button
                key={item.id}
                type="button"
                className={`admin-nav-button ${isActive ? "active" : ""}`}
                onClick={() => selectSection(item.id)}
              >
                <Icon size={19} />
                <span>{item.label}</span>

                {item.badge ? (
                  <span className="admin-nav-badge">
                    {item.badge}
                  </span>
                ) : null}

                {item.soon && (
                  <span className="admin-nav-soon">
                    Próximo
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div style={{
          marginTop: "auto",
          borderTop: "1px solid rgba(255,255,255,.13)",
          padding: "18px 8px 0"
        }}>
          <p style={{
            color: "#b7d2c0",
            fontSize: "11px",
            margin: "0 0 12px",
            overflowWrap: "anywhere"
          }}>
            {adminEmail} · {adminRole === "owner" ? "Administrador" : adminRole === "orders" ? "Pedidos" : "Solo lectura"}
          </p>

          <button
            type="button"
            onClick={handleLogout}
            className="admin-nav-button"
          >
            <LogOut size={18} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "13px"
          }}>
            <button
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menú"
            >
              <Menu size={22} />
            </button>

            <div>
              <h1 style={{
                margin: 0,
                color: "#14532d",
                fontSize: "25px"
              }}>
                {sectionTitles[activeSection]}
              </h1>

              <p style={{
                margin: "5px 0 0",
                color: "#6b7280",
                fontSize: "13px"
              }}>
                Bienvenido al panel de administración
              </p>
            </div>
          </div>

          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "9px"
          }}>
            <span style={{
              background: "#dcfce7",
              color: "#166534",
              borderRadius: "20px",
              padding: "7px 11px",
              fontSize: "11px",
              fontWeight: 700
            }}>
              Administrador
            </span>
          </div>
        </header>

        {error && (
          <div role="alert" style={{
            background: "#fef2f2",
            color: "#b91c1c",
            border: "1px solid #fecaca",
            padding: "13px 15px",
            borderRadius: "10px",
            marginBottom: "16px"
          }}>
            {error}
          </div>
        )}

        {notice && (
          <div role="status" style={{
            background: "#f0fdf4",
            color: "#166534",
            border: "1px solid #bbf7d0",
            padding: "13px 15px",
            borderRadius: "10px",
            marginBottom: "16px"
          }}>
            {notice}
          </div>
        )}

    {activeSection === "wallets" && (
      <section style={{ display: "grid", gap: "22px" }}>
        <div className="admin-action-row">
          <div><h2 className="admin-section-heading">Billeteras de recompensas</h2><p className="admin-muted">Aprueba solicitudes, consulta las cuentas activas y bloquea o desbloquea billeteras.</p></div>
          <button type="button" className="admin-secondary-button" onClick={loadWallets} disabled={loadingWallets}><RefreshCw size={16} /> {loadingWallets ? "Actualizando..." : "Actualizar"}</button>
        </div>
        <section style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>Solicitudes pendientes ({walletRequests.filter(item => item.status === "pending").length})</h3>
          {loadingWallets ? <p className="admin-muted">Cargando solicitudes...</p> : walletRequests.filter(item => item.status === "pending").length === 0 ? <p className="admin-muted">No hay solicitudes pendientes.</p> : walletRequests.filter(item => item.status === "pending").map(item => (
            <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px", flexWrap: "wrap", padding: "14px 0", borderTop: "1px solid #e5e7eb" }}>
              <div><strong>{item.customer_name}</strong><div className="admin-muted">{item.customer_phone} · Solicitud #{item.id} · {formatDate(item.created_at)}</div></div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className="admin-secondary-button" disabled={savingWalletId === item.id} onClick={() => reviewWalletRequest(item.id, "approve")}>Aprobar</button>
                <button type="button" className="admin-danger-button" disabled={savingWalletId === item.id} onClick={() => reviewWalletRequest(item.id, "reject")}>Rechazar</button>
              </div>
            </div>
          ))}
          <h3 style={{ marginTop: "22px" }}>Solicitudes revisadas</h3>
          {walletRequests.filter(item => item.status !== "pending").length === 0 ? <p className="admin-muted">Todavía no hay solicitudes revisadas.</p> : walletRequests.filter(item => item.status !== "pending").map(item => <div key={item.id} style={{ padding: "10px 0", borderTop: "1px solid #e5e7eb" }}><strong>{item.customer_name}</strong> · {item.customer_phone} · <span style={{ color: item.status === "approved" ? "#15803d" : "#b91c1c" }}>{item.status === "approved" ? "Aprobada" : "Rechazada"}</span></div>)}
        </section>
        <section style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>Billeteras aprobadas ({wallets.length})</h3>
          {wallets.length === 0 ? <p className="admin-muted">Todavía no hay billeteras aprobadas.</p> : wallets.map(wallet => (
            <div key={wallet.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px", flexWrap: "wrap", padding: "14px 0", borderTop: "1px solid #e5e7eb" }}>
              <div><strong>{wallet.customer_name || "Cliente"}</strong><div className="admin-muted">{wallet.customer_phone} · Saldo: {(wallet.balance_cents / 100).toFixed(2)} · {wallet.is_blocked ? "BLOQUEADA" : "Activa"}</div></div>
              <button type="button" className={wallet.is_blocked ? "admin-secondary-button" : "admin-danger-button"} disabled={savingWalletId === wallet.id} onClick={() => toggleWalletBlock(wallet)}>{wallet.is_blocked ? "Desbloquear" : "Bloquear billetera"}</button>
            </div>
          ))}
        </section>
      </section>
    )}

    {activeSection === "users" && adminRole === "owner" && (
      <section style={{display:"grid",gap:18}}>
        <section style={cardStyle}><h2 className="admin-section-heading">Agregar usuario</h2><p className="admin-muted">Crea accesos para empleados. La contraseña debe tener al menos 10 caracteres.</p>
          <form onSubmit={createAdminUser} style={{display:"grid",gap:12,maxWidth:520}}>
            <label style={labelStyle}>Nombre de usuario<input required minLength={3} maxLength={40} style={inputStyle} value={newAdminUsername} onChange={e=>setNewAdminUsername(e.target.value)} /></label>
            <label style={labelStyle}>Contraseña<input required minLength={10} type="password" style={inputStyle} value={newAdminPassword} onChange={e=>setNewAdminPassword(e.target.value)} /></label>
            <label style={labelStyle}>Permisos<select style={inputStyle} value={newAdminRole} onChange={e=>setNewAdminRole(e.target.value as "orders"|"readonly")}><option value="orders">Pedidos: ver, actualizar y agregar pedidos offline</option><option value="readonly">Solo lectura: consultar pedidos</option></select></label>
            <button type="submit" style={primaryButton} disabled={savingAdminUser}>{savingAdminUser?"Creando...":"Crear usuario"}</button>
          </form>
        </section>
        <section style={cardStyle}><div className="admin-action-row"><h2 className="admin-section-heading">Usuarios autorizados</h2><button type="button" className="admin-secondary-button" onClick={loadAdminUsers}>Actualizar</button></div>
          {adminUsers.map(user=><div key={user.id} style={{padding:"12px 0",borderTop:"1px solid #e5e7eb",display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><div><strong>{user.username}</strong><div className="admin-muted">{user.role==="owner"?"Administrador principal":user.role==="orders"?"Pedidos":"Solo lectura"} · {user.active?"Activo":"Desactivado"}</div></div>{user.role!=="owner"&&<button type="button" className={user.active?"admin-danger-button":"admin-secondary-button"} onClick={async()=>{const r=await fetch(`/api/admin/users/${user.id}`,{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({active:!user.active})});const d: any=await r.json();if(!r.ok||!d.success){setError(d.error||"No se pudo cambiar el usuario.");return;}setNotice(d.message||"Usuario actualizado.");await loadAdminUsers();}}>{user.active?"Desactivar":"Activar"}</button>}</div>)}
        </section>
      </section>
    )}


    {activeSection === "support" && adminRole === "owner" && (
      <section style={{ display: "grid", gap: 18 }}>
        <section style={cardStyle}>
          <h2 className="admin-section-heading">{editingFaqId ? "Editar pregunta frecuente" : "Crear pregunta frecuente"}</h2>
          <p className="admin-muted">Las preguntas activas aparecen en el soporte de la tienda. Puedes desactivarlas sin borrarlas y volver a publicarlas cuando quieras.</p>
          <form onSubmit={saveFaq} style={{ display: "grid", gap: 12, maxWidth: 720 }}>
            <label style={labelStyle}>Pregunta<input required maxLength={240} value={faqQuestion} onChange={e => setFaqQuestion(e.target.value)} style={inputStyle} placeholder="Escribe la pregunta" /></label>
            <label style={labelStyle}>Respuesta<textarea required maxLength={2000} rows={4} value={faqAnswer} onChange={e => setFaqAnswer(e.target.value)} style={inputStyle} placeholder="Escribe la respuesta" /></label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="submit" disabled={savingFaq} style={primaryButton}>{savingFaq ? "Guardando..." : editingFaqId ? "Guardar cambios" : "Crear pregunta"}</button>
              {editingFaqId && <button type="button" className="admin-secondary-button" onClick={() => { setEditingFaqId(null); setFaqQuestion(""); setFaqAnswer(""); }}>Cancelar edición</button>}
            </div>
          </form>
        </section>
        <section style={cardStyle}>
          <div className="admin-action-row"><h2 className="admin-section-heading">Preguntas frecuentes</h2><button type="button" className="admin-secondary-button" onClick={loadFaqs}>Actualizar</button></div>
          {loadingFaqs ? <p className="admin-muted">Cargando preguntas...</p> : faqs.length === 0 ? <p className="admin-muted">Todavía no hay preguntas guardadas.</p> : faqs.map(faq => (
            <article key={faq.id} style={{ borderTop: "1px solid #e5e7eb", padding: "14px 0", display: "grid", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}><strong>{faq.question}</strong><span style={{ fontSize: 12, fontWeight: 700, color: faq.active ? "#166534" : "#991b1b" }}>{faq.active ? "Activa" : "Desactivada"}</span></div>
              <p className="admin-muted" style={{ margin: 0, whiteSpace: "pre-wrap" }}>{faq.answer}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="admin-secondary-button" onClick={() => { setEditingFaqId(faq.id); setFaqQuestion(faq.question); setFaqAnswer(faq.answer); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button>
                <button type="button" className={faq.active ? "admin-danger-button" : "admin-secondary-button"} onClick={() => toggleFaq(faq)}>{faq.active ? "Desactivar" : "Activar"}</button>
              </div>
            </article>
          ))}
        </section>
      </section>
    )}

    {activeSection === "ads" && adminRole === "owner" && (
      <section style={{ display: "grid", gap: 18 }}>
        <section style={cardStyle}>
          <h2 className="admin-section-heading">Agregar publicidad</h2>
          <p className="admin-muted">Sube imágenes JPG, PNG o WEBP (máximo 10 MB) y videos MP4 o WEBM (máximo 100 MB). La carga se realiza directamente en Cloudinary.</p>
          <form onSubmit={saveAd} style={{ display: "grid", gap: 12, maxWidth: 680 }}>
            <label style={labelStyle}>Archivo de imagen o video<input id="homepage-ad-file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" required onChange={e => setAdFile(e.target.files?.[0] ?? null)} style={inputStyle} /></label>
            <label style={labelStyle}>Título (opcional)<input value={adTitle} onChange={e => setAdTitle(e.target.value)} maxLength={180} style={inputStyle} /></label>
            <label style={labelStyle}>Descripción (opcional)<textarea value={adDescription} onChange={e => setAdDescription(e.target.value)} maxLength={1000} rows={3} style={inputStyle} /></label>
            <label style={labelStyle}>Enlace al pulsar (opcional)<input value={adLink} onChange={e => setAdLink(e.target.value)} placeholder="https://... o /#categorias" style={inputStyle} /></label>
            <label style={labelStyle}>Orden de aparición<input type="number" min="0" max="100000" value={adOrder} onChange={e => setAdOrder(e.target.value)} style={inputStyle} /></label>
            <button type="submit" disabled={savingAd || !adFile} style={{ ...primaryButton, opacity: savingAd ? .7 : 1 }}>{savingAd ? "Subiendo publicidad..." : "Subir y publicar"}</button>
          </form>
        </section>
        <section style={cardStyle}>
          <div className="admin-action-row"><h2 className="admin-section-heading">Publicidad existente</h2><button type="button" className="admin-secondary-button" onClick={loadAds}>Actualizar</button></div>
          {loadingAds ? <p className="admin-muted">Cargando anuncios...</p> : ads.length === 0 ? <p className="admin-muted">Todavía no hay anuncios.</p> : ads.map(ad => <article key={ad.id} style={{ display: "grid", gridTemplateColumns: "minmax(100px,160px) 1fr", gap: 14, padding: "14px 0", borderTop: "1px solid #e5e7eb" }}>
            {ad.media_type === "image" ? <img src={ad.media_url} alt={ad.title || "Publicidad"} style={{ width: "100%", maxHeight: 110, objectFit: "cover", borderRadius: 9 }} /> : <video src={ad.media_url} controls style={{ width: "100%", maxHeight: 110, borderRadius: 9 }} />}
            <div><strong>{ad.title || "Anuncio sin título"}</strong><p className="admin-muted">{ad.description || "Sin descripción"} · Orden {ad.sort_order} · {ad.active ? "Activo" : "Inactivo"}</p><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" className="admin-secondary-button" onClick={() => updateAd(ad, { active: ad.active ? 0 : 1 })}>{ad.active ? "Desactivar" : "Activar"}</button><button type="button" className="admin-danger-button" onClick={() => deleteAd(ad)}>Eliminar</button></div></div>
          </article>)}
        </section>
      </section>
    )}

    {activeSection === "overview" && adminRole === "owner" && (
          <>
            <section style={cardStyle}>
              <div className="admin-action-row">
                <div>
                  <h2 className="admin-section-heading">Resumen de ventas</h2>
                  <p className="admin-muted">Resultados de {periodLabel.toLowerCase()} según los pedidos registrados.</p>
                </div>
                <select aria-label="Periodo de estadísticas" value={statsPeriod}
                  onChange={event => setStatsPeriod(event.target.value as "today" | "week" | "month")}
                  style={{ ...inputStyle, width: "auto", minWidth: "150px", marginTop: 0 }}>
                  <option value="today">Hoy</option><option value="week">Últimos 7 días</option><option value="month">Este mes</option>
                </select>
              </div>
              <div className="admin-stat-grid" style={{ marginTop: "18px" }}>
                {[
                  { label: "Ventas realizadas", value: formatMoney(totalSales) },
                  { label: "Pedidos entregados", value: deliveredOrders.length },
                  { label: "Pedidos pendientes", value: pendingOrders.length },
                  { label: "Costes estimados", value: formatMoney(estimatedCosts) },
                  { label: "Ganancia estimada", value: formatMoney(estimatedProfit) },
                  { label: "Pedidos recibidos", value: periodOrders.length }
                ].map(item => <div className="admin-stat-card" key={item.label}><p>{item.label}</p><strong>{item.value}</strong></div>)}
              </div>
              <h3 className="admin-section-heading" style={{ marginTop: 24 }}>Resumen visual de la tienda</h3>

            <div className="admin-analytics-kpis">
              <article className="admin-analytics-kpi sales"><span>Ventas totales</span><strong>{formatMoney(totalSales)}</strong><small>{periodOrders.length} pedidos en {periodLabel.toLowerCase()}</small></article>
              <article className="admin-analytics-kpi customers"><span>Clientes</span><strong>{new Set(periodOrders.map(order => order.customer_phone || order.customer_name)).size}</strong><small>Con pedidos en este período</small></article>
              <article className="admin-analytics-kpi products"><span>Productos</span><strong>{activeProducts.length}</strong><small>Productos activos</small></article>
              <article className="admin-analytics-kpi orders"><span>Pedidos</span><strong>{periodOrders.length}</strong><small>{deliveredOrders.length} entregados</small></article>
            </div>
            <div className="admin-analytics-grid">
              <section className="admin-analytics-panel admin-analytics-sales">
                <div className="admin-analytics-panel-head"><h3>Estadísticas de ventas</h3><span>{periodLabel}</span></div>
                {deliveredOrders.length === 0 ? <p className="admin-muted">Todavía no hay ventas entregadas en este período para dibujar el gráfico.</p> : <>
                  <svg viewBox="0 0 300 135" role="img" aria-label="Gráfico de ventas por día" className="admin-sales-chart">
                    <defs><linearGradient id="adminSalesFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#22c55e" stopOpacity=".34"/><stop offset="100%" stopColor="#22c55e" stopOpacity=".02"/></linearGradient></defs>
                    {[20, 50, 80, 110].map(y => <line key={y} x1="15" x2="285" y1={y} y2={y} stroke="#e5e7eb" strokeDasharray="3 4"/>)}
                    <polygon points={`18,112 ${chartPoints} 282,112`} fill="url(#adminSalesFill)"/>
                    <polyline points={chartPoints} fill="none" stroke="#159447" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                    {chartDays.map((day, index) => <circle key={`${day.label}-${index}`} cx={chartDays.length < 2 ? 150 : 18 + index * (264 / (chartDays.length - 1))} cy={112 - (day.value / chartMax) * 94} r="3.5" fill="#fff" stroke="#159447" strokeWidth="2"/>)}
                  </svg>
                  <div className="admin-chart-labels">{chartDays.filter((_, i) => i === 0 || i === chartDays.length - 1 || i % Math.ceil(chartDays.length / 5) === 0).map((day, i) => <span key={`${day.label}-${i}`}>{day.label}</span>)}</div>
                </>}
              </section>
              <section className="admin-analytics-panel">
                <div className="admin-analytics-panel-head"><h3>Estado de pedidos</h3><span>{periodOrders.length} pedidos</span></div>
                <div className="admin-status-layout">
                  <div className="admin-status-donut" style={{ background: `conic-gradient(${statusGradient})` }}><div><strong>{periodOrders.length}</strong><small>Pedidos</small></div></div>
                  <div className="admin-status-legend">{statusCounts.map(item => <div key={item.label}><i style={{ background: item.color }}/><span>{item.label}<b>{item.count}</b></span></div>)}</div>
                </div>
              </section>
              <section className="admin-analytics-panel">
                <div className="admin-analytics-panel-head"><h3>Pedidos recientes</h3><span>Últimos 5</span></div>
                {recentPeriodOrders.length === 0 ? <p className="admin-muted">Todavía no hay pedidos en este período.</p> : <div className="admin-recent-orders">{recentPeriodOrders.map(order => <div key={order.id}><span><b>#{order.order_number}</b><small>{order.customer_name}</small></span><strong>{formatMoney(order.total_cents)}</strong><em className={order.status === "delivered" ? "done" : ["cancelled", "not_delivered"].includes(order.status) ? "cancelled" : "pending"}>{order.status === "delivered" ? "Entregado" : ["cancelled", "not_delivered"].includes(order.status) ? "Cancelado" : "Pendiente"}</em></div>)}</div>}
              </section>
              <section className="admin-analytics-panel">
                <div className="admin-analytics-panel-head"><h3>Ventas por categoría</h3><span>{formatMoney(totalSales)}</span></div>
                {categorySales.length === 0 ? <p className="admin-muted">Todavía no hay ventas por categoría en este período.</p> : <div className="admin-category-bars">{categorySales.map(item => <div key={item.name}><span>{item.name}</span><div><i style={{ width: `${Math.max(3, totalSales ? item.value / (totalSales / 100) : 0)}%` }}/></div><b>{formatMoney(Math.round(item.value * 100))}</b></div>)}</div>}
              </section>
            </div>

              <h3 style={{ color: "#14532d", margin: "20px 0 10px", fontSize: "16px" }}>Productos más vendidos</h3>
              {topProducts.length === 0 ? <p className="admin-muted">Todavía no hay pedidos entregados en este periodo.</p> : (
                <div style={{ display: "grid", gap: "8px" }}>
                  {topProducts.map((item, index) => (
                    <div key={item.name} style={{ display: "flex", justifyContent: "space-between", gap: "12px", padding: "10px 12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "9px" }}>
                      <span>{index + 1}. {item.name}</span><strong style={{ color: "#166534", whiteSpace: "nowrap" }}>{item.quantity} vendidos</strong>
                    </div>
                  ))}
                </div>
              )}
              <p className="admin-muted" style={{ marginTop: "12px", fontSize: "12px" }}>Los costes y la ganancia son estimados usando el coste actual de cada producto. No incluyen gastos generales ni reparto.</p>
            </section>
            <div className="admin-stat-grid">
              {[
                { label: "Productos activos", value: activeProducts.length },
                { label: "Productos inactivos", value: inactiveProducts.length },
                { label: "Stock bajo", value: lowStockProducts.length },
                { label: "Categorías activas", value: activeCategories.length },
                { label: "Pedidos nuevos", value: newOrdersCount }
              ].map(item => <div className="admin-stat-card" key={item.label}><p>{item.label}</p><strong>{item.value}</strong></div>)}
            </div>

            <section style={cardStyle}>
              <h2 className="admin-section-heading">
                Bienvenido a tu tienda
              </h2>

              <p className="admin-muted">
                Desde este panel puedes controlar los pedidos de tus clientes,
                administrar los productos y categorías y revisar las existencias.
              </p>

              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "10px",
                marginTop: "18px"
              }}>
                <button
                  type="button"
                  style={primaryButton}
                  onClick={() => selectSection("orders")}
                >
                  <ShoppingBag
                    size={16}
                    style={{
                      verticalAlign: "middle",
                      marginRight: "7px"
                    }}
                  />
                  Revisar pedidos
                </button>

                <button
                  type="button"
                  className="admin-secondary-button"
                  onClick={() => selectSection("products")}
                >
                  <Plus
                    size={16}
                    style={{
                      verticalAlign: "middle",
                      marginRight: "7px"
                    }}
                  />
                  Administrar productos
                </button>
              </div>
            </section>

            <section style={cardStyle}>
              <h2 className="admin-section-heading">
                Avisos de inventario
              </h2>

              {lowStockProducts.length === 0 ? (
                <p className="admin-muted">
                  No hay productos con existencias por debajo del mínimo.
                </p>
              ) : (
                <div style={{
                  display: "grid",
                  gap: "10px"
                }}>
                  {lowStockProducts.slice(0, 8).map(product => (
                    <div
                      key={product.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px",
                        padding: "12px",
                        background: "#fff7ed",
                        borderRadius: "9px"
                      }}
                    >
                      <strong>{product.name}</strong>

                      <span style={{
                        color: "#c2410c",
                        fontSize: "13px",
                        fontWeight: 700
                      }}>
                        {product.stock} unidades
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {lowStockProducts.length > 0 && (
                <button
                  type="button"
                  onClick={() => selectSection("inventory")}
                  className="admin-secondary-button"
                  style={{ marginTop: "14px" }}
                >
                  Revisar inventario
                  <ChevronRight
                    size={15}
                    style={{
                      verticalAlign: "middle",
                      marginLeft: "5px"
                    }}
                  />
                </button>
              )}
            </section>
          </>
        )}
        {activeSection === "offlineOrders" && adminRole !== "readonly" && (
          <section style={cardStyle}>
            <h2 className="admin-section-heading">Agregar pedidos offline</h2>
            <p className="admin-muted">Copia aquí los datos recibidos por SMS. El pedido se registrará en el servidor y se comprobarán los precios y las existencias actuales.</p>
            <form onSubmit={submitOfflineOrder} style={{ display:"grid", gap:14 }}>
              <label style={labelStyle}>Número original del SMS (PEND-...)
                <input style={inputStyle} value={offlineOrderForm.originalOrderNumber} onChange={e=>setOfflineOrderForm(f=>({...f,originalOrderNumber:e.target.value}))} placeholder="PEND-..." />
              </label>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>
                <label style={labelStyle}>Nombre del cliente<input required style={inputStyle} value={offlineOrderForm.customerName} onChange={e=>setOfflineOrderForm(f=>({...f,customerName:e.target.value}))}/></label>
                <label style={labelStyle}>Teléfono<input required style={inputStyle} value={offlineOrderForm.phone} onChange={e=>setOfflineOrderForm(f=>({...f,phone:e.target.value}))}/></label>
                <label style={labelStyle}>Dirección<input required style={inputStyle} value={offlineOrderForm.address} onChange={e=>setOfflineOrderForm(f=>({...f,address:e.target.value}))}/></label>
                <label style={labelStyle}>Municipio<input style={inputStyle} value={offlineOrderForm.locality} onChange={e=>setOfflineOrderForm(f=>({...f,locality:e.target.value}))}/></label>
                <label style={labelStyle}>Referencias<input style={inputStyle} value={offlineOrderForm.references} onChange={e=>setOfflineOrderForm(f=>({...f,references:e.target.value}))}/></label>
                <label style={labelStyle}>Fecha estimada de entrega<input type="date" style={inputStyle} value={offlineOrderForm.deliveryDate} onChange={e=>setOfflineOrderForm(f=>({...f,deliveryDate:e.target.value}))}/></label>
                <label style={labelStyle}>Instrucciones<textarea style={inputStyle} value={offlineOrderForm.instructions} onChange={e=>setOfflineOrderForm(f=>({...f,instructions:e.target.value}))}/></label>
                <label style={labelStyle}>Costo de envío ($)<input type="number" min="0" step="0.01" style={inputStyle} value={offlineOrderForm.shipping} onChange={e=>setOfflineOrderForm(f=>({...f,shipping:e.target.value}))}/></label>
              </div>
              <div style={{border:"1px solid #d1d5db",borderRadius:10,padding:14,display:"grid",gap:10}}>
                <strong>Productos del pedido</strong>
                <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) 100px auto",gap:8,alignItems:"end"}}>
                  <label style={labelStyle}>Producto<select style={inputStyle} value={offlineOrderForm.productId} onChange={e=>setOfflineOrderForm(f=>({...f,productId:e.target.value}))}><option value="">Seleccionar producto</option>{products.filter(p=>p.active).map(p=><option key={p.id} value={p.id}>{p.name} — ${p.price.toFixed(2)} (stock: {p.stock})</option>)}</select></label>
                  <label style={labelStyle}>Cantidad<input type="number" min="1" step="1" style={inputStyle} value={offlineOrderForm.quantity} onChange={e=>setOfflineOrderForm(f=>({...f,quantity:e.target.value}))}/></label>
                  <button type="button" className="admin-secondary-button" onClick={()=>{const id=Number(offlineOrderForm.productId),q=Number(offlineOrderForm.quantity);if(id>0&&Number.isInteger(q)&&q>0){setOfflineItems(items=>{const found=items.find(x=>x.productId===id);return found?items.map(x=>x.productId===id?{...x,quantity:x.quantity+q}:x):[...items,{productId:id,quantity:q}];});setOfflineOrderForm(f=>({...f,productId:"",quantity:"1"}));}}}>Agregar</button>
                </div>
                {offlineItems.length===0?<p className="admin-muted">Todavía no has agregado productos.</p>:offlineItems.map(item=>{const product=products.find(p=>p.id===item.productId);return <div key={item.productId} style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"center"}}><span>{product?.name||`Producto #${item.productId}`} × {item.quantity} — ${((product?.price||0)*item.quantity).toFixed(2)}</span><button type="button" className="admin-secondary-button" onClick={()=>setOfflineItems(items=>items.filter(x=>x.productId!==item.productId))}>Quitar</button></div>;})}
              </div>
              <p className="admin-muted">Forma de pago: Efectivo al recibir. El servidor utilizará los precios actuales y validará el inventario; el total mostrado en el SMS se debe comprobar antes de registrar.</p>
              <button type="submit" style={primaryButton} disabled={savingOfflineOrder}>{savingOfflineOrder?"Registrando...":"Registrar pedido offline"}</button>
            </form>
          </section>
        )}

        {activeSection === "orders" && (
          <section style={cardStyle}>
            <div className="admin-action-row">
              <div>
                <h2 className="admin-section-heading">
                  Pedidos recibidos
                </h2>
                <p className="admin-muted">
                  Consulta y actualiza los pedidos realizados por tus clientes.
                </p>
              </div>

              <button
                type="button"
                className="admin-secondary-button"
                onClick={loadOrders}
                disabled={loadingOrders}
              >
                <RefreshCw
                  size={15}
                  style={{
                    verticalAlign: "middle",
                    marginRight: "6px"
                  }}
                />
                {loadingOrders ? "Actualizando..." : "Actualizar pedidos"}
              </button>
            </div>

            <label style={labelStyle}>
              Filtrar pedidos
              <select
                value={orderFilter}
                onChange={event => setOrderFilter(event.target.value)}
                style={inputStyle}
              >
                <option value="all">Todos los pedidos</option>
                {Object.entries(orderStatusLabels).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </label>

            {loadingOrders ? (
              <p className="admin-muted">Cargando pedidos...</p>
            ) : filteredOrders.length === 0 ? (
              <p
                className="admin-muted"
                style={{
                  background: "#f9fafb",
                  padding: "16px",
                  borderRadius: "9px"
                }}
              >
                {orders.length === 0
                  ? "Todavía no hay pedidos registrados."
                  : "No hay pedidos que coincidan con el filtro seleccionado."}
              </p>
            ) : (
              <div style={{
                display: "grid",
                gap: "14px"
              }}>
                {filteredOrders.map(order => {
                  const notes = parseDeliveryNotes(
                    order.delivery_notes
                  );
                  const orderPhone = order.customer_phone || order.phone || "—";
                  const orderAddress = order.delivery_address || order.address || "—";
                  const orderReferences = order.references || notes.references || "";
                  const orderInstructions = notes.instructions || order.delivery_notes || "";
                  const orderContactPreference = order.preferred_contact || notes.contactPreference || "";
                  const orderDeliveryDate = order.delivery_date || notes.deliveryDate || "";

                  const isSelected = selectedOrderId === order.id;

                  return (
                    <article
                      key={order.id}
                      style={{
                        border: isSelected
                          ? "1px solid #86efac"
                          : "1px solid #e5e7eb",
                        borderRadius: "12px",
                        padding: "16px",
                        background: isSelected
                          ? "#f0fdf4"
                          : "#ffffff"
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

                          <p
                            className="admin-muted"
                            style={{ margin: "0 0 6px" }}
                          >
                            Recibido: {formatDate(order.created_at)}
                          </p>

                          <strong>{order.customer_name}</strong>

                          <p style={{
                            margin: "6px 0",
                            fontSize: "14px"
                          }}>
                            Teléfono: {orderPhone}
                          </p>
                        </div>

                        <div style={{ textAlign: "right" }}>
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
                            {orderStatusLabels[order.status] ??
                              order.status}
                          </span>

                          <p style={{
                            margin: "10px 0 0",
                            fontSize: "20px",
                            fontWeight: 700,
                            color: "#166534"
                          }}>
                            {formatMoney(order.total_cents)}
                          </p>
                        </div>
                      </div>

                      <div style={{
                        borderTop: "1px solid #e5e7eb",
                        marginTop: "13px",
                        paddingTop: "12px"
                      }}>
                        <strong style={{ fontSize: "13px" }}>
                          Dirección de entrega
                        </strong>

                        <p style={{
                          margin: "5px 0 0",
                          color: "#4b5563",
                          fontSize: "14px"
                        }}>
                          {orderAddress}
                          {order.locality
                            ? `, ${order.locality}`
                            : ""}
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
                        <span className="admin-muted">
                          Pago:{" "}
                          {order.payment_method === "cash_on_delivery"
                            ? "Efectivo al recibir"
                            : order.payment_method === "rewards_wallet"
                              ? "Saldo de recompensas"
                              : order.payment_method}
                        </span>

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
                            background: isSelected
                              ? "#6b7280"
                              : "#2563eb",
                            padding: "9px 14px",
                            fontSize: "13px"
                          }}
                        >
                          {isSelected
                            ? "Ocultar detalles"
                            : "Ver detalles"}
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
                          <h3 style={{
                            margin: "0 0 14px",
                            color: "#166534"
                          }}>
                            Detalles del pedido
                          </h3>

                          <div style={{
                            background: "#f9fafb",
                            border: "1px solid #e5e7eb",
                            borderRadius: "9px",
                            padding: "14px",
                            marginBottom: "18px"
                          }}>
                            <label style={labelStyle}>
                              Estado del pedido
                              <select
                                value={orderStatusDraft}
                                onChange={event =>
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

                          <div style={{
                            display: "grid",
                            gridTemplateColumns:
                              "repeat(auto-fit, minmax(210px, 1fr))",
                            gap: "8px"
                          }}>
                            <p>
                              <strong>Número:</strong>{" "}
                              {order.order_number || order.id}
                            </p>

                            <p>
                              <strong>Cliente:</strong>{" "}
                              {order.customer_name}
                            </p>

                            <p>
                              <strong>Teléfono:</strong>{" "}
                              {orderPhone}
                            </p>

                            <p>
                              <strong>Dirección:</strong>{" "}
                              {orderAddress}
                            </p>

                            {order.locality && (
                              <p>
                                <strong>Localidad:</strong>{" "}
                                {order.locality}
                              </p>
                            )}

                            {orderReferences && (
                              <p>
                                <strong>Referencias:</strong>{" "}
                                {orderReferences}
                              </p>
                            )}

                            {orderInstructions && (
                              <p>
                                <strong>Instrucciones para el repartidor:</strong>{" "}
                                {orderInstructions}
                              </p>
                            )}

                            {orderContactPreference && (
                              <p>
                                <strong>Preferencia de contacto:</strong>{" "}
                                {orderContactPreference}
                              </p>
                            )}

                            {orderDeliveryDate && (
                              <p>
                                <strong>Fecha de entrega:</strong>{" "}
                                {orderDeliveryDate}
                              </p>
                            )}
                          </div>

                          <h4 style={{
                            color: "#166534",
                            marginTop: "20px"
                          }}>
                            Productos solicitados
                          </h4>

                          {!order.items || order.items.length === 0 ? (
                            <p className="admin-muted">
                              No se encontraron artículos para este pedido.
                            </p>
                          ) : (
                            <div style={{ overflowX: "auto" }}>
                              <table style={{
                                width: "100%",
                                minWidth: "430px",
                                borderCollapse: "collapse",
                                fontSize: "13px"
                              }}>
                              <thead>
                                  <tr style={{
                                    background: "#f3f4f6",
                                    textAlign: "left"
                                  }}>
                                    <th style={{ padding: "10px" }}>
                                      Producto
                                    </th>
                                    <th style={{ padding: "10px" }}>
                                      Cantidad
                                    </th>
                                    <th style={{ padding: "10px" }}>
                                      Precio
                                    </th>
                                    <th style={{ padding: "10px" }}>
                                      Importe
                                    </th>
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
                                          item.unit_price_cents *
                                          item.quantity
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
                              <strong>
                                {formatMoney(order.subtotal_cents)}
                              </strong>
                            </div>

                            <div style={{
                              display: "flex",
                              justifyContent: "space-between",
                              marginBottom: "8px"
                            }}>
                              <span>Envío:</span>
                              <strong>
                                {formatMoney(order.shipping_cents)}
                              </strong>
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
                              <strong>
                                {formatMoney(order.total_cents)}
                              </strong>
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            <p className="admin-muted" style={{ fontSize: "12px" }}>
              Se muestran los pedidos devueltos por el servidor, hasta el límite
              configurado actualmente.
            </p>
          </section>
        )}

        {activeSection === "categories" && (
          <section style={cardStyle}>
            <div className="admin-action-row">
              <div>
                <h2 className="admin-section-heading">
                  Gestión de categorías
                </h2>
                <p className="admin-muted">
                  Crea, edita y administra las categorías de la tienda.
                </p>
              </div>

              <button
                type="button"
                onClick={startNewCategory}
                style={primaryButton}
              >
                <Plus
                  size={16}
                  style={{
                    verticalAlign: "middle",
                    marginRight: "6px"
                  }}
                />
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
                    onChange={event =>
                      setCategoryForm({
                        name: event.target.value
                      })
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
                    style={primaryButton}
                  >
                    {savingCategory
                      ? "Guardando..."
                      : "Guardar categoría"}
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

            {categories.length === 0 ? (
              <p className="admin-muted">
                Todavía no hay categorías registradas.
              </p>
            ) : (
              <div style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "12px"
              }}>
                {categories.map(category => {
                  const isActive = category.active === 1;

                  return (
                    <article
                      key={category.id}
                      style={{
                        border: "1px solid #e5e7eb",
                        borderRadius: "11px",
                        padding: "15px",
                        background: isActive
                          ? "#ffffff"
                          : "#f9fafb"
                      }}
                    >
                      <div style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px"
                      }}>
                        <strong>{category.name}</strong>

                        <span style={{
                          fontSize: "12px",
                          color: isActive
                            ? "#15803d"
                            : "#dc2626",
                          fontWeight: 700
                        }}>
                          {isActive ? "Activa" : "Inactiva"}
                        </span>
                      </div>

                      <p
                        className="admin-muted"
                        style={{ fontSize: "12px" }}
                      >
                        ID: {category.id}
                      </p>

                      <div style={{
                        display: "flex",
                        gap: "8px",
                        flexWrap: "wrap"
                      }}>
                        <button
                          type="button"
                          onClick={() =>
                            startEditingCategory(category)
                          }
                          style={{
                            ...primaryButton,
                            background: "#2563eb",
                            padding: "8px 12px",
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
                            background: isActive
                              ? "#dc2626"
                              : "#15803d",
                            padding: "8px 12px",
                            fontSize: "13px"
                          }}
                        >
                          {isActive ? "Desactivar" : "Activar"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeSection === "inventory" && (
          <>
            <section style={cardStyle}>
              <h2 className="admin-section-heading">
                Registrar movimiento de inventario
              </h2>

              <p className="admin-muted">
                Registra entradas, salidas, ventas, devoluciones y ajustes.
              </p>

              <form onSubmit={saveMovement}>
                <label style={labelStyle}>
                  Producto
                  <select
                    value={movementForm.productId}
                    onChange={event =>
                      setMovementForm(current => ({
                        ...current,
                        productId: event.target.value
                      }))
                    }
                    required
                    style={inputStyle}
                  >
                    <option value="">
                      Selecciona un producto
                    </option>

                    {activeProducts.map(product => (
                      <option
                        key={product.id}
                        value={product.id}
                      >
                        {product.name} — Stock actual: {product.stock}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={labelStyle}>
                  Tipo de movimiento
                  <select
                    value={movementForm.movementType}
                    onChange={event =>
                      setMovementForm(current => ({
                        ...current,
                        movementType:
                          event.target.value as MovementType
                      }))
                    }
                    style={inputStyle}
                  >
                    {Object.entries(movementLabels).map(
                      ([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      )
                    )}
                  </select>
                </label>

                {movementForm.movementType === "adjustment" && (
                  <label style={labelStyle}>
                    Dirección del ajuste
                    <select
                      value={movementForm.adjustmentDirection}
                      onChange={event =>
                        setMovementForm(current => ({
                          ...current,
                          adjustmentDirection:
                            event.target.value as
                              "increase" | "decrease"
                        }))
                      }
                      style={inputStyle}
                    >
                      <option value="increase">
                        Aumentar existencias
                      </option>
                      <option value="decrease">
                        Disminuir existencias
                      </option>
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
                    onChange={event =>
                      setMovementForm(current => ({
                        ...current,
                        quantity: event.target.value
                      }))
                    }
                    required
                    style={inputStyle}
                  />
                </label>

               {(
                  movementForm.movementType === "entry" ||
                  movementForm.movementType === "return"
                ) && (
                  <>
                    <label style={labelStyle}>
                      Coste unitario
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={movementForm.unitCost}
                        onChange={event =>
                          setMovementForm(current => ({
                            ...current,
                            unitCost: event.target.value
                          }))
                        }
                        placeholder="Ej. 2.50"
                        style={inputStyle}
                      />
                    </label>

                    <label style={labelStyle}>
                      Número de lote
                      <input
                        type="text"
                        value={movementForm.lotNumber}
                        onChange={event =>
                          setMovementForm(current => ({
                            ...current,
                            lotNumber: event.target.value
                          }))
                        }
                        placeholder="Ej. LOTE-001"
                        style={inputStyle}
                      />
                    </label>

                    <label style={labelStyle}>
                      Fecha de vencimiento
                      <input
                        type="date"
                        value={movementForm.expirationDate}
                        onChange={event =>
                          setMovementForm(current => ({
                            ...current,
                            expirationDate: event.target.value
                          }))
                        }
                        style={inputStyle}
                      />
                    </label>
                  </>
                )}

                <label style={labelStyle}>
                  Nota o descripción (opcional)
                  <textarea
                    value={movementForm.note}
                    onChange={event =>
                      setMovementForm(current => ({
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
                  disabled={
                    savingMovement ||
                    activeProducts.length === 0
                  }
                  style={{
                    ...primaryButton,
                    opacity:
                      savingMovement ||
                      activeProducts.length === 0
                        ? 0.6
                        : 1
                  }}
                >
                  {savingMovement
                    ? "Registrando movimiento..."
                    : "Registrar movimiento"}
                </button>

                {activeProducts.length === 0 && (
                  <p style={{
                    color: "#dc2626",
                    fontSize: "13px"
                  }}>
                    Necesitas tener productos activos para registrar movimientos.
                  </p>
                )}
              </form>
            </section>

            <section style={cardStyle}>
              <div className="admin-action-row">
                <h2 className="admin-section-heading">
                  Estado actual del inventario
                </h2>

                <button
                  type="button"
                  onClick={loadProducts}
                  disabled={loadingProducts}
                  className="admin-secondary-button"
                >
                  {loadingProducts
                    ? "Actualizando..."
                    : "Actualizar"}
                </button>
              </div>

              {loadingProducts ? (
                <p className="admin-muted">
                  Cargando inventario...
                </p>
              ) : activeProducts.length === 0 ? (
                <p className="admin-muted">
                  No hay productos activos en el inventario.
                </p>
              ) : (
                <div style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(210px, 1fr))",
                  gap: "12px"
                }}>
                  {activeProducts.map(product => {
                    const isLow =
                      product.stock <= product.minimumStock;

                    return (
                      <div
                        key={product.id}
                        style={{
                          border: "1px solid #e5e7eb",
                          borderRadius: "11px",
                          padding: "15px",
                          background: isLow
                            ? "#fff7ed"
                            : "#f9fafb"
                        }}
                      >
                        <strong>{product.name}</strong>

                        <p
                          className="admin-muted"
                          style={{ margin: "8px 0" }}
                        >
                          Stock mínimo: {product.minimumStock}
                        </p>

                        <p style={{
                          margin: "5px 0",
                          fontSize: "23px",
                          fontWeight: 700,
                          color: isLow
                            ? "#dc2626"
                            : "#15803d"
                        }}>
                          {product.stock} unidades
                        </p>

                        <span style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: isLow
                            ? "#c2410c"
                            : "#15803d"
                        }}>
                          {isLow
                            ? "Stock bajo"
                            : "Existencias suficientes"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section style={cardStyle}>
              <div className="admin-action-row">
                <div>
                  <h2 className="admin-section-heading">
                    Historial de movimientos
                  </h2>

                  <p className="admin-muted">
                    Consulta los cambios realizados en las existencias.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={loadMovements}
                  disabled={loadingMovements}
                  className="admin-secondary-button"
                >
                  {loadingMovements
                    ? "Cargando..."
                    : "Actualizar historial"}
                </button>
              </div>

              <div style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "12px"
              }}>
                <label style={labelStyle}>
                  Filtrar por movimiento
                  <select
                    value={movementFilter}
                    onChange={event =>
                      setMovementFilter(event.target.value)
                    }
                    style={inputStyle}
                  >
                    <option value="all">
                      Todos los movimientos
                    </option>

                    {Object.entries(movementLabels).map(
                      ([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      )
                    )}
                  </select>
                </label>

                <label style={labelStyle}>
                  Filtrar por producto
                  <select
                    value={productFilter}
                    onChange={event =>
                      setProductFilter(event.target.value)
                    }
                    style={inputStyle}
                  >
                    <option value="all">
                      Todos los productos
                    </option>

                    {products.map(product => (
                      <option
                        key={product.id}
                        value={product.id}
                      >
                        {product.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {loadingMovements ? (
                <p className="admin-muted">
                  Cargando historial...
                </p>
              ) : filteredMovements.length === 0 ? (
                <p
                  className="admin-muted"
                  style={{
                    background: "#f9fafb",
                    padding: "16px",
                    borderRadius: "9px"
                  }}
                >
                  No hay movimientos que coincidan con los filtros seleccionados.
                </p>
              ) : (
                <div style={{
                  overflowX: "auto",
                  width: "100%"
                }}>
                  <table style={{
                    width: "100%",
                    minWidth: "700px",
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
                        ].map(heading => (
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
                      {filteredMovements.map(movement => (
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
                            {movement.note ??
                              movement.notes ??
                              "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="admin-muted" style={{ fontSize: "12px" }}>
                Mostrando hasta 100 movimientos recientes. Los filtros se
                aplican sobre los movimientos cargados.
              </p>
            </section>
          </>
        )}
        {activeSection === "products" && (
          <section style={cardStyle}>
            <div className="admin-action-row">
              <div>
                <h2 className="admin-section-heading">
                  Gestión de productos
                </h2>
                <p className="admin-muted">
                  Administra productos, precios, costes y existencias.
                </p>
              </div>

              <button
                type="button"
                onClick={startNewProduct}
                style={primaryButton}
              >
                <Plus
                  size={16}
                  style={{
                    verticalAlign: "middle",
                    marginRight: "6px"
                  }}
                />
                Nuevo producto
              </button>
            </div>

            {showForm && (
              <form
                onSubmit={saveProduct}
                style={{
                  background: "#f9fafb",
                  padding: "18px",
                  borderRadius: "11px",
                  marginBottom: "22px"
                }}
              >
                <h3 style={{ marginTop: 0 }}>
                  {editingId !== null
                    ? "Editar producto"
                    : "Crear producto"}
                </h3>

                <label style={labelStyle}>
                  Nombre del producto
                  <input
                    type="text"
                    value={form.name}
                    onChange={event =>
                      updateForm("name", event.target.value)
                    }
                    required
                    style={inputStyle}
                  />
                </label>

                <label style={labelStyle}>
                  Descripción
                  <textarea
                    value={form.description}
                    onChange={event =>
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
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "12px"
                }}>
                  <label style={labelStyle}>
                    Precio de venta
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={event =>
                        updateForm("price", event.target.value)
                      }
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
                      onChange={event =>
                        updateForm("cost", event.target.value)
                      }
                      required
                      style={inputStyle}
                    />
                  </label>

                <div style={{
                    padding: "12px",
                    border: "1px solid #bbf7d0",
                    borderRadius: "10px",
                    background: "#f0fdf4",
                    color: "#166534",
                    fontSize: "13px",
                    lineHeight: 1.5
                  }}>
                    <strong>Gestión de existencias</strong>
                    <p style={{ margin: "5px 0 0" }}>
                      Las existencias se agregarán y descontarán desde el
                      módulo de Inventario. Así el stock general y los lotes
                      permanecerán sincronizados.
                    </p>
                  </div>

                  <label style={labelStyle}>
                    Stock mínimo
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.minimumStock}
                      onChange={event =>
                        updateForm(
                          "minimumStock",
                          event.target.value
                        )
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
                    onChange={event =>
                      updateForm("categoryId", event.target.value)
                    }
                    style={inputStyle}
                  >
                    <option value="">Sin categoría</option>

                    {activeCategories.map(category => (
                      <option
                        key={category.id}
                        value={category.id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label style={labelStyle}>
                  Buscar imagen del producto (JPG, PNG o WEBP; máximo 10 MB)
                  <input
                    id="product-image-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={event => setProductImageFile(event.target.files?.[0] ?? null)}
                    style={inputStyle}
                  />
                </label>
                <label style={labelStyle}>
                  O pegar dirección de la imagen del producto
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={event =>
                      updateForm("imageUrl", event.target.value)
                    }
                    placeholder="https://..."
                    style={inputStyle}
                  />
                </label>

                {form.imageUrl.trim() && (
                  <div style={{ marginBottom: "16px" }}>
                    <p className="admin-muted">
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
                    onChange={event =>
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
                    onChange={event =>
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
                    {saving
                      ? "Guardando..."
                      : "Guardar producto"}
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
              <p className="admin-muted">
                Cargando productos...
              </p>
            ) : products.length === 0 ? (
              <p className="admin-muted">
                Todavía no hay productos registrados.
              </p>
            ) : (
              <div style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(230px, 1fr))",
                gap: "14px"
              }}>
                {products.map(product => (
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

                    <p
                      className="admin-muted"
                      style={{ fontSize: "13px" }}
                    >
                      {product.category || "Sin categoría"}
                    </p>

                    <p
                      className="admin-muted"
                      style={{ fontSize: "13px" }}
                    >
                      {product.description || "Sin descripción"}
                    </p>

                    <p style={{ margin: "6px 0" }}>
                      Precio:{" "}
                      <strong>${product.price.toFixed(2)}</strong>
                    </p>

                    <p style={{ margin: "6px 0" }}>
                      Coste:{" "}
                      <strong>${product.cost.toFixed(2)}</strong>
                    </p>

                    <p style={{ margin: "6px 0" }}>
                      Existencias:{" "}
                      <strong>{product.stock}</strong>
                    </p>

                    <p style={{
                      fontSize: "12px",
                      color: product.active
                        ? "#15803d"
                        : "#dc2626",
                      fontWeight: 700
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
        )}

        {activeSection === "customers" && (
          <section style={cardStyle}>
            <div className="admin-action-row" style={{alignItems:"center",justifyContent:"space-between",gap:"14px",flexWrap:"wrap"}}>
              <div>
                <Users size={30} color="#15803d" />
                <h2 className="admin-section-heading">Cuentas de clientes</h2>
                <p className="admin-muted">Todas las cuentas de billetera aprobadas y registradas en la tienda.</p>
              </div>
              <button type="button" className="admin-secondary-button" onClick={loadWallets} disabled={loadingWallets}>
                {loadingWallets ? "Actualizando..." : "Actualizar lista"}
              </button>
            </div>
            <input
              type="search"
              value={customerSearch}
              onChange={event => setCustomerSearch(event.target.value)}
              placeholder="Buscar por nombre o teléfono..."
              aria-label="Buscar clientes"
              style={{width:"100%",maxWidth:"440px",padding:"12px 14px",border:"1px solid #d1d5db",borderRadius:"10px",margin:"12px 0 18px"}}
            />
            {loadingWallets ? (
              <p className="admin-muted">Cargando cuentas de clientes...</p>
            ) : wallets.filter(wallet => {
              const query = customerSearch.trim().toLowerCase();
              return !query || wallet.customer_name.toLowerCase().includes(query) || wallet.customer_phone.toLowerCase().includes(query);
            }).length === 0 ? (
              <p className="admin-muted">{wallets.length === 0 ? "Todavía no hay cuentas de clientes aprobadas." : "No hay clientes que coincidan con la búsqueda."}</p>
            ) : (
              <div style={{display:"grid",gap:"12px"}}>
                <p className="admin-muted" style={{margin:"0 0 4px"}}>Cuentas registradas: {wallets.length}</p>
                {wallets.filter(wallet => {
                  const query = customerSearch.trim().toLowerCase();
                  return !query || wallet.customer_name.toLowerCase().includes(query) || wallet.customer_phone.toLowerCase().includes(query);
                }).map(wallet => (
                  <article key={wallet.id} style={{border:"1px solid #e2e8f0",borderRadius:"12px",padding:"16px",display:"grid",gap:"7px"}}>
                    <div style={{display:"flex",justifyContent:"space-between",gap:"12px",flexWrap:"wrap",alignItems:"center"}}>
                      <strong style={{fontSize:"17px",color:"#14532d"}}>{wallet.customer_name || "Cliente sin nombre"}</strong>
                      <span style={{fontSize:"12px",fontWeight:700,padding:"5px 10px",borderRadius:"20px",background:wallet.is_blocked ? "#fee2e2" : "#dcfce7",color:wallet.is_blocked ? "#991b1b" : "#166534"}}>
                        {wallet.is_blocked ? "Bloqueada" : "Activa"}
                      </span>
                    </div>
                    <div><strong>Teléfono:</strong> {wallet.customer_phone}</div>
                    <div><strong>Saldo:</strong> {(wallet.balance_cents/100).toFixed(2)} CUP</div>
                    <small className="admin-muted">Registrada: {new Date(wallet.created_at).toLocaleString("es-ES")}</small>
                    <div style={{display:"flex",justifyContent:"flex-end",marginTop:"8px"}}>
                      <button
                        type="button"
                        className={wallet.is_blocked ? "admin-secondary-button" : "admin-danger-button"}
                        disabled={savingWalletId === wallet.id}
                        onClick={() => toggleWalletBlock(wallet)}
                      >
                        {savingWalletId === wallet.id
                          ? "Procesando..."
                          : wallet.is_blocked ? "Desbloquear cuenta" : "Bloquear cuenta"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

       {activeSection === "reports" && (
          <section style={cardStyle}>
            <div className="admin-action-row">
              <div>
                <h2 className="admin-section-heading">Reportes de la tienda</h2>
                <p className="admin-muted">Estadísticas y rendimiento de Mercado San Luis.</p>
              </div>
              <select aria-label="Periodo del reporte" value={statsPeriod}
                onChange={event => setStatsPeriod(event.target.value as "today" | "week" | "month")}
                style={{ ...inputStyle, width: "auto", minWidth: "150px", marginTop: 0 }}>
                <option value="today">Hoy</option><option value="week">Últimos 7 días</option><option value="month">Este mes</option>
              </select>
            </div>

            <div className="admin-analytics-kpis">
              <article className="admin-analytics-kpi sales"><span>Ventas totales</span><strong>{formatMoney(totalSales)}</strong><small>{periodOrders.length} pedidos en {periodLabel.toLowerCase()}</small></article>
              <article className="admin-analytics-kpi customers"><span>Clientes</span><strong>{new Set(periodOrders.map(order => order.customer_phone || order.customer_name)).size}</strong><small>Con pedidos en este período</small></article>
              <article className="admin-analytics-kpi products"><span>Productos</span><strong>{activeProducts.length}</strong><small>Productos activos</small></article>
              <article className="admin-analytics-kpi orders"><span>Pedidos</span><strong>{periodOrders.length}</strong><small>{deliveredOrders.length} entregados</small></article>
            </div>
            <div className="admin-analytics-grid">
              <section className="admin-analytics-panel admin-analytics-sales">
                <div className="admin-analytics-panel-head"><h3>Estadísticas de ventas</h3><span>{periodLabel}</span></div>
                {deliveredOrders.length === 0 ? <p className="admin-muted">Todavía no hay ventas entregadas en este período para dibujar el gráfico.</p> : <>
                  <svg viewBox="0 0 300 135" role="img" aria-label="Gráfico de ventas por día" className="admin-sales-chart">
                    <defs><linearGradient id="adminSalesFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#22c55e" stopOpacity=".34"/><stop offset="100%" stopColor="#22c55e" stopOpacity=".02"/></linearGradient></defs>
                    {[20, 50, 80, 110].map(y => <line key={y} x1="15" x2="285" y1={y} y2={y} stroke="#e5e7eb" strokeDasharray="3 4"/>)}
                    <polygon points={`18,112 ${chartPoints} 282,112`} fill="url(#adminSalesFill)"/>
                    <polyline points={chartPoints} fill="none" stroke="#159447" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                    {chartDays.map((day, index) => <circle key={`${day.label}-${index}`} cx={chartDays.length < 2 ? 150 : 18 + index * (264 / (chartDays.length - 1))} cy={112 - (day.value / chartMax) * 94} r="3.5" fill="#fff" stroke="#159447" strokeWidth="2"/>)}
                  </svg>
                  <div className="admin-chart-labels">{chartDays.filter((_, i) => i === 0 || i === chartDays.length - 1 || i % Math.ceil(chartDays.length / 5) === 0).map((day, i) => <span key={`${day.label}-${i}`}>{day.label}</span>)}</div>
                </>}
              </section>
              <section className="admin-analytics-panel">
                <div className="admin-analytics-panel-head"><h3>Estado de pedidos</h3><span>{periodOrders.length} pedidos</span></div>
                <div className="admin-status-layout">
                  <div className="admin-status-donut" style={{ background: `conic-gradient(${statusGradient})` }}><div><strong>{periodOrders.length}</strong><small>Pedidos</small></div></div>
                  <div className="admin-status-legend">{statusCounts.map(item => <div key={item.label}><i style={{ background: item.color }}/><span>{item.label}<b>{item.count}</b></span></div>)}</div>
                </div>
              </section>
              <section className="admin-analytics-panel">
                <div className="admin-analytics-panel-head"><h3>Pedidos recientes</h3><span>Últimos 5</span></div>
                {recentPeriodOrders.length === 0 ? <p className="admin-muted">Todavía no hay pedidos en este período.</p> : <div className="admin-recent-orders">{recentPeriodOrders.map(order => <div key={order.id}><span><b>#{order.order_number}</b><small>{order.customer_name}</small></span><strong>{formatMoney(order.total_cents)}</strong><em className={order.status === "delivered" ? "done" : ["cancelled", "not_delivered"].includes(order.status) ? "cancelled" : "pending"}>{order.status === "delivered" ? "Entregado" : ["cancelled", "not_delivered"].includes(order.status) ? "Cancelado" : "Pendiente"}</em></div>)}</div>}
              </section>
              <section className="admin-analytics-panel">
                <div className="admin-analytics-panel-head"><h3>Ventas por categoría</h3><span>{formatMoney(totalSales)}</span></div>
                {categorySales.length === 0 ? <p className="admin-muted">Todavía no hay ventas por categoría en este período.</p> : <div className="admin-category-bars">{categorySales.map(item => <div key={item.name}><span>{item.name}</span><div><i style={{ width: `${Math.max(3, totalSales ? item.value / (totalSales / 100) : 0)}%` }}/></div><b>{formatMoney(Math.round(item.value * 100))}</b></div>)}</div>}
              </section>
            </div>

            <p className="admin-muted" style={{ marginTop: 14, fontSize: 11 }}>
              Las estadísticas se calculan con los pedidos registrados. Las ventas corresponden a pedidos entregados; los costes y ganancias son estimados con el coste actual de los productos.
            </p>
          </section>
        )}
        {activeSection === "settings" && (
          <section style={cardStyle}>
            <Settings size={30} color="#15803d" />

            <h2 className="admin-section-heading">
              Configuración de la tienda
            </h2>

            {loadingSettings ? (
              <p className="admin-muted">
                Cargando la configuración de la tienda...
              </p>
            ) : !storeSettings ? (
              <p className="admin-muted">
                No se pudo cargar la configuración. Comprueba tu conexión.
              </p>
            ) : (
              <div style={{
                display: "grid",
                gap: "22px",
                marginTop: "20px"
              }}>

                <div>
                  <h3>Datos generales</h3>

                  <label>Nombre de la tienda</label>
                  <input
                    className="admin-input"
                    value={storeSettings.storeName}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      storeName: e.target.value
                    })}
                    placeholder="Nombre de tu tienda"
                  />

                  <label>Descripción</label>
                  <textarea
                    className="admin-input"
                    value={storeSettings.description}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      description: e.target.value
                    })}
                    placeholder="Descripción de la tienda"
                    rows={3}
                  />

                  <label>Teléfono</label>
                  <input
                    className="admin-input"
                    value={storeSettings.phone}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      phone: e.target.value
                    })}
                    placeholder="Teléfono de contacto"
                  />

                  <label>WhatsApp</label>
                  <input
                    className="admin-input"
                    value={storeSettings.whatsapp}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      whatsapp: e.target.value
                    })}
                    placeholder="Número de WhatsApp"
                  />

                  <label>Dirección</label>
                  <textarea
                    className="admin-input"
                    value={storeSettings.address}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      address: e.target.value
                    })}
                    placeholder="Dirección del negocio"
                    rows={2}
                  />

                  <label>Moneda</label>
                  <select
                    className="admin-input"
                    value={storeSettings.currency}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      currency: e.target.value
                    })}
                  >
                    <option value="USD">Dólar estadounidense (USD)</option>
                    <option value="EUR">Euro (EUR)</option>
                  </select>

                  <label>Zona horaria</label>
                  <select
                    className="admin-input"
                    value={storeSettings.timezone}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      timezone: e.target.value
                    })}
                  >
                    <option value="America/Puerto_Rico">
                      Puerto Rico
                    </option>
                    <option value="America/New_York">
                      Nueva York
                    </option>
                    <option value="America/Havana">
                      Cuba
                    </option>
                  </select>
                </div>

                <div>
                  <h3>Horarios de atención</h3>

                  {([
                    ["monday", "Lunes"],
                    ["tuesday", "Martes"],
                    ["wednesday", "Miércoles"],
                    ["thursday", "Jueves"],
                    ["friday", "Viernes"],
                    ["saturday", "Sábado"],
                    ["sunday", "Domingo"]
                  ] as const).map(([day, label]) => {
                    const hours = storeSettings.openingHours[day];

                    return (
                      <div
                        key={day}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr 1fr",
                          gap: "8px",
                          alignItems: "center",
                          padding: "10px 0",
                          borderBottom: "1px solid #e5e7eb"
                        }}
                      >
                        <strong>{label}</strong>

                        <input
                          type="time"
                          className="admin-input"
                          disabled={hours.closed}
                          value={hours.open}
                          onChange={(e) => setStoreSettings({
                            ...storeSettings,
                            openingHours: {
                              ...storeSettings.openingHours,
                              [day]: {
                                ...hours,
                                open: e.target.value
                              }
                            }
                          })}
                        />

                        <input
                          type="time"
                          className="admin-input"
                          disabled={hours.closed}
                          value={hours.close}
                          onChange={(e) => setStoreSettings({
                            ...storeSettings,
                            openingHours: {
                              ...storeSettings.openingHours,
                              [day]: {
                                ...hours,
                                close: e.target.value
                              }
                            }
                          })}
                        />

                        <label style={{ gridColumn: "1 / -1" }}>
                          <input
                            type="checkbox"
                            checked={hours.closed}
                            onChange={(e) => setStoreSettings({
                              ...storeSettings,
                              openingHours: {
                                ...storeSettings.openingHours,
                                [day]: {
                                  ...hours,
                                  closed: e.target.checked
                                }
                              }
                            })}
                          />
                          {" "}Día cerrado
                        </label>
                      </div>
                    );
                  })}
                </div>

                <div>
                  <h3>Configuración de entregas</h3>

                  <label>Coste de envío</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="admin-input"
                    value={storeSettings.deliveryFee}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      deliveryFee: Number(e.target.value)
                    })}
                  />

                  <label>Mínimo para envío gratis</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="admin-input"
                    value={storeSettings.freeShippingMinimum}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      freeShippingMinimum: Number(e.target.value)
                    })}
                  />

                  <label>Hora límite para entrega el mismo día</label>
                  <input
                    type="time"
                    className="admin-input"
                    value={storeSettings.sameDayCutoff}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      sameDayCutoff: e.target.value
                    })}
                  />

                  <label>
                    <input
                      type="checkbox"
                      checked={storeSettings.sameDayEnabled}
                      onChange={(e) => setStoreSettings({
                        ...storeSettings,
                        sameDayEnabled: e.target.checked
                      })}
                    />
                    {" "}Permitir entregas el mismo día
                  </label>

                  <label>Zonas de reparto</label>
                  <textarea
                    className="admin-input"
                    rows={3}
                    value={storeSettings.deliveryZones}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      deliveryZones: e.target.value
                    })}
                    placeholder="Escribe las zonas de reparto"
                  />
                </div>

               <div>
                  <h3>Preferencias</h3>

                  <label>Medio de contacto preferido</label>
                  <select
                    className="admin-input"
                    value={storeSettings.preferredContact}
                    onChange={(e) => setStoreSettings({
                      ...storeSettings,
                      preferredContact: e.target.value
                    })}
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="phone">Teléfono</option>
                    <option value="both">Ambos</option>
                  </select>

                  <label>
                    <input
                      type="checkbox"
                      checked={storeSettings.orderNotifications}
                      onChange={(e) => setStoreSettings({
                        ...storeSettings,
                        orderNotifications: e.target.checked
                      })}
                    />
                    {" "}Activar avisos de nuevos pedidos
                  </label>

                  <div style={{
                    marginTop: "22px",
                    padding: "18px",
                    border: "1px solid #d1fae5",
                    borderRadius: "10px",
                    background: "#f0fdf4"
                  }}>
                    <h3>Programa de recompensas</h3>

                    <label>
                      <input
                        type="checkbox"
                        checked={storeSettings.rewardsEnabled}
                        onChange={(e) => setStoreSettings({
                          ...storeSettings,
                          rewardsEnabled: e.target.checked
                        })}
                      />
                      {" "}Activar programa de recompensas
                    </label>

                    <div style={{ marginTop: "14px" }}>
                      <label>Por cada cuánto dinero gastado (CUP)</label>
                      <input
                        className="admin-input"
                        type="number"
                        min="1"
                        value={storeSettings.rewardSpendAmount}
                        disabled={!storeSettings.rewardsEnabled}
                        onChange={(e) => setStoreSettings({
                          ...storeSettings,
                          rewardSpendAmount: Number(e.target.value)
                        })}
                      />
                    </div>

                    <div style={{ marginTop: "14px" }}>
                      <label>Crédito que recibe el cliente (CUP)</label>
                      <input
                        className="admin-input"
                        type="number"
                        min="0"
                        value={storeSettings.rewardCreditAmount}
                        disabled={!storeSettings.rewardsEnabled}
                        onChange={(e) => setStoreSettings({
                          ...storeSettings,
                          rewardCreditAmount: Number(e.target.value)
                        })}
                      />
                    </div>

                    <p className="admin-muted">
                      Ejemplo: por cada{" "}
                      {storeSettings.rewardSpendAmount} CUP gastados,
                      el cliente recibe{" "}
                      {storeSettings.rewardCreditAmount} CUP de crédito.
                    </p>
                  </div>

                  <p className="admin-muted">
                    Los pedidos se cobrarán en efectivo al recibirlos.
                    No se realizan pagos por Internet.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={saveSettings}
                  disabled={savingSettings}
                  style={{
                    background: "#15803d",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    padding: "13px 20px",
                    fontWeight: 600,
                    cursor: savingSettings ? "wait" : "pointer"
                  }}
                >
                  {savingSettings
                    ? "Guardando..."
                    : "Guardar configuración"}
                </button>
              </div>
            )}
          </section>
        )}

        <footer style={{
          textAlign: "center",
          color: "#9ca3af",
          fontSize: "12px",
          padding: "25px 0 5px"
        }}>
          Panel de administración · Gestión de tu tienda
        </footer>
      </div>
    </main>
  );
}
