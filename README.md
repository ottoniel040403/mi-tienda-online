Mi tienda online

Proyecto PWA con catálogo, carrito y reserva en efectivo al recibir. Preparado para Vite, React, Supabase y Cloudflare Pages/Workers Static Assets.

Importante antes de usarlo comercialmente

Esta entrega es una base integrada y configurable, no una instalación ya conectada a tus cuentas. Sin URL y clave pública de Supabase, la tienda funciona en modo de demostración local. El panel visible no debe considerarse un panel administrativo seguro hasta que se complete autenticación y autorización de administradores. No publiques información real de clientes en el modo local.

El flujo de reservas de esta primera entrega guarda el encabezado del pedido en Supabase, pero la creación transaccional de líneas, la validación y reserva de inventario, los códigos de entrega de un solo uso y el cierre de efectivo deben completarse mediante funciones de servidor antes de operar comercialmente. No se debe confiar en validaciones realizadas solo en el navegador.

1. Crear la base de datos

Entra en Supabase y crea un proyecto.

Abre SQL Editor.

Abre el archivo supabase/schema.sql de este ZIP, copia todo su contenido y pégalo en SQL Editor.

Pulsa Run.

Registra tu usuario en Authentication > Users.

Copia el UUID del usuario y asígnale rol admin desde SQL Editor:

update public.profiles set role='admin' where id='UUID-DEL-USUARIO';

(Primero debe existir la fila del perfil. En esta versión inicial se crea manualmente; no habilites permisos de administrador a usuarios desconocidos.)

2. Configurar las claves de Supabase

En Supabase abre Project Settings > API.

Copia Project URL y la clave anon / publishable.

En la raíz del proyecto crea un archivo llamado .env a partir de .env.example.

Pega los valores en VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.

Nunca coloques service_role en archivos VITE_, en GitHub ni en el navegador.

3. Publicar con GitHub y Cloudflare desde el navegador

Descomprime el ZIP en tu computadora.

En GitHub abre el repositorio mi-tienda-online.

Sube los archivos y carpetas del proyecto, conservando la estructura (src, public, supabase).

En Cloudflare abre el proyecto mi-tienda-online y comprueba que esté conectado al repositorio.

Configura el comando de compilación npm run build y el directorio de salida dist.

En las variables de entorno de compilación añade VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.

Guarda y vuelve a desplegar.

4. Qué incluye esta versión

* Diseño adaptable a móvil y escritorio.
* Catálogo de ejemplo, categorías y búsqueda.
* Carrito y formulario de reserva.
* Pago en efectivo al recibir; no integra pagos online.
* Preparación del mensaje del pedido para que el cliente lo envíe por WhatsApp.
* Conexión inicial con Supabase para leer catálogo y guardar reservas.
* SQL inicial para perfiles, categorías, productos, pedidos, líneas, inventario y cierres de caja.
* PWA: manifest, iconos SVG y service worker con caché básica.

5. Qué falta para producción real

Antes de recibir pedidos reales, hay que implementar y probar: login con roles y recuperación de contraseña; creación de perfiles segura; Edge Functions/RPC transaccionales para pedido + líneas + stock; control de duplicados y concurrencia; Storage con políticas para fotos; administración de productos y categorías conectada a la base; vistas separadas y protegidas para admin y repartidor; asignación de pedidos; códigos/QR de entrega de un solo uso; GPS con consentimiento; cola offline con IndexedDB y sincronización; cierre de caja auditado; configuración de horario de corte, zona horaria y coste de envío; notificaciones; copias de seguridad y pruebas de seguridad.

El service worker solo almacena la carcasa básica de la aplicación; no sincroniza pedidos offline ni garantiza disponibilidad de datos personales sin conexión.

6. Desarrollo

El proyecto usa Node.js, Vite y TypeScript. npm run build ejecuta TypeScript y Vite. No se ha ejecutado una compilación en este entorno; realiza el primer despliegue de prueba y comparte cualquier error exacto para corregirlo.

Actualización del proyecto
ENTORNO DE PRUEBAS - DESARROLLO
Esta versión es privada y se utiliza para probar cambios antes de publicarlos.
