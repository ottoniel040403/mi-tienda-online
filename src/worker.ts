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
  return Response.json({ success: false, error: message }, { status });
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlDecode(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);

  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function signSession(payload: string, secret: string): Promise<string> {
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

async function createSession(email: string, secret: string): Promise<string> {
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

    const signatureBytes = base64UrlDecode(signature);
    const signatureBuffer = new ArrayBuffer(signatureBytes.byteLength);
    new Uint8Array(signatureBuffer).set(signatureBytes);

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBuffer,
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

function getCookie(request: Request, name: string): string | null {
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
  if (!token || !env.ADMIN_SESSION_SECRET) return null;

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

function validText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maxLength;
}

function validInteger(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0;
}

function validPrice(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 10000000;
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
    ) return null;

    if (
      body.cost !== undefined &&
      !validPrice(body.cost)
    ) return null;

    if (
      body.minimumStock !== undefined &&
      !validInteger(body.minimumStock)
    ) return null;

    if (
      body.categoryId !== undefined &&
      body.categoryId !== null &&
      (!validInteger(body.categoryId) || body.categoryId === 0)
    ) return null;

    if (
      body.imageUrl !== undefined &&
      body.imageUrl !== null &&
      typeof body.imageUrl !== "string"
    ) return null;

    if (
      body.featured !== undefined &&
      typeof body.featured !== "boolean"
    ) return null;

    if (
      body.active !== undefined &&
      typeof body.active !== "boolean"
    ) return null;

    return body;
  } catch {
    return null;
  }
}

async function categoryExists(
  env: Env,
  categoryId: number | null | undefined
): Promise<boolean> {
  if (categoryId === null || categoryId === undefined) return true;

  const category = await env.DB
    .prepare("SELECT id FROM categories WHERE id = ? AND active = 1")
    .bind(categoryId)
    .first();

  return category !== null;
}

