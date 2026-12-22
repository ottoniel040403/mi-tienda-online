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

  // ABRIR FORMULARIO DE CATEGORÍA NUEVA

  function startNewCategory() {
    setEditingCategoryId(null);
    setCategoryForm(emptyCategoryForm);
    setShowCategoryForm(true);
    setNotice("");
    setError("");
  }

  // ABRIR FORMULARIO PARA EDITAR CATEGORÍA

  function startEditingCategory(category: Category) {
    setEditingCategoryId(category.id);
    setCategoryForm({
      name: category.name
    });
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

  // GUARDAR CATEGORÍA NUEVA O EDITADA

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

  // ACTIVAR O DESACTIVAR CATEGORÍA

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

  const activeProducts = products.filter((product) => product.active);
  const inactiveProducts = products.filter((product) => !product.active);

  const lowStockProducts = activeProducts.filter(
    (product) => product.stock <= product.minimumStock
  );

  const activeCategories = categories.filter(
    (category) => category.active === 1
  );

  const inactiveCategories = categories.filter(
    (category) => category.active !== 1
  );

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
          { label: "Categorías activas", value: activeCategories.length }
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
          gap: "12px"
        }}>
          <div>
            <h2 style={{ margin: "0 0 5px" }}>
              Gestión de categorías
            </h2>
            <p style={{ color: "#6b7280", margin: 0 }}>
              Crea, modifica y administra las categorías de tu tienda.
            </p>
          </div>

          <button
            type="button"
            onClick={startNewCategory}
            style={primaryButton}
          >
            + Nueva categoría
          </button>
        </div>

        {showCategoryForm && (
          <form
            onSubmit={saveCategory}
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "10px",
              padding: "18px",
              marginTop: "20px"
            }}
          >
            <h3 style={{ marginTop: 0, color: "#166534" }}>
              {editingCategoryId === null
                ? "Crear categoría"
                : "Editar categoría"}
            </h3>

            <label style={labelStyle}>
              Nombre de la categoría *
              <input
                value={categoryForm.name}
                onChange={(event) =>
                  setCategoryForm({ name: event.target.value })
                }
                maxLength={100}
                required
                style={inputStyle}
                placeholder="Ej. Productos para mascotas"
              />
            </label>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px"
            }}>
              <button
                type="submit"
                disabled={savingCategory}
                style={{
                  ...primaryButton,
                  opacity: savingCategory ? 0.7 : 1
                }}
              >
                {savingCategory
                  ? "Guardando..."
                  : editingCategoryId === null
                    ? "Crear categoría"
                    : "Guardar cambios"}
              </button>

              <button
                type="button"
                onClick={cancelCategoryForm}
                style={{
                  ...primaryButton,
                  background: "#64748b"
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "12px",
          marginTop: "20px"
        }}>
          {categories.length === 0 ? (
            <p style={{ color: "#6b7280" }}>
              No hay categorías registradas.
            </p>
          ) : (
            categories.map((category) => {
              const isActive = category.active === 1;

              return (
                <article
                  key={category.id}
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: "10px",
                    padding: "15px",
                    opacity: isActive ? 1 : 0.7
                  }}
                >
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "8px"
                  }}>
                    <h3 style={{
                      margin: 0,
                      fontSize: "16px"
                    }}>
                      {category.name}
                    </h3>

                    <span style={{
                      fontSize: "11px",
                      padding: "5px 8px",
                      borderRadius: "20px",
                      background: isActive ? "#dcfce7" : "#fee2e2",
                      color: isActive ? "#166534" : "#991b1b"
                    }}>
                      {isActive ? "Activa" : "Inactiva"}
                    </span>
                  </div>

                  <p style={{
                    fontSize: "13px",
                    color: "#6b7280",
                    margin: "10px 0"
                  }}>
                    Productos asociados: {category.product_count ?? 0}
                  </p>

                  <p style={{
                    fontSize: "12px",
                    color: "#9ca3af",
                    margin: "0 0 12px"
                  }}>
                    Identificador: {category.slug}
                  </p>

                  <div style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px"
                  }}>
                    <button
                      type="button"
                      onClick={() => startEditingCategory(category)}
                      style={{
                        ...primaryButton,
                        flex: 1
                      }}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCategory(category)}
                      style={{
                        ...primaryButton,
                        flex: 1,
                        background: isActive ? "#dc2626" : "#2563eb"
                      }}
                    >
                      {isActive ? "Desactivar" : "Activar"}
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <p style={{
          color: "#6b7280",
          fontSize: "13px",
          marginBottom: 0
        }}>
          Categorías activas: {activeCategories.length} ·
          Categorías inactivas: {inactiveCategories.length}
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
          gap: "12px"
        }}>
          <div>
            <h2 style={{ margin: "0 0 5px" }}>
              Gestión de productos
            </h2>
            <p style={{ color: "#6b7280", margin: 0 }}>
              Administra el catálogo de tu tienda.
            </p>
          </div>

          <div style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px"
          }}>
            <button
              type="button"
              onClick={loadProducts}
              disabled={loadingProducts}
              style={{
                ...primaryButton,
                background: "#475569"
              }}
            >
              {loadingProducts ? "Actualizando..." : "Actualizar"}
            </button>

            <button
              type="button"
              onClick={startNewProduct}
              style={primaryButton}
            >
              + Nuevo producto
            </button>
          </div>
        </div>
      </section>

      {showForm && (
        <section style={{
          background: "#ffffff",
          border: "1px solid #bbf7d0",
          borderRadius: "12px",
          padding: "22px",
          marginBottom: "24px"
        }}>
          <h2 style={{ marginTop: 0, color: "#166534" }}>
            {editingId === null ? "Crear producto" : "Editar producto"}
          </h2>

          <form onSubmit={saveProduct}>
            <label style={labelStyle}>
              Nombre del producto *
              <input
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
                maxLength={150}
                required
                style={inputStyle}
                placeholder="Ej. Arroz"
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
                style={inputStyle}
                placeholder="Descripción del producto"
              />
            </label>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "14px"
            }}>
              <label style={labelStyle}>
                Precio de venta *
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => updateForm("price", event.target.value)}
                  required
                  style={inputStyle}
                  placeholder="0.00"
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
                  style={inputStyle}
                  placeholder="0.00"
                />
              </label>

              <label style={labelStyle}>
                Existencias *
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
              Dirección de la imagen
              <input
                type="url"
                value={form.imageUrl}
                onChange={(event) =>
                  updateForm("imageUrl", event.target.value)
                }
                style={inputStyle}
                placeholder="https://..."
              />
            </label>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "22px",
              margin: "18px 0"
            }}>
              <label>
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(event) =>
                    updateForm("featured", event.target.checked)
                  }
                />{" "}
                Producto destacado
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) =>
                    updateForm("active", event.target.checked)
                  }
                />{" "}
                Producto activo
              </label>
            </div>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px"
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
                  background: "#64748b"
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      )}

      <section>
        <h2>Productos registrados</h2>

        {loadingProducts ? (
          <p>Consultando productos...</p>
        ) : products.length === 0 ? (
          <p style={{ color: "#6b7280" }}>
            No hay productos registrados.
          </p>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "16px"
          }}>
            {products.map((product) => (
              <article key={product.id} style={{
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
                overflow: "hidden",
                opacity: product.active ? 1 : 0.65
              }}>
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    style={{
                      width: "100%",
                      height: "170px",
                      objectFit: "cover",
                      background: "#f3f4f6"
                    }}
                  />
                ) : (
                  <div style={{
                    height: "110px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#f0fdf4",
                    color: "#166534",
                    fontSize: "40px"
                  }}>
                    🛒
                  </div>
                )}

                <div style={{ padding: "16px" }}>
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "8px",
                    alignItems: "flex-start"
                  }}>
                    <h3 style={{ margin: "0 0 8px" }}>
                      {product.name}
                    </h3>

                    <span style={{
                      fontSize: "11px",
                      padding: "4px 7px",
                      borderRadius: "20px",
                      background: product.active ? "#dcfce7" : "#fee2e2",
                      color: product.active ? "#166534" : "#991b1b",
                      whiteSpace: "nowrap"
                    }}>
                      {product.active ? "Activo" : "Inactivo"}
                    </span>
                  </div>

                  <p style={{
                    color: "#6b7280",
                    fontSize: "13px",
                    margin: "0 0 10px"
                  }}>
                    {product.category}
                  </p>

                  <p style={{
                    fontSize: "21px",
                    fontWeight: 700,
                    color: "#166534",
                    margin: "0 0 10px"
                  }}>
                    ${product.price.toFixed(2)}
                  </p>

                  <p style={{ fontSize: "13px", margin: "5px 0" }}>
                    Existencias: <strong>{product.stock}</strong>
                  </p>

                  <p style={{ fontSize: "13px", margin: "5px 0" }}>
                    Coste: ${product.cost.toFixed(2)}
                  </p>

                  {product.stock <= product.minimumStock && product.active && (
                    <p style={{
                      color: "#b45309",
                      fontSize: "13px",
                      fontWeight: 600
                    }}>
                      Atención: stock bajo
                    </p>
                  )}

                  {product.featured && (
                    <p style={{
                      color: "#166534",
                      fontSize: "13px"
                    }}>
                      ★ Producto destacado
                    </p>
                  )}

                  <div style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    marginTop: "15px"
                  }}>
                    <button
                      type="button"
                      onClick={() => startEditing(product)}
                      style={{
                        ...primaryButton,
                        flex: 1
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
                          flex: 1
                        }}
                      >
                        Desactivar
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
