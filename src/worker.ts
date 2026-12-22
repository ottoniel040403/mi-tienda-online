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
