export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
  ADMIN_SESSION_SECRET: string;
}

type MovementType =
  | "entry"
  | "exit"
  | "sale"
  | "return"
  | "damaged"
  | "expired"
  | "adjustment";

type OrderStatus =
  | "new"
  | "pending"
  | "preparing"
  | "ready"
  | "assigned"
  | "on_the_way"
  | "delivered"
  | "not_delivered"
  | "cancelled";

const ORDER_STATUSES: OrderStatus[] = [
  "new",
  "pending",
  "preparing",
  "ready",
  "assigned",
  "on_the_way",
  "delivered",
  "not_delivered",
  "cancelled",
];

const MOVEMENT_TYPES: MovementType[] = [
  "entry",
  "exit",
  "sale",
  "return",
  "damaged",
  "expired",
  "adjustment",
];

interface AdminSession {
  email: string;
  exp: number;
}

interface ProductRow {
  id: number;
  name: string;
  description: string | null;
  price_cents: number;
  cost_cents: number | null;
  category: string | null;
  category_id: number | null;
  stock: number;
  minimum_stock: number;
  image_url: string | null;
  featured: number;
  active: number;
}

interface ProductInput {
  name: string;
  description: string | null;
  priceCents: number;
  costCents: number | null;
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
  description: string | null;
  imageUrl: string | null;
  active: boolean;
  sortOrder: number;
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
  items: Array<{
    productId: number;
    quantity: number;
  }>;
}

interface OrderProductRow {
  id: number;
  name: string;
  price_cents: number;
  stock: number;
  active: number;
}

interface OrderRow {
  id: number;
  order_number: string;
  customer_name: string;
  phone: string;
  address: string;
  locality: string | null;
  references: string | null;
  delivery_notes: string | null;
  preferred_contact: string | null;
  delivery_date: string | null;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  payment_method: string;
  status: string;
  created_at: string;
}

interface OrderItemRow {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price_cents: number;
  subtotal_cents: number;
}

interface InventoryMovementInput {
  productId: number;
  movementType: MovementType;
  quantity: number;
  note: string | null;
  adjustmentDirection: "increase" | "decrease" | null;
  supplierId: number | null;
  lotNumber: string | null;
  expirationDate: string | null;
  unitCostCents: number | null;
}

interface LotRow {
  id: number;
  product_id: number;
  available_quantity: number;
  expiration_date: string | null;
  lot_number: string | null;
  unit_cost_cents: number | null;
}

interface ProductListRow extends ProductRow {
  category_name?: string | null;
}

function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function jsonError(message: string, status = 400): Response {
  return json({ error: message }, status);
}

function validText(
  value: unknown,
  min = 1,
  max = 500
): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= min &&
    value.trim().length <= max
  );
}

function validInteger(
  value: unknown,
  min = 0,
  max = 1_000_000
): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max
  );
}

function moneyToCents(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 10_000_000
  ) {
    return null;
  }

  return Math.round(value * 100);
}

function createSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function validDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(value: string): Uint8Array {
  const normalized = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");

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
  secret: string
): Promise<string> {
  const session: AdminSession = {
    email,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };

  const payload = base64UrlEncode(
    new TextEncoder().encode(JSON.stringify(session))
  );

  const signature = await signSession(payload, secret);

  return `${payload}.${signature}`;
}

async function verifySession(
  token: string,
  secret: string
): Promise<AdminSession | null> {
  try {
    const parts = token.split(".");

    if (parts.length !== 2) {
      return null;
    }

    const [payload, signature] = parts;
    const expected = await signSession(payload, secret);

    if (signature !== expected) {
      return null;
    }

    const decoded = new TextDecoder().decode(
      base64UrlDecode(payload)
    );

    const session = JSON.parse(decoded) as AdminSession;

    if (
      !validText(session.email, 3, 254) ||
      typeof session.exp !== "number" ||
      session.exp <= Date.now()
    ) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

function getCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get("Cookie");

  if (!cookieHeader) {
    return null;
  }

  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const separator = cookie.indexOf("=");

    if (separator === -1) {
      continue;
    }

    const key = cookie.slice(0, separator).trim();
    const value = cookie.slice(separator + 1).trim();

    if (key === name) {
      return decodeURIComponent(value);
    }
  }

  return null;
}

async function getAdminSession(
  request: Request,
  env: Env
): Promise<AdminSession | null> {
  if (!env.ADMIN_SESSION_SECRET || env.ADMIN_SESSION_SECRET.length < 32) {
    return null;
  }

  const token = getCookie(request, "admin_session");

  if (!token) {
    return null;
  }

  return verifySession(token, env.ADMIN_SESSION_SECRET);
}

function sessionCookie(token: string): string {
  return [
    `admin_session=${encodeURIComponent(token)}`,
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Path=/",
    "Max-Age=604800",
  ].join("; ");
}

function expiredSessionCookie(): string {
  return [
    "admin_session=",
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Path=/",
    "Max-Age=0",
  ].join("; ");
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
    ) {
      return null;
    }

    return value as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function readCategoryInput(
  request: Request
): Promise<CategoryInput | null> {
  const body = await readJson(request);

  if (!body || !validText(body.name, 2, 100)) {
    return null;
  }

  const name = body.name.trim();
  const slug =
    typeof body.slug === "string" && body.slug.trim()
      ? createSlug(body.slug)
      : createSlug(name);

  if (!slug || slug.length > 120) {
    return null;
  }

  const description =
    body.description == null
      ? null
      : validText(body.description, 0, 1000)
        ? body.description.trim()
        : null;

  const imageUrl =
    body.imageUrl == null || body.imageUrl === ""
      ? null
      : validText(body.imageUrl, 1, 2000)
        ? body.imageUrl.trim()
        : null;

  const active =
    typeof body.active === "boolean" ? body.active : true;

  const sortOrder =
    validInteger(body.sortOrder, 0, 100_000)
      ? body.sortOrder
      : 0;

  return {
    name,
    slug,
    description,
    imageUrl,
    active,
    sortOrder,
  };
}

