export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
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

export default {
  async fetch(
    request: Request,
    env: Env
  ): Promise<Response> {
    const url = new URL(request.url);

    // Comprobar conexión con la base de datos D1
    if (url.pathname === "/api/health") {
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

    // Consultar productos almacenados en D1
    if (url.pathname === "/api/products") {
      if (request.method !== "GET") {
        return Response.json(
          {
            success: false,
            error: "Método no permitido."
          },
          { status: 405 }
        );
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

    // Otras rutas API todavía no implementadas
    if (url.pathname.startsWith("/api/")) {
      return Response.json(
        {
          success: false,
          error: "Ruta API no encontrada"
        },
        { status: 404 }
      );
    }

    // Mostrar la aplicación web
    return env.ASSETS.fetch(request);
  }
};
