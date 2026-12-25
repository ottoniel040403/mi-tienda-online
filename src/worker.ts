export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_EMAIL: string;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD: string;
  ADMIN_SESSION_SECRET: string;
}

type MovementType =
  | "entry" | "exit" | "sale" | "return"
  | "damaged" | "expired" | "adjustment";

type OrderStatus =
  | "new" | "pending" | "preparing" | "ready"
  | "assigned" | "on_the_way" | "delivered"
  | "not_delivered" | "cancelled";

interface AdminSession {
  email: string;
  username?: string;
  role?: "owner" | "orders" | "readonly";
  exp: number;
}

interface ProductRow {
  id: number;
  name: string;
  description: string | null;
  price_cents: number;
  cost_cents: number | null;
  category_id: number | null;
  stock: number;
  minimum_stock: number;
  image_url: string | null;
  featured: number;
  active: number;
  category?: string | null;
}

interface ProductInput {
  name: string;
  description: string | null;
  priceCents: number;
  costCents: number;
  categoryId: number | null;
  stock: number;
  minimumStock: number;
  imageUrl: string | null;
  featured: boolean;
  active: boolean;
}

interface CategoryInput {
  name: string;
  slug: string;
  active: boolean;
}

interface OrderItemInput {
  productId: number;
  quantity: number;
}

interface OrderRequest {
  customerName: string;
  phone: string;
  address: string;
  locality: string;
  references: string;
  deliveryNotes: string;
  preferredContact: string;
  deliveryDate: string | null;
  shippingCents: number;
  paymentMethod: "cash_on_delivery" | "rewards_wallet";
  walletPin: string | null;
  items: OrderItemInput[];
}

interface MovementInput {
  productId: number;
  movementType: MovementType;
  quantity: number;
  note: string | null;
  adjustmentDirection: "increase" | "decrease" | null;
  supplierId: number | null;
  lotNumber: string | null;
  expirationDate: string | null;
  unitCostCents: number;
}

const ORDER_STATUSES: OrderStatus[] = [
  "new", "pending", "preparing", "ready",
  "assigned", "on_the_way", "delivered",
  "not_delivered", "cancelled"
];

const MOVEMENT_TYPES: MovementType[] = [
  "entry", "exit", "sale", "return",
  "damaged", "expired", "adjustment"
];

function json(
  data: unknown,
  status = 200,
  headers: HeadersInit = {}
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

function jsonError(message: string, status = 400): Response {
  return json({ success: false, error: message, message }, status);
}

function validText(
  value: unknown,
  min = 1,
  max = 500
): value is string {
  return typeof value === "string" &&
    value.trim().length >= min &&
    value.trim().length <= max;
}

function validInteger(
  value: unknown,
  min = 0,
  max = 1000000
): value is number {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max;
}

function moneyToCents(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 10000000
  ) return null;

  return Math.round(value * 100);
}

function createSlug(value: string): string {
  return value.normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function validDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

async function readJson(
  request: Request
): Promise<Record<string, unknown> | null> {
  try {
    const value: unknown = await request.json();
    if (
      typeof value !== "object" ||
      value === null ||
      Array.isArray(value)
    ) return null;

    return value as Record<string, unknown>;
  } catch {
    return null;
  }
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    Math.ceil(normalized.length / 4) * 4,
    "="
  );

  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

async function signSession(
  payload: string,
  secret: string
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );

  return base64UrlEncode(new Uint8Array(signature));
}

async function createSession(
  email: string,
  secret: string,
  username = email,
  role: "owner" | "orders" | "readonly" = "owner"
): Promise<string> {
  const session: AdminSession = {
    email, username, role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000
  };

  const payload = base64UrlEncode(
    new TextEncoder().encode(JSON.stringify(session))
  );

  return `${payload}.${await signSession(payload, secret)}`;
}

async function verifySession(
  token: string,
  secret: string
): Promise<AdminSession | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [payload, signature] = parts;
    const expected = await signSession(payload, secret);

    if (signature !== expected) return null;

    const decoded = new TextDecoder().decode(
      base64UrlDecode(payload)
    );

    const session = JSON.parse(decoded) as AdminSession;

    if (
      !validText(session.email, 3, 254) ||
      typeof session.exp !== "number" ||
      session.exp <= Date.now()
    ) return null;

    return session;
  } catch {
    return null;
  }
}

function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;

  for (const cookie of header.split(";")) {
    const index = cookie.indexOf("=");
    if (index < 0) continue;

    if (cookie.slice(0, index).trim() === name) {
      return decodeURIComponent(cookie.slice(index + 1).trim());
    }
  }

  return null;
}

async function getAdminSession(
  request: Request,
  env: Env
): Promise<AdminSession | null> {
  if (
    !env.ADMIN_SESSION_SECRET ||
    env.ADMIN_SESSION_SECRET.length < 32
  ) return null;

  const token = getCookie(request, "admin_session");
  if (!token) return null;

  return verifySession(token, env.ADMIN_SESSION_SECRET);
}

function sessionCookie(token: string): string {
  return [
    `admin_session=${encodeURIComponent(token)}`,
    "HttpOnly", "Secure", "SameSite=Strict",
    "Path=/", "Max-Age=604800"
  ].join("; ");
}

function expiredSessionCookie(): string {
  return [
    "admin_session=", "HttpOnly", "Secure",
    "SameSite=Strict", "Path=/", "Max-Age=0"
  ].join("; ");
}