async function readProductInput(
  request: Request,
  isNew = false
): Promise<ProductInput | null> {
  const body = await readJson(request);

  if (!body || !validText(body.name, 2, 180)) {
    return null;
  }

  const priceCents = moneyToCents(body.price);

  if (priceCents === null || priceCents <= 0) {
    return null;
  }

  let costCents: number | null = null;

  if (body.cost !== undefined && body.cost !== null && body.cost !== "") {
    costCents = moneyToCents(body.cost);

    if (costCents === null) {
      return null;
    }
  }

  const categoryId =
    body.categoryId === null || body.categoryId === ""
      ? null
      : validInteger(body.categoryId, 1)
        ? body.categoryId
        : null;

  if (
    body.categoryId !== undefined &&
    body.categoryId !== null &&
    body.categoryId !== "" &&
    categoryId === null
  ) {
    return null;
  }

  const stock =
    body.stock === undefined && !isNew
      ? 0
      : validInteger(body.stock, 0, 1_000_000)
        ? body.stock
        : 0;

  const minimumStock =
    body.minimumStock === undefined
      ? 0
      : validInteger(body.minimumStock, 0, 1_000_000)
        ? body.minimumStock
        : -1;

  if (minimumStock < 0) {
    return null;
  }

  const description =
    body.description == null
      ? null
      : typeof body.description === "string"
        ? body.description.trim().slice(0, 2000)
        : null;

  const imageUrl =
    body.imageUrl == null || body.imageUrl === ""
      ? null
      : validText(body.imageUrl, 1, 2000)
        ? body.imageUrl.trim()
        : null;

  return {
    name: body.name.trim(),
    description,
    priceCents,
    costCents,
    categoryId,
    stock,
    minimumStock,
    imageUrl,
    featured: body.featured === true,
    active: body.active !== false,
  };
}

async function categoryExists(
  env: Env,
  categoryId: number
): Promise<boolean> {
  const result = await env.DB.prepare(
    "SELECT id FROM categories WHERE id = ? AND active = 1 LIMIT 1"
  )
    .bind(categoryId)
    .first<{ id: number }>();

  return Boolean(result);
}

async function categorySlugExists(
  env: Env,
  slug: string,
  excludeId?: number
): Promise<boolean> {
  let query = "SELECT id FROM categories WHERE slug = ?";
  const values: unknown[] = [slug];

  if (excludeId !== undefined) {
    query += " AND id != ?";
    values.push(excludeId);
  }

  query += " LIMIT 1";

  const result = await env.DB.prepare(query)
    .bind(...values)
    .first<{ id: number }>();

  return Boolean(result);
}

async function listProducts(
  env: Env,
  includeInactive = false
): Promise<ProductListRow[]> {
  const query = `
    SELECT
      p.id,
      p.name,
      p.description,
      p.price_cents,
      p.cost_cents,
      p.category_id,
      c.name AS category,
      p.stock,
      p.minimum_stock,
      p.image_url,
      p.featured,
      p.active
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    ${includeInactive ? "" : "WHERE p.active = 1"}
    ORDER BY p.featured DESC, p.name COLLATE NOCASE ASC
  `;

  const result = await env.DB.prepare(query).all<ProductListRow>();

  return result.results ?? [];
}
async function readInventoryMovement(
  request: Request
): Promise<InventoryMovementInput | null> {
  const body = await readJson(request);

  if (!body) {
    return null;
  }

  if (!validInteger(body.productId, 1)) {
    return null;
  }

  if (
    typeof body.movementType !== "string" ||
    !MOVEMENT_TYPES.includes(body.movementType as MovementType)
  ) {
    return null;
  }

  if (!validInteger(body.quantity, 1, 1_000_000)) {
    return null;
  }

  let adjustmentDirection:
    | "increase"
    | "decrease"
    | null = null;

  if (body.movementType === "adjustment") {
    if (
      body.adjustmentDirection !== "increase" &&
      body.adjustmentDirection !== "decrease"
    ) {
      return null;
    }

    adjustmentDirection = body.adjustmentDirection;
  }

  const supplierId =
    body.supplierId == null || body.supplierId === ""
      ? null
      : validInteger(body.supplierId, 1)
        ? body.supplierId
        : null;

  if (
    body.supplierId != null &&
    body.supplierId !== "" &&
    supplierId === null
  ) {
    return null;
  }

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
  ) {
    return null;
  }

  let unitCostCents: number | null = null;

  if (body.unitCost !== undefined && body.unitCost !== null && body.unitCost !== "") {
    unitCostCents = moneyToCents(body.unitCost);

    if (unitCostCents === null) {
      return null;
    }
  }

  const note =
    typeof body.note === "string"
      ? body.note.trim().slice(0, 1000)
      : null;

  const lotNumber =
    typeof body.lotNumber === "string"
      ? body.lotNumber.trim().slice(0, 100)
      : null;

  return {
    productId: body.productId,
    movementType: body.movementType as MovementType,
    quantity: body.quantity,
    note,
    adjustmentDirection,
    supplierId,
    lotNumber,
    expirationDate,
    unitCostCents,
  };
}

