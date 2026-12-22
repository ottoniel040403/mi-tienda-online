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

const ORDER_STATUSES = [
  "new",
  "pending",
  "preparing",
  "ready",
  "assigned",
  "on_the_way",
  "delivered",
  "not_delivered",
  "cancelled"
] as const;

function jsonError(
  message: string,
  status: number
): Response {
  return Response.json(
    {
      success: false,
      error: message
    },
    { status }
  );
}

function base64UrlEncode(
  bytes: Uint8Array
): string {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlDecode(
  value: string
): Uint8Array {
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
    {
      name: "HMAC",
      hash: "SHA-256"
    },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );

  return base64UrlEncode(
    new Uint8Array(signature)
  );
}

async function createSession(
  email: string,
  secret: string
): Promise<string> {
  const session: AdminSession = {
    email,
    exp:
      Math.floor(Date.now() / 1000) +
      SESSION_DURATION
  };

  const payload = base64UrlEncode(
    new TextEncoder().encode(
      JSON.stringify(session)
    )
  );

  return `${payload}.${await signSession(
    payload,
    secret
  )}`;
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

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      {
        name: "HMAC",
        hash: "SHA-256"
      },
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

    if (!valid) {
      return null;
    }

    const session = JSON.parse(
      new TextDecoder().decode(
        base64UrlDecode(payload)
      )
    ) as AdminSession;

    if (
      typeof session.email !== "string" ||
      typeof session.exp !== "number" ||
      !Number.isFinite(session.exp) ||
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
  const cookies =
    request.headers.get("Cookie") ?? "";

  for (const cookie of cookies.split(";")) {
    const separator = cookie.indexOf("=");

    if (separator === -1) {
      continue;
    }

    if (
      cookie.slice(0, separator).trim() === name
    ) {
      return cookie.slice(separator + 1).trim();
    }
  }

  return null;
}

async function getAdminSession(
  request: Request,
  env: Env
): Promise<AdminSession | null> {
  const token = getCookie(
    request,
    SESSION_COOKIE
  );

  if (
    !token ||
    !env.ADMIN_SESSION_SECRET ||
    env.ADMIN_SESSION_SECRET.length < 32
  ) {
    return null;
  }

  return verifySession(
    token,
    env.ADMIN_SESSION_SECRET
  );
}

function sessionCookie(
  token: string
): string {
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

function validInteger(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function validPrice(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 10000000
  );
}

function createSlug(
  value: string
): string {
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
    const body =
      await request.json() as CategoryInput;

    if (!validText(body.name, 100)) {
      return null;
    }

    if (
      body.slug !== undefined &&
      !validText(body.slug, 150)
    ) {
      return null;
    }

    const slug = createSlug(
      body.slug ?? body.name
    );

    if (!slug) {
      return null;
    }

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
    : await query.bind(
        slug,
        excludeId
      ).first();

  return result !== null;
}

async function readProductInput(
  request: Request
): Promise<ProductInput | null> {
  try {
    const body =
      await request.json() as ProductInput;

    if (!validText(body.name, 150)) {
      return null;
    }

    if (!validPrice(body.price)) {
      return null;
    }

    if (!validInteger(body.stock)) {
      return null;
    }

    if (
      body.description !== undefined &&
      (
        typeof body.description !== "string" ||
        body.description.length > 2000
      )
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
      (
        typeof body.imageUrl !== "string" ||
        body.imageUrl.length > 2000
      )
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
  if (
    categoryId === null ||
    categoryId === undefined
  ) {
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
    LEFT JOIN categories c
      ON p.category_id = c.id
    ${
      includeInactive
        ? ""
        : "WHERE p.active = 1 AND (c.active = 1 OR c.id IS NULL)"
    }
    ORDER BY p.featured DESC, p.name ASC
  `;

  const result =
    await env.DB.prepare(sql).all<ProductRow>();

  return (result.results ?? []).map(product => ({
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
    const body =
      await request.json() as InventoryMovementInput;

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
  const productId =
    url.searchParams.get("productId");

  const movementType =
    url.searchParams.get("movementType");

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
    INNER JOIN products p
      ON p.id = m.product_id
    WHERE 1 = 1
  `;

  const values: (string | number)[] = [];

  if (productId !== null) {
    const id = Number(productId);

    if (
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      throw new Error(
        "Identificador de producto no válido."
      );
    }

    sql += " AND m.product_id = ?";
    values.push(id);
  }

  if (movementType !== null) {
    if (
      !MOVEMENT_TYPES.includes(
        movementType as MovementType
      )
    ) {
      throw new Error(
        "Tipo de movimiento no válido."
      );
    }

    sql += " AND m.movement_type = ?";
    values.push(movementType);
  }

  sql += `
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT ?
  `;

  values.push(limit);

  const result = await env.DB.prepare(sql)
    .bind(...values)
    .all();

  return result.results ?? [];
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
  const quantity = Number(body.quantity);

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return new Response(
      JSON.stringify({
        success: false,
        message: "La cantidad debe ser un número entero mayor que cero."
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  const supplierId = body.supplierId ?? null;
  const lotNumber =
    body.lotNumber?.trim() || `LOTE-${crypto.randomUUID()}`;

  const expirationDate = body.expirationDate ?? null;
  const unitCost = Number(body.unitCost ?? product.cost_cents);

  if (!Number.isInteger(unitCost) || unitCost < 0) {
    return new Response(
      JSON.stringify({
        success: false,
        message: "El costo unitario no es válido."
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  if (expirationDate && !validDateString(expirationDate)) {
    return new Response(
      JSON.stringify({
        success: false,
        message: "La fecha de vencimiento no es válida."
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  const previousStock = product.stock;
  const newStock = previousStock + quantity;

  try {
    const results = await env.DB.batch([
      env.DB.prepare(`
        UPDATE products
        SET stock = ?,
            cost_cents = ?
        WHERE id = ?
          AND stock = ?
      `).bind(
        newStock,
        unitCost,
        product.id,
        previousStock
      ),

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
        SELECT
          ?,
          ?,
          ?,
          ?,
          ?,
          ?,
          ?,
          'active',
          0,
          ?
        WHERE EXISTS (
          SELECT 1
          FROM products
          WHERE id = ?
            AND stock = ?
        )
      `).bind(
        product.id,
        supplierId,
        lotNumber,
        expirationDate,
        quantity,
        quantity,
        unitCost,
        note,
        product.id,
        newStock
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
        WHERE EXISTS (
          SELECT 1
          FROM inventory_lots
          WHERE lot_number = ?
            AND product_id = ?
        )
      `).bind(
        product.id,
        type,
        quantity,
        previousStock,
        newStock,
        note,
        session.email,
        lotNumber,
        product.id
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
              AND lot_number = ?
            ORDER BY id DESC
            LIMIT 1
          ),
          ?
        WHERE EXISTS (
          SELECT 1
          FROM inventory_movements
          WHERE product_id = ?
            AND movement_type = ?
            AND previous_stock = ?
            AND new_stock = ?
          ORDER BY id DESC
          LIMIT 1
        )
      `).bind(
        product.id,
        type,
        previousStock,
        newStock,
        product.id,
        lotNumber,
        quantity,
        product.id,
        type,
        previousStock,
        newStock
      )
    ]);

    const productUpdated = results[0]?.meta?.changes === 1;
    const lotCreated = results[1]?.meta?.changes === 1;
    const movementCreated = results[2]?.meta?.changes === 1;
    const movementLotCreated = results[3]?.meta?.changes === 1;

    if (
      !productUpdated ||
      !lotCreated ||
      !movementCreated ||
      !movementLotCreated
    ) {
      return new Response(
        JSON.stringify({
          success: false,
          message:
            "No se pudo completar el movimiento. Comprueba el inventario e inténtalo nuevamente."
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "La entrada de inventario se registró correctamente.",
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
      }),
      {
        status: 201,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch (error) {
    console.error("Error registrando entrada de inventario:", error);

    return new Response(
      JSON.stringify({
        success: false,
        message: "Ocurrió un error al registrar la entrada de inventario."
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}


// REGISTRAR SALIDAS Y AJUSTES DE INVENTARIO

async function registerOutboundMovement(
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
  const quantity = Number(body.quantity);

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return new Response(
      JSON.stringify({
        success: false,
        message: "La cantidad debe ser un número entero mayor que cero."
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  if (quantity > product.stock) {
    return new Response(
      JSON.stringify({
        success: false,
        message: "No hay suficiente inventario disponible."
      }),
      {
        status: 409,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  const previousStock = product.stock;
  const newStock = previousStock - quantity;

  try {
    const lotsResult = await env.DB.prepare(`
      SELECT
        id,
        product_id,
        lot_number,
        expiration_date,
        available_quantity,
        unit_cost_cents,
        status
      FROM inventory_lots
      WHERE product_id = ?
        AND available_quantity > 0
        AND status = 'active'
        AND (
          expiration_date IS NULL
          OR expiration_date >= date('now')
        )
      ORDER BY
        CASE
          WHEN expiration_date IS NULL THEN 1
          ELSE 0
        END,
        expiration_date ASC,
        id ASC
    `)
      .bind(product.id)
      .all<LotRow>();

    const lots = lotsResult.results ?? [];

    let remaining = quantity;

    const allocations: Array<{
      lotId: number;
      quantity: number;
      previousQuantity: number;
      newQuantity: number;
    }> = [];

    for (const lot of lots) {
      if (remaining <= 0) break;

      const available = Number(lot.available_quantity);

      if (!Number.isInteger(available) || available <= 0) {
        continue;
      }

      const allocated = Math.min(available, remaining);

      allocations.push({
        lotId: lot.id,
        quantity: allocated,
        previousQuantity: available,
        newQuantity: available - allocated
      });

      remaining -= allocated;
    }

    if (remaining > 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message:
            "Los lotes disponibles no contienen suficiente cantidad para completar esta salida."
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const statements = [];

    for (const allocation of allocations) {
      statements.push(
        env.DB.prepare(`
          UPDATE inventory_lots
          SET available_quantity = ?,
              status = CASE
                WHEN ? = 0 THEN 'depleted'
                ELSE 'active'
              END
          WHERE id = ?
            AND product_id = ?
            AND available_quantity = ?
            AND status = 'active'
        `).bind(
          allocation.newQuantity,
          allocation.newQuantity,
          allocation.lotId,
          product.id,
          allocation.previousQuantity
        )
      );
    }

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
        quantity
      )
    );

    statements.push(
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
        WHERE EXISTS (
          SELECT 1
          FROM products
          WHERE id = ?
            AND stock = ?
        )
      `).bind(
        product.id,
        type,
        quantity,
        previousStock,
        newStock,
        note,
        session.email,
        product.id,
        newStock
      )
    );

    const results = await env.DB.batch(statements);

    const lotUpdatesSucceeded = results
      .slice(0, allocations.length)
      .every(result => result.meta?.changes === 1);

    const productUpdateSucceeded =
      results[allocations.length]?.meta?.changes === 1;

    const movementCreated =
      results[allocations.length + 1]?.meta?.changes === 1;

    if (
      !lotUpdatesSucceeded ||
      !productUpdateSucceeded ||
      !movementCreated
    ) {
      return new Response(
        JSON.stringify({
          success: false,
          message:
            "No se pudo completar la salida. El inventario pudo haber cambiado; actualiza la información e inténtalo nuevamente."
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const movementResult = await env.DB.prepare(`
      SELECT id
      FROM inventory_movements
      WHERE product_id = ?
        AND movement_type = ?
        AND previous_stock = ?
        AND new_stock = ?
      ORDER BY id DESC
      LIMIT 1
    `)
      .bind(product.id, type, previousStock, newStock)
      .first<{ id: number }>();

    if (!movementResult) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "No se pudo localizar el movimiento registrado."
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const linkStatements = allocations.map(allocation =>
      env.DB.prepare(`
        INSERT INTO inventory_movement_lots (
          movement_id,
          lot_id,
          quantity
        )
        VALUES (?, ?, ?)
      `).bind(
        movementResult.id,
        allocation.lotId,
        allocation.quantity
      )
    );

    await env.DB.batch(linkStatements);

    return new Response(
      JSON.stringify({
        success: true,
        message: "La salida de inventario se registró correctamente.",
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
      }),
      {
        status: 201,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch (error) {
    console.error("Error registrando salida de inventario:", error);

    return new Response(
      JSON.stringify({
        success: false,
        message: "Ocurrió un error al registrar la salida de inventario."
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}


// VALIDAR FECHAS

function validDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return date.toISOString().slice(0, 10) === value;
}


// CREAR PEDIDO DE CLIENTE

async function createOrder(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const body = await request.json() as OrderRequest;

    const customerName = String(body.customerName ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const address = String(body.address ?? "").trim();
    const locality = String(body.locality ?? "").trim();
    const references = String(body.references ?? "").trim();
    const deliveryNotes = String(body.deliveryNotes ?? "").trim();
    const preferredContact = String(
      body.preferredContact ?? ""
    ).trim();

    if (
      !customerName ||
      !phone ||
      !address ||
      !locality
    ) {
      return new Response(
        JSON.stringify({
          success: false,
          message:
            "Debes completar el nombre, teléfono, dirección y localidad."
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    if (
      customerName.length > 150 ||
      phone.length > 40 ||
      address.length > 500 ||
      locality.length > 150 ||
      references.length > 500 ||
      deliveryNotes.length > 1000
    ) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Uno o varios campos superan la longitud permitida."
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    if (
      !Array.isArray(body.items) ||
      body.items.length === 0 ||
      body.items.length > 100
    ) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "El pedido debe contener al menos un producto."
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const requestedItems = new Map<number, number>();

    for (const item of body.items) {
      const productId = Number(item.productId);
      const itemQuantity = Number(item.quantity);

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(itemQuantity) ||
        itemQuantity <= 0 ||
        itemQuantity > 10000
      ) {
        return new Response(
          JSON.stringify({
            success: false,
            message: "Uno de los productos del pedido no es válido."
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      requestedItems.set(
        productId,
        (requestedItems.get(productId) ?? 0) + itemQuantity
      );
    }

    const productIds = Array.from(requestedItems.keys());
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

    if (products.length !== productIds.length) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Uno o varios productos ya no están disponibles."
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const orderItems: Array<{
      productId: number;
      productName: string;
      quantity: number;
      unitPriceCents: number;
      subtotalCents: number;
    }> = [];

    let subtotalCents = 0;

    for (const product of products) {
      const quantity = requestedItems.get(product.id) ?? 0;

      if (!product.active) {
        return new Response(
          JSON.stringify({
            success: false,
            message: `El producto "${product.name}" ya no está disponible.`
          }),
          {
            status: 409,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      if (quantity > product.stock) {
        return new Response(
          JSON.stringify({
            success: false,
            message: `No hay suficiente existencia de "${product.name}".`
          }),
          {
            status: 409,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      const unitPriceCents = Number(product.price_cents);
      const itemSubtotal = unitPriceCents * quantity;

      if (
        !Number.isSafeInteger(unitPriceCents) ||
        unitPriceCents < 0 ||
        !Number.isSafeInteger(itemSubtotal)
      ) {
        return new Response(
          JSON.stringify({
            success: false,
            message: "No se pudo calcular el precio de uno de los productos."
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }

      subtotalCents += itemSubtotal;

      orderItems.push({
        productId: product.id,
        productName: product.name,
        quantity,
        unitPriceCents,
        subtotalCents: itemSubtotal
      });
    }

    if (!Number.isSafeInteger(subtotalCents)) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "El total del pedido supera el límite permitido."
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const orderNumber =
      `PED-${Date.now()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const shippingCents = 0;
    const totalCents = subtotalCents + shippingCents;

    const statements = [
      env.DB.prepare(`
        INSERT INTO orders (
          order_number,
          customer_name,
          phone,
          address,
          locality,
          references,
          delivery_notes,
          preferred_contact,
          status,
          payment_method,
          subtotal_cents,
          shipping_cents,
          total_cents
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new',
                'cash_on_delivery', ?, ?, ?)
      `).bind(
        orderNumber,
        customerName,
        phone,
        address,
        locality,
        references || null,
        deliveryNotes || null,
        preferredContact || null,
        subtotalCents,
        shippingCents,
        totalCents
      )
    ];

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
            id,
            ?,
            ?,
            ?,
            ?,
            ?
          FROM orders
          WHERE order_number = ?
        `).bind(
          item.productId,
          item.productName,
          item.quantity,
          item.unitPriceCents,
          item.subtotalCents,
          orderNumber
        )
      );
    }

    const results = await env.DB.batch(statements);

    if (results[0]?.meta?.changes !== 1) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "No se pudo crear el pedido."
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const order = await env.DB.prepare(`
      SELECT
        id,
        order_number,
        customer_name,
        phone,
        address,
        locality,
        references,
        delivery_notes,
        preferred_contact,
        status,
        payment_method,
        subtotal_cents,
        shipping_cents,
        total_cents,
        created_at
      FROM orders
      WHERE order_number = ?
      LIMIT 1
    `)
      .bind(orderNumber)
      .first<OrderRow>();

    if (!order) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "El pedido se creó, pero no se pudo recuperar su información."
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Tu pedido fue recibido correctamente.",
        order: {
          ...order,
          items: orderItems
        }
      }),
      {
        status: 201,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch (error) {
    console.error("Error creando pedido:", error);

    return new Response(
      JSON.stringify({
        success: false,
        message: "Ocurrió un error al procesar el pedido."
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}
// LISTAR PEDIDOS EN EL PANEL DE ADMINISTRACIÓN

async function listAdminOrders(
  env: Env
): Promise<Response> {
  try {
    const ordersResult = await env.DB.prepare(`
      SELECT
        id,
        order_number,
        customer_name,
        phone,
        address,
        locality,
        references,
        delivery_notes,
        preferred_contact,
        status,
        payment_method,
        subtotal_cents,
        shipping_cents,
        total_cents,
        created_at
      FROM orders
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    `).all<OrderRow>();

    const orders = ordersResult.results ?? [];

    if (orders.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          orders: []
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const orderIds = orders.map(order => order.id);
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

    const ordersWithItems = orders.map(order => ({
      ...order,
      items: items.filter(item => item.order_id === order.id)
    }));

    return new Response(
      JSON.stringify({
        success: true,
        orders: ordersWithItems
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch (error) {
    console.error("Error listando pedidos:", error);

    return new Response(
      JSON.stringify({
        success: false,
        message: "No se pudieron cargar los pedidos."
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}


// ACTUALIZAR ESTADO DE UN PEDIDO

async function updateAdminOrderStatus(
  request: Request,
  env: Env
): Promise<Response> {
  try {
    const url = new URL(request.url);
    const match = url.pathname.match(
      /^\/api\/admin\/orders\/(\d+)\/status$/
    );

    if (!match) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "La dirección del pedido no es válida."
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const orderId = Number(match[1]);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "El identificador del pedido no es válido."
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const body = await request.json() as {
      status?: string;
    };

    const newStatus = String(body.status ?? "").trim();

    if (
      !ORDER_STATUSES.includes(
        newStatus as typeof ORDER_STATUSES[number]
      )
    ) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "El estado indicado no es válido."
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    const existingOrder = await env.DB.prepare(`
      SELECT id, order_number, status
      FROM orders
      WHERE id = ?
      LIMIT 1
    `)
      .bind(orderId)
      .first<{
        id: number;
        order_number: string;
        status: string;
      }>();

    if (!existingOrder) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "No se encontró el pedido indicado."
        }),
        {
          status: 404,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    await env.DB.prepare(`
      UPDATE orders
      SET status = ?
      WHERE id = ?
    `)
      .bind(newStatus, orderId)
      .run();

    const updatedOrder = await env.DB.prepare(`
      SELECT
        id,
        order_number,
        status,
        customer_name,
        phone,
        address,
        locality,
        subtotal_cents,
        shipping_cents,
        total_cents,
        created_at
      FROM orders
      WHERE id = ?
      LIMIT 1
    `)
      .bind(orderId)
      .first<OrderRow>();

    if (!updatedOrder) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "No se pudo recuperar el pedido actualizado."
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" }
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "El estado del pedido se actualizó correctamente.",
        order: updatedOrder
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch (error) {
    console.error("Error actualizando estado del pedido:", error);

    return new Response(
      JSON.stringify({
        success: false,
        message: "No se pudo actualizar el estado del pedido."
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
}


// CONTROLADOR PRINCIPAL DEL WORKER

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const method = request.method.toUpperCase();

    try {
      // COMPROBAR QUE LA API ESTÁ FUNCIONANDO

      if (
        pathname === "/api/health" &&
        method === "GET"
      ) {
        return new Response(
          JSON.stringify({
            success: true,
            message: "La API de la tienda está funcionando."
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // INICIAR SESIÓN DE ADMINISTRADOR

      if (
        pathname === "/api/admin/login" &&
        method === "POST"
      ) {
        return await adminLogin(request, env);
      }


      // COMPROBAR SESIÓN DE ADMINISTRADOR

      if (
        pathname === "/api/admin/session" &&
        method === "GET"
      ) {
        const session = await getAdminSession(request, env);

        return new Response(
          JSON.stringify({
            success: true,
            authenticated: Boolean(session),
            email: session?.email ?? null
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // CERRAR SESIÓN DE ADMINISTRADOR

      if (
        pathname === "/api/admin/logout" &&
        method === "POST"
      ) {
        return await adminLogout();
      }


      // CREAR PEDIDO DESDE LA TIENDA

      if (
        pathname === "/api/orders" &&
        method === "POST"
      ) {
        return await createOrder(request, env);
      }


      // CONSULTAR PEDIDOS DESDE ADMINISTRACIÓN

      if (
        pathname === "/api/admin/orders" &&
        method === "GET"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Debes iniciar sesión para continuar."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        return await listAdminOrders(env);
      }


      // CAMBIAR ESTADO DE UN PEDIDO

      if (
        /^\/api\/admin\/orders\/\d+\/status$/.test(pathname) &&
        method === "PATCH"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Debes iniciar sesión para continuar."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        return await updateAdminOrderStatus(request, env);
      }


      // LISTAR CATEGORÍAS PÚBLICAS

      if (
        pathname === "/api/categories" &&
        method === "GET"
      ) {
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
          ORDER BY sort_order ASC, name ASC
        `).all();

        return new Response(
          JSON.stringify({
            success: true,
            categories: result.results ?? []
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // LISTAR CATEGORÍAS EN ADMINISTRACIÓN

      if (
        pathname === "/api/admin/categories" &&
        method === "GET"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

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
          ORDER BY sort_order ASC, name ASC
        `).all();

        return new Response(
          JSON.stringify({
            success: true,
            categories: result.results ?? []
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // CREAR CATEGORÍA

      if (
        pathname === "/api/admin/categories" &&
        method === "POST"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const body = await request.json() as CategoryInput;
        const input = readCategoryInput(body);

        if (!input) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Los datos de la categoría no son válidos."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const slug = createSlug(input.name);

        const existing = await env.DB.prepare(`
          SELECT id
          FROM categories
          WHERE slug = ?
          LIMIT 1
        `)
          .bind(slug)
          .first<{ id: number }>();

        if (existing) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Ya existe una categoría con ese nombre."
            }),
            {
              status: 409,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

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
            slug,
            input.description,
            input.imageUrl,
            input.active ? 1 : 0,
            input.sortOrder
          )
          .run();

        return new Response(
          JSON.stringify({
            success: true,
            message: "La categoría se creó correctamente.",
            id: result.meta.last_row_id
          }),
          {
            status: 201,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // ACTUALIZAR CATEGORÍA

      const categoryMatch = pathname.match(
        /^\/api\/admin\/categories\/(\d+)$/
      );

      if (
        categoryMatch &&
        (method === "PUT" || method === "PATCH")
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const categoryId = Number(categoryMatch[1]);

        if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "El identificador de categoría no es válido."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const body = await request.json() as CategoryInput;
        const input = readCategoryInput(body);

        if (!input) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Los datos de la categoría no son válidos."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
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
          return new Response(
            JSON.stringify({
              success: false,
              message: "No se encontró la categoría."
            }),
            {
              status: 404,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const slug = createSlug(input.name);

        const duplicate = await env.DB.prepare(`
          SELECT id
          FROM categories
          WHERE slug = ?
            AND id != ?
          LIMIT 1
        `)
          .bind(slug, categoryId)
          .first<{ id: number }>();

        if (duplicate) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Ya existe otra categoría con ese nombre."
            }),
            {
              status: 409,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        await env.DB.prepare(`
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
            slug,
            input.description,
            input.imageUrl,
            input.active ? 1 : 0,
            input.sortOrder,
            categoryId
          )
          .run();

        return new Response(
          JSON.stringify({
            success: true,
            message: "La categoría se actualizó correctamente."
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // DESACTIVAR CATEGORÍA

      if (
        categoryMatch &&
        method === "DELETE"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const categoryId = Number(categoryMatch[1]);

        if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "El identificador de categoría no es válido."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const result = await env.DB.prepare(`
          UPDATE categories
          SET active = 0
          WHERE id = ?
        `)
          .bind(categoryId)
          .run();

        if (result.meta.changes === 0) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No se encontró la categoría."
            }),
            {
              status: 404,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        return new Response(
          JSON.stringify({
            success: true,
            message: "La categoría se desactivó correctamente."
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }
      // LISTAR PRODUCTOS PÚBLICOS

      if (
        pathname === "/api/products" &&
        method === "GET"
      ) {
        const products = await listProducts(env, false);

        return new Response(
          JSON.stringify({
            success: true,
            products
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // LISTAR PRODUCTOS EN ADMINISTRACIÓN

      if (
        pathname === "/api/admin/products" &&
        method === "GET"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const products = await listProducts(env, true);

        return new Response(
          JSON.stringify({
            success: true,
            products
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // CREAR PRODUCTO

      if (
        pathname === "/api/admin/products" &&
        method === "POST"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const body = await request.json() as ProductInput;
        const input = readProductInput(body);

        if (!input) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Los datos del producto no son válidos."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        if (
          input.categoryId !== null &&
          !(await categoryExists(env, input.categoryId))
        ) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "La categoría seleccionada no existe."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const openingStock = input.stock;
        const openingCost = input.costCents;

        try {
          const openingLotNumber =
            `APERTURA-${crypto.randomUUID()}`;

          const insertProduct = await env.DB.prepare(`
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
              openingCost,
              input.categoryId,
              input.minimumStock,
              input.imageUrl,
              input.featured ? 1 : 0,
              input.active ? 1 : 0
            )
            .run();

          if (insertProduct.meta.changes !== 1) {
            return new Response(
              JSON.stringify({
                success: false,
                message: "No se pudo crear el producto."
              }),
              {
                status: 500,
                headers: { "Content-Type": "application/json" }
              }
            );
          }

          const productId = Number(insertProduct.meta.last_row_id);

          if (
            !Number.isSafeInteger(productId) ||
            productId <= 0
          ) {
            return new Response(
              JSON.stringify({
                success: false,
                message: "No se pudo identificar el producto creado."
              }),
              {
                status: 500,
                headers: { "Content-Type": "application/json" }
              }
            );
          }

          if (openingStock > 0) {
            const previousStock = 0;
            const newStock = openingStock;

            await env.DB.batch([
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
                VALUES (?, NULL, ?, NULL, ?, ?, ?, 'active', 1, ?)
              `).bind(
                productId,
                openingLotNumber,
                openingStock,
                openingStock,
                openingCost,
                "Inventario inicial del producto."
              ),

              env.DB.prepare(`
                UPDATE products
                SET stock = ?
                WHERE id = ?
                  AND stock = 0
              `).bind(
                newStock,
                productId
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
                VALUES (?, 'in', ?, ?, ?, ?, ?)
              `).bind(
                productId,
                openingStock,
                previousStock,
                newStock,
                "Inventario inicial del producto.",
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
                      AND movement_type = 'in'
                      AND previous_stock = 0
                      AND new_stock = ?
                    ORDER BY id DESC
                    LIMIT 1
                  ),
                  (
                    SELECT id
                    FROM inventory_lots
                    WHERE product_id = ?
                      AND lot_number = ?
                    LIMIT 1
                  ),
                  ?
              `).bind(
                productId,
                newStock,
                productId,
                openingLotNumber,
                openingStock
              )
            ]);
          }

          return new Response(
            JSON.stringify({
              success: true,
              message: "El producto se creó correctamente.",
              id: productId
            }),
            {
              status: 201,
              headers: { "Content-Type": "application/json" }
            }
          );
        } catch (error) {
          console.error("Error creando producto:", error);

          return new Response(
            JSON.stringify({
              success: false,
              message: "Ocurrió un error al crear el producto."
            }),
            {
              status: 500,
              headers: { "Content-Type": "application/json" }
            }
          );
        }
      }


      // ACTUALIZAR PRODUCTO

      const productMatch = pathname.match(
        /^\/api\/admin\/products\/(\d+)$/
      );

      if (
        productMatch &&
        (method === "PUT" || method === "PATCH")
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const productId = Number(productMatch[1]);

        if (
          !Number.isSafeInteger(productId) ||
          productId <= 0
        ) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "El identificador del producto no es válido."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const body = await request.json() as ProductInput;
        const input = readProductInput(body);

        if (!input) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Los datos del producto no son válidos."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        if (
          input.categoryId !== null &&
          !(await categoryExists(env, input.categoryId))
        ) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "La categoría seleccionada no existe."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const existingProduct = await env.DB.prepare(`
          SELECT id, stock
          FROM products
          WHERE id = ?
          LIMIT 1
        `)
          .bind(productId)
          .first<{
            id: number;
            stock: number;
          }>();

        if (!existingProduct) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No se encontró el producto."
            }),
            {
              status: 404,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        if (input.stock !== existingProduct.stock) {
          return new Response(
            JSON.stringify({
              success: false,
              message:
                "La existencia no se modifica desde este formulario. Utiliza los movimientos de inventario."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        await env.DB.prepare(`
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

        return new Response(
          JSON.stringify({
            success: true,
            message: "El producto se actualizó correctamente."
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // DESACTIVAR PRODUCTO

      if (
        productMatch &&
        method === "DELETE"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const productId = Number(productMatch[1]);

        if (
          !Number.isSafeInteger(productId) ||
          productId <= 0
        ) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "El identificador del producto no es válido."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const result = await env.DB.prepare(`
          UPDATE products
          SET active = 0
          WHERE id = ?
        `)
          .bind(productId)
          .run();

        if (result.meta.changes === 0) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No se encontró el producto."
            }),
            {
              status: 404,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        return new Response(
          JSON.stringify({
            success: true,
            message: "El producto se desactivó correctamente."
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // REGISTRAR MOVIMIENTOS DE INVENTARIO

      if (
        pathname === "/api/admin/inventory/movements" &&
        method === "POST"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const body = await request.json() as InventoryMovementInput;

        const productId = Number(body.productId);

        if (
          !Number.isSafeInteger(productId) ||
          productId <= 0
        ) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "El producto indicado no es válido."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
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
            AND active = 1
          LIMIT 1
        `)
          .bind(productId)
          .first<{
            id: number;
            name: string;
            stock: number;
            cost_cents: number;
          }>();

        if (!product) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No se encontró el producto activo."
            }),
            {
              status: 404,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const movementType = String(
          body.movementType ?? ""
        ).trim() as MovementType;

        if (!MOVEMENT_TYPES.includes(movementType)) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "El tipo de movimiento no es válido."
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const note = body.note
          ? String(body.note).trim().slice(0, 1000)
          : null;

        if (
          movementType === "in" ||
          movementType === "return"
        ) {
          return await registerInboundMovement(
            env,
            product,
            body,
            session,
            movementType,
            note
          );
        }

        return await registerOutboundMovement(
          env,
          product,
          body,
          session,
          movementType,
          note
        );
      }


      // LISTAR MOVIMIENTOS DE INVENTARIO

      if (
        pathname === "/api/admin/inventory/movements" &&
        method === "GET"
      ) {
        const session = await getAdminSession(request, env);

        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "No tienes autorización."
            }),
            {
              status: 401,
              headers: { "Content-Type": "application/json" }
            }
          );
        }

        const movements = await listInventoryMovements(env);

        return new Response(
          JSON.stringify({
            success: true,
            movements
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // RUTA NO ENCONTRADA PARA LA API

      if (pathname.startsWith("/api/")) {
        return new Response(
          JSON.stringify({
            success: false,
            message: "La ruta solicitada no existe."
          }),
          {
            status: 404,
            headers: { "Content-Type": "application/json" }
          }
        );
      }


      // ENTREGAR ARCHIVOS DE LA APLICACIÓN

      return env.ASSETS.fetch(request);
    } catch (error) {
      console.error("Error general del Worker:", error);

      return new Response(
        JSON.stringify({
          success: false,
          message: "Ocurrió un error interno en el servidor."
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" }
        }
      );
    }
  }
};