async function listProducts(env: Env, includeInactive = false) {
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
    ${includeInactive ? "" : "WHERE p.active = 1 AND (c.active = 1 OR c.id IS NULL)"}
    ORDER BY p.featured DESC, p.name ASC
  `;

  const result = await env.DB.prepare(sql).all<ProductRow>();

  return result.results.map((product) => ({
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

// LEER Y VALIDAR LOS DATOS DE UN MOVIMIENTO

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
      (typeof body.note !== "string" || body.note.length > 500)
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

    return body;
  } catch {
    return null;
  }
}

// CONSULTAR HISTORIAL DE INVENTARIO

async function listInventoryMovements(
  env: Env,
  url: URL
) {
  const productId = url.searchParams.get("productId");
  const movementType = url.searchParams.get("movementType");

  const limitValue = Number(url.searchParams.get("limit") ?? "100");
  const limit = Number.isSafeInteger(limitValue)
    ? Math.min(Math.max(limitValue, 1), 500)
    : 100;

  let sql = `
    SELECT
      m.id,
      m.product_id AS productId,
      p.name AS productName,
      m.movement_type AS movementType,
      m.quantity,
      m.previous_stock AS previousStock,
      m.new_stock AS newStock,
      m.note,
      m.performed_by AS performedBy,
      m.created_at AS createdAt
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

  const result = await env.DB
    .prepare(sql)
    .bind(...values)
    .all();

  return result.results;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // COMPROBAR CONEXIÓN CON D1

    if (path === "/api/health") {
      if (method !== "GET") {
        return jsonError("Método no permitido.", 405);
      }

      try {
        const result = await env.DB
          .prepare("SELECT 1 AS connection")
          .first<{ connection: number }>();

        if (result?.connection !== 1) {
          throw new Error("Respuesta inesperada de D1.");
        }

        return Response.json({
          success: true,
          message: "Conexión con Cloudflare D1 establecida.",
          database: "tienda-online",
          connected: true
        });
      } catch (error) {
        return Response.json({
          success: false,
          message: "No se pudo conectar con D1.",
          connected: false,
          error: error instanceof Error ? error.message : "Error desconocido"
        }, { status: 500 });
      }
    }

    // INICIAR SESIÓN

    if (path === "/api/admin/login") {
      if (method !== "POST") {
        return jsonError("Método no permitido.", 405);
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

        const contentType = request.headers.get("Content-Type") ?? "";
        if (!contentType.includes("application/json")) {
          return jsonError("Formato de solicitud no válido.", 415);
        }

        const body = await request.json() as {
          email?: string;
          password?: string;
        };

        const email = body.email?.trim().toLowerCase();
        const password = body.password;

        if (!email || typeof password !== "string" || !password) {
          return jsonError("Debes introducir el correo y la contraseña.", 400);
        }

        const expectedEmail = env.ADMIN_EMAIL.trim().toLowerCase();

        if (email !== expectedEmail || password !== env.ADMIN_PASSWORD) {
          return jsonError("Correo electrónico o contraseña incorrectos.", 401);
        }

        const token = await createSession(
          expectedEmail,
          env.ADMIN_SESSION_SECRET
        );

        return Response.json(
          { success: true, message: "Sesión iniciada." },
          { headers: { "Set-Cookie": sessionCookie(token) } }
        );
      } catch {
        return jsonError("No se pudo procesar el inicio de sesión.", 400);
      }
    }

    // COMPROBAR SESIÓN

    if (path === "/api/admin/session") {
      if (method !== "GET") {
        return jsonError("Método no permitido.", 405);
      }

      const session = await getAdminSession(request, env);

      return Response.json({
        success: true,
        authenticated: Boolean(session),
        ...(session ? { email: session.email } : {})
      });
    }

    // CERRAR SESIÓN

    if (path === "/api/admin/logout") {
      if (method !== "POST") {
        return jsonError("Método no permitido.", 405);
      }

      return Response.json(
        { success: true, message: "Sesión cerrada." },
        { headers: { "Set-Cookie": expiredSessionCookie() } }
      );
    }

    // CATEGORÍAS PÚBLICAS

    if (path === "/api/categories" && method === "GET") {
      try {
        const result = await env.DB
          .prepare(
            "SELECT id, name, slug FROM categories WHERE active = 1 ORDER BY name ASC"
          )
          .all();

        return Response.json({
          success: true,
          categories: result.results
        });
      } catch {
        return jsonError("No se pudieron consultar las categorías.", 500);
      }
    }

    // OPERACIONES ADMINISTRATIVAS DE CATEGORÍAS

    if (
      path === "/api/admin/categories" ||
      path.startsWith("/api/admin/categories/")
    ) {
      const session = await getAdminSession(request, env);

      if (!session) {
        return jsonError("Debes iniciar sesión como administrador.", 401);
      }

      if (path === "/api/admin/categories" && method === "GET") {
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
            LEFT JOIN products p ON p.category_id = c.id
            GROUP BY c.id
            ORDER BY c.name ASC
          `).all();

          return Response.json({
            success: true,
            total: result.results.length,
            categories: result.results
          });
        } catch {
          return jsonError("No se pudieron consultar las categorías.", 500);
        }
      }

      if (path === "/api/admin/categories" && method === "POST") {
        try {
          const body = await readCategoryInput(request);

          if (!body) {
            return jsonError("Introduce un nombre de categoría válido.", 400);
          }

          if (await categorySlugExists(env, body.slug!)) {
            return jsonError(
              "Ya existe una categoría con ese identificador. Cambia el nombre.",
              409
            );
          }

          const result = await env.DB.prepare(`
            INSERT INTO categories (name, slug, active)
            VALUES (?, ?, 1)
          `).bind(body.name!, body.slug!).run();

          return Response.json({
            success: true,
            message: "Categoría creada correctamente.",
            id: result.meta.last_row_id
          }, { status: 201 });
        } catch {
          return jsonError("No se pudo crear la categoría.", 500);
        }
      }

      const activateMatch = path.match(
        /^\/api\/admin\/categories\/(\d+)\/activate$/
      );

      if (activateMatch && method === "PATCH") {
        const id = Number(activateMatch[1]);

        if (!Number.isSafeInteger(id) || id <= 0) {
          return jsonError("Identificador de categoría no válido.", 400);
        }

        try {
          const existing = await env.DB
            .prepare("SELECT id, active FROM categories WHERE id = ?")
            .bind(id)
            .first<{ id: number; active: number }>();

          if (!existing) {
            return jsonError("Categoría no encontrada.", 404);
          }

          if (existing.active === 1) {
            return Response.json({
              success: true,
              message: "La categoría ya está activa."
            });
          }

          await env.DB.prepare(`
            UPDATE categories
            SET active = 1
            WHERE id = ?
          `).bind(id).run();

          return Response.json({
            success: true,
            message: "Categoría activada correctamente."
          });
        } catch {
          return jsonError("No se pudo activar la categoría.", 500);
        }
      }

      const categoryMatch = path.match(
        /^\/api\/admin\/categories\/(\d+)$/
      );

      if (categoryMatch) {
        const id = Number(categoryMatch[1]);

        if (!Number.isSafeInteger(id) || id <= 0) {
          return jsonError("Identificador de categoría no válido.", 400);
        }

        if (method === "PUT") {
          try {
            const body = await readCategoryInput(request);

            if (!body) {
              return jsonError("Introduce un nombre de categoría válido.", 400);
            }

            const existing = await env.DB
              .prepare("SELECT id FROM categories WHERE id = ?")
              .bind(id)
              .first();

            if (!existing) {
              return jsonError("Categoría no encontrada.", 404);
            }

            if (await categorySlugExists(env, body.slug!, id)) {
              return jsonError(
                "Ya existe otra categoría con ese identificador.",
                409
              );
            }

            await env.DB.prepare(`
              UPDATE categories
              SET name = ?, slug = ?
              WHERE id = ?
            `).bind(body.name!, body.slug!, id).run();

            return Response.json({
              success: true,
              message: "Categoría actualizada correctamente."
            });
          } catch {
            return jsonError("No se pudo actualizar la categoría.", 500);
          }
        }

        if (method === "DELETE") {
          try {
            const result = await env.DB.prepare(`
              UPDATE categories
              SET active = 0
              WHERE id = ? AND active = 1
            `).bind(id).run();

            if (result.meta.changes === 0) {
              return jsonError(
                "Categoría no encontrada o ya está desactivada.",
                404
              );
            }

            return Response.json({
              success: true,
              message: "Categoría desactivada correctamente. Los productos asociados se conservaron."
            });
          } catch {
            return jsonError("No se pudo desactivar la categoría.", 500);
          }
        }
      }

      return jsonError("Operación de categorías no válida.", 405);
    }

    // LISTADO DE PRODUCTOS PARA CLIENTES

    if (path === "/api/products" && method === "GET") {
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
          message: "No se pudieron consultar los productos.",
          error: error instanceof Error ? error.message : "Error desconocido"
        }, { status: 500 });
      }
    }

    // OPERACIONES ADMINISTRATIVAS DE INVENTARIO

    if (
      path === "/api/admin/inventory/movements" ||
      path === "/api/admin/inventory/movements/"
    ) {
      const session = await getAdminSession(request, env);

      if (!session) {
        return jsonError("Debes iniciar sesión como administrador.", 401);
      }

      // CONSULTAR HISTORIAL

      if (method === "GET") {
        try {
          const movements = await listInventoryMovements(env, url);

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

      // REGISTRAR MOVIMIENTO Y ACTUALIZAR STOCK

      if (method === "POST") {
        try {
          const body = await readInventoryMovement(request);

          if (!body) {
            return jsonError(
              "Revisa el producto, tipo, cantidad y dirección del ajuste.",
              400
            );
          }

          const product = await env.DB.prepare(`
            SELECT id, name, stock
            FROM products
            WHERE id = ?
          `).bind(body.productId!).first<{
            id: number;
            name: string;
            stock: number;
          }>();

          if (!product) {
            return jsonError("El producto no existe.", 404);
          }

          let change = body.quantity!;

          const type = body.movementType!;

          if (
            type === "exit" ||
            type === "sale" ||
            type === "damaged" ||
            type === "expired"
          ) {
            change = -change;
          }

          if (
            type === "adjustment" &&
            body.adjustmentDirection === "decrease"
          ) {
            change = -change;
          }

          const previousStock = product.stock;
          const newStock = previousStock + change;

          if (newStock < 0) {
            return jsonError(
              `Stock insuficiente. Disponible: ${previousStock}. Cantidad solicitada: ${body.quantity}.`,
              409
            );
          }

          let note = body.note?.trim() || null;

          if (type === "adjustment") {
            const direction = body.adjustmentDirection === "increase"
              ? "Ajuste de aumento"
              : "Ajuste de disminución";

            note = note ? `${direction}: ${note}` : direction;
          }

          // D1 ejecuta ambas operaciones dentro de un batch.
          // Si el stock cambió desde que lo consultamos,
          // el movimiento no se registra.

          const updateStatement = env.DB.prepare(`
            UPDATE products
            SET
              stock = ?,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
              AND stock = ?
              AND stock + ? >= 0
          `).bind(
            newStock,
            product.id,
            previousStock,
            change
          );

          const movementStatement = env.DB.prepare(`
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
            body.quantity!,
            previousStock,
            newStock,
            note,
            session.email
          );

          const results = await env.DB.batch([
            updateStatement,
            movementStatement
          ]);

          if (
            results[0].meta.changes !== 1 ||
            results[1].meta.changes !== 1
          ) {
            return jsonError(
              "El inventario cambió durante la operación. Actualiza la información e inténtalo nuevamente.",
              409
            );
          }

          return Response.json({
            success: true,
            message: "Movimiento registrado y stock actualizado correctamente.",
            movement: {
              productId: product.id,
              productName: product.name,
              movementType: type,
              quantity: body.quantity,
              previousStock,
              newStock,
              note,
              performedBy: session.email
            }
          }, { status: 201 });
        } catch (error) {
          return jsonError(
            error instanceof Error
              ? error.message
              : "No se pudo registrar el movimiento de inventario.",
            500
          );
        }
      }

      return jsonError("Método no permitido.", 405);
    }

    // TODAS LAS OPERACIONES DE PRODUCTOS REQUIEREN ADMINISTRADOR

    if (
      path === "/api/admin/products" ||
      path.startsWith("/api/admin/products/")
    ) {
      const session = await getAdminSession(request, env);

      if (!session) {
        return jsonError("Debes iniciar sesión como administrador.", 401);
      }

      // LISTAR TODOS LOS PRODUCTOS

      if (path === "/api/admin/products" && method === "GET") {
        try {
          const products = await listProducts(env, true);

          return Response.json({
            success: true,
            total: products.length,
            products
          });
        } catch {
          return jsonError("No se pudieron consultar los productos.", 500);
        }
      }

      // CREAR PRODUCTO

      if (path === "/api/admin/products" && method === "POST") {
        try {
          const body = await readProductInput(request);

          if (!body) {
            return jsonError("Revisa los datos del producto.", 400);
          }

          if (!(await categoryExists(env, body.categoryId))) {
            return jsonError("La categoría seleccionada no existe o está inactiva.", 400);
          }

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
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(
            body.name!.trim(),
            body.description ?? "",
            Math.round(body.price! * 100),
            Math.round((body.cost ?? 0) * 100),
            body.categoryId ?? null,
            body.stock!,
            body.minimumStock ?? 0,
            body.imageUrl ?? null,
            body.featured ? 1 : 0,
            body.active === false ? 0 : 1
          ).run();

          return Response.json({
            success: true,
            message: "Producto creado correctamente.",
            id: result.meta.last_row_id
          }, { status: 201 });
        } catch {
          return jsonError("No se pudo crear el producto.", 500);
        }
      }

      // MODIFICAR O DESACTIVAR PRODUCTO

      const match = path.match(/^\/api\/admin\/products\/(\d+)$/);

      if (match) {
        const id = Number(match[1]);

        if (!Number.isSafeInteger(id) || id <= 0) {
          return jsonError("Identificador de producto no válido.", 400);
        }

        if (method === "PUT") {
          try {
            const body = await readProductInput(request);

            if (!body) {
              return jsonError("Revisa los datos del producto.", 400);
            }

            if (!(await categoryExists(env, body.categoryId))) {
              return jsonError("La categoría seleccionada no existe o está inactiva.", 400);
            }

            const result = await env.DB.prepare(`
              UPDATE products
              SET
                name = ?,
                description = ?,
                price_cents = ?,
                cost_cents = ?,
                category_id = ?,
                stock = ?,
                minimum_stock = ?,
                image_url = ?,
                featured = ?,
                active = ?,
                updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `).bind(
              body.name!.trim(),
              body.description ?? "",
              Math.round(body.price! * 100),
              Math.round((body.cost ?? 0) * 100),
              body.categoryId ?? null,
              body.stock!,
              body.minimumStock ?? 0,
              body.imageUrl ?? null,
              body.featured ? 1 : 0,
              body.active === false ? 0 : 1,
              id
            ).run();

            if (result.meta.changes === 0) {
              return jsonError("Producto no encontrado.", 404);
            }

            return Response.json({
              success: true,
              message: "Producto actualizado correctamente."
            });
          } catch {
            return jsonError("No se pudo actualizar el producto.", 500);
          }
        }

        if (method === "DELETE") {
          try {
            const result = await env.DB.prepare(`
              UPDATE products
              SET active = 0, updated_at = CURRENT_TIMESTAMP
              WHERE id = ?
            `).bind(id).run();

            if (result.meta.changes === 0) {
              return jsonError("Producto no encontrado.", 404);
            }

            return Response.json({
              success: true,
              message: "Producto desactivado correctamente."
            });
          } catch {
            return jsonError("No se pudo desactivar el producto.", 500);
          }
        }
      }

      return jsonError("Operación de productos no válida.", 405);
    }

    if (path.startsWith("/api/")) {
      return jsonError("Ruta API no encontrada.", 404);
    }

    return env.ASSETS.fetch(request);
  }
};