async function ensureAdminUsers(env: Env): Promise<void> {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('owner','orders','readonly')),
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`).run();

  // Migración segura: las cuentas creadas con el algoritmo anterior (210000)
  // no pueden validarse en Workers. Marcamos su versión y las rehasheamos una
  // sola vez usando ADMIN_PASSWORD y el límite compatible de 100000.
  const columns = await env.DB.prepare("PRAGMA table_info(admin_users)").all<{name:string}>();
  const hasIterations = (columns.results || []).some((column) => column.name === "password_iterations");
  if (!hasIterations) {
    await env.DB.prepare(
      "ALTER TABLE admin_users ADD COLUMN password_iterations INTEGER NOT NULL DEFAULT 210000"
    ).run();
  }

  const username = (env.ADMIN_USERNAME || "Ottoniel04").trim();
  const existing = await env.DB.prepare(
    "SELECT id, role, password_iterations FROM admin_users WHERE username = ? COLLATE NOCASE"
  ).bind(username).first<{id:number;role:string;password_iterations:number}>();

  if (!existing && env.ADMIN_PASSWORD) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await hashAdminPassword(env.ADMIN_PASSWORD, salt);
    await env.DB.prepare(
      "INSERT INTO admin_users(username,password_salt,password_hash,role,active,password_iterations) VALUES(?,?,?,'owner',1,100000)"
    ).bind(username, base64UrlEncode(salt), hash).run();
  } else if (existing && existing.role === "owner" &&
             Number(existing.password_iterations || 210000) > 100000 &&
             env.ADMIN_PASSWORD) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await hashAdminPassword(env.ADMIN_PASSWORD, salt);
    await env.DB.prepare(
      "UPDATE admin_users SET password_salt=?, password_hash=?, password_iterations=100000 WHERE id=?"
    ).bind(base64UrlEncode(salt), hash, existing.id).run();
  }
}

async function hashAdminPassword(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  // Cloudflare/TypeScript requiere que salt sea un ArrayBuffer real,
  // no un Uint8Array cuyo buffer pueda ser SharedArrayBuffer.
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2",salt:saltBuffer,iterations:100000,hash:"SHA-256"}, key, 256);
  return base64UrlEncode(new Uint8Array(bits));
}

async function adminLogin(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request);
  const username = typeof body?.username === "string" ? body.username.trim() : (typeof body?.email === "string" ? body.email.trim() : "");
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username || !password) return jsonError("Introduce el usuario y la contraseña.");
  if (!env.ADMIN_SESSION_SECRET || env.ADMIN_SESSION_SECRET.length < 32) return jsonError("Falta configurar ADMIN_SESSION_SECRET (mínimo 32 caracteres).",500);
  try {
    await ensureAdminUsers(env);
    const user = await env.DB.prepare("SELECT id,username,password_salt,password_hash,role,active FROM admin_users WHERE username = ? COLLATE NOCASE")
      .bind(username).first<{id:number;username:string;password_salt:string;password_hash:string;role:"owner"|"orders"|"readonly";active:number}>();
    if (!user || !user.active) return jsonError("Usuario o contraseña incorrectos.",401);
    const actual = await hashAdminPassword(password, base64UrlDecode(user.password_salt));
    if (actual !== user.password_hash) return jsonError("Usuario o contraseña incorrectos.",401);
    const token = await createSession(user.username, env.ADMIN_SESSION_SECRET, user.username, user.role);
    return json({success:true,message:"Sesión iniciada correctamente."},200,{"Set-Cookie":sessionCookie(token)});
  } catch (error) {
    console.error("Error de acceso administrador:",error);
    return jsonError("No se pudo validar el usuario.",500);
  }
}

async function adminUsers(request: Request, env: Env): Promise<Response> {
  try {
    await ensureAdminUsers(env);
    if (request.method === "GET") {
      const result = await env.DB.prepare("SELECT id,username,role,active,created_at FROM admin_users ORDER BY id").all();
      return json({success:true,users:result.results ?? []});
    }
    if (request.method === "POST") {
      const body = await readJson(request);
      if (!body || !validText(body.username,3,40) || !validText(body.password,10,200) || !["orders","readonly"].includes(String(body.role))) return jsonError("Usuario, contraseña (mínimo 10 caracteres) o permiso no válido.");
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const hash = await hashAdminPassword(body.password as string,salt);
      await env.DB.prepare("INSERT INTO admin_users(username,password_salt,password_hash,role,active,password_iterations) VALUES(?,?,?,?,1,100000)")
        .bind((body.username as string).trim(),base64UrlEncode(salt),hash,body.role).run();
      return json({success:true,message:"Usuario creado."});
    }
    const match = new URL(request.url).pathname.match(/^\/api\/admin\/users\/(\d+)$/);
    if (request.method === "PATCH" && match) {
      const body = await readJson(request);
      if (typeof body?.active !== "boolean") return jsonError("Estado de usuario no válido.");
      const target = await env.DB.prepare("SELECT role FROM admin_users WHERE id=?").bind(Number(match[1])).first<{role:string}>();
      if (!target || target.role === "owner") return jsonError("No se puede modificar el administrador principal.",403);
      await env.DB.prepare("UPDATE admin_users SET active=? WHERE id=?").bind(body.active ? 1 : 0,Number(match[1])).run();
      return json({success:true,message:body.active?"Usuario activado.":"Usuario desactivado."});
    }
    return jsonError("Método no permitido.",405);
  } catch (error) {
    const message = String(error);
    return jsonError(message.includes("UNIQUE") ? "Ese usuario ya existe." : "No se pudo gestionar los usuarios.",500);
  }
}

function adminLogout(): Response {
  return json(
    { success: true, message: "Sesión cerrada correctamente." },
    200,
    { "Set-Cookie": expiredSessionCookie() }
  );
}

async function readProductInput(
  request: Request
): Promise<ProductInput | null> {
  const body = await readJson(request);
  if (!body || !validText(body.name, 2, 180)) return null;

  const priceCents = moneyToCents(body.price);
  if (priceCents === null || priceCents <= 0) return null;

  const costCents = body.cost == null || body.cost === ""
    ? 0
    : moneyToCents(body.cost);

  if (costCents === null) return null;

  let categoryId: number | null = null;

  if (body.categoryId != null && body.categoryId !== "") {
    if (!validInteger(body.categoryId, 1)) return null;
    categoryId = body.categoryId;
  }

  const stock = body.stock === undefined ? 0 : body.stock;
  const minimumStock = body.minimumStock === undefined
    ? 0
    : body.minimumStock;

  if (
    !validInteger(stock, 0, 1000000) ||
    !validInteger(minimumStock, 0, 1000000)
  ) return null;

  return {
    name: body.name.trim(),
    description: typeof body.description === "string"
      ? body.description.trim().slice(0, 2000)
      : null,
    priceCents,
    costCents,
    categoryId,
    stock,
    minimumStock,
    imageUrl: typeof body.imageUrl === "string"
      ? body.imageUrl.trim().slice(0, 2000) || null
      : null,
    featured: body.featured === true,
    active: body.active !== false
  };
}

async function readCategoryInput(
  request: Request
): Promise<CategoryInput | null> {
  const body = await readJson(request);
  if (!body || !validText(body.name, 2, 100)) return null;

  const name = body.name.trim();
  const slug = createSlug(
    typeof body.slug === "string" && body.slug.trim()
      ? body.slug
      : name
  );

  if (!slug || slug.length > 120) return null;

  return {
    name,
    slug,
    active: body.active !== false
  };
}

function formatProduct(product: ProductRow) {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price_cents / 100,
    price_cents: product.price_cents,
    cost: (product.cost_cents ?? 0) / 100,
    category: product.category ?? null,
    categoryId: product.category_id,
    category_id: product.category_id,
    stock: product.stock,
    minimumStock: product.minimum_stock,
    minimum_stock: product.minimum_stock,
    imageUrl: product.image_url,
    image_url: product.image_url,
    featured: Boolean(product.featured),
    active: Boolean(product.active)
  };
}

async function categoryExists(
  env: Env,
  categoryId: number
): Promise<boolean> {
  const row = await env.DB.prepare(
    "SELECT id FROM categories WHERE id = ? AND active = 1"
  ).bind(categoryId).first();

  return Boolean(row);
}

async function listProducts(
  env: Env,
  includeInactive = false
): Promise<ProductRow[]> {
  const result = await env.DB.prepare(`
    SELECT
      p.id, p.name, p.description, p.price_cents,
      p.cost_cents, p.category_id, c.name AS category,
      p.stock, p.minimum_stock, p.image_url,
      p.featured, p.active
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    ${includeInactive ? "" : "WHERE p.active = 1"}
    ORDER BY p.featured DESC, p.name COLLATE NOCASE ASC
  `).all<ProductRow>();

  return result.results ?? [];
}

async function getProduct(
  env: Env,
  id: number
): Promise<ProductRow | null> {
  return env.DB.prepare(`
    SELECT
      p.id, p.name, p.description, p.price_cents,
      p.cost_cents, p.category_id, c.name AS category,
      p.stock, p.minimum_stock, p.image_url,
      p.featured, p.active
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.id = ?
    LIMIT 1
  `).bind(id).first<ProductRow>();
}

async function createProduct(
  request: Request,
  env: Env
): Promise<Response> {
  const input = await readProductInput(request);
  if (!input) return jsonError("Los datos del producto no son válidos.");

  if (
    input.categoryId !== null &&
    !(await categoryExists(env, input.categoryId))
  ) return jsonError("La categoría seleccionada no existe.", 400);

  try {
    const result = await env.DB.prepare(`
      INSERT INTO products (
        name, description, price_cents, cost_cents,
        category_id, stock, minimum_stock, image_url,
        featured, active, created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `).bind(
      input.name,
      input.description,
      input.priceCents,
      input.costCents,
      input.categoryId,
      input.minimumStock,
      input.imageUrl,
      input.featured ? 1 : 0,
      input.active ? 1 : 0
    ).run();

    if (!result.success) {
      return jsonError("No se pudo crear el producto.", 500);
    }

    return json({
      success: true,
      message: "Producto creado correctamente.",
      product: formatProduct(
        (await getProduct(env, Number(result.meta.last_row_id)))!
      )
    });
  } catch (error) {
    console.error("Error creando producto:", error);
    return jsonError("Error al crear el producto.", 500);
  }
}

async function updateProduct(
  request: Request,
  env: Env,
  id: number
): Promise<Response> {
  const input = await readProductInput(request);
  if (!input) return jsonError("Los datos del producto no son válidos.");

  if (
    input.categoryId !== null &&
    !(await categoryExists(env, input.categoryId))
  ) return jsonError("La categoría seleccionada no existe.");

  try {
    const result = await env.DB.prepare(`
      UPDATE products SET
        name = ?, description = ?, price_cents = ?,
        cost_cents = ?, category_id = ?,
        minimum_stock = ?, image_url = ?, featured = ?,
        active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
      input.name,
      input.description,
      input.priceCents,
      input.costCents,
      input.categoryId,
      input.minimumStock,
      input.imageUrl,
      input.featured ? 1 : 0,
      input.active ? 1 : 0,
      id
    ).run();

    if ((result.meta?.changes ?? 0) === 0) {
      return jsonError("No se encontró el producto.", 404);
    }

    const product = await getProduct(env, id);

    return json({
      success: true,
      message: "Producto actualizado.",
      product: product ? formatProduct(product) : null
    });
  } catch (error) {
    console.error("Error actualizando producto:", error);
    return jsonError("No se pudo actualizar el producto.", 500);
  }
}

