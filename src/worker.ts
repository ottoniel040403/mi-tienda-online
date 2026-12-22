export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
  ADMIN_SESSION_SECRET: string;
}

interface ProductRow {
  id: number;
  name: string;
  description: string | null;
  price_cents: number;
  category: string | null;
  category_id?: number | null;
  stock: number;
  cost_cents?: number;
  minimum_stock?: number;
  image_url: string | null;
  featured: number;
  active: number;
}

interface AdminSession {
  email: string;
  exp: number;
}

interface ProductInput {
  name?: string;
  description?: string;
  price?: number;
  cost?: number;
  categoryId?: number | null;
  stock?: number;
  minimumStock?: number;
  imageUrl?: string | null;
  featured?: boolean;
  active?: boolean;
}

interface CategoryInput {
  name?: string;
  slug?: string;
}

type MovementType =
  | "entry"
  | "exit"
  | "sale"
  | "return"
  | "damaged"
  | "expired"
  | "adjustment";

interface InventoryMovementInput {
  productId?: number;
  movementType?: MovementType;
  quantity?: number;
  note?: string;
  adjustmentDirection?: "increase" | "decrease";
  supplierId?: number | null;
  lotNumber?: string | null;
  expirationDate?: string | null;
  unitCost?: number;
}

interface LotRow {
  id: number;
  available_quantity: number;
  expiration_date: string | null;
}

interface OrderRequestItem {
  productId: number;
  quantity: number;
}

interface OrderRequest {
  customerName: string;
  phone: string;
  address: string;
  locality?: string;
  references?: string;
  instructions?: string;
  contactPreference?: string;
  deliveryDate?: string;
  items: OrderRequestItem[];
}

interface OrderProductRow {
  id: number;
  name: string;
  price_cents: number;
  stock: number;
}

interface OrderRow {
  id: number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  locality: string | null;
  delivery_notes: string | null;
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
  product_id: number | null;
  product_name: string;
  quantity: number;
  unit_price_cents: number;
}

const SESSION_COOKIE = "admin_session";
const SESSION_DURATION = 8 * 60 * 60;

const MOVEMENT_TYPES: MovementType[] = [
  "entry",
  "exit",
  "sale",
  "return",
  "damaged",
  "expired",
  "adjustment"
];

function jsonError(message: string, status: number): Response {
  return Response.json(
    { success: false, error: message },
    { status }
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
    .replace(/=+$/, "");
}

function base64UrlDecode(value: string): Uint8Array {
  const base64 = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const padded = base64.padEnd(
    Math.ceil(base64.length / 4) * 4,
    "="
  );

  const binary = atob(padded);

  return Uint8Array.from(
    binary,
    character => character.charCodeAt(0)
  );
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
    exp: Math.floor(Date.now() / 1000) + SESSION_DURATION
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

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const bytes = base64UrlDecode(signature);
    const buffer = new ArrayBuffer(bytes.byteLength);

    new Uint8Array(buffer).set(bytes);

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      buffer,
      new TextEncoder().encode(payload)
    );

    if (!valid) return null;

    const session = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payload))
    ) as AdminSession;

    if (
      typeof session.email !== "string" ||
      typeof session.exp !== "number" ||
      session.exp <= Math.floor(Date.now() / 1000)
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
  const cookies = request.headers.get("Cookie") ?? "";

  for (const cookie of cookies.split(";")) {
    const separator = cookie.indexOf("=");

    if (separator === -1) continue;

    if (cookie.slice(0, separator).trim() === name) {
      return cookie.slice(separator + 1).trim();
    }
  }

  return null;
}

async function getAdminSession(
  request: Request,
  env: Env
): Promise<AdminSession | null> {
  const token = getCookie(request, SESSION_COOKIE);

  if (!token || !env.ADMIN_SESSION_SECRET) {
    return null;
  }

  return verifySession(token, env.ADMIN_SESSION_SECRET);
}

function sessionCookie(token: string): string {
  return [
    `${SESSION_COOKIE}=${token}`,
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Path=/",
    `Max-Age=${SESSION_DURATION}`
  ].join("; ");
}

function expiredSessionCookie(): string {
  return [
    `${SESSION_COOKIE}=`,
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Path=/",
    "Max-Age=0"
  ].join("; ");
}

function validText(
  value: unknown,
  maxLength: number
): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maxLength
  );
}

function validInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function validPrice(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 10000000
  );
}

function createSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150);
}

async function readCategoryInput(
  request: Request
): Promise<CategoryInput | null> {
  try {
    const body = await request.json() as CategoryInput;

    if (!validText(body.name, 100)) return null;

    if (
      body.slug !== undefined &&
      !validText(body.slug, 150)
    ) {
      return null;
    }

    const slug = createSlug(body.slug ?? body.name);

    if (!slug) return null;

    return {
      name: body.name.trim(),
      slug
    };
  } catch {
    return null;
  }
}

async function categorySlugExists(
  env: Env,
  slug: string,
  excludeId?: number
): Promise<boolean> {
  const sql = excludeId === undefined
    ? "SELECT id FROM categories WHERE slug = ?"
    : "SELECT id FROM categories WHERE slug = ? AND id != ?";

  const query = env.DB.prepare(sql);

  const result = excludeId === undefined
    ? await query.bind(slug).first()
    : await query.bind(slug, excludeId).first();

  return result !== null;
}

