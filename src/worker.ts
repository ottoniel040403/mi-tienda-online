export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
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
          throw new Error("La base de datos no devolvió la respuesta esperada.");
        }

        return Response.json({
          success: true,
          message: "Conexión con Cloudflare D1 establecida.",
          database: "Tienda-Online",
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

    // Otras rutas API todavía no implementadas
    if (url.pathname.startsWith("/api/")) {
      return Response.json(
        { error: "Ruta API no encontrada" },
        { status: 404 }
      );
    }

    // Mostrar la aplicación web
    return env.ASSETS.fetch(request);
  }
};