async function deleteProduct(
  env: Env,
  id: number
): Promise<Response> {
  try {
    const result = await env.DB.prepare(`
      UPDATE products
      SET active = 0, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(id).run();

    if ((result.meta?.changes ?? 0) === 0) {
      return jsonError("No se encontró el producto.", 404);
    }

    return json({ success: true, message: "Producto desactivado." });
  } catch (error) {
    console.error("Error desactivando producto:", error);
    return jsonError("No se pudo desactivar el producto.", 500);
  }
}

async function listCategories(
  env: Env,
  includeInactive = false
): Promise<Response> {
  try {
    const result = await env.DB.prepare(`
      SELECT id, name, slug, active, created_at
      FROM categories
      ${includeInactive ? "" : "WHERE active = 1"}
      ORDER BY name COLLATE NOCASE ASC
    `).all();

    return json({
      success: true,
      categories: result.results ?? []
    });
  } catch (error) {
    console.error("Error consultando categorías:", error);
    return jsonError("No se pudieron cargar las categorías.", 500);
  }
}

async function categorySlugExists(
  env: Env,
  slug: string,
  excludeId?: number
): Promise<boolean> {
  const query = excludeId === undefined
    ? "SELECT id FROM categories WHERE slug = ? LIMIT 1"
    : "SELECT id FROM categories WHERE slug = ? AND id != ? LIMIT 1";

  const statement = env.DB.prepare(query);

  const result = excludeId === undefined
    ? await statement.bind(slug).first()
    : await statement.bind(slug, excludeId).first();

  return Boolean(result);
}

async function createCategory(
  request: Request,
  env: Env
): Promise<Response> {
  const input = await readCategoryInput(request);
  if (!input) return jsonError("Los datos de la categoría no son válidos.");

  if (await categorySlugExists(env, input.slug)) {
    return jsonError("Ya existe una categoría con ese nombre o identificador.");
  }

  try {
    const result = await env.DB.prepare(`
      INSERT INTO categories (name, slug, active)
      VALUES (?, ?, ?)
    `).bind(
      input.name,
      input.slug,
      input.active ? 1 : 0
    ).run();

    if (!result.success) {
      return jsonError("No se pudo crear la categoría.", 500);
    }

    return json({
      success: true,
      message: "Categoría creada correctamente.",
      id: result.meta.last_row_id
    });
  } catch (error) {
    console.error("Error creando categoría:", error);
    return jsonError("Error al crear la categoría.", 500);
  }
}

async function updateCategory(
  request: Request,
  env: Env,
  id: number
): Promise<Response> {
  const input = await readCategoryInput(request);
  if (!input) return jsonError("Los datos de la categoría no son válidos.");

  if (await categorySlugExists(env, input.slug, id)) {
    return jsonError("Ya existe otra categoría con ese nombre.");
  }

  try {
    const result = await env.DB.prepare(`
      UPDATE categories
      SET name = ?, slug = ?, active = ?
      WHERE id = ?
    `).bind(
      input.name,
      input.slug,
      input.active ? 1 : 0,
      id
    ).run();

    if ((result.meta?.changes ?? 0) === 0) {
      return jsonError("No se encontró la categoría.", 404);
    }

    return json({ success: true, message: "Categoría actualizada." });
  } catch (error) {
    console.error("Error actualizando categoría:", error);
    return jsonError("No se pudo actualizar la categoría.", 500);
  }
}

async function deleteCategory(
  env: Env,
  id: number
): Promise<Response> {
  try {
    const used = await env.DB.prepare(
      "SELECT id FROM products WHERE category_id = ? LIMIT 1"
    ).bind(id).first();

    if (used) {
      return jsonError(
        "Esta categoría tiene productos asociados. Desactívala en lugar de eliminarla.",
        409
      );
    }

    const result = await env.DB.prepare(
      "DELETE FROM categories WHERE id = ?"
    ).bind(id).run();

    if ((result.meta?.changes ?? 0) === 0) {
      return jsonError("No se encontró la categoría.", 404);
    }

    return json({ success: true, message: "Categoría eliminada." });
  } catch (error) {
    console.error("Error eliminando categoría:", error);
    return jsonError("No se pudo eliminar la categoría.", 500);
  }
}

async function activateCategory(
  request: Request,
  env: Env,
  id: number
): Promise<Response> {
  const body = await readJson(request);
  if (!body || typeof body.active !== "boolean") {
    return jsonError("Indica si la categoría debe estar activa.");
  }

  const result = await env.DB.prepare(
    "UPDATE categories SET active = ? WHERE id = ?"
  ).bind(body.active ? 1 : 0, id).run();

  if ((result.meta?.changes ?? 0) === 0) {
    return jsonError("No se encontró la categoría.", 404);
  }

  return json({ success: true, message: "Estado de categoría actualizado." });
}
async function readOrderRequest(
  request: Request
): Promise<OrderRequest | null> {
  const body = await readJson(request);
  if (!body) return null;

  if (
    !validText(body.customerName, 2, 150) ||
    !validText(body.phone, 5, 40) ||
    !validText(body.address, 5, 500)
  ) return null;

  const items: OrderItemInput[] = [];

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return null;
  }

  for (const item of body.items) {
    if (
      typeof item !== "object" ||
      item === null ||
      !validInteger(item.productId, 1) ||
      !validInteger(item.quantity, 1, 10000)
    ) return null;

    const existing = items.find(
      entry => entry.productId === item.productId
    );

    if (existing) {
      existing.quantity += item.quantity;
      if (existing.quantity > 10000) return null;
    } else {
      items.push({
        productId: item.productId,
        quantity: item.quantity
      });
    }
  }

  const deliveryDate =
    typeof body.deliveryDate === "string" &&
    validDateString(body.deliveryDate)
      ? body.deliveryDate
      : null;

  if (
    body.deliveryDate != null &&
    body.deliveryDate !== "" &&
    deliveryDate === null
  ) return null;

  const shippingCents = body.shippingCents === undefined
    ? 0
    : body.shippingCents;

  if (!validInteger(shippingCents, 0, 100000000)) {
    return null;
  }

  const paymentMethod = body.paymentMethod === undefined
    ? "cash_on_delivery"
    : body.paymentMethod;
  if (paymentMethod !== "cash_on_delivery" && paymentMethod !== "rewards_wallet") {
    return null;
  }
  const walletPinValue: unknown = body.walletPin;
  if (paymentMethod === "rewards_wallet" && !validCustomerPin(walletPinValue)) {
    return null;
  }
  const walletPin: string | null = paymentMethod === "rewards_wallet"
    ? walletPinValue as string
    : null;

  return {
    customerName: body.customerName.trim(),
    phone: body.phone.trim(),
    address: body.address.trim(),
    locality: typeof body.locality === "string"
      ? body.locality.trim().slice(0, 150)
      : "",
    references: typeof body.references === "string"
      ? body.references.trim().slice(0, 500)
      : "",
    deliveryNotes: typeof body.deliveryNotes === "string"
      ? body.deliveryNotes.trim().slice(0, 1000)
      : typeof body.instructions === "string"
        ? body.instructions.trim().slice(0, 1000)
        : "",
    preferredContact: typeof body.preferredContact === "string"
      ? body.preferredContact.trim().slice(0, 50)
      : typeof body.contactPreference === "string"
        ? body.contactPreference.trim().slice(0, 50)
        : "",
    deliveryDate,
    shippingCents,
    paymentMethod,
    walletPin,
    items
  };
}

async function createOrder(
  request: Request,
  env: Env
): Promise<Response> {
  const order = await readOrderRequest(request);
  if (!order) return jsonError("Los datos del pedido no son válidos.");

  try {
    const products: ProductRow[] = [];
    for (const item of order.items) {
      const product = await getProduct(env, item.productId);
      if (!product || !product.active) {
        return jsonError("Uno de los productos ya no está disponible.", 409);
      }
      if (product.stock < item.quantity) {
        return jsonError(`No hay existencias suficientes de ${product.name}.`, 409);
      }
      products.push(product);
    }


    const subtotalCents = order.items.reduce((sum, item) => {
      const product = products.find(p => p.id === item.productId)!;
      return sum + product.price_cents * item.quantity;
    }, 0);
    const totalCents = subtotalCents + order.shippingCents;

    let payingWalletId: number | null = null;
    if (order.paymentMethod === "rewards_wallet") {
      await ensureWalletTables(env);
      const phone = normalizeCustomerPhone(order.phone);
      const wallet = await env.DB.prepare(`
        SELECT id, balance_cents, pin_salt, pin_hash,
          pin_failed_attempts, pin_locked_until, is_blocked
        FROM customer_wallets WHERE customer_phone = ?
      `).bind(phone).first<{
        id: number; balance_cents: number; pin_salt: string | null;
        pin_hash: string | null; pin_failed_attempts: number;
        pin_locked_until: number; is_blocked: number;
      }>();
      if (!wallet || !wallet.pin_salt || !wallet.pin_hash) {
        return jsonError("No existe una billetera aprobada para este teléfono. Solicita su creación al administrador.", 404);
      }
      if (wallet.is_blocked) return jsonError("Tu billetera está bloqueada. Contacta con la tienda.", 403);
      const now = Date.now();
      if (wallet.pin_locked_until > now) {
        const seconds = Math.ceil((wallet.pin_locked_until - now) / 1000);
        return jsonError(`Demasiados intentos. Intenta nuevamente en ${seconds} segundos.`, 429);
      }
      const candidate = await hashCustomerPin(order.walletPin!, base64UrlDecode(wallet.pin_salt));
      if (candidate !== wallet.pin_hash) {
        const attempts = wallet.pin_failed_attempts + 1;
        const lockedUntil = attempts >= 5 ? now + 15 * 60 * 1000 : 0;
        await env.DB.prepare(`
          UPDATE customer_wallets SET pin_failed_attempts = ?, pin_locked_until = ?,
            updated_at = CURRENT_TIMESTAMP WHERE id = ?
        `).bind(attempts >= 5 ? 0 : attempts, lockedUntil, wallet.id).run();
        return jsonError(attempts >= 5
          ? "PIN incorrecto. Billetera bloqueada durante 15 minutos."
          : "PIN incorrecto.", 401);
      }
      if (wallet.balance_cents < totalCents) {
        return jsonError("El saldo de recompensas no alcanza para pagar el total, incluido el envío. Selecciona efectivo al recibir.", 409);
      }
      payingWalletId = wallet.id;
    }

    const orderNumber = `PED-${Date.now()}-${crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
    const statements: D1PreparedStatement[] = [];

    // El INSERT del pedido actúa como puerta atómica: comprueba saldo y
    // existencias del producto dentro de la misma transacción D1.
    let gateSql = `
      INSERT INTO orders (
        order_number, customer_name, customer_phone,
        delivery_address, locality, "references",
        delivery_notes, preferred_contact, delivery_date,
        subtotal_cents, shipping_cents, total_cents,
        payment_method, status, created_at
      )
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', CURRENT_TIMESTAMP
      WHERE 1 = 1
    `;
    const gateBindings: unknown[] = [
      orderNumber, order.customerName, order.phone, order.address,
      order.locality, order.references, order.deliveryNotes,
      order.preferredContact, order.deliveryDate, subtotalCents,
      order.shippingCents, totalCents,
      payingWalletId !== null ? 'rewards_wallet' : 'cash_on_delivery'
    ];

    if (payingWalletId !== null) {
      gateSql += ` AND EXISTS (
        SELECT 1 FROM customer_wallets
        WHERE id = ? AND balance_cents >= ? AND is_blocked = 0
      )`;
      gateBindings.push(payingWalletId, totalCents);
    }

    for (const item of order.items) {
      gateSql += ` AND EXISTS (
        SELECT 1 FROM products WHERE id = ? AND active = 1 AND stock >= ?
      )`;
      gateBindings.push(item.productId, item.quantity);
    }
    statements.push(env.DB.prepare(gateSql).bind(...gateBindings));

    if (payingWalletId !== null) {
      statements.push(env.DB.prepare(`
        UPDATE customer_wallets
        SET balance_cents = balance_cents - ?, pin_failed_attempts = 0,
          pin_locked_until = 0, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND balance_cents >= ? AND is_blocked = 0
          AND EXISTS (SELECT 1 FROM orders WHERE order_number = ?)
      `).bind(totalCents, payingWalletId, totalCents, orderNumber));
      statements.push(env.DB.prepare(`
        INSERT INTO reward_transactions (
          wallet_id, order_id, transaction_type, amount_cents, description
        )
        SELECT ?, id, 'spent', ?, ? FROM orders WHERE order_number = ?
      `).bind(payingWalletId, -totalCents,
        `Pago del pedido ${orderNumber} con recompensas`, orderNumber));
    }

    for (const item of order.items) {
      const product = products.find(p => p.id === item.productId)!;
      const movementNote = `Pedido ${orderNumber}`;
      statements.push(env.DB.prepare(`
        INSERT INTO order_items (
          order_id, product_id, product_name, quantity, unit_price_cents
        )
        SELECT id, ?, ?, ?, ? FROM orders WHERE order_number = ?
      `).bind(product.id, product.name, item.quantity, product.price_cents, orderNumber));

      statements.push(env.DB.prepare(`
        UPDATE products
        SET stock = stock - ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND stock >= ?
          AND EXISTS (SELECT 1 FROM orders WHERE order_number = ?)
      `).bind(item.quantity, product.id, item.quantity, orderNumber));

      statements.push(env.DB.prepare(`
        INSERT INTO inventory_movements (
          product_id, movement_type, quantity, previous_stock, new_stock,
          note, performed_by, created_at
        )
        SELECT id, 'sale', ?, stock + ?, stock, ?,
          'online-order', CURRENT_TIMESTAMP
        FROM products
        WHERE id = ? AND EXISTS (SELECT 1 FROM orders WHERE order_number = ?)
      `).bind(item.quantity, item.quantity, movementNote, product.id, orderNumber));


    }

    const results = await env.DB.batch(statements);
    if (results.some(result => !result.success)) {
      console.error("Falló una operación al registrar el pedido.");
      return jsonError("No se pudo completar el pedido. Comprueba primero si aparece registrado antes de volver a enviarlo.", 500);
    }

    const savedOrder = await env.DB.prepare(`
      SELECT id FROM orders WHERE order_number = ? LIMIT 1
    `).bind(orderNumber).first<{ id: number }>();
    if (!savedOrder) {
      return jsonError(
        "El saldo o las existencias del producto cambiaron antes de confirmar el pedido. No se realizó ningún cobro; revisa el carrito e inténtalo nuevamente.",
        409
      );
    }

    return json({
      success: true,
      message: "Pedido registrado correctamente.",
      orderNumber,
      orderId: savedOrder.id,
      paymentMethod: payingWalletId !== null ? "Saldo de recompensas" : "Efectivo al recibir",
      subtotalCents,
      shippingCents: order.shippingCents,
      totalCents,
      status: "new"
    });
  } catch (error) {
    console.error("Error creando pedido:", error);
    return jsonError("Ocurrió un error al guardar el pedido. Comprueba primero si ya aparece registrado.", 500);
  }
}

async function listAdminOrders(env: Env): Promise<Response> {
  try {
    const result = await env.DB.prepare(`
      SELECT
        id, order_number, customer_name,
        customer_phone, customer_phone AS phone,
        delivery_address, delivery_address AS address,
        locality, "references", delivery_notes,
        preferred_contact, delivery_date,
        subtotal_cents, shipping_cents, total_cents,
        payment_method, status, created_at
      FROM orders
      ORDER BY id DESC
      LIMIT 500
    `).all<Record<string, unknown>>();

    const orders = [];

    for (const order of result.results ?? []) {
      const items = await env.DB.prepare(`
        SELECT
          id, product_id, product_name, quantity,
          unit_price_cents,
          quantity * unit_price_cents AS subtotal_cents
        FROM order_items
        WHERE order_id = ?
        ORDER BY id ASC
      `).bind(order.id).all();

      orders.push({
        ...order,
        items: items.results ?? []
      });
    }

    return json({
      success: true,
      orders,
      total: orders.length
    });
  } catch (error) {
    console.error("Error consultando pedidos:", error);
    return jsonError("No se pudieron cargar los pedidos.", 500);
  }
}

async function updateAdminOrderStatus(
  request: Request,
  env: Env,
  orderId: number
): Promise<Response> {
  const body = await readJson(request);

  if (
    !body ||
    typeof body.status !== "string" ||
    !ORDER_STATUSES.includes(body.status as OrderStatus)
  ) return jsonError("El estado del pedido no es válido.");

  try {
    const order = await env.DB.prepare(`
      SELECT
        id,
        customer_name,
        customer_phone,
        subtotal_cents,
        status
      FROM orders
      WHERE id = ?
    `).bind(orderId).first<{
      id: number;
      customer_name: string;
      customer_phone: string;
      subtotal_cents: number;
      status: string;
    }>();

    if (!order) {
      return jsonError("No se encontró el pedido.", 404);
    }

    await env.DB.prepare(`
      UPDATE orders
      SET status = ?
      WHERE id = ?
    `).bind(body.status, orderId).run();

    if (body.status === "delivered") {
      const settingsResult = await env.DB.prepare(`
        SELECT settings_json
        FROM store_settings
        WHERE id = 1
      `).first<{ settings_json: string }>();

      const savedSettings = settingsResult?.settings_json
        ? JSON.parse(settingsResult.settings_json)
        : {};

      const settings = {
        ...DEFAULT_STORE_SETTINGS,
        ...savedSettings
      };

      const phone = normalizeCustomerPhone(order.customer_phone);
      if (settings.rewardsEnabled && phone.length >= 7) {
        await ensureWalletTables(env);
        // Solo billeteras aprobadas reciben recompensas. No se crean aquí.
        const rewardCents = Math.floor(order.subtotal_cents * 0.02);
        if (rewardCents > 0) {
          const wallet = await env.DB.prepare(`
            SELECT id FROM customer_wallets WHERE customer_phone = ? LIMIT 1
          `).bind(phone).first<{ id: number }>();
          if (wallet) {
            // El índice único parcial por order_id impide acreditar dos veces
            // aunque el administrador vuelva a guardar el estado "delivered".
            await env.DB.batch([
              env.DB.prepare(`
                INSERT OR IGNORE INTO reward_transactions (
                  wallet_id, order_id, transaction_type, amount_cents, description
                )
                SELECT ?, id, 'earned', ?, ? FROM orders
                WHERE id = ? AND status = 'delivered'
              `).bind(wallet.id, rewardCents,
                `Recompensa por el pedido #${orderId}`, orderId),
              env.DB.prepare(`
                UPDATE customer_wallets
                SET balance_cents = (
                  SELECT COALESCE(SUM(amount_cents), 0)
                  FROM reward_transactions WHERE wallet_id = ?
                ), updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
              `).bind(wallet.id, wallet.id)
            ]);
          }
        }
      }
    }

    return json({
      success: true,
      message: "Estado del pedido actualizado."
    });
  } catch (error) {
    console.error("Error cambiando estado:", error);
    return jsonError("No se pudo actualizar el pedido.", 500);
  }
}

async function readMovementInput(
  request: Request
): Promise<MovementInput | null> {
  const body = await readJson(request);

  if (
    !body ||
    !validInteger(body.productId, 1) ||
    !validInteger(body.quantity, 1, 1000000) ||
    typeof body.movementType !== "string" ||
    !MOVEMENT_TYPES.includes(body.movementType as MovementType)
  ) return null;

  let adjustmentDirection: "increase" | "decrease" | null = null;

  if (body.movementType === "adjustment") {
    if (
      body.adjustmentDirection !== "increase" &&
      body.adjustmentDirection !== "decrease"
    ) return null;

    adjustmentDirection = body.adjustmentDirection;
  }

  const supplierId = body.supplierId == null || body.supplierId === ""
    ? null
    : validInteger(body.supplierId, 1)
      ? body.supplierId
      : null;

  if (
    body.supplierId != null &&
    body.supplierId !== "" &&
    supplierId === null
  ) return null;

  const expirationDate =
    body.expirationDate == null || body.expirationDate === ""
      ? null
      : typeof body.expirationDate === "string" &&
        validDateString(body.expirationDate)
        ? body.expirationDate
        : null;

  if (
    body.expirationDate != null &&
    body.expirationDate !== "" &&
    expirationDate === null
  ) return null;

  const unitCostCents = body.unitCost == null || body.unitCost === ""
    ? 0
    : moneyToCents(body.unitCost);

  if (unitCostCents === null) return null;

  return {
    productId: body.productId,
    movementType: body.movementType as MovementType,
    quantity: body.quantity,
    note: typeof body.note === "string"
      ? body.note.trim().slice(0, 1000)
      : null,
    adjustmentDirection,
    supplierId,
    lotNumber: typeof body.lotNumber === "string"
      ? body.lotNumber.trim().slice(0, 100)
      : null,
    expirationDate,
    unitCostCents
  };
}

async function registerInventoryMovement(
  env: Env,
  session: AdminSession,
  body: MovementInput
): Promise<Response> {
  const product = await getProduct(env, body.productId);

  if (!product) return jsonError("No se encontró el producto.", 404);

  const inbound =
    body.movementType === "entry" ||
    body.movementType === "return" ||
    (body.movementType === "adjustment" &&
      body.adjustmentDirection === "increase");

  const outbound =
    body.movementType === "exit" ||
    body.movementType === "sale" ||
    body.movementType === "damaged" ||
    body.movementType === "expired" ||
    (body.movementType === "adjustment" &&
      body.adjustmentDirection === "decrease");

  if (!inbound && !outbound) {
    return jsonError("El movimiento no es válido.");
  }

  const previousStock = product.stock;
  const newStock = inbound
    ? previousStock + body.quantity
    : previousStock - body.quantity;

  if (newStock < 0) {
    return jsonError("No hay existencias suficientes.", 409);
  }

  const movementNote =
    `${body.note ?? ""} [MOV-${crypto.randomUUID()}]`.trim();

  try {
    const statements: D1PreparedStatement[] = [];

    statements.push(env.DB.prepare(`
      UPDATE products
      SET stock = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND stock = ?
    `).bind(newStock, product.id, previousStock));

    if (inbound) {
      statements.push(env.DB.prepare(`
        INSERT INTO inventory_lots (
          product_id, supplier_id, lot_number,
          expiration_date, initial_quantity,
          available_quantity, unit_cost_cents,
          status, is_opening, notes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 0, ?)
      `).bind(
        product.id,
        body.supplierId,
        body.lotNumber,
        body.expirationDate,
        body.quantity,
        body.quantity,
        body.unitCostCents,
        movementNote
      ));
    } else {
      const lotResult = await env.DB.prepare(`
        SELECT id, available_quantity
        FROM inventory_lots
        WHERE product_id = ?
          AND available_quantity > 0
          AND status = 'active'
        ORDER BY
          CASE WHEN expiration_date IS NULL THEN 1 ELSE 0 END,
          expiration_date ASC,
          id ASC
      `).bind(product.id).all<{
        id: number;
        available_quantity: number;
      }>();

      let remaining = body.quantity;
      const allocations: Array<{ id: number; quantity: number }> = [];

      for (const lot of lotResult.results ?? []) {
        if (remaining <= 0) break;

        const quantity = Math.min(
          remaining,
          lot.available_quantity
        );

        allocations.push({ id: lot.id, quantity });
        remaining -= quantity;
      }

      if (remaining > 0) {
        return jsonError(
          "Los lotes disponibles no coinciden con las existencias. Revisa el inventario.",
          409
        );
      }

      for (const allocation of allocations) {
        statements.push(env.DB.prepare(`
          UPDATE inventory_lots
          SET available_quantity = available_quantity - ?,
              status = CASE
                WHEN available_quantity - ? <= 0
                THEN 'closed'
                ELSE 'active'
              END
          WHERE id = ? AND product_id = ?
            AND available_quantity >= ?
            AND status = 'active'
        `).bind(
          allocation.quantity,
          allocation.quantity,
          allocation.id,
          product.id,
          allocation.quantity
        ));
      }
    }

    statements.push(env.DB.prepare(`
      INSERT INTO inventory_movements (
        product_id, movement_type, quantity,
        previous_stock, new_stock, note,
        performed_by, created_at
      )
      SELECT ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP
      WHERE EXISTS (
        SELECT 1 FROM products
        WHERE id = ? AND stock = ?
      )
    `).bind(
      product.id,
      body.movementType,
      body.quantity,
      previousStock,
      newStock,
      movementNote,
      session.email,
      product.id,
      newStock
    ));

    const results = await env.DB.batch(statements);

    if (results.some(result => !result.success)) {
      return jsonError("No se pudo registrar el movimiento.", 500);
    }

    return json({
      success: true,
      message: "Movimiento de inventario registrado."
    });
  } catch (error) {
    console.error("Error registrando movimiento:", error);
    return jsonError("Error al registrar el movimiento.", 500);
  }
}

async function listInventoryMovements(
  env: Env,
  url: URL
): Promise<Response> {
  try {
    let query = `
      SELECT
        m.id, m.product_id,
        p.name AS product_name,
        m.movement_type, m.quantity,
        m.previous_stock, m.new_stock,
        m.note, m.performed_by, m.created_at
      FROM inventory_movements m
      INNER JOIN products p ON p.id = m.product_id
      WHERE 1 = 1
    `;

    const values: (string | number)[] = [];

    const productId = url.searchParams.get("productId");
    const movementType = url.searchParams.get("movementType");

    if (productId) {
      const id = Number(productId);
      if (!validInteger(id, 1)) {
        return jsonError("El identificador del producto no es válido.");
      }
      query += " AND m.product_id = ?";
      values.push(id);
    }

    if (movementType) {
      if (!MOVEMENT_TYPES.includes(movementType as MovementType)) {
        return jsonError("El tipo de movimiento no es válido.");
      }
      query += " AND m.movement_type = ?";
      values.push(movementType);
    }

    const requestedLimit = Number(url.searchParams.get("limit") ?? 100);
    const limit = Math.min(
      Math.max(Number.isInteger(requestedLimit) ? requestedLimit : 100, 1),
      500
    );

    query += " ORDER BY m.id DESC LIMIT ?";
    values.push(limit);

    const result = await env.DB.prepare(query)
      .bind(...values)
      .all();

    return json({
      success: true,
      movements: result.results ?? []
    });
  } catch (error) {
    console.error("Error consultando movimientos:", error);
    return jsonError("No se pudieron consultar los movimientos.", 500);
  }
}

const DEFAULT_STORE_SETTINGS = {
  storeName: "",
  description: "",
  phone: "",
  whatsapp: "",
  address: "",
  currency: "CUP",
  timezone: "America/Puerto_Rico",
  openingHours: {
    monday: { open: "08:00", close: "18:00", closed: false },
    tuesday: { open: "08:00", close: "18:00", closed: false },
    wednesday: { open: "08:00", close: "18:00", closed: false },
    thursday: { open: "08:00", close: "18:00", closed: false },
    friday: { open: "08:00", close: "18:00", closed: false },
    saturday: { open: "08:00", close: "18:00", closed: false },
    sunday: { open: "08:00", close: "18:00", closed: true }
  },
  deliveryFee: 0,
  freeShippingMinimum: 0,
  sameDayCutoff: "16:00",
  sameDayEnabled: true,
  deliveryZones: "",
  preferredContact: "whatsapp",
  orderNotifications: true,
  rewardsEnabled: true,
  rewardSpendAmount: 100,
  rewardCreditAmount: 2
};

async function getStoreSettings(env: Env): Promise<Response> {
  try {
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS store_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        settings_json TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS customer_wallets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_phone TEXT NOT NULL UNIQUE,
        customer_name TEXT NOT NULL DEFAULT '',
        balance_cents INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS reward_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        wallet_id INTEGER NOT NULL,
        order_id INTEGER,
        transaction_type TEXT NOT NULL,
        amount_cents INTEGER NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (wallet_id) REFERENCES customer_wallets(id),
        FOREIGN KEY (order_id) REFERENCES orders(id)
      )
    `).run();

    await env.DB.prepare(`
      CREATE UNIQUE INDEX IF NOT EXISTS
      idx_reward_order_once
      ON reward_transactions(order_id)
      WHERE transaction_type = 'earned'
    `).run();

    const result = await env.DB.prepare(`
      SELECT settings_json
      FROM store_settings
      WHERE id = 1
    `).first<{ settings_json: string }>();

    let savedSettings = {};

    if (result?.settings_json) {
      savedSettings = JSON.parse(result.settings_json);
    }

    return json({
      success: true,
      settings: {
        ...DEFAULT_STORE_SETTINGS,
        ...savedSettings
      }
    });
  } catch (error) {
    console.error("Error cargando configuración:", error);
    return jsonError("No se pudo cargar la configuración de la tienda.", 500);
  }
}

async function saveStoreSettings(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const body = await readJson(request);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return jsonError("Los datos de configuración no son válidos.");
    }

    const settings = {
      ...DEFAULT_STORE_SETTINGS,
      ...(body as Record<string, unknown>)
    };

    const settingsJson = JSON.stringify(settings);

    if (settingsJson.length > 20000) {
      return jsonError("La configuración es demasiado extensa.");
    }

    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS store_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        settings_json TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `).run();

    await env.DB.prepare(`
      INSERT INTO store_settings (id, settings_json, updated_at)
      VALUES (1, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET
        settings_json = excluded.settings_json,
        updated_at = CURRENT_TIMESTAMP
    `).bind(settingsJson).run();

    return json({
      success: true,
      message: "Configuración de la tienda guardada correctamente.",
      settings
    });
  } catch (error) {
    console.error("Error guardando configuración:", error);
    return jsonError("No se pudo guardar la configuración de la tienda.", 500);
  }
}