async function readProductInput(
  request: Request
): Promise<ProductInput | null> {
  try {
    const body = await request.json() as ProductInput;

    if (!validText(body.name, 150)) return null;
    if (!validPrice(body.price)) return null;
    if (!validInteger(body.stock)) return null;

    if (
      body.description !== undefined &&
      typeof body.description !== "string"
    ) {
      return null;
    }

    if (
      body.cost !== undefined &&
      !validPrice(body.cost)
    ) {
      return null;
    }

    if (
      body.minimumStock !== undefined &&
      !validInteger(body.minimumStock)
    ) {
      return null;
    }

    if (
      body.categoryId !== undefined &&
      body.categoryId !== null &&
      (
        !validInteger(body.categoryId) ||
        body.categoryId === 0
      )
    ) {
      return null;
    }

    if (
      body.imageUrl !== undefined &&
      body.imageUrl !== null &&
      typeof body.imageUrl !== "string"
    ) {
      return null;
    }

    if (
      body.featured !== undefined &&
      typeof body.featured !== "boolean"
    ) {
      return null;
    }

    if (
      body.active !== undefined &&
      typeof body.active !== "boolean"
    ) {
      return null;
    }

    return body;
  } catch {
    return null;
  }
}

async function categoryExists(
  env: Env,
  categoryId: number | null | undefined
): Promise<boolean> {
  if (categoryId === null || categoryId === undefined) {
    return true;
  }

  const category = await env.DB.prepare(
    "SELECT id FROM categories WHERE id = ? AND active = 1"
  )
    .bind(categoryId)
    .first();

  return category !== null;
}

async function listProducts(
  env: Env,
  includeInactive = false
) {
  const sql = `
    SELECT
      p.id,
      p.name,
      p.description,
      p.price_cents,
      p.cost_cents,
      p.minimum_stock,
      p.category_id,
      c.name AS category,
      p.stock,
      p.image_url,
      p.featured,
      p.active
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ${includeInactive
      ? ""
      : "WHERE p.active = 1 AND (c.active = 1 OR c.id IS NULL)"}
    ORDER BY p.featured DESC, p.name ASC
  `;

  const result = await env.DB.prepare(sql).all<ProductRow>();

  return result.results.map(product => ({
    id: product.id,
    name: product.name,
    description: product.description ?? "",
    price: product.price_cents / 100,
    cost: (product.cost_cents ?? 0) / 100,
    categoryId: product.category_id ?? null,
    category: product.category ?? "Otros productos",
    stock: product.stock,
    minimumStock: product.minimum_stock ?? 0,
    imageUrl: product.image_url,
    featured: product.featured === 1,
    active: product.active === 1
  }));
}

// VALIDAR MOVIMIENTO DE INVENTARIO

async function readInventoryMovement(
  request: Request
): Promise<InventoryMovementInput | null> {
  try {
    const body = await request.json() as InventoryMovementInput;

    if (
      !Number.isSafeInteger(body.productId) ||
      !body.productId ||
      body.productId <= 0
    ) {
      return null;
    }

    if (
      !body.movementType ||
      !MOVEMENT_TYPES.includes(body.movementType)
    ) {
      return null;
    }

    if (
      !Number.isSafeInteger(body.quantity) ||
      !body.quantity ||
      body.quantity <= 0 ||
      body.quantity > 1000000
    ) {
      return null;
    }

    if (
      body.note !== undefined &&
      (
        typeof body.note !== "string" ||
        body.note.length > 500
      )
    ) {
      return null;
    }

    if (
      body.movementType === "adjustment" &&
      body.adjustmentDirection !== "increase" &&
      body.adjustmentDirection !== "decrease"
    ) {
      return null;
    }

    if (
      body.supplierId !== undefined &&
      body.supplierId !== null &&
      (
        !Number.isSafeInteger(body.supplierId) ||
        body.supplierId <= 0
      )
    ) {
      return null;
    }

    if (
      body.lotNumber !== undefined &&
      body.lotNumber !== null &&
      (
        typeof body.lotNumber !== "string" ||
        body.lotNumber.length > 100
      )
    ) {
      return null;
    }

    if (
      body.expirationDate !== undefined &&
      body.expirationDate !== null &&
      (
        typeof body.expirationDate !== "string" ||
        !validDateString(body.expirationDate)
      )
    ) {
      return null;
    }

    if (
      body.unitCost !== undefined &&
      !validPrice(body.unitCost)
    ) {
      return null;
    }

    return body;
  } catch {
    return null;
  }
}

// HISTORIAL DE MOVIMIENTOS