async function listInventoryMovements(
  env: Env,
  url: URL
): Promise<unknown[]> {
  const productId = url.searchParams.get("productId");
  const movementType = url.searchParams.get("movementType");

  let query = `
    SELECT
      m.id,
      m.product_id,
      p.name AS product_name,
      m.movement_type,
      m.quantity,
      m.previous_stock,
      m.new_stock,
      m.note,
      m.performed_by,
      m.created_at
    FROM inventory_movements m
    INNER JOIN products p ON p.id = m.product_id
    WHERE 1 = 1
  `;

  const values: unknown[] = [];

  if (productId) {
    const parsedId = Number(productId);

    if (!validInteger(parsedId, 1)) {
      return [];
    }

    query += " AND m.product_id = ?";
    values.push(parsedId);
  }

  if (movementType) {
    if (!MOVEMENT_TYPES.includes(movementType as MovementType)) {
      return [];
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

  return result.results ?? [];
}

async function getProduct(
  env: Env,
  productId: number
): Promise<ProductRow | null> {
  return env.DB.prepare(`
    SELECT
      id,
      name,
      description,
      price_cents,
      cost_cents,
      category_id,
      stock,
      minimum_stock,
      image_url,
      featured,
      active
    FROM products
    WHERE id = ?
    LIMIT 1
  `)
    .bind(productId)
    .first<ProductRow>();
}

async function registerInboundMovement(
  env: Env,
  product: ProductRow,
  body: InventoryMovementInput,
  session: AdminSession,
  movementType: "entry" | "return",
  note: string | null
): Promise<boolean> {
  const previousStock = product.stock;
  const newStock = previousStock + body.quantity;

  const batch = await env.DB.batch([
    env.DB.prepare(`
      UPDATE products
      SET stock = stock + ?
      WHERE id = ? AND stock = ?
    `).bind(body.quantity, product.id, previousStock),

    env.DB.prepare(`
      INSERT INTO inventory_lots (
        product_id,
        supplier_id,
        lot_number,
        expiration_date,
        initial_quantity,
        available_quantity,
        unit_cost_cents,
        status,
        is_opening,
        notes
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
      note
    ),

    env.DB.prepare(`
      INSERT INTO inventory_movements (
        product_id,
        movement_type,
        quantity,
        previous_stock,
        new_stock,
        note,
        performed_by,
        created_at
      )
      SELECT ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP
      WHERE EXISTS (
        SELECT 1
        FROM products
        WHERE id = ? AND stock = ?
      )
    `).bind(
      product.id,
      movementType,
      body.quantity,
      previousStock,
      newStock,
      note,
      session.email,
      product.id,
      newStock
    ),

    env.DB.prepare(`
      INSERT INTO inventory_movement_lots (
        movement_id,
        lot_id,
        quantity
      )
      SELECT
        (
          SELECT id
          FROM inventory_movements
          WHERE product_id = ?
            AND movement_type = ?
            AND previous_stock = ?
            AND new_stock = ?
          ORDER BY id DESC
          LIMIT 1
        ),
        (
          SELECT id
          FROM inventory_lots
          WHERE product_id = ?
          ORDER BY id DESC
          LIMIT 1
        ),
        ?
    `).bind(
      product.id,
      movementType,
      previousStock,
      newStock,
      product.id,
      body.quantity
    ),
  ]);

  return batch.every((result) => {
    return result.success && (result.meta?.changes ?? 0) > 0;
  });
}

async function registerOutboundMovement(
  env: Env,
  product: ProductRow,
  body: InventoryMovementInput,
  session: AdminSession,
  movementType: "exit" | "sale" | "damaged" | "expired" | "adjustment",
  note: string | null
): Promise<boolean> {
  if (body.quantity > product.stock) {
    return false;
  }

  const lotsResult = await env.DB.prepare(`
    SELECT
      id,
      product_id,
      available_quantity,
      expiration_date,
      lot_number,
      unit_cost_cents
    FROM inventory_lots
    WHERE product_id = ?
      AND available_quantity > 0
      AND status = 'active'
    ORDER BY
      CASE WHEN expiration_date IS NULL THEN 1 ELSE 0 END,
      expiration_date ASC,
      id ASC
  `)
    .bind(product.id)
    .all<LotRow>();

  const lots = lotsResult.results ?? [];

  let remaining = body.quantity;

  const allocations: Array<{
    lotId: number;
    quantity: number;
  }> = [];

  for (const lot of lots) {
    if (remaining <= 0) {
      break;
    }

    const quantity = Math.min(
      remaining,
      lot.available_quantity
    );

    allocations.push({
      lotId: lot.id,
      quantity,
    });

    remaining -= quantity;
  }

  if (remaining > 0) {
    return false;
  }

  const previousStock = product.stock;
  const newStock = previousStock - body.quantity;

  const statements: D1PreparedStatement[] = [];

  statements.push(
    env.DB.prepare(`
      UPDATE products
      SET stock = stock - ?
      WHERE id = ? AND stock >= ?
    `).bind(body.quantity, product.id, body.quantity)
  );

  for (const allocation of allocations) {
    statements.push(
      env.DB.prepare(`
        UPDATE inventory_lots
        SET
          available_quantity = available_quantity - ?,
          status = CASE
            WHEN available_quantity - ? <= 0 THEN 'depleted'
            ELSE status
          END
        WHERE id = ?
          AND product_id = ?
          AND available_quantity >= ?
      `).bind(
        allocation.quantity,
        allocation.quantity,
        allocation.lotId,
        product.id,
        allocation.quantity
      )
    );
  }

  statements.push(
    env.DB.prepare(`
      INSERT INTO inventory_movements (
        product_id,
        movement_type,
        quantity,
        previous_stock,
        new_stock,
        note,
        performed_by,
        created_at
      )
      SELECT ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP
      WHERE EXISTS (
        SELECT 1
        FROM products
        WHERE id = ? AND stock = ?
      )
    `).bind(
      product.id,
      movementType,
      body.quantity,
      previousStock,
      newStock,
      note,
      session.email,
      product.id,
      newStock
    )
  );

  for (const allocation of allocations) {
    statements.push(
      env.DB.prepare(`
        INSERT INTO inventory_movement_lots (
          movement_id,
          lot_id,
          quantity
        )
      SELECT
        (
          SELECT id
          FROM inventory_movements
          WHERE product_id = ?
            AND movement_type = ?
            AND previous_stock = ?
            AND new_stock = ?
          ORDER BY id DESC
          LIMIT 1
        ),
        ?,
        ?
      `).bind(
        product.id,
        movementType,
        previousStock,
        newStock,
        allocation.lotId,
        allocation.quantity
      )
    );
  }

  const results = await env.DB.batch(statements);

  return results.every((result) => {
    return result.success && (result.meta?.changes ?? 0) > 0;
  });
}
async function adminLogin(
  request: Request,
  env: Env
): Promise<Response> {
  const body = await readJson(request);

  if (
    !body ||
    typeof body.email !== "string" ||
    typeof body.password !== "string"
  ) {
    return jsonError("Introduce el correo y la contraseña.", 400);
  }

  if (
    !env.ADMIN_EMAIL ||
    !env.ADMIN_PASSWORD ||
    !env.ADMIN_SESSION_SECRET ||
    env.ADMIN_SESSION_SECRET.length < 32
  ) {
    return jsonError(
      "La configuración de acceso del administrador está incompleta.",
      500
    );
  }

  if (
    body.email.trim().toLowerCase() !==
      env.ADMIN_EMAIL.trim().toLowerCase() ||
    body.password !== env.ADMIN_PASSWORD
  ) {
    return jsonError("Correo o contraseña incorrectos.", 401);
  }

  const token = await createSession(
    env.ADMIN_EMAIL,
    env.ADMIN_SESSION_SECRET
  );

  return json(
    {
      success: true,
      message: "Sesión iniciada correctamente.",
    },
    200,
    {
      "Set-Cookie": sessionCookie(token),
    }
  );
}

function adminLogout(): Response {
  return json(
    {
      success: true,
      message: "Sesión cerrada correctamente.",
    },
    200,
    {
      "Set-Cookie": expiredSessionCookie(),
    }
  );
}

async function readOrderRequest(
  request: Request
): Promise<OrderRequest | null> {
  const body = await readJson(request);

  if (!body) {
    return null;
  }

  const customerName = body.customerName;
  const phone = body.phone;
  const address = body.address;

  if (
    !validText(customerName, 2, 150) ||
    !validText(phone, 5, 40) ||
    !validText(address, 5, 500)
  ) {
    return null;
  }

  const locality =
    typeof body.locality === "string"
      ? body.locality.trim().slice(0, 150)
      : "";

  const references =
    typeof body.references === "string"
      ? body.references.trim().slice(0, 500)
      : "";

  const deliveryNotes =
    typeof body.deliveryNotes === "string"
      ? body.deliveryNotes.trim().slice(0, 1000)
      : typeof body.instructions === "string"
        ? body.instructions.trim().slice(0, 1000)
        : "";

  const preferredContact =
    typeof body.preferredContact === "string"
      ? body.preferredContact.trim().slice(0, 50)
      : typeof body.contactPreference === "string"
        ? body.contactPreference.trim().slice(0, 50)
        : "";

  const deliveryDate =
    typeof body.deliveryDate === "string" &&
    validDateString(body.deliveryDate)
      ? body.deliveryDate
      : null;

  if (
    body.deliveryDate !== undefined &&
    body.deliveryDate !== null &&
    body.deliveryDate !== "" &&
    deliveryDate === null
  ) {
    return null;
  }

  const shippingCents =
    body.shippingCents === undefined
      ? 0
      : validInteger(body.shippingCents, 0, 100_000_000)
        ? body.shippingCents
        : -1;

  if (shippingCents < 0) {
    return null;
  }

  if (
    !Array.isArray(body.items) ||
    body.items.length === 0 ||
    body.items.length > 100
  ) {
    return null;
  }

  const items: OrderRequest["items"] = [];

  for (const item of body.items) {
    if (
      typeof item !== "object" ||
      item === null ||
      !validInteger(item.productId, 1) ||
      !validInteger(item.quantity, 1, 10_000)
    ) {
      return null;
    }

    const existing = items.find(
      (entry) => entry.productId === item.productId
    );

    if (existing) {
      existing.quantity += item.quantity;

      if (existing.quantity > 10_000) {
        return null;
      }
    } else {
      items.push({
        productId: item.productId,
        quantity: item.quantity,
      });
    }
  }

  return {
    customerName: customerName.trim(),
    phone: phone.trim(),
    address: address.trim(),
    locality,
    references,
    deliveryNotes,
    preferredContact,
    deliveryDate,
    shippingCents,
    items,
  };
}

async function createOrder(
  request: Request,
  env: Env
): Promise<Response> {
  const body = await readOrderRequest(request);

  if (!body) {
    return jsonError(
      "Los datos del pedido están incompletos o no son válidos.",
      400
    );
  }

  const productIds = body.items.map((item) => item.productId);
  const placeholders = productIds.map(() => "?").join(",");

  const productsResult = await env.DB.prepare(`
    SELECT
      id,
      name,
      price_cents,
      stock,
      active
    FROM products
    WHERE id IN (${placeholders})
  `)
    .bind(...productIds)
    .all<OrderProductRow>();

  const products = productsResult.results ?? [];

  if (products.length !== body.items.length) {
    return jsonError(
      "Uno o varios productos del pedido ya no existen.",
      400
    );
  }

  let subtotalCents = 0;

  const orderItems: Array<{
    product: OrderProductRow;
    quantity: number;
    subtotalCents: number;
  }> = [];

  for (const item of body.items) {
    const product = products.find(
      (entry) => entry.id === item.productId
    );

    if (!product || product.active !== 1) {
      return jsonError(
        "Uno de los productos ya no está disponible.",
        409
      );
    }

    if (product.stock < item.quantity) {
      return jsonError(
        `No hay suficiente existencia de ${product.name}.`,
        409
      );
    }

    const itemSubtotal = product.price_cents * item.quantity;

    if (!Number.isSafeInteger(itemSubtotal)) {
      return jsonError("El importe del pedido no es válido.", 400);
    }

    subtotalCents += itemSubtotal;

    orderItems.push({
      product,
      quantity: item.quantity,
      subtotalCents: itemSubtotal,
    });
  }

  const totalCents = subtotalCents + body.shippingCents;

  if (!Number.isSafeInteger(totalCents)) {
    return jsonError("El total del pedido no es válido.", 400);
  }

  const orderNumber = `PED-${Date.now()}-${crypto
    .randomUUID()
    .slice(0, 6)
    .toUpperCase()}`;

  const statements: D1PreparedStatement[] = [];

  statements.push(
    env.DB.prepare(`
      INSERT INTO orders (
        order_number,
        customer_name,
        phone,
        address,
        locality,
        "references",
        delivery_notes,
        preferred_contact,
        delivery_date,
        subtotal_cents,
        shipping_cents,
        total_cents,
        payment_method,
        status,
        created_at
      )
      VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        'cash_on_delivery',
        'new',
        CURRENT_TIMESTAMP
      )
    `).bind(
      orderNumber,
      body.customerName,
      body.phone,
      body.address,
      body.locality,
      body.references,
      body.deliveryNotes,
      body.preferredContact,
      body.deliveryDate,
      subtotalCents,
      body.shippingCents,
      totalCents
    )
  );

  for (const item of orderItems) {
    statements.push(
      env.DB.prepare(`
        INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          quantity,
          unit_price_cents,
          subtotal_cents
        )
        SELECT
          (
            SELECT id
            FROM orders
            WHERE order_number = ?
            LIMIT 1
          ),
          ?, ?, ?, ?, ?
        WHERE EXISTS (
          SELECT 1
          FROM orders
          WHERE order_number = ?
        )
      `).bind(
        orderNumber,
        item.product.id,
        item.product.name,
        item.quantity,
        item.product.price_cents,
        item.subtotalCents,
        orderNumber
      )
    );
  }

  try {
    const results = await env.DB.batch(statements);

    const failed = results.some(
      (result) =>
        !result.success ||
        (result.meta?.changes ?? 0) < 1
    );

    if (failed) {
      return jsonError(
        "No se pudo guardar el pedido. Inténtalo nuevamente.",
        500
      );
    }
  } catch {
    return jsonError(
      "Ocurrió un error al guardar el pedido.",
      500
    );
  }

  return json(
    {
      success: true,
      message: "Pedido reservado correctamente.",
      orderNumber,
      paymentMethod: "cash_on_delivery",
      subtotalCents,
      shippingCents: body.shippingCents,
      totalCents,
      status: "new",
    },
    201
  );
}
async function listAdminOrders(env: Env): Promise<unknown[]> {
  const ordersResult = await env.DB.prepare(`
    SELECT
      id,
      order_number,
      customer_name,
      phone,
      address,
      locality,
      "references",
      delivery_notes,
      preferred_contact,
      delivery_date,
      subtotal_cents,
      shipping_cents,
      total_cents,
      payment_method,
      status,
      created_at
    FROM orders
    ORDER BY id DESC
    LIMIT 500
  `).all<OrderRow>();

  const orders = ordersResult.results ?? [];

  if (orders.length === 0) {
    return [];
  }

  const orderIds = orders.map((order) => order.id);
  const placeholders = orderIds.map(() => "?").join(",");

  const itemsResult = await env.DB.prepare(`
    SELECT
      id,
      order_id,
      product_id,
      product_name,
      quantity,
      unit_price_cents,
      subtotal_cents
    FROM order_items
    WHERE order_id IN (${placeholders})
    ORDER BY id ASC
  `)
    .bind(...orderIds)
    .all<OrderItemRow>();

  const items = itemsResult.results ?? [];

  return orders.map((order) => ({
    ...order,
    items: items.filter(
      (item) => item.order_id === order.id
    ),
  }));
}

async function updateAdminOrderStatus(
  request: Request,
  env: Env,
  orderId: number
): Promise<Response> {
  if (!validInteger(orderId, 1)) {
    return jsonError("El número de pedido no es válido.", 400);
  }

  const body = await readJson(request);

  if (
    !body ||
    typeof body.status !== "string" ||
    !ORDER_STATUSES.includes(body.status as OrderStatus)
  ) {
    return jsonError("El estado del pedido no es válido.", 400);
  }

  const existing = await env.DB.prepare(`
    SELECT id, status
    FROM orders
    WHERE id = ?
    LIMIT 1
  `)
    .bind(orderId)
    .first<{ id: number; status: string }>();

  if (!existing) {
    return jsonError("No se encontró el pedido.", 404);
  }

  const result = await env.DB.prepare(`
    UPDATE orders
    SET status = ?
    WHERE id = ?
  `)
    .bind(body.status, orderId)
    .run();

  if (!result.success || (result.meta?.changes ?? 0) < 1) {
    return jsonError(
      "No se pudo actualizar el estado del pedido.",
      500
    );
  }

  const updated = await env.DB.prepare(`
    SELECT
      id,
      order_number,
      customer_name,
      phone,
      address,
      locality,
      "references",
      delivery_notes,
      preferred_contact,
      delivery_date,
      subtotal_cents,
      shipping_cents,
      total_cents,
      payment_method,
      status,
      created_at
    FROM orders
    WHERE id = ?
    LIMIT 1
  `)
    .bind(orderId)
    .first<OrderRow>();

  return json({
    success: true,
    message: "Estado del pedido actualizado.",
    previousStatus: existing.status,
    order: updated,
  });
}

async function listCategories(
  env: Env,
  includeInactive = false
): Promise<unknown[]> {
  const result = await env.DB.prepare(`
    SELECT
      id,
      name,
      slug,
      description,
      image_url,
      active,
      sort_order
    FROM categories
    ${includeInactive ? "" : "WHERE active = 1"}
    ORDER BY sort_order ASC, name COLLATE NOCASE ASC
  `).all();

  return result.results ?? [];
}

async function createCategory(
  request: Request,
  env: Env
): Promise<Response> {
  const input = await readCategoryInput(request);

  if (!input) {
    return jsonError("Los datos de la categoría no son válidos.", 400);
  }

  if (await categorySlugExists(env, input.slug)) {
    return jsonError(
      "Ya existe una categoría con ese nombre o dirección.",
      409
    );
  }

  try {
    const result = await env.DB.prepare(`
      INSERT INTO categories (
        name,
        slug,
        description,
        image_url,
        active,
        sort_order
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `)
      .bind(
        input.name,
        input.slug,
        input.description,
        input.imageUrl,
        input.active ? 1 : 0,
        input.sortOrder
      )
      .run();

    if (!result.success) {
      return jsonError("No se pudo crear la categoría.", 500);
    }

    return json(
      {
        success: true,
        message: "Categoría creada correctamente.",
        id: result.meta.last_row_id,
      },
      201
    );
  } catch {
    return jsonError(
      "No se pudo crear la categoría. Comprueba que no esté duplicada.",
      409
    );
  }
}

async function updateCategory(
  request: Request,
  env: Env,
  categoryId: number
): Promise<Response> {
  if (!validInteger(categoryId, 1)) {
    return jsonError("El identificador de categoría no es válido.", 400);
  }

  const input = await readCategoryInput(request);

  if (!input) {
    return jsonError("Los datos de la categoría no son válidos.", 400);
  }

  const existing = await env.DB.prepare(`
    SELECT id
    FROM categories
    WHERE id = ?
    LIMIT 1
  `)
    .bind(categoryId)
    .first<{ id: number }>();

  if (!existing) {
    return jsonError("No se encontró la categoría.", 404);
  }

  if (await categorySlugExists(env, input.slug, categoryId)) {
    return jsonError(
      "Ya existe otra categoría con ese nombre o dirección.",
      409
    );
  }

  try {
    const result = await env.DB.prepare(`
      UPDATE categories
      SET
        name = ?,
        slug = ?,
        description = ?,
        image_url = ?,
        active = ?,
        sort_order = ?
      WHERE id = ?
    `)
      .bind(
        input.name,
        input.slug,
        input.description,
        input.imageUrl,
        input.active ? 1 : 0,
        input.sortOrder,
        categoryId
      )
      .run();

    if (!result.success) {
      return jsonError("No se pudo actualizar la categoría.", 500);
    }

    return json({
      success: true,
      message: "Categoría actualizada correctamente.",
    });
  } catch {
    return jsonError("No se pudo actualizar la categoría.", 500);
  }
}

async function deleteCategory(
  env: Env,
  categoryId: number
): Promise<Response> {
  if (!validInteger(categoryId, 1)) {
    return jsonError("El identificador de categoría no es válido.", 400);
  }

  const existing = await env.DB.prepare(`
    SELECT id
    FROM categories
    WHERE id = ?
    LIMIT 1
  `)
    .bind(categoryId)
    .first<{ id: number }>();

  if (!existing) {
    return jsonError("No se encontró la categoría.", 404);
  }

  const products = await env.DB.prepare(`
    SELECT id
    FROM products
    WHERE category_id = ?
    LIMIT 1
  `)
    .bind(categoryId)
    .first<{ id: number }>();

  if (products) {
    return jsonError(
      "Esta categoría tiene productos asociados. Desactívala en lugar de eliminarla.",
      409
    );
  }

  const result = await env.DB.prepare(`
    DELETE FROM categories
    WHERE id = ?
  `)
    .bind(categoryId)
    .run();

  if (!result.success) {
    return jsonError("No se pudo eliminar la categoría.", 500);
  }

  return json({
    success: true,
    message: "Categoría eliminada correctamente.",
  });
}
function formatProduct(product: ProductListRow): Record<string, unknown> {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price_cents / 100,
    cost:
      product.cost_cents === null
        ? null
        : product.cost_cents / 100,
    category: product.category,
    categoryId: product.category_id,
    stock: product.stock,
    minimumStock: product.minimum_stock,
    imageUrl: product.image_url,
    featured: Boolean(product.featured),
    active: Boolean(product.active),
  };
}

async function createProduct(
  request: Request,
  env: Env,
  session: AdminSession
): Promise<Response> {
  const input = await readProductInput(request, true);

  if (!input) {
    return jsonError("Los datos del producto no son válidos.", 400);
  }

  if (
    input.categoryId !== null &&
    !(await categoryExists(env, input.categoryId))
  ) {
    return jsonError("La categoría seleccionada no existe.", 400);
  }

  let productId: number | null = null;

  try {
    const inserted = await env.DB.prepare(`
      INSERT INTO products (
        name,
        description,
        price_cents,
        cost_cents,
        category_id,
        stock,
        minimum_stock,
        image_url,
        featured,
        active
      )
      VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    `)
      .bind(
        input.name,
        input.description,
        input.priceCents,
        input.costCents,
        input.categoryId,
        input.minimumStock,
        input.imageUrl,
        input.featured ? 1 : 0,
        input.active ? 1 : 0
      )
      .run();

    if (!inserted.success || !inserted.meta.last_row_id) {
      return jsonError("No se pudo crear el producto.", 500);
    }

    productId = Number(inserted.meta.last_row_id);

    if (input.stock > 0) {
      const statements = [
        env.DB.prepare(`
          INSERT INTO inventory_lots (
            product_id,
            supplier_id,
            lot_number,
            expiration_date,
            initial_quantity,
            available_quantity,
            unit_cost_cents,
            status,
            is_opening,
            notes
          )
          VALUES (?, NULL, NULL, NULL, ?, ?, ?, 'active', 1, ?)
        `).bind(
          productId,
          input.stock,
          input.stock,
          input.costCents,
          "Existencia inicial del producto"
        ),

        env.DB.prepare(`
          UPDATE products
          SET stock = ?
          WHERE id = ? AND stock = 0
        `).bind(input.stock, productId),

        env.DB.prepare(`
          INSERT INTO inventory_movements (
            product_id,
            movement_type,
            quantity,
            previous_stock,
            new_stock,
            note,
            performed_by,
            created_at
          )
          VALUES (?, 'entry', ?, 0, ?, ?, ?, CURRENT_TIMESTAMP)
        `).bind(
          productId,
          input.stock,
          input.stock,
          "Existencia inicial del producto",
          session.email
        ),

        env.DB.prepare(`
          INSERT INTO inventory_movement_lots (
            movement_id,
            lot_id,
            quantity
          )
          SELECT
            (
              SELECT id
              FROM inventory_movements
              WHERE product_id = ?
              ORDER BY id DESC
              LIMIT 1
            ),
            (
              SELECT id
              FROM inventory_lots
              WHERE product_id = ?
              ORDER BY id DESC
              LIMIT 1
            ),
            ?
        `).bind(productId, productId, input.stock),
      ];

      const results = await env.DB.batch(statements);

      const failed = results.some(
        (result) =>
          !result.success ||
          (result.meta?.changes ?? 0) < 1
      );

      if (failed) {
        await env.DB.prepare(
          "DELETE FROM products WHERE id = ?"
        )
          .bind(productId)
          .run();

        return jsonError(
          "No se pudo registrar la existencia inicial.",
          500
        );
      }
    }

    return json(
      {
        success: true,
        message: "Producto creado correctamente.",
        id: productId,
      },
      201
    );
  } catch {
    if (productId !== null) {
      await env.DB.prepare(
        "DELETE FROM products WHERE id = ?"
      )
        .bind(productId)
        .run()
        .catch(() => undefined);
    }

    return jsonError("Ocurrió un error al crear el producto.", 500);
  }
}

async function updateProduct(
  request: Request,
  env: Env,
  productId: number
): Promise<Response> {
  if (!validInteger(productId, 1)) {
    return jsonError("El identificador del producto no es válido.", 400);
  }

  const input = await readProductInput(request, false);

  if (!input) {
    return jsonError("Los datos del producto no son válidos.", 400);
  }

  const existing = await getProduct(env, productId);

  if (!existing) {
    return jsonError("No se encontró el producto.", 404);
  }

  if (
    input.categoryId !== null &&
    !(await categoryExists(env, input.categoryId))
  ) {
    return jsonError("La categoría seleccionada no existe.", 400);
  }

  try {
    const result = await env.DB.prepare(`
      UPDATE products
      SET
        name = ?,
        description = ?,
        price_cents = ?,
        cost_cents = ?,
        category_id = ?,
        minimum_stock = ?,
        image_url = ?,
        featured = ?,
        active = ?
      WHERE id = ?
    `)
      .bind(
        input.name,
        input.description,
        input.priceCents,
        input.costCents,
        input.categoryId,
        input.minimumStock,
        input.imageUrl,
        input.featured ? 1 : 0,
        input.active ? 1 : 0,
        productId
      )
      .run();

    if (!result.success) {
      return jsonError("No se pudo actualizar el producto.", 500);
    }

    return json({
      success: true,
      message: "Producto actualizado correctamente.",
    });
  } catch {
    return jsonError("Ocurrió un error al actualizar el producto.", 500);
  }
}

async function deactivateProduct(
  env: Env,
  productId: number
): Promise<Response> {
  if (!validInteger(productId, 1)) {
    return jsonError("El identificador del producto no es válido.", 400);
  }

  const result = await env.DB.prepare(`
    UPDATE products
    SET active = 0
    WHERE id = ?
  `)
    .bind(productId)
    .run();

  if (!result.success || (result.meta?.changes ?? 0) < 1) {
    return jsonError("No se encontró el producto.", 404);
  }

  return json({
    success: true,
    message: "Producto desactivado correctamente.",
  });
}

async function createInventoryMovement(
  request: Request,
  env: Env,
  session: AdminSession
): Promise<Response> {
  const body = await readInventoryMovement(request);

  if (!body) {
    return jsonError("Los datos del movimiento no son válidos.", 400);
  }

  const product = await getProduct(env, body.productId);

  if (!product || product.active !== 1) {
    return jsonError("No se encontró un producto activo.", 404);
  }

  let success = false;

  if (
    body.movementType === "entry" ||
    body.movementType === "return" ||
    (
      body.movementType === "adjustment" &&
      body.adjustmentDirection === "increase"
    )
  ) {
    const type =
      body.movementType === "adjustment"
        ? "entry"
        : body.movementType;

    const note =
      body.movementType === "adjustment"
        ? `Ajuste positivo: ${body.note ?? ""}`.trim()
        : body.note;

    success = await registerInboundMovement(
      env,
      product,
      body,
      session,
      type,
      note
    );
  } else {
    const type =
      body.movementType === "adjustment"
        ? "adjustment"
        : body.movementType;

    const note =
      body.movementType === "adjustment"
        ? `Ajuste negativo: ${body.note ?? ""}`.trim()
        : body.note;

    success = await registerOutboundMovement(
      env,
      product,
      body,
      session,
      type,
      note
    );
  }

  if (!success) {
    return jsonError(
      "No se pudo registrar el movimiento. Comprueba las existencias disponibles.",
      409
    );
  }

  return json({
    success: true,
    message: "Movimiento de inventario registrado correctamente.",
  });
}

async function requireAdmin(
  request: Request,
  env: Env
): Promise<AdminSession | null> {
  return getAdminSession(request, env);
}

export default {
  async fetch(
    request: Request,
    env: Env,
    _ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method.toUpperCase();

    try {
      // Comprobación del servidor
      if (path === "/api/health" && method === "GET") {
        return json({
          success: true,
          message: "Servidor funcionando correctamente.",
        });
      }

      // Inicio de sesión
      if (
        path === "/api/admin/login" &&
        method === "POST"
      ) {
        return adminLogin(request, env);
      }

      // Cierre de sesión
      if (
        path === "/api/admin/logout" &&
        method === "POST"
      ) {
        return adminLogout();
      }

      // Comprobación de sesión
      if (
        path === "/api/admin/session" &&
        method === "GET"
      ) {
        const session = await requireAdmin(request, env);

        if (!session) {
          return json({ authenticated: false }, 401);
        }

        return json({
          authenticated: true,
          email: session.email,
        });
      }

      // Crear pedido público
      if (
        path === "/api/orders" &&
        method === "POST"
      ) {
        return createOrder(request, env);
      }

      // Productos públicos
      if (
        path === "/api/products" &&
        method === "GET"
      ) {
        const products = await listProducts(env, false);

        return json(products.map(formatProduct));
      }

      // Categorías públicas
      if (
        path === "/api/categories" &&
        method === "GET"
      ) {
        return json(await listCategories(env, false));
      }

      // A partir de aquí se requiere sesión administrativa
      if (path.startsWith("/api/admin/")) {
        const session = await requireAdmin(request, env);

        if (!session) {
          return jsonError("No autorizado. Inicia sesión.", 401);
        }

        // Pedidos administrativos
        if (
          path === "/api/admin/orders" &&
          method === "GET"
        ) {
          return json(await listAdminOrders(env));
        }

        const orderStatusMatch = path.match(
          /^\/api\/admin\/orders\/(\d+)\/status$/
        );

        if (
          orderStatusMatch &&
          method === "PATCH"
        ) {
          return updateAdminOrderStatus(
            request,
            env,
            Number(orderStatusMatch[1])
          );
        }

        // Categorías administrativas
        if (
          path === "/api/admin/categories" &&
          method === "GET"
        ) {
          return json(await listCategories(env, true));
        }

        if (
          path === "/api/admin/categories" &&
          method === "POST"
        ) {
          return createCategory(request, env);
        }

        const categoryMatch = path.match(
          /^\/api\/admin\/categories\/(\d+)$/
        );

        if (categoryMatch) {
          const categoryId = Number(categoryMatch[1]);

          if (
            method === "PUT" ||
            method === "PATCH"
          ) {
            return updateCategory(
              request,
              env,
              categoryId
            );
          }

          if (method === "DELETE") {
            return deleteCategory(env, categoryId);
          }
        }

        // Productos administrativos
        if (
          path === "/api/admin/products" &&
          method === "GET"
        ) {
          const products = await listProducts(env, true);

          return json(products.map(formatProduct));
        }

        if (
          path === "/api/admin/products" &&
          method === "POST"
        ) {
          return createProduct(request, env, session);
        }

        const productMatch = path.match(
          /^\/api\/admin\/products\/(\d+)$/
        );

        if (productMatch) {
          const productId = Number(productMatch[1]);

          if (
            method === "PUT" ||
            method === "PATCH"
          ) {
            return updateProduct(
              request,
              env,
              productId
            );
          }

          if (method === "DELETE") {
            return deactivateProduct(
              env,
              productId
            );
          }
        }

        // Movimientos de inventario
        if (
          path === "/api/admin/inventory/movements" &&
          method === "GET"
        ) {
          return json(
            await listInventoryMovements(env, url)
          );
        }

        if (
          path === "/api/admin/inventory/movements" &&
          method === "POST"
        ) {
          return createInventoryMovement(
            request,
            env,
            session
          );
        }

        return jsonError(
          "La ruta administrativa solicitada no existe.",
          404
        );
      }

      // Archivos de la aplicación: HTML, CSS, JS, imágenes, etc.
      return env.ASSETS.fetch(request);
    } catch (error) {
      console.error("Worker error:", error);

      return jsonError(
        "Ocurrió un error interno en el servidor.",
        500
      );
    }
  },
};