async function ensureWalletTables(env: Env): Promise<void> {
  // La solicitud de billetera consulta store_settings para obtener el WhatsApp
  // de la tienda. Crear la tabla aquí evita un error 500 si todavía no se
  // ha abierto/guardado la configuración desde el panel de administración.
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS store_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      settings_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS customer_wallets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_phone TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL DEFAULT '',
      balance_cents INTEGER NOT NULL DEFAULT 0,
      pin_salt TEXT,
      pin_hash TEXT,
      pin_failed_attempts INTEGER NOT NULL DEFAULT 0,
      pin_locked_until INTEGER NOT NULL DEFAULT 0,
      is_blocked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  // Migración compatible con billeteras creadas por versiones anteriores.
  const migrations = [
    "ALTER TABLE customer_wallets ADD COLUMN pin_salt TEXT",
    "ALTER TABLE customer_wallets ADD COLUMN pin_hash TEXT",
    "ALTER TABLE customer_wallets ADD COLUMN pin_failed_attempts INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE customer_wallets ADD COLUMN pin_locked_until INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE customer_wallets ADD COLUMN is_blocked INTEGER NOT NULL DEFAULT 0"
  ];
  for (const sql of migrations) {
    try { await env.DB.prepare(sql).run(); } catch { /* La columna ya existe. */ }
  }

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS reward_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wallet_id INTEGER NOT NULL,
      order_id INTEGER,
      transaction_type TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (wallet_id) REFERENCES customer_wallets(id),
      FOREIGN KEY (order_id) REFERENCES orders(id)
    )
  `).run();

  await env.DB.prepare(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_reward_order_once
    ON reward_transactions(order_id)
    WHERE transaction_type = 'earned'
  `).run();

  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS wallet_registration_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_phone TEXT NOT NULL,
      customer_name TEXT NOT NULL DEFAULT '',
      pin_salt TEXT NOT NULL,
      pin_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      reviewed_at TEXT
    )
  `).run();
}

function normalizeCustomerPhone(value: string): string {
  return value.replace(/[^\d+]/g, "");
}

function validCustomerPin(value: unknown): value is string {
  return typeof value === "string" && /^\d{6}$/.test(value);
}


async function hashCustomerPin(pin: string, salt: Uint8Array): Promise<string> {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: saltBuffer,
      // Cloudflare Workers WebCrypto supports PBKDF2 up to 100,000 iterations.
      // Keep this value identical for wallet registration and PIN verification.
      iterations: 100000
    },
    material,
    256
  );

  return base64UrlEncode(new Uint8Array(bits));
}

async function requestCustomerWallet(request: Request, env: Env): Promise<Response> {
  try {
    const body = await readJson(request);
    if (!body || !validText(body.phone, 7, 40) || !validText(body.customerName, 2, 120) || !validCustomerPin(body.pin)) {
      return jsonError("Introduce tu nombre, móvil y un PIN de 6 dígitos.");
    }
    const phone = normalizeCustomerPhone(body.phone);
    if (phone.length < 7) return jsonError("El número de móvil no es válido.");
    await ensureWalletTables(env);
    const existing = await env.DB.prepare("SELECT id, is_blocked FROM customer_wallets WHERE customer_phone = ?").bind(phone).first<{id:number;is_blocked:number}>();
    if (existing) return jsonError(existing.is_blocked ? "Ya existe una billetera bloqueada para ese móvil. Contacta con la tienda." : "Ya existe una billetera para ese móvil. Consulta tus recompensas.", 409);
    const pending = await env.DB.prepare("SELECT id FROM wallet_registration_requests WHERE customer_phone = ? AND status = 'pending' ORDER BY id DESC LIMIT 1").bind(phone).first<{id:number}>();
    if (pending) return jsonError("Ya tienes una solicitud pendiente de aprobación.", 409);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const saltText = base64UrlEncode(salt);
    const pinHash = await hashCustomerPin(body.pin, salt);
    const result = await env.DB.prepare(`INSERT INTO wallet_registration_requests (customer_phone, customer_name, pin_salt, pin_hash, status) VALUES (?, ?, ?, ?, 'pending')`).bind(phone, body.customerName.trim(), saltText, pinHash).run();
    const settingsRow = await env.DB.prepare("SELECT settings_json FROM store_settings WHERE id = 1").first<{settings_json:string}>();
    let whatsapp = "";
    try { whatsapp = String(settingsRow?.settings_json ? JSON.parse(settingsRow.settings_json).whatsapp || "" : ""); } catch {}
    const requestId = Number(result.meta?.last_row_id || 0);
    return json({success:true, requestId, whatsapp, message:"Solicitud enviada. La tienda debe aprobar tu billetera antes de que puedas consultar tu saldo."});
  } catch (error) {
    console.error("Error solicitando billetera:", error);
    return jsonError("No se pudo enviar la solicitud de billetera.", 500);
  }
}

async function listAdminWallets(env: Env): Promise<Response> {
  try {
    await ensureWalletTables(env);
    const requests = await env.DB.prepare(`SELECT id, customer_phone, customer_name, status, created_at, reviewed_at FROM wallet_registration_requests ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, id DESC LIMIT 300`).all();
    const wallets = await env.DB.prepare(`SELECT id, customer_phone, customer_name, balance_cents, is_blocked, created_at, updated_at FROM customer_wallets ORDER BY id DESC LIMIT 500`).all();
    return json({success:true, requests:requests.results ?? [], wallets:wallets.results ?? []});
  } catch (error) {
    console.error("Error listando billeteras:", error);
    return jsonError("No se pudieron cargar las billeteras.", 500);
  }
}

async function reviewWalletRequest(request: Request, env: Env, requestId: number): Promise<Response> {
  try {
    const body = await readJson(request);
    if (!body || (body.action !== "approve" && body.action !== "reject")) return jsonError("Acción no válida.");
    await ensureWalletTables(env);
    const pending = await env.DB.prepare("SELECT id, customer_phone, customer_name, pin_salt, pin_hash, status FROM wallet_registration_requests WHERE id = ?").bind(requestId).first<{id:number;customer_phone:string;customer_name:string;pin_salt:string;pin_hash:string;status:string}>();
    if (!pending) return jsonError("No se encontró la solicitud.", 404);
    if (pending.status !== "pending") return jsonError("Esta solicitud ya fue revisada.", 409);
    if (body.action === "approve") {
      const existing = await env.DB.prepare("SELECT id FROM customer_wallets WHERE customer_phone = ?").bind(pending.customer_phone).first();
      if (existing) return jsonError("Ya existe una billetera para ese teléfono.", 409);
      await env.DB.prepare(`INSERT INTO customer_wallets (customer_phone, customer_name, balance_cents, pin_salt, pin_hash, is_blocked) VALUES (?, ?, 0, ?, ?, 0)`).bind(pending.customer_phone, pending.customer_name, pending.pin_salt, pending.pin_hash).run();
    }
    await env.DB.prepare("UPDATE wallet_registration_requests SET status = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'pending'").bind(body.action === "approve" ? "approved" : "rejected", requestId).run();
    return json({success:true,message:body.action === "approve" ? "Billetera aprobada." : "Solicitud rechazada."});
  } catch (error) {
    console.error("Error revisando solicitud de billetera:", error);
    return jsonError("No se pudo procesar la solicitud.", 500);
  }
}

async function setWalletBlocked(request: Request, env: Env, walletId: number): Promise<Response> {
  const body = await readJson(request);
  if (!body || typeof body.blocked !== "boolean") return jsonError("Estado de bloqueo no válido.");
  try {
    await ensureWalletTables(env);
    const result = await env.DB.prepare("UPDATE customer_wallets SET is_blocked = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(body.blocked ? 1 : 0, walletId).run();
    if ((result.meta?.changes ?? 0) === 0) return jsonError("No se encontró la billetera.", 404);
    return json({success:true,message:body.blocked ? "Billetera bloqueada." : "Billetera desbloqueada."});
  } catch (error) {
    console.error("Error cambiando bloqueo de billetera:", error);
    return jsonError("No se pudo cambiar el estado de la billetera.", 500);
  }
}

async function getCustomerWallet(request: Request, env: Env): Promise<Response> {
  try {
    const body = await readJson(request);
    if (!body || typeof body.phone !== "string" || !validCustomerPin(body.pin)) {
      return jsonError("Introduce tu móvil y tu PIN de 6 dígitos.");
    }

    const phone = normalizeCustomerPhone(body.phone);
    if (phone.length < 7) return jsonError("El número de móvil no es válido.");
    await ensureWalletTables(env);

    const wallet = await env.DB.prepare(`
      SELECT id, customer_name, balance_cents, pin_salt, pin_hash,
        pin_failed_attempts, pin_locked_until, is_blocked
      FROM customer_wallets WHERE customer_phone = ?
    `).bind(phone).first<{
      id:number; customer_name:string; balance_cents:number;
      pin_salt:string|null; pin_hash:string|null;
      pin_failed_attempts:number; pin_locked_until:number; is_blocked:number;
    }>();

    if (!wallet || !wallet.pin_salt || !wallet.pin_hash) {
      return jsonError("No existe una billetera aprobada para ese móvil. Solicita su creación al administrador.", 404);
    }
    if (wallet.is_blocked) {
      return jsonError("Tu billetera está bloqueada. Contacta con la tienda.", 403);
    }

    const now = Date.now();
    if (wallet.pin_locked_until > now) {
      const seconds = Math.ceil((wallet.pin_locked_until - now) / 1000);
      return jsonError(`Demasiados intentos. Intenta nuevamente en ${seconds} segundos.`, 429);
    }

    const salt = base64UrlDecode(wallet.pin_salt);
    const candidate = await hashCustomerPin(body.pin, salt);
    if (candidate !== wallet.pin_hash) {
      const attempts = wallet.pin_failed_attempts + 1;
      const lockedUntil = attempts >= 5 ? now + 15 * 60 * 1000 : 0;
      await env.DB.prepare(`
        UPDATE customer_wallets SET pin_failed_attempts = ?, pin_locked_until = ?,
          updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).bind(attempts >= 5 ? 0 : attempts, lockedUntil, wallet.id).run();
      return jsonError(attempts >= 5
        ? "PIN incorrecto. Billetera bloqueada durante 15 minutos."
        : "PIN incorrecto.", 401);
    }

    await env.DB.prepare(`
      UPDATE customer_wallets SET pin_failed_attempts = 0, pin_locked_until = 0
      WHERE id = ?
    `).bind(wallet.id).run();

    const result = await env.DB.prepare(`
      SELECT transaction_type, amount_cents, description, created_at
      FROM reward_transactions WHERE wallet_id = ? ORDER BY id DESC LIMIT 50
    `).bind(wallet.id).all<{
      transaction_type:string; amount_cents:number;
      description:string; created_at:string;
    }>();

    const customerOrdersResult = await env.DB.prepare(`
      SELECT id, order_number, status, created_at, total_cents,
        payment_method, delivery_address, locality
      FROM orders WHERE customer_phone = ? ORDER BY id DESC LIMIT 100
    `).bind(phone).all<Record<string, unknown>>();

    const customerOrders = [];
    for (const order of customerOrdersResult.results ?? []) {
      const orderItems = await env.DB.prepare(`
        SELECT product_name, quantity, unit_price_cents
        FROM order_items WHERE order_id = ? ORDER BY id ASC
      `).bind(order.id).all<Record<string, unknown>>();
      customerOrders.push({ ...order, items: orderItems.results ?? [] });
    }

    return json({success:true, wallet:{
      customerName:wallet.customer_name, balanceCents:wallet.balance_cents, phone
    }, transactions:result.results ?? [], orders:customerOrders});
  } catch (error) {
    console.error("Error consultando billetera:", error);
    return jsonError("No se pudo consultar la billetera del cliente.", 500);
  }
}