async function listInventoryMovements(
  env: Env,
  url: URL
) {
  const productId = url.searchParams.get("productId");
  const movementType = url.searchParams.get("movementType");

  const limitValue = Number(
    url.searchParams.get("limit") ?? "100"
  );

  const limit = Number.isSafeInteger(limitValue)
    ? Math.min(Math.max(limitValue, 1), 500)
    : 100;

  let sql = `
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

  const values: (string | number)[] = [];

  if (productId !== null) {
    const id = Number(productId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new Error("Identificador de producto no válido.");
    }

    sql += " AND m.product_id = ?";
    values.push(id);
  }

  if (movementType !== null) {
    if (!MOVEMENT_TYPES.includes(movementType as MovementType)) {
      throw new Error("Tipo de movimiento no válido.");
    }

    sql += " AND m.movement_type = ?";
    values.push(movementType);
  }

  sql += " ORDER BY m.created_at DESC, m.id DESC LIMIT ?";
  values.push(limit);

  const result = await env.DB.prepare(sql)
    .bind(...values)
    .all();

  return result.results;
}

// REGISTRAR ENTRADAS Y DEVOLUCIONES

async function registerInboundMovement(
  env: Env,
  product: {
    id: number;
    name: string;
    stock: number;
    cost_cents: number;
  },
  body: InventoryMovementInput,
  session: AdminSession,
  type: MovementType,
  note: string | null
): Promise<Response> {
  const quantity = body.quantity!;
  const previousStock = product.stock;
  const newStock = previousStock + quantity;

  if (!Number.isSafeInteger(newStock)) {
    return jsonError(
      "La cantidad resultante supera el límite permitido.",
      400
    );
  }

  const supplierId = body.supplierId ?? null;

  if (supplierId !== null) {
    const supplier = await env.DB.prepare(
      "SELECT id FROM suppliers WHERE id = ? AND active = 1"
    )
      .bind(supplierId)
      .first();

    if (!supplier) {
      return jsonError(
        "El proveedor no existe o está inactivo.",
        400
      );
    }
  }

  const unitCost = Math.round(
    (body.unitCost ?? product.cost_cents / 100) * 100
  );

  const lotNumber = body.lotNumber?.trim() || null;
  const expirationDate = body.expirationDate ?? null;

  try {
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
        VALUES (?, ?, ?, ?, ?, ?, ?, 'active', 0, ?)
      `).bind(
        product.id,
        supplierId,
        lotNumber,
        expirationDate,
        quantity,
        quantity,
        unitCost,
        note
      ),

      env.DB.prepare(`
        UPDATE products
        SET
          stock = stock + ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND stock = ?
      `).bind(
        quantity,
        product.id,
        previousStock
      ),

      env.DB.prepare(`
        INSERT INTO inventory_movements (
          product_id,
          movement_type,
          quantity,
          previous_stock,
          new_stock,
          note,
          performed_by
        )
        SELECT ?, ?, ?, ?, ?, ?, ?
        WHERE changes() = 1
      `).bind(
        product.id,
        type,
        quantity,
        previousStock,
        newStock,
        note,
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
              AND is_opening = 0
            ORDER BY id DESC
            LIMIT 1
          ),
          ?
        WHERE changes() = 1
      `).bind(
        product.id,
        product.id,
        quantity
      )
    ];

    const results = await env.DB.batch(statements);

    if (
      results[0].meta.changes !== 1 ||
      results[1].meta.changes !== 1 ||
      results[2].meta.changes !== 1 ||
      results[3].meta.changes !== 1
    ) {
      return jsonError(
        "No se pudo confirmar la entrada. Comprueba el inventario antes de volver a intentarlo.",
        409
      );
    }

    return Response.json({
      success: true,
      message: "Entrada registrada y lote creado correctamente.",
      movement: {
        productId: product.id,
        productName: product.name,
        movementType: type,
        quantity,
        previousStock,
        newStock,
        note,
        performedBy: session.email
      }
    }, { status: 201 });
  } catch (error) {
    console.error("Error registrando entrada:", error);

    return jsonError(
      "La entrada no pudo completarse. Comprueba el inventario antes de volver a intentarlo.",
      409
    );
  }
}

// REGISTRAR SALIDAS: CONSUMIR LOTES POR FEFO

async function registerOutboundMovement(
  env: Env,
  product: {
    id: number;
    name: string;
    stock: number;
  },
  body: InventoryMovementInput,
  session: AdminSession,
  type: MovementType,
  note: string | null
): Promise<Response> {
  const quantity = body.quantity!;
  const previousStock = product.stock;
  const newStock = previousStock - quantity;

  if (newStock < 0) {
    return jsonError(
      `Stock insuficiente. Disponible: ${previousStock}. Solicitado: ${quantity}.`,
      409
    );
  }

  let expiryCondition = "";

  if (type === "expired") {
    expiryCondition =
      "AND expiration_date IS NOT NULL AND expiration_date <= date('now')";
  } else if (type === "sale" || type === "exit") {
    expiryCondition =
      "AND (expiration_date IS NULL OR expiration_date > date('now'))";
  }

  const lotsResult = await env.DB.prepare(`
    SELECT
      id,
      available_quantity,
      expiration_date
    FROM inventory_lots
    WHERE product_id = ?
      AND status = 'active'
      AND available_quantity > 0
      ${expiryCondition}
    ORDER BY
      CASE WHEN expiration_date IS NULL THEN 1 ELSE 0 END,
      expiration_date ASC,
      received_at ASC,
      id ASC
  `)
    .bind(product.id)
    .all<LotRow>();

  let remaining = quantity;

  const allocations: Array<{
    id: number;
    quantity: number;
  }> = [];

  for (const lot of lotsResult.results) {
    if (remaining <= 0) break;

    const take = Math.min(
      lot.available_quantity,
      remaining
    );

    allocations.push({
      id: lot.id,
      quantity: take
    });

    remaining -= take;
  }

  if (remaining > 0) {
    return jsonError(
      type === "expired"
        ? "No hay suficientes unidades vencidas disponibles en los lotes."
        : "Los lotes disponibles no contienen suficientes unidades para esta operación.",
      409
    );
  }

  const caseExpression = allocations
    .map(item => `WHEN ${item.id} THEN ${item.quantity}`)
    .join(" ");

  const ids = allocations
    .map(item => item.id)
    .join(",");

  const lotUpdate = env.DB.prepare(`
    UPDATE inventory_lots
    SET
      available_quantity = available_quantity -
        CASE id ${caseExpression} ELSE 0 END,
      status = CASE
        WHEN available_quantity -
          CASE id ${caseExpression} ELSE 0 END = 0
        THEN 'closed'
        ELSE status
      END,
      updated_at = CURRENT_TIMESTAMP
    WHERE product_id = ?
      AND id IN (${ids})
      AND status = 'active'
      AND available_quantity >=
        CASE id ${caseExpression} ELSE 0 END
      AND (
        SELECT COUNT(*)
        FROM inventory_lots
        WHERE product_id = ?
          AND id IN (${ids})
          AND status = 'active'
          AND available_quantity >=
            CASE id ${caseExpression} ELSE 0 END
          ${expiryCondition}
      ) = ${allocations.length}
  `).bind(
    product.id,
    product.id
  );

  const productUpdate = env.DB.prepare(`
    UPDATE products
    SET
      stock = stock - ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
      AND stock = ?
      AND stock >= ?
      AND changes() = ?
  `).bind(
    quantity,
    product.id,
    previousStock,
    quantity,
    allocations.length
  );

  const movementInsert = env.DB.prepare(`
    INSERT INTO inventory_movements (
      product_id,
      movement_type,
      quantity,
      previous_stock,
      new_stock,
      note,
      performed_by
    )
    SELECT ?, ?, ?, ?, ?, ?, ?
    WHERE changes() = 1
  `).bind(
    product.id,
    type,
    quantity,
    previousStock,
    newStock,
    note,
    session.email
  );

  const statements = [
    lotUpdate,
    productUpdate,
    movementInsert
  ];

  allocations.forEach((allocation, index) => {
    if (index === 0) {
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
              ORDER BY id DESC
              LIMIT 1
            ),
            ?,
            ?
          WHERE changes() = 1
        `).bind(
          product.id,
          allocation.id,
          allocation.quantity
        )
      );
    } else {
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
              ORDER BY id DESC
              LIMIT 1
            ),
            ?,
            ?
          WHERE EXISTS (
            SELECT 1
            FROM inventory_movements
            WHERE product_id = ?
              AND movement_type = ?
              AND created_at >= datetime('now', '-1 minute')
            ORDER BY id DESC
            LIMIT 1
          )
        `).bind(
          product.id,
          allocation.id,
          allocation.quantity,
          product.id,
          type
        )
      );
    }
  });

  try {
    const results = await env.DB.batch(statements);

    if (
      results[0].meta.changes !== allocations.length ||
      results[1].meta.changes !== 1 ||
      results[2].meta.changes !== 1 ||
      results.slice(3).some(
        result => result.meta.changes !== 1
      )
    ) {
      return jsonError(
        "No se pudo confirmar la salida. Comprueba el inventario antes de volver a intentarlo.",
        409
      );
    }

    return Response.json({
      success: true,
      message: "Movimiento registrado y lotes actualizados correctamente.",
      movement: {
        productId: product.id,
        productName: product.name,
        movementType: type,
        quantity,
        previousStock,
        newStock,
        note,
        performedBy: session.email,
        lots: allocations
      }
    }, { status: 201 });
  } catch (error) {
    console.error("Error registrando salida:", error);

    return jsonError(
      "La salida no pudo completarse. Comprueba el inventario antes de volver a intentarlo.",
      409
    );
  }
}

// VALIDAR FECHA

function validDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// CREAR PEDIDO

async function createOrder(
  request: Request,
  env: Env
): Promise<Response> {
  if (
    !(request.headers.get("Content-Type") ?? "")
      .toLowerCase()
      .includes("application/json")
  ) {
    return jsonError(
      "Formato de solicitud no válido.",
      415
    );
  }

  let body: OrderRequest;

  try {
    body = await request.json() as OrderRequest;
  } catch {
    return jsonError(
      "El contenido del pedido no es válido.",
      400
    );
  }

  if (!body || typeof body !== "object") {
    return jsonError(
      "El contenido del pedido no es válido.",
      400
    );
  }

  const customerName = body.customerName?.trim();
  const phone = body.phone?.trim();
  const address = body.address?.trim();
  const locality = body.locality?.trim() || "";
  const references = body.references?.trim() || "";
  const instructions = body.instructions?.trim() || "";
  const contactPreference =
    body.contactPreference?.trim() || "";
  const deliveryDate = body.deliveryDate?.trim() || "";

  if (!validText(customerName, 150)) {
    return jsonError(
      "Introduce el nombre completo del cliente.",
      400
    );
  }

  if (!validText(phone, 40)) {
    return jsonError(
      "Introduce un teléfono válido.",
      400
    );
  }

  if (!validText(address, 300)) {
    return jsonError(
      "Introduce una dirección válida.",
      400
    );
  }

  if (
    locality.length > 120 ||
    references.length > 500 ||
    instructions.length > 500 ||
    contactPreference.length > 30
  ) {
    return jsonError(
      "Uno de los campos supera la longitud permitida.",
      400
    );
  }

  if (
    deliveryDate &&
    !validDateString(deliveryDate)
  ) {
    return jsonError(
      "La fecha de entrega no es válida.",
      400
    );
  }

  if (
    !Array.isArray(body.items) ||
    body.items.length < 1 ||
    body.items.length > 30
  ) {
    return jsonError(
      "El pedido debe contener entre 1 y 30 productos.",
      400
    );
  }

  const seenProducts = new Set<number>();

  const validatedItems: Array<{
    product: OrderProductRow;
    quantity: number;
  }> = [];

  let subtotalCents = 0;

  for (const item of body.items) {
    if (
      !item ||
      !Number.isSafeInteger(item.productId) ||
      item.productId <= 0 ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    ) {
      return jsonError(
        "Hay un producto o una cantidad inválida.",
        400
      );
    }

    if (seenProducts.has(item.productId)) {
      return jsonError(
        "El pedido contiene productos duplicados.",
        400
      );
    }

    seenProducts.add(item.productId);

    const product = await env.DB.prepare(`
      SELECT
        p.id,
        p.name,
        p.price_cents,
        p.stock
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.id = ?
        AND p.active = 1
        AND (
          p.category_id IS NULL OR
          c.active = 1
        )
    `)
      .bind(item.productId)
      .first<OrderProductRow>();

    if (!product) {
      return jsonError(
        "Uno de los productos ya no está disponible.",
        409
      );
    }

    if (product.stock < item.quantity) {
      return jsonError(
        `No hay existencias suficientes de ${product.name}.`,
        409
      );
    }

    if (
      !Number.isSafeInteger(product.price_cents) ||
      product.price_cents < 0
    ) {
      return jsonError(
        "El precio de un producto no es válido.",
        500
      );
    }

    subtotalCents +=
      product.price_cents * item.quantity;

    if (!Number.isSafeInteger(subtotalCents)) {
      return jsonError(
        "El total del pedido supera el límite permitido.",
        400
      );
    }

    validatedItems.push({
      product,
      quantity: item.quantity
    });
  }

  const orderNumber =
    `PED-${Date.now()}-${crypto.randomUUID()
      .slice(0, 8)
      .toUpperCase()}`;

  const deliveryNotes = JSON.stringify({
    references,
    instructions,
    contactPreference,
    deliveryDate
  });

  const statements = [
    env.DB.prepare(`
      INSERT INTO orders (
        order_number,
        customer_name,
        customer_phone,
        delivery_address,
        locality,
        delivery_notes,
        subtotal_cents,
        shipping_cents,
        total_cents,
        payment_method,
        status
      )
      VALUES (
        ?, ?, ?, ?, ?, ?, ?, 0, ?,
        'cash_on_delivery',
        'new'
      )
    `).bind(
      orderNumber,
      customerName,
      phone,
      address,
      locality || null,
      deliveryNotes,
      subtotalCents,
      subtotalCents
    ),

    ...validatedItems.map(({ product, quantity }) =>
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
        quantity,
        product.price_cents,
        orderNumber
      )
    )
  ];

  try {
    const results = await env.DB.batch(statements);

    if (
      results.length !== statements.length ||
      results.some(result => result.meta.changes !== 1)
    ) {
      return jsonError(
        "No se pudo confirmar el registro completo del pedido.",
        500
      );
    }

    const savedOrder = await env.DB.prepare(`
      SELECT id, order_number
      FROM orders
      WHERE order_number = ?
    `)
      .bind(orderNumber)
      .first<{
        id: number;
        order_number: string;
      }>();

    if (!savedOrder) {
      return jsonError(
        "No se pudo verificar el pedido guardado.",
        500
      );
    }

    return Response.json({
      success: true,
      message: "Solicitud de pedido registrada.",
      order: {
        id: savedOrder.id,
        orderNumber: savedOrder.order_number,
        status: "new",
        subtotal: subtotalCents / 100,
        shipping: 0,
        total: subtotalCents / 100,
        paymentMethod: "Efectivo al recibir",
        deliveryDate
      }
    }, { status: 201 });
  } catch (error) {
    console.error("Error guardando pedido:", error);

    return jsonError(
      "No se pudo registrar el pedido.",
      500
    );
  }
}

// CONSULTAR PEDIDOS DESDE ADMINISTRACIÓN

async function listAdminOrders(
  env: Env
): Promise<Response> {
  try {
    const ordersResult = await env.DB.prepare(`
      SELECT
        id,
        order_number,
        customer_name,
        customer_phone,
        delivery_address,
        locality,
        delivery_notes,
        subtotal_cents,
        shipping_cents,
        total_cents,
        payment_method,
        status,
        created_at
      FROM orders
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    `).all<OrderRow>();

    const orders = ordersResult.results ?? [];

    const itemsResult = await env.DB.prepare(`
      SELECT
        oi.id,
        oi.order_id,
        oi.product_id,
        oi.product_name,
        oi.quantity,
        oi.unit_price_cents
      FROM order_items oi
      INNER JOIN orders o ON o.id = oi.order_id
      WHERE o.id IN (
        SELECT id
        FROM orders
        ORDER BY created_at DESC, id DESC
        LIMIT 100
      )
      ORDER BY oi.id ASC
    `).all<OrderItemRow>();

    const itemsByOrder =
      new Map<number, OrderItemRow[]>();

    for (const item of itemsResult.results ?? []) {
      const current =
        itemsByOrder.get(item.order_id) ?? [];

      current.push(item);
      itemsByOrder.set(item.order_id, current);
    }

    return Response.json({
      success: true,
      total: orders.length,
      orders: orders.map(order => ({
        ...order,
        subtotal: order.subtotal_cents / 100,
        shipping: order.shipping_cents / 100,
        total: order.total_cents / 100,
        items: itemsByOrder.get(order.id) ?? []
      }))
    });
  } catch (error) {
    console.error(
      "Error consultando pedidos:",
      error
    );

    return jsonError(
      "No se pudieron consultar los pedidos.",
      500
    );
  }
}

// WORKER PRINCIPAL

export default {
  async fetch(
    request: Request,
    env: Env
  ): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // SALUD DE LA BASE DE DATOS

    if (path === "/api/health") {
      if (method !== "GET") {
        return jsonError(
          "Método no permitido.",
          405
        );
      }

      try {
        const result = await env.DB.prepare(
          "SELECT 1 AS connection"
        ).first<{ connection: number }>();

        if (result?.connection !== 1) {
          throw new Error(
            "Respuesta inesperada de D1."
          );
        }

        return Response.json({
          success: true,
          message:
            "Conexión con Cloudflare D1 establecida.",
          database: "tienda-online",
          connected: true
        });
      } catch (error) {
        return Response.json({
          success: false,
          message: "No se pudo conectar con D1.",
          connected: false,
          error:
            error instanceof Error
              ? error.message
              : "Error desconocido"
        }, { status: 500 });
      }
    }

    // LOGIN

    if (path === "/api/admin/login") {
      if (method !== "POST") {
        return jsonError(
          "Método no permitido.",
          405
        );
      }

      try {
        if (
          !env.ADMIN_EMAIL ||
          !env.ADMIN_PASSWORD ||
          !env.ADMIN_SESSION_SECRET ||
          env.ADMIN_SESSION_SECRET.length < 32
        ) {
          return jsonError(
            "La autenticación del administrador no está configurada correctamente.",
            500
          );
        }

        const contentType =
          request.headers.get("Content-Type") ?? "";

        if (
          !contentType
            .toLowerCase()
            .includes("application/json")
        ) {
          return jsonError(
            "Formato de solicitud no válido.",
            415
          );
        }

        const body = await request.json() as {
          email?: string;
          password?: string;
        };

        const email =
          body.email?.trim().toLowerCase();

        const password = body.password;

        if (
          !email ||
          typeof password !== "string" ||
          !password
        ) {
          return jsonError(
            "Debes introducir el correo y la contraseña.",
            400
          );
        }

        const expectedEmail =
          env.ADMIN_EMAIL.trim().toLowerCase();

        if (
          email !== expectedEmail ||
          password !== env.ADMIN_PASSWORD
        ) {
          return jsonError(
            "Correo electrónico o contraseña incorrectos.",
            401
          );
        }

        const token = await createSession(
          expectedEmail,
          env.ADMIN_SESSION_SECRET
        );

        return Response.json(
          {
            success: true,
            message: "Sesión iniciada."
          },
          {
            headers: {
              "Set-Cookie": sessionCookie(token)
            }
          }
        );
      } catch {
        return jsonError(
          "No se pudo procesar el inicio de sesión.",
          400
        );
      }
    }

    // COMPROBAR SESIÓN

    if (path === "/api/admin/session") {
      if (method !== "GET") {
        return jsonError(
          "Método no permitido.",
          405
        );
      }

      const session =
        await getAdminSession(request, env);

      return Response.json({
        success: true,
        authenticated: Boolean(session),
        ...(session
          ? { email: session.email }
          : {})
      });
    }

    // CERRAR SESIÓN

    if (path === "/api/admin/logout") {
      if (method !== "POST") {
        return jsonError(
          "Método no permitido.",
          405
        );
      }

      return Response.json(
        {
          success: true,
          message: "Sesión cerrada."
        },
        {
          headers: {
            "Set-Cookie": expiredSessionCookie()
          }
        }
      );
    }

    // CREAR PEDIDO DESDE LA TIENDA

    if (path === "/api/orders") {
      if (method !== "POST") {
        return jsonError(
          "Método no permitido.",
          405
        );
      }

      return createOrder(request, env);
    }

    // CONSULTAR PEDIDOS DESDE ADMINISTRACIÓN

    if (path === "/api/admin/orders") {
      const session =
        await getAdminSession(request, env);

      if (!session) {
        return jsonError(
          "Debes iniciar sesión como administrador.",
          401
        );
      }

      if (method !== "GET") {
        return jsonError(
          "Método no permitido.",
          405
        );
      }

      return listAdminOrders(env);
    }

    // CATEGORÍAS PÚBLICAS

    if (
      path === "/api/categories" &&
      method === "GET"
    ) {
      try {
        const result = await env.DB.prepare(`
          SELECT id, name, slug
          FROM categories
          WHERE active = 1
          ORDER BY name ASC
        `).all();

        return Response.json({
          success: true,
          categories: result.results
        });
      } catch {
        return jsonError(
          "No se pudieron consultar las categorías.",
          500
        );
      }
    }

    // ADMINISTRACIÓN DE CATEGORÍAS

    if (
      path === "/api/admin/categories" ||
      path.startsWith("/api/admin/categories/")
    ) {
      const session =
        await getAdminSession(request, env);

      if (!session) {
        return jsonError(
          "Debes iniciar sesión como administrador.",
          401
        );
      }

      if (
        path === "/api/admin/categories" &&
        method === "GET"
      ) {
        try {
          const result = await env.DB.prepare(`
            SELECT
              c.id,
              c.name,
              c.slug,
              c.active,
              c.created_at,
              COUNT(p.id) AS product_count
            FROM categories c
            LEFT JOIN products p
              ON p.category_id = c.id
            GROUP BY c.id
            ORDER BY c.name ASC
          `).all();

          return Response.json({
            success: true,
            total: result.results.length,
            categories: result.results
          });
        } catch {
          return jsonError(
            "No se pudieron consultar las categorías.",
            500
          );
        }
      }

      if (
        path === "/api/admin/categories" &&
        method === "POST"
      ) {
        try {
          const body =
            await readCategoryInput(request);

          if (!body) {
            return jsonError(
              "Introduce un nombre de categoría válido.",
              400
            );
          }

          if (
            await categorySlugExists(
              env,
              body.slug!
            )
          ) {
            return jsonError(
              "Ya existe una categoría con ese identificador.",
              409
            );
          }

          const result = await env.DB.prepare(`
            INSERT INTO categories (
              name,
              slug,
              active
            )
            VALUES (?, ?, 1)
          `)
            .bind(body.name!, body.slug!)
            .run();

          return Response.json({
            success: true,
            message:
              "Categoría creada correctamente.",
            id: result.meta.last_row_id
          }, { status: 201 });
        } catch {
          return jsonError(
            "No se pudo crear la categoría.",
            500
          );
        }
      }

      const activateMatch = path.match(
        /^\/api\/admin\/categories\/(\d+)\/activate$/
      );

      if (
        activateMatch &&
        method === "PATCH"
      ) {
        const id = Number(activateMatch[1]);

        if (
          !Number.isSafeInteger(id) ||
          id <= 0
        ) {
          return jsonError(
            "Identificador de categoría no válido.",
            400
          );
        }

        try {
          const existing = await env.DB.prepare(
            "SELECT id, active FROM categories WHERE id = ?"
          )
            .bind(id)
            .first<{
              id: number;
              active: number;
            }>();

          if (!existing) {
            return jsonError(
              "Categoría no encontrada.",
              404
            );
          }

          if (existing.active === 1) {
            return Response.json({
              success: true,
              message:
                "La categoría ya está activa."
            });
          }

          await env.DB.prepare(
            "UPDATE categories SET active = 1 WHERE id = ?"
          )
            .bind(id)
            .run();

          return Response.json({
            success: true,
            message:
              "Categoría activada correctamente."
          });
        } catch {
          return jsonError(
            "No se pudo activar la categoría.",
            500
          );
        }
      }

      const categoryMatch = path.match(
        /^\/api\/admin\/categories\/(\d+)$/
      );

      if (categoryMatch) {
        const id = Number(categoryMatch[1]);

        if (
          !Number.isSafeInteger(id) ||
          id <= 0
        ) {
          return jsonError(
            "Identificador de categoría no válido.",
            400
          );
        }

        if (method === "PUT") {
          try {
            const body =
              await readCategoryInput(request);

            if (!body) {
              return jsonError(
                "Introduce un nombre de categoría válido.",
                400
              );
            }

            const existing = await env.DB.prepare(
              "SELECT id FROM categories WHERE id = ?"
            )
              .bind(id)
              .first();

            if (!existing) {
              return jsonError(
                "Categoría no encontrada.",
                404
              );
            }

            if (
              await categorySlugExists(
                env,
                body.slug!,
                id
              )
            ) {
              return jsonError(
                "Ya existe otra categoría con ese identificador.",
                409
              );
            }

            await env.DB.prepare(`
              UPDATE categories
              SET name = ?, slug = ?
              WHERE id = ?
            `)
              .bind(body.name!, body.slug!, id)
              .run();

            return Response.json({
              success: true,
              message:
                "Categoría actualizada correctamente."
            });
          } catch {
            return jsonError(
              "No se pudo actualizar la categoría.",
              500
            );
          }
        }

        if (method === "DELETE") {
          try {
            const result = await env.DB.prepare(`
              UPDATE categories
              SET active = 0
              WHERE id = ? AND active = 1
            `)
              .bind(id)
              .run();

            if (result.meta.changes === 0) {
              return jsonError(
                "Categoría no encontrada o ya está desactivada.",
                404
              );
            }

            return Response.json({
              success: true,
              message:
                "Categoría desactivada correctamente. Los productos asociados se conservaron."
            });
          } catch {
            return jsonError(
              "No se pudo desactivar la categoría.",
              500
            );
          }
        }
      }

      return jsonError(
        "Operación de categorías no válida.",
        405
      );
    }

    // PRODUCTOS PÚBLICOS

    if (
      path === "/api/products" &&
      method === "GET"
    ) {
      try {
        const products = await listProducts(env);

        return Response.json({
          success: true,
          total: products.length,
          products
        });
      } catch (error) {
        return Response.json({
          success: false,
          message:
            "No se pudieron consultar los productos.",
          error:
            error instanceof Error
              ? error.message
              : "Error desconocido"
        }, { status: 500 });
      }
    }

    // MOVIMIENTOS DE INVENTARIO

    if (
      path === "/api/admin/inventory/movements" ||
      path === "/api/admin/inventory/movements/"
    ) {
      const session =
        await getAdminSession(request, env);

      if (!session) {
        return jsonError(
          "Debes iniciar sesión como administrador.",
          401
        );
      }

      if (method === "GET") {
        try {
          const movements =
            await listInventoryMovements(env, url);

          return Response.json({
            success: true,
            total: movements.length,
            movements
          });
        } catch (error) {
          return jsonError(
            error instanceof Error
              ? error.message
              : "No se pudo consultar el historial.",
            400
          );
        }
      }

      if (method === "POST") {
        try {
          const body =
            await readInventoryMovement(request);

          if (!body) {
            return jsonError(
              "Revisa el producto, tipo, cantidad y datos del movimiento.",
              400
            );
          }

          const product = await env.DB.prepare(`
            SELECT
              id,
              name,
              stock,
              cost_cents
            FROM products
            WHERE id = ?
          `)
            .bind(body.productId!)
            .first<{
              id: number;
              name: string;
              stock: number;
              cost_cents: number;
            }>();

          if (!product) {
            return jsonError(
              "El producto no existe.",
              404
            );
          }

          const type = body.movementType!;

          let note = body.note?.trim() || null;

          if (type === "adjustment") {
            const direction =
              body.adjustmentDirection === "increase"
                ? "Ajuste de aumento"
                : "Ajuste de disminución";

            note = note
              ? `${direction}: ${note}`
              : direction;
          }

          const inbound =
            type === "entry" ||
            type === "return" ||
            (
              type === "adjustment" &&
              body.adjustmentDirection === "increase"
            );

          const outbound =
            type === "exit" ||
            type === "sale" ||
            type === "damaged" ||
            type === "expired" ||
            (
              type === "adjustment" &&
              body.adjustmentDirection === "decrease"
            );

          if (inbound) {
            return await registerInboundMovement(
              env,
              product,
              body,
              session,
              type,
              note
            );
          }

          if (outbound) {
            return await registerOutboundMovement(
              env,
              product,
              body,
              session,
              type,
              note
            );
          }

          return jsonError(
            "Tipo de movimiento no válido.",
            400
          );
        } catch (error) {
          console.error(
            "Error en movimiento de inventario:",
            error
          );

          return jsonError(
            error instanceof Error
              ? error.message
              : "No se pudo registrar el movimiento.",
            500
          );
        }
      }

      return jsonError(
        "Método no permitido.",
        405
      );
    }

    // ADMINISTRACIÓN DE PRODUCTOS

    if (
      path === "/api/admin/products" ||
      path.startsWith("/api/admin/products/")
    ) {
      const session =
        await getAdminSession(request, env);

      if (!session) {
        return jsonError(
          "Debes iniciar sesión como administrador.",
          401
        );
      }

      if (
        path === "/api/admin/products" &&
        method === "GET"
      ) {
        try {
          const products =
            await listProducts(env, true);

          return Response.json({
            success: true,
            total: products.length,
            products
          });
        } catch {
          return jsonError(
            "No se pudieron consultar los productos.",
            500
          );
        }
      }

      // CREAR PRODUCTO

      if (
        path === "/api/admin/products" &&
        method === "POST"
      ) {
        try {
          const body =
            await readProductInput(request);

          if (!body) {
            return jsonError(
              "Revisa los datos del producto.",
              400
            );
          }

          if (
            !(await categoryExists(
              env,
              body.categoryId
            ))
          ) {
            return jsonError(
              "La categoría seleccionada no existe o está inactiva.",
              400
            );
          }

          const openingStock = body.stock!;
          const openingCost = Math.round(
            (body.cost ?? 0) * 100
          );

          const productValues = [
            body.name!.trim(),
            body.description ?? "",
            Math.round(body.price! * 100),
            openingCost,
            body.categoryId ?? null,
            body.minimumStock ?? 0,
            body.imageUrl ?? null,
            body.featured ? 1 : 0,
            body.active === false ? 0 : 1
          ];

          if (openingStock === 0) {
            const result = await env.DB.prepare(`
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
              .bind(...productValues)
              .run();

            return Response.json({
              success: true,
              message:
                "Producto creado correctamente.",
              id: Number(result.meta.last_row_id)
            }, { status: 201 });
          }

          /*
           * Se utiliza last_insert_rowid() para relacionar
           * el producto con su lote inicial, evitando buscar
           * simplemente el último producto de la tabla.
           */

          const statements = [
            env.DB.prepare(`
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
            `).bind(...productValues),

            env.DB.prepare(`
              INSERT INTO inventory_lots (
                product_id,
                lot_number,
                initial_quantity,
                available_quantity,
                unit_cost_cents,
                status,
                is_opening,
                notes
              )
              SELECT
                last_insert_rowid(),
                'APERTURA-' || last_insert_rowid(),
                ?,
                ?,
                ?,
                'active',
                1,
                'Stock inicial del producto'
              WHERE last_insert_rowid() > 0
            `).bind(
              openingStock,
              openingStock,
              openingCost
            ),

            env.DB.prepare(`
              UPDATE products
              SET
                stock = ?,
                updated_at = CURRENT_TIMESTAMP
              WHERE id = (
                SELECT product_id
                FROM inventory_lots
                WHERE lot_number =
                  'APERTURA-' || (
                    SELECT MAX(id)
                    FROM products
                  )
                ORDER BY id DESC
                LIMIT 1
              )
              AND stock = 0
            `).bind(openingStock)
          ];

          const results =
            await env.DB.batch(statements);

          if (
            results[0].meta.changes !== 1 ||
            results[1].meta.changes !== 1 ||
            results[2].meta.changes !== 1
          ) {
            return jsonError(
              "No se pudo registrar el stock inicial. Comprueba el inventario.",
              409
            );
          }

          const created = await env.DB.prepare(`
            SELECT id
            FROM products
            ORDER BY id DESC
            LIMIT 1
          `).first<{ id: number }>();

          return Response.json({
            success: true,
            message:
              "Producto y lote inicial creados correctamente.",
            id: created?.id
          }, { status: 201 });
        } catch (error) {
          console.error(
            "Error creando producto:",
            error
          );

          return jsonError(
            "No se pudo crear el producto o su lote inicial. Comprueba los datos y vuelve a intentarlo.",
            500
          );
        }
      }

      // MODIFICAR O DESACTIVAR PRODUCTO

      const match = path.match(
        /^\/api\/admin\/products\/(\d+)$/
      );

      if (match) {
        const id = Number(match[1]);

        if (
          !Number.isSafeInteger(id) ||
          id <= 0
        ) {
          return jsonError(
            "Identificador de producto no válido.",
            400
          );
        }

        if (method === "PUT") {
          try {
            const body =
              await readProductInput(request);

            if (!body) {
              return jsonError(
                "Revisa los datos del producto.",
                400
              );
            }

            if (
              !(await categoryExists(
                env,
                body.categoryId
              ))
            ) {
              return jsonError(
                "La categoría seleccionada no existe o está inactiva.",
                400
              );
            }

            const existing = await env.DB.prepare(`
              SELECT id, stock
              FROM products
              WHERE id = ?
            `)
              .bind(id)
              .first<{
                id: number;
                stock: number;
              }>();

            if (!existing) {
              return jsonError(
                "Producto no encontrado.",
                404
              );
            }

            if (body.stock !== existing.stock) {
              return jsonError(
                "No puedes cambiar el stock desde la ficha del producto. Registra una entrada, salida o ajuste en el módulo de inventario.",
                409
              );
            }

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
                active = ?,
                updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
                AND stock = ?
            `)
              .bind(
                body.name!.trim(),
                body.description ?? "",
                Math.round(body.price! * 100),
                Math.round((body.cost ?? 0) * 100),
                body.categoryId ?? null,
                body.minimumStock ?? 0,
                body.imageUrl ?? null,
                body.featured ? 1 : 0,
                body.active === false ? 0 : 1,
                id,
                existing.stock
              )
              .run();

            if (result.meta.changes === 0) {
              return jsonError(
                "El producto no existe o cambió durante la operación.",
                409
              );
            }

            return Response.json({
              success: true,
              message:
                "Producto actualizado correctamente."
            });
          } catch {
            return jsonError(
              "No se pudo actualizar el producto.",
              500
            );
          }
        }

        if (method === "DELETE") {
          try {
            const result = await env.DB.prepare(`
              UPDATE products
              SET
                active = 0,
                updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `)
              .bind(id)
              .run();

            if (result.meta.changes === 0) {
              return jsonError(
                "Producto no encontrado.",
                404
              );
            }

            return Response.json({
              success: true,
              message:
                "Producto desactivado correctamente."
            });
          } catch {
            return jsonError(
              "No se pudo desactivar el producto.",
              500
            );
          }
        }
      }

      return jsonError(
        "Operación de productos no válida.",
        405
      );
    }

    // RUTAS API NO EXISTENTES

    if (path.startsWith("/api/")) {
      return jsonError(
        "Ruta API no encontrada.",
        404
      );
    }

    // ARCHIVOS DE LA TIENDA

    return env.ASSETS.fetch(request);
  }
};
