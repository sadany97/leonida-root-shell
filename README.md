# LEONIDA // ROOT SHELL v4.1 PWA

Aplicación compañera local. No inicia sesión, no se conecta a PSN/Rockstar y no modifica la consola.

## Publicación en GitHub Pages

1. Crea el repositorio público `leonida-root-shell` bajo `sadany97`.
2. Sube el contenido de esta carpeta a la raíz de la rama `main`.
3. En **Settings → Pages**, selecciona **Deploy from a branch**, rama `main`, carpeta `/ (root)` y guarda.
4. La URL esperada es `https://sadany97.github.io/leonida-root-shell/`.

## Instalación en iPhone/iPad

Abre la URL en Safari → Compartir → Añadir a pantalla de inicio. La primera carga requiere conexión para descargar los archivos y llenar la caché offline.

## Notas técnicas

- Los datos de progreso continúan usando `localStorage` con la clave `leonida_root_shell_v4`; no se descartan los datos de v4.0.
- `sw.js` precarga el shell local y aplica caché de recursos solicitados, incluidos recursos externos cuando el navegador permite almacenarlos.
- La interfaz existente carga Tailwind y fuentes desde CDN. Esos recursos se guardan en caché después de cargarse correctamente al menos una vez; para una experiencia offline totalmente independiente de terceros, conviene compilar/vendorizar Tailwind y las fuentes en una siguiente iteración.
- El Service Worker requiere HTTPS o localhost. Abrir `index.html` directamente como archivo no activa PWA.


Deployment is configured through GitHub Actions. The app assets are stored at the repository root.

GitHub Pages source selected: GitHub Actions.
