export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;

  // Estos valores se configurarán como secretos en Cloudflare.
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
  stock: number;
  image_url: string | null;
  featured: number;
  active: number;
}

interface AdminSession {
  email: string;
  exp: number;
}

const SESSION_COOKIE = "admin_session";
const SESSION_DURATION = 8 * 60 * 60;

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
    (character) => character.charCodeAt(0)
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
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlDecode(signature),
      new TextEncoder().encode(payload)
    );

    if (!valid) {
      return null;
    }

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

    if (separator === -1) {
      continue;
    }

    const key = cookie.slice(0, separator).trim();
    const value = cookie.slice(separator + 1).trim();

    if (key === name) {
      return value;
    }
  }

  return null;
}

async function getAdminSession(
  request: Request,
  env: Env
): Promise<AdminSession | null> {
  const token = getCookie(request, SESSION_COOKIE);

  if (!token) {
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

export default {
  async fetch(
    request: Request,
    env: Env
  ): Promise<Response> {
    const url = new URL(request.url);

    // Comprobar conexión con la base de datos D1.
    if (url.pathname === "/api/health") {
      if (request.method !== "GET") {
        return jsonError("Método no permitido.", 405);
      }

      try {
        const result = await env.DB
          .prepare("SELECT 1 AS connection")
          .first<{ connection: number }>();

        if (result?.connection !== 1) {
          throw new Error(
            "La base de datos no devolvió la respuesta esperada."
          );
        }

        return Response.json({
          success: true,
          message: "Conexión con Cloudflare D1 establecida.",
          database: "tienda-online",
          connected: true
        });
      } catch (error) {
        return Response.json(
          {
            success: false,
            message: "No se pudo conectar con la base de datos D1.",
            connected: false,
            error: error instanceof Error
              ? error.message
              : "Error desconocido"
          },
          { status: 500 }
        );
      }
    }

    // Inicio de sesión del administrador.
    if (url.pathname === "/api/admin/login") {
      if (request.method !== "POST") {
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

        if (
          !email ||
          typeof password !== "string" ||
          password.length === 0
        ) {
          return jsonError(
            "Debes introducir el correo y la contraseña.",
            400
          );
        }

        const expectedEmail = env.ADMIN_EMAIL.trim().toLowerCase();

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
            message: "Sesión de administrador iniciada."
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

    // Consultar si existe una sesión válida.
    if (url.pathname === "/api/admin/session") {
      if (request.method !== "GET") {
        return jsonError("Método no permitido.", 405);
      }

      const session = await getAdminSession(request, env);

      if (!session) {
        return Response.json({
          success: true,
          authenticated: false
        });
      }

      return Response.json({
        success: true,
        authenticated: true,
        email: session.email
      });
    }

    // Cerrar la sesión del administrador.
    if (url.pathname === "/api/admin/logout") {
      if (request.method !== "POST") {
        return jsonError("Método no permitido.", 405);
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

    // Consultar productos almacenados en D1.
    if (url.pathname === "/api/products") {
      if (request.method !== "GET") {
        return jsonError("Método no permitido.", 405);
      }

      try {
        const result = await env.DB
          .prepare(`
            SELECT
              p.id,
              p.name,
              p.description,
              p.price_cents,
              c.name AS category,
              p.stock,
              p.image_url,
              p.featured,
              p.active
            FROM products p
            LEFT JOIN categories c
              ON p.category_id = c.id
            WHERE p.active = 1
              AND (c.active = 1 OR c.id IS NULL)
            ORDER BY p.featured DESC, p.name ASC
          `)
          .all<ProductRow>();

        const products = result.results.map((product) => ({
          id: product.id,
          name: product.name,
          description: product.description ?? "",
          price: product.price_cents / 100,
          category: product.category ?? "Otros productos",
          stock: product.stock,
          imageUrl: product.image_url,
          featured: product.featured === 1
        }));

        return Response.json({
          success: true,
          total: products.length,
          products
        });
      } catch (error) {
        return Response.json(
          {
            success: false,
            message: "No se pudieron consultar los productos.",
            error: error instanceof Error
              ? error.message
              : "Error desconocido"
          },
          { status: 500 }
        );
      }
    }

    // Otras rutas API todavía no implementadas.
    if (url.pathname.startsWith("/api/")) {
      return jsonError("Ruta API no encontrada.", 404);
    }

    // Mostrar la aplicación web.
    return env.ASSETS.fetch(request);
  }
};