// Publicidad de la página de inicio (metadatos guardados en D1).
async function listHomepageAds(env: Env, includeInactive = false) {
  const result = await env.DB.prepare(`
    SELECT id, title, description, media_url, media_type, link_url, sort_order, active
    FROM homepage_ads ${includeInactive ? "" : "WHERE active = 1"}
    ORDER BY sort_order ASC, id DESC
  `).all();
  return result.results ?? [];
}

async function handleHomepageAds(request: Request, env: Env, admin: boolean): Promise<Response> {
  try {
    const path = new URL(request.url).pathname;
    const method = request.method.toUpperCase();
    if (!admin && method === "GET") {
      return json({ success: true, ads: await listHomepageAds(env, false) }, 200, { "Cache-Control": "public, max-age=60" });
    }
    if (admin && method === "GET") return json({ success: true, ads: await listHomepageAds(env, true) });
    if (admin && method === "POST") {
      const body = await readJson(request);
      if (!body || !validText(body.mediaUrl, 8, 2000) || !["image", "video"].includes(String(body.mediaType)) ||
          (body.title != null && !validText(body.title, 0, 180)) ||
          (body.description != null && !validText(body.description, 0, 1000)) ||
          !validInteger(body.sortOrder ?? 0, 0, 100000) || typeof (body.active ?? true) !== "boolean") {
        return jsonError("Los datos del anuncio no son válidos.");
      }
      const result = await env.DB.prepare(`INSERT INTO homepage_ads(title,description,media_url,media_type,link_url,sort_order,active) VALUES(?,?,?,?,?,?,?)`)
        .bind(typeof body.title === "string" ? body.title.trim().slice(0,180) : null, typeof body.description === "string" ? body.description.trim().slice(0,1000) : null, body.mediaUrl.trim(), body.mediaType, typeof body.linkUrl === "string" ? body.linkUrl.trim().slice(0,1000) || null : null, Number(body.sortOrder ?? 0), body.active === false ? 0 : 1).run();
      return json({ success: true, id: result.meta.last_row_id, message: "Publicidad guardada." });
    }
    const match = path.match(/^\/api\/admin\/ads\/(\d+)$/);
    if (admin && match && method === "PUT") {
      const id = Number(match[1]); const body = await readJson(request);
      if (!body || !validText(body.mediaUrl, 8, 2000) || !["image", "video"].includes(String(body.mediaType)) || !validInteger(body.sortOrder ?? 0, 0, 100000) || typeof body.active !== "boolean") return jsonError("Los datos del anuncio no son válidos.");
      const result = await env.DB.prepare(`UPDATE homepage_ads SET title=?,description=?,media_url=?,media_type=?,link_url=?,sort_order=?,active=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
        .bind(typeof body.title === "string" ? body.title.trim().slice(0,180) : null, typeof body.description === "string" ? body.description.trim().slice(0,1000) : null, body.mediaUrl.trim(), body.mediaType, typeof body.linkUrl === "string" ? body.linkUrl.trim().slice(0,1000) || null : null, Number(body.sortOrder ?? 0), body.active ? 1 : 0, id).run();
      if (!result.meta.changes) return jsonError("No se encontró el anuncio.",404);
      return json({ success: true, message: "Publicidad actualizada." });
    }
    if (admin && match && method === "DELETE") {
      const result = await env.DB.prepare("DELETE FROM homepage_ads WHERE id=?").bind(Number(match[1])).run();
      if (!result.meta.changes) return jsonError("No se encontró el anuncio.",404);
      return json({ success: true, message: "Publicidad eliminada." });
    }
    return jsonError("Método no permitido.",405);
  } catch (error) {
    console.error("Error gestionando publicidad:", error);
    return jsonError("No se pudo gestionar la publicidad.",500);
  }
}

async function handleRequest(
  request: Request,
  env: Env
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  // Comprobación del servidor
  if (path === "/api/health" && method === "GET") {
    return json({
      success: true,
      message: "Servidor funcionando correctamente."
    });
  }

  // Acceso de administrador
  if (path === "/api/admin/login" && method === "POST") {
    return adminLogin(request, env);
  }

  if (path === "/api/admin/logout" && method === "POST") {
    return adminLogout();
  }

  if (path === "/api/admin/session" && method === "GET") {
    const session = await getAdminSession(request, env);
    return json({ success:true, authenticated:Boolean(session), username:session?.username ?? session?.email ?? "", role:session?.role ?? "owner" });
  }

  // Publicidad activa para la página de inicio.
  if (path === "/api/ads" && method === "GET") return handleHomepageAds(request, env, false);

  // Productos públicos
  if (path === "/api/products" && method === "GET") {
    try {
      const products = await listProducts(env);
      return json({
        success: true,
        total: products.length,
        products: products.map(formatProduct)
      });
    } catch (error) {
      console.error("Error cargando productos:", error);
      return jsonError("No se pudieron cargar los productos.", 500);
    }
  }

  // Categorías públicas: solo columnas existentes
  if (path === "/api/categories" && method === "GET") {
    return listCategories(env);
  }

  // Solicitud pública de creación de billetera; requiere aprobación del administrador.
  if (path === "/api/customer/wallet-request" && method === "POST") {
    return requestCustomerWallet(request, env);
  }

  // Creación o actualización del PIN de la billetera (ruta de compatibilidad).
  if (path === "/api/customer/pin" && method === "POST") {
    return requestCustomerWallet(request, env);
  }

  // Consulta de la billetera: requiere móvil y PIN de seis dígitos.
  if (path === "/api/customer/wallet" && method === "POST") {
    return getCustomerWallet(request, env);
  }

  // Reservas de clientes
  if (path === "/api/orders" && method === "POST") {
    return createOrder(request, env);
  }

  // A partir de aquí se exige sesión de administrador
  const adminSession = await getAdminSession(request, env);
  if (path.startsWith("/api/admin/") && !adminSession) return jsonError("Debes iniciar sesión como administrador.",401);
  if ((path === "/api/admin/users" || /^\/api\/admin\/users\/\d+$/.test(path)) && adminSession?.role === "owner") return adminUsers(request,env);
  if (path.startsWith("/api/admin/") && adminSession?.role !== "owner") {
    const orderRead = (path === "/api/admin/orders" || path === "/api/admin/products") && method === "GET";
    const orderWrite = (path === "/api/admin/orders/status" && method === "PATCH") || (/^\/api\/admin\/orders\/\d+\/status$/.test(path) && method === "PATCH");
    const offlineCreate = path === "/api/admin/orders/offline" && method === "POST";
    const allowed = adminSession?.role === "orders" ? (orderRead || orderWrite || offlineCreate) : orderRead;
    if (!allowed) return jsonError("Tu cuenta no tiene permiso para esta sección.",403);
  }

  // Gestión de publicidad (solo administrador principal).
  if (path === "/api/admin/ads" || /^\/api\/admin\/ads\/\d+$/.test(path)) return handleHomepageAds(request, env, true);

  // Importación manual de pedidos recibidos por SMS (solo administrador).
  if (path === "/api/admin/orders/offline" && method === "POST") {
    return createOrder(request, env);
  }

  // Gestión administrativa de billeteras y solicitudes.
  if (path === "/api/admin/wallets" && method === "GET") return listAdminWallets(env);
  const walletRequestMatch = path.match(/^\/api\/admin\/wallet-requests\/(\d+)$/);
  if (walletRequestMatch && method === "PATCH") return reviewWalletRequest(request, env, Number(walletRequestMatch[1]));
  const walletBlockMatch = path.match(/^\/api\/admin\/wallets\/(\d+)\/block$/);
  if (walletBlockMatch && method === "PATCH") return setWalletBlocked(request, env, Number(walletBlockMatch[1]));

  // Productos del administrador
  if (path === "/api/admin/products" && method === "GET") {
    try {
      const products = await listProducts(env, true);
      return json({
        success: true,
        products: products.map(formatProduct),
        total: products.length
      });
    } catch (error) {
      console.error("Error consultando productos:", error);
      return jsonError("No se pudieron cargar los productos.", 500);
    }
  }

  if (path === "/api/admin/products" && method === "POST") {
    return createProduct(request, env);
  }

  const productMatch = path.match(/^\/api\/admin\/products\/(\d+)$/);

  if (productMatch) {
    const id = Number(productMatch[1]);
    if (!validInteger(id, 1)) {
      return jsonError("Identificador no válido.");
    }

    if (method === "PUT") {
      return updateProduct(request, env, id);
    }

    if (method === "DELETE") {
      return deleteProduct(env, id);
    }
  }

  // Categorías del administrador
  if (path === "/api/admin/categories" && method === "GET") {
    return listCategories(env, true);
  }

  if (path === "/api/admin/categories" && method === "POST") {
    return createCategory(request, env);
  }

  const categoryMatch = path.match(
    /^\/api\/admin\/categories\/(\d+)$/
  );

  if (categoryMatch) {
    const id = Number(categoryMatch[1]);

    if (method === "PUT") {
      return updateCategory(request, env, id);
    }

    if (method === "DELETE") {
      return deleteCategory(env, id);
    }
  }

  const activateMatch = path.match(
    /^\/api\/admin\/categories\/(\d+)\/activate$/
  );

  if (activateMatch && method === "PATCH") {
    return activateCategory(
      request,
      env,
      Number(activateMatch[1])
    );
  }

  // Pedidos del administrador
  if (path === "/api/admin/orders" && method === "GET") {
    return listAdminOrders(env);
  }

  const orderStatusMatch = path.match(
    /^\/api\/admin\/orders\/(\d+)\/status$/
  );

  if (orderStatusMatch && method === "PATCH") {
    return updateAdminOrderStatus(
      request,
      env,
      Number(orderStatusMatch[1])
    );
  }

  // Compatibilidad con la ruta anterior
  if (path === "/api/admin/orders/status" && method === "PATCH") {
    const body = await readJson(request);

    if (!body || !validInteger(body.orderId, 1)) {
      return jsonError("Identificador de pedido no válido.");
    }

    return updateAdminOrderStatus(
      request,
      env,
      body.orderId
    );
  }

  // Configuración de la tienda
  if (path === "/api/admin/settings" && method === "GET") {
    return getStoreSettings(env);
  }

  if (path === "/api/admin/settings" && method === "PUT") {
    return saveStoreSettings(request, env);
  }

  // Movimientos de inventario
  if (
    path === "/api/admin/inventory/movements" &&
    method === "GET"
  ) {
    return listInventoryMovements(env, url);
  }

  if (
    path === "/api/admin/inventory/movements" &&
    method === "POST"
  ) {
    const body = await readMovementInput(request);

    if (!body) {
      return jsonError("Los datos del movimiento no son válidos.");
    }

    return registerInventoryMovement(
      env,
      adminSession!,
      body
    );
  }

  // Archivos y demás rutas de la aplicación
  return env.ASSETS.fetch(request);
}

export default {
  async fetch(
    request: Request,
    env: Env
  ): Promise<Response> {
    try {
      return await handleRequest(request, env);
    } catch (error) {
      console.error("Worker error:", error);
      return jsonError("Ocurrió un error interno del servidor.", 500);
    }
  }
};
