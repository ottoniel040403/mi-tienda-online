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
      ...headers,
    },
  });
}

function jsonError(
  message: string,
  status = 400
): Response {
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

function getCookie(
  request: Request,
  name: string
): string | null {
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
  if (
    !env.ADMIN_SESSION_SECRET ||
    env.ADMIN_SESSION_SECRET.length < 32
  ) {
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

  return {
    name,
    slug,
    description,
    imageUrl,
    active: typeof body.active === "boolean" ? body.active : true,
    sortOrder: validInteger(body.sortOrder, 0, 100000)
      ? body.sortOrder
      : 0,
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
      : validInteger(body.stock, 0, 1000000)
        ? body.stock
        : 0;

  const minimumStock =
    body.minimumStock === undefined
      ? 0
      : validInteger(body.minimumStock, 0, 1000000)
        ? body.minimumStock
        : -1;

  if (minimumStock < 0) {
    return null;
  }

  return {
    name: body.name.trim(),
    description:
      typeof body.description === "string"
        ? body.description.trim().slice(0, 2000)
        : null,
    priceCents,
    costCents,
    categoryId,
    stock,
    minimumStock,
    imageUrl:
      typeof body.imageUrl === "string" && body.imageUrl.trim()
        ? body.imageUrl.trim().slice(0, 2000)
        : null,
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

  if (
    !body ||
    !validInteger(body.productId, 1) ||
    typeof body.movementType !== "string" ||
    !MOVEMENT_TYPES.includes(body.movementType as MovementType) ||
    !validInteger(body.quantity, 1, 1000000)
  ) {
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

  if (
    body.unitCost !== undefined &&
    body.unitCost !== null &&
    body.unitCost !== ""
  ) {
    unitCostCents = moneyToCents(body.unitCost);

    if (unitCostCents === null) {
      return null;
    }
  }

  return {
    productId: body.productId,
    movementType: body.movementType as MovementType,
    quantity: body.quantity,
    note:
      typeof body.note === "string"
        ? body.note.trim().slice(0, 1000)
        : null,
    adjustmentDirection,
    supplierId,
    lotNumber:
      typeof body.lotNumber === "string"
        ? body.lotNumber.trim().slice(0, 100)
        : null,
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

  const movementNote =
    `${note ?? ""} [MOV-${crypto.randomUUID()}]`.trim();

  try {
    const results = await env.DB.batch([
      env.DB.prepare(`
        UPDATE products
        SET stock = ?
        WHERE id = ? AND stock = ?
      `).bind(newStock, product.id, previousStock),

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
        movementNote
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
          SELECT 1 FROM products
          WHERE id = ? AND stock = ?
        )
      `).bind(
        product.id,
        movementType,
        body.quantity,
        previousStock,
        newStock,
        movementNote,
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
            WHERE note = ?
            ORDER BY id DESC
            LIMIT 1
          ),
          (
            SELECT id
            FROM inventory_lots
            WHERE product_id = ?
              AND notes = ?
            ORDER BY id DESC
            LIMIT 1
          ),
          ?
      `).bind(
        movementNote,
        product.id,
        movementNote,
        body.quantity
      ),
    ]);

    return results.every(
      (result) =>
        result.success &&
        (result.meta?.changes ?? 0) > 0
    );
  } catch (error) {
    console.error("Error en movimiento de entrada:", error);
    return false;
  }
}

async function registerOutboundMovement(
  env: Env,
  product: ProductRow,
  body: InventoryMovementInput,
  session: AdminSession,
  movementType:
    | "exit"
    | "sale"
    | "damaged"
    | "expired"
    | "adjustment",
  note: string | null
): Promise<boolean> {
  if (body.quantity > product.stock) {
    return false;
  }

  try {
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

    const movementNote =
      `${note ?? ""} [MOV-${crypto.randomUUID()}]`.trim();

    const statements: D1PreparedStatement[] = [];

    statements.push(
      env.DB.prepare(`
        UPDATE products
        SET stock = ?
        WHERE id = ?
          AND stock = ?
          AND stock >= ?
      `).bind(
        newStock,
        product.id,
        previousStock,
        body.quantity
      )
    );

    for (const allocation of allocations) {
      statements.push(
        env.DB.prepare(`
          UPDATE inventory_lots
          SET
            available_quantity = available_quantity - ?,
            status = CASE
              WHEN available_quantity - ? <= 0
                THEN 'depleted'
              ELSE status
            END
          WHERE id = ?
            AND product_id = ?
            AND status = 'active'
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
          SELECT 1 FROM products
          WHERE id = ? AND stock = ?
        )
      `).bind(
        product.id,
        movementType,
        body.quantity,
        previousStock,
        newStock,
        movementNote,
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
              WHERE note = ?
              ORDER BY id DESC
              LIMIT 1
            ),
            ?,
            ?
        `).bind(
          movementNote,
          allocation.lotId,
          allocation.quantity
        )
      );
    }

    const results = await env.DB.batch(statements);

    return results.every(
      (result) =>
        result.success &&
        (result.meta?.changes ?? 0) > 0
    );
  } catch (error) {
    console.error("Error en movimiento de salida:", error);
    return false;
  }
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
    return jsonError(
      "Introduce el correo y la contraseña.",
      400
    );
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
    return jsonError(
      "Correo o contraseña incorrectos.",
      401
    );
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
      : validInteger(body.shippingCents, 0, 100000000)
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
      !validInteger(item.quantity, 1, 10000)
    ) {
      return null;
    }

    const existing = items.find(
      (entry) => entry.productId === item.productId
    );

    if (existing) {
      existing.quantity += item.quantity;

      if (existing.quantity > 10000) {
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
  const orderRequest = await readOrderRequest(request);

  if (!orderRequest) {
    return jsonError(
      "Los datos del pedido no son válidos. Revisa la información e inténtalo nuevamente.",
      400
    );
  }

  try {
    const productRows: ProductRow[] = [];

    for (const item of orderRequest.items) {
      const product = await getProduct(env, item.productId);

      if (!product || !product.active) {
        return jsonError(
          "Uno de los productos ya no está disponible.",
          400
        );
      }

      if (product.stock < item.quantity) {
        return jsonError(
          `No hay existencias suficientes de ${product.name}.`,
          409
        );
      }

      productRows.push(product);
    }

    let subtotalCents = 0;

    const orderNumber =
      `PED-${Date.now()}-${crypto.randomUUID()
        .replace(/-/g, "")
        .slice(0, 8)
        .toUpperCase()}`;

    const statements: D1PreparedStatement[] = [];

    const allocationsByProduct = new Map<
      number,
      Array<{
        lotId: number;
        oldQuantity: number;
        quantity: number;
      }>
    >();

    for (const item of orderRequest.items) {
      const product = productRows.find(
        (entry) => entry.id === item.productId
      );

      if (!product) {
        return jsonError(
          "No se pudo comprobar uno de los productos.",
          400
        );
      }

      subtotalCents +=
        product.price_cents * item.quantity;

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

      let remaining = item.quantity;

      const allocations: Array<{
        lotId: number;
        oldQuantity: number;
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
          oldQuantity: lot.available_quantity,
          quantity,
        });

        remaining -= quantity;
      }

      if (remaining > 0) {
        return jsonError(
          `No se pudieron comprobar los lotes disponibles de ${product.name}. Contacta con la tienda antes de volver a reservar.`,
          409
        );
      }

      allocationsByProduct.set(
        product.id,
        allocations
      );
    }

    const shippingCents = orderRequest.shippingCents;
    const totalCents = subtotalCents + shippingCents;

    statements.push(
      env.DB.prepare(`
        INSERT INTO orders (
          order_number,
          customer_name,
          customer_phone,
          delivery_address,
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
          ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, 'cash_on_delivery',
          'new',
          CURRENT_TIMESTAMP
        )
      `).bind(
        orderNumber,
        orderRequest.customerName,
        orderRequest.phone,
        orderRequest.address,
        orderRequest.locality,
        orderRequest.references,
        orderRequest.deliveryNotes,
        orderRequest.preferredContact,
        orderRequest.deliveryDate,
        subtotalCents,
        shippingCents,
        totalCents
      )
    );

    for (const item of orderRequest.items) {
      const product = productRows.find(
        (entry) => entry.id === item.productId
      );

      if (!product) {
        throw new Error("No se encontró un producto del pedido.");
      }

      const itemSubtotal =
        product.price_cents * item.quantity;

      statements.push(
        env.DB.prepare(`
          INSERT INTO order_items (
            order_id,
            product_id,
            product_name,
            quantity,
            unit_price_cents
          )
          SELECT
            id,
            ?,
            ?,
            ?,
            ?
          FROM orders
          WHERE order_number = ?
        `).bind(
          product.id,
          product.name,
          item.quantity,
          product.price_cents,
          orderNumber
        )
      );

      const newStock = product.stock - item.quantity;
      const movementNote = `Pedido ${orderNumber}`;

      statements.push(
        env.DB.prepare(`
          UPDATE products
          SET stock = ?
          WHERE id = ?
            AND stock = ?
            AND stock >= ?
        `).bind(
          newStock,
          product.id,
          product.stock,
          item.quantity
        )
      );

      const allocations =
        allocationsByProduct.get(product.id) ?? [];

      for (const allocation of allocations) {
        const newLotQuantity =
          allocation.oldQuantity - allocation.quantity;

        statements.push(
          env.DB.prepare(`
            UPDATE inventory_lots
            SET
              available_quantity = ?,
              status = CASE
                WHEN ? <= 0 THEN 'depleted'
                ELSE 'active'
              END
            WHERE id = ?
              AND product_id = ?
              AND available_quantity = ?
              AND status = 'active'
          `).bind(
            newLotQuantity,
            newLotQuantity,
            allocation.lotId,
            product.id,
            allocation.oldQuantity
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
          SELECT
            ?,
            'sale',
            ?,
            ?,
            ?,
            ?,
            'online-order',
            CURRENT_TIMESTAMP
          WHERE EXISTS (
            SELECT 1
            FROM products
            WHERE id = ?
              AND stock = ?
          )
        `).bind(
          product.id,
          item.quantity,
          product.stock,
          newStock,
          movementNote,
          product.id,
          newStock
        )
      );

      for (const allocation of allocations) {
        const newLotQuantity =
          allocation.oldQuantity - allocation.quantity;

        statements.push(
          env.DB.prepare(`
            INSERT INTO inventory_movement_lots (
              movement_id,
              lot_id,
              quantity
            )
            VALUES (
              (
                SELECT id
                FROM inventory_movements
                WHERE product_id = ?
                  AND movement_type = 'sale'
                  AND note = ?
                ORDER BY id DESC
                LIMIT 1
              ),
              (
                SELECT id
                FROM inventory_lots
                WHERE id = ?
                  AND available_quantity = ?
              ),
              ?
            )
          `).bind(
            product.id,
            movementNote,
            allocation.lotId,
            newLotQuantity,
            allocation.quantity
          )
        );
      }
    }

    const results = await env.DB.batch(statements);

    const failed = results.some(
      (result) => !result.success
    );

    if (failed) {
      console.error(
        "No se pudo completar la operación del pedido."
      );

      return jsonError(
        "No se pudo guardar el pedido. No vuelvas a enviarlo todavía; comprueba primero si ya aparece en el panel de administración.",
        500
      );
    }

    const orderResult = await env.DB.prepare(`
      SELECT id
      FROM orders
      WHERE order_number = ?
      LIMIT 1
    `)
      .bind(orderNumber)
      .first<{ id: number }>();

    if (!orderResult) {
      return jsonError(
        "No se pudo confirmar el registro del pedido. Comprueba el panel antes de volver a enviarlo.",
        500
      );
    }

    return json({
      success: true,
      message: "Pedido registrado correctamente.",
      orderNumber,
      orderId: orderResult.id,
      paymentMethod: "Efectivo al recibir",
      subtotalCents,
      shippingCents,
      totalCents,
      status: "new",
    });
  } catch (error) {
    console.error("Error al crear pedido:", error);

    return jsonError(
      "Ocurrió un error al guardar el pedido. Comprueba primero si ya aparece registrado antes de intentarlo nuevamente.",
      500
    );
  }
}

async function listAdminOrders(
  env: Env
): Promise<Response> {
  try {
    const ordersResult = await env.DB.prepare(`
      SELECT
        id,
        order_number,
        customer_name,
        customer_phone AS phone,
        delivery_address AS address,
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
    `).all();

    const orders = ordersResult.results ?? [];

    const result = [];

    for (const order of orders) {
      const itemsResult = await env.DB.prepare(`
        SELECT
          id,
          product_id,
          product_name,
          quantity,
          unit_price_cents,
          quantity * unit_price_cents AS subtotal_cents
        FROM order_items
        WHERE order_id = ?
        ORDER BY id ASC
      `)
        .bind(order.id)
        .all();

      result.push({
        ...order,
        items: itemsResult.results ?? [],
      });
    }

    return json({
      success: true,
      orders: result,
      total: result.length,
    });
  } catch (error) {
    console.error("Error al consultar pedidos:", error);

    return jsonError(
      "No se pudieron cargar los pedidos.",
      500
    );
  }
}

async function updateAdminOrderStatus(
  request: Request,
  env: Env
): Promise<Response> {
  const body = await readJson(request);

  if (
    !body ||
    !validInteger(body.orderId, 1) ||
    typeof body.status !== "string"
  ) {
    return jsonError(
      "Los datos del cambio de estado no son válidos.",
      400
    );
  }

  const allowedStatuses = [
    "new",
    "pending",
    "preparing",
    "ready",
    "assigned",
    "in_transit",
    "delivered",
    "not_delivered",
    "cancelled",
  ];

  if (!allowedStatuses.includes(body.status)) {
    return jsonError(
      "El estado seleccionado no es válido.",
      400
    );
  }

  try {
    const result = await env.DB.prepare(`
      UPDATE orders
      SET status = ?
      WHERE id = ?
    `)
      .bind(body.status, body.orderId)
      .run();

    if (!result.success) {
      return jsonError(
        "No se pudo actualizar el pedido.",
        500
      );
    }

    if ((result.meta?.changes ?? 0) === 0) {
      return jsonError(
        "No se encontró el pedido indicado.",
        404
      );
    }

    return json({
      success: true,
      message: "Estado del pedido actualizado.",
    });
  } catch (error) {
    console.error("Error actualizando estado:", error);

    return jsonError(
      "Ocurrió un error al actualizar el pedido.",
      500
    );
  }
}

async function handleRequest(
  request: Request,
  env: Env
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (path === "/api/health" && method === "GET") {
    return json({
      success: true,
      message: "Servidor funcionando correctamente.",
    });
  }

  if (path === "/api/admin/login" && method === "POST") {
    return adminLogin(request, env);
  }

  if (path === "/api/admin/logout" && method === "POST") {
    return adminLogout();
  }

  if (path === "/api/admin/session" && method === "GET") {
    const session = await getAdminSession(request, env);

    return json({
      success: true,
      authenticated: Boolean(session),
    });
  }

  if (path === "/api/products" && method === "GET") {
    try {
      const products = await listProducts(env);

      return json({
        success: true,
        total: products.length,
        products: products.map((product) =>
          formatProduct(product)
        ),
      });
    } catch (error) {
      console.error("Error cargando productos:", error);

      return jsonError(
        "No se pudieron cargar los productos.",
        500
      );
    }
  }

  if (path === "/api/categories" && method === "GET") {
    try {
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
        WHERE active = 1
        ORDER BY sort_order ASC, name COLLATE NOCASE ASC
      `).all();

      return json({
        success: true,
        categories: result.results ?? [],
      });
    } catch (error) {
      console.error("Error cargando categorías:", error);

      return jsonError(
        "No se pudieron cargar las categorías.",
        500
      );
    }
  }

  if (path === "/api/orders" && method === "POST") {
    return createOrder(request, env);
  }

  const adminSession = await getAdminSession(
    request,
    env
  );

  if (path.startsWith("/api/admin/") && !adminSession) {
    return jsonError(
      "Debes iniciar sesión como administrador.",
      401
    );
  }

  if (
    path === "/api/admin/orders" &&
    method === "GET"
  ) {
    return listAdminOrders(env);
  }

  if (
    path === "/api/admin/orders/status" &&
    method === "PATCH"
  ) {
    return updateAdminOrderStatus(request, env);
  }

  if (
    path === "/api/admin/inventory/movements" &&
    method === "GET"
  ) {
    try {
      const movements = await listInventoryMovements(
        env,
        url
      );

      return json({
        success: true,
        movements,
      });
    } catch (error) {
      console.error("Error consultando movimientos:", error);

      return jsonError(
        "No se pudieron consultar los movimientos.",
        500
      );
    }
  }

  if (
    path === "/api/admin/inventory/movements" &&
    method === "POST"
  ) {
    const body = await readInventoryMovement(request);

    if (!body) {
      return jsonError(
        "Los datos del movimiento no son válidos.",
        400
      );
    }

    const product = await getProduct(
      env,
      body.productId
    );

    if (!product) {
      return jsonError(
        "No se encontró el producto.",
        404
      );
    }

    let movementType:
      | "entry"
      | "return"
      | "exit"
      | "sale"
      | "damaged"
      | "expired"
      | "adjustment";

    let quantity = body.quantity;

    if (body.movementType === "entry") {
      movementType = "entry";
    } else if (body.movementType === "return") {
      movementType = "return";
    } else if (body.movementType === "adjustment") {
      if (body.adjustmentDirection === "increase") {
        movementType = "adjustment";
      } else {
        movementType = "adjustment";
      }
    } else {
      movementType = body.movementType;
    }

    const updatedBody = {
      ...body,
      quantity,
    };

    const isInbound =
      movementType === "entry" ||
      movementType === "return" ||
      (
        movementType === "adjustment" &&
        body.adjustmentDirection === "increase"
      );

    const movementResult = isInbound
      ? await registerInboundMovement(
          env,
          product,
          updatedBody,
          adminSession!,
          movementType as "entry" | "return",
          body.note
        )
      : await registerOutboundMovement(
          env,
          product,
          updatedBody,
          adminSession!,
          movementType as
            | "exit"
            | "sale"
            | "damaged"
            | "expired"
            | "adjustment",
          body.note
        );

    if (!movementResult) {
      return jsonError(
        "No se pudo registrar el movimiento. Comprueba las existencias e inténtalo nuevamente.",
        409
      );
    }

    return json({
      success: true,
      message: "Movimiento de inventario registrado.",
    });
  }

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

      return jsonError(
        "Ocurrió un error interno del servidor.",
        500
      );
    }
  },
};
