# MILROJAS DE LEYVA — Menú Digital Multi-Sede

Menú digital interactivo con **panel privado protegido por contraseña en servidor**, almacenamiento integrado en **Vercel Blob** (cambios en vivo en 1 segundo sin Supabase) y carga optimizada de fotos en **Cloudinary**.

## Características principales

- **Catálogo multi-sede en dos niveles**:
  1. **Líneas de producto por sede** (`enabledLineIds`): cada sede activa o desactiva familias enteras.
  2. **Productos individuales por sede**: oculta platos agotados o asigna precios/etiquetas especiales por sede.
- **Carta pública 100% limpia y segura**:
  - Sin ningún botón de administración visible para clientes.
  - Los clientes solo ven la lectura pública del menú y sus códigos QR directos (`/?sede=<slug>`).
- **URL privada exclusiva (`/gestion-milrojas`)**:
  - Protegida con contraseña validada en el servidor de Vercel (`ADMIN_PASSWORD`) + cookie segura `HttpOnly`.
  - Guarda cambios en vivo en **Vercel Blob** desde cualquier celular o computador (sin depender de tu PC).
  - Incluye **Matriz Sedes × Productos** optimizada para 150+ productos, gestión de sedes/líneas/productos, generador de QR descargables y subida directa de fotos a **Cloudinary**.

## Desarrollo local

```bash
npm install
npm run dev
```

- Menú público local: `http://localhost:5173/`
- Panel privado local: `http://localhost:5173/gestion-milrojas` (contraseña local por defecto: `milrojas2026`, configurable en `.env` con `VITE_LOCAL_ADMIN_PASSWORD`).

## Publicación en Vercel (gratis, paso a paso)

1. Sube este proyecto a un **repositorio privado en GitHub**.
2. En [vercel.com](https://vercel.com/new), importa tu repositorio (Vercel detecta automáticamente Vite, `vercel.json` y la carpeta `api/`).
3. En tu proyecto de Vercel ve a **Storage → Create Database → Blob** y haz clic en **Connect to Project** (esto crea automáticamente la variable `BLOB_READ_WRITE_TOKEN`).
4. En **Settings → Environment Variables**, agrega:
   - `ADMIN_PASSWORD` → tu contraseña privada real (mínimo 6 caracteres).
   - `ADMIN_SESSION_SECRET` → cualquier frase/cadena aleatoria larga (ej. 32+ caracteres).
   - *(Opcional)* `VITE_ADMIN_PATH` → si quieres cambiar `/gestion-milrojas` por otra ruta secreta (ej. `/mi-panel-secreto`).
   - *(Opcional)* `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`, `CLOUDINARY_FOLDER` → para que Cloudinary quede conectado automáticamente en el servidor solo para el admin autenticado.
5. Haz clic en **Redeploy** tras guardar las variables.
   - Tus clientes entran por `https://tu-sitio.vercel.app/` (o tu dominio propio).
   - Tú entras por `https://tu-sitio.vercel.app/gestion-milrojas` con tu contraseña real y das clic en **Guardar y publicar en vivo** cada vez que hagas cambios.
