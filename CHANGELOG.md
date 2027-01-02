# Changelog — tecnofusion.dev

## [Unreleased]

### Added
- Vista previa propia al compartir el extractor de adjuntos PDF (#41510).
- Aviso de versión nueva con botón Actualizar y versión del build visible en el pie (#40397).

### Changed
- Skeleton de carga compartido, confirmación accesible de eliminación y logo enlazado en el pie (#38764).

### Security
- Reglas Firestore y Storage cerradas a admin: `isAdmin()` exige sesión con email verificado y correo `tecnofusion.it@gmail.com` (o claim `admin == true`). Escritura de `projects` solo admin, conservando validaciones de proyecto y límites de 10MB/contentType en Storage. Panel `/admin` y botón «Gestión» restringidos a admin en el frontend. Tests estáticos en `npm test` y 7 pruebas reales con emulador Firestore en `npm run test:emulator`. Sin desplegar.
- Hosting de producción (`tecnofusion-dev`): cabeceras CSP, HSTS, X-Frame-Options DENY, nosniff y Referrer-Policy.
- Cloud Functions `getProjects` (60/min) y `addProject` (10/min): límite de pedidos por IP en memoria, responde 429 con Retry-After.

## [1.1.8] - 2027-01-01

### Changed
- Íconos en los datos de contacto y en el botón de enviar.

## [1.1.7] - 2026-12-31

### Fixed
- El catálogo ya no muestra botones hacia repositorios privados, dominios inexistentes ni la carpeta de Drive borrada (#42028); la sincronización tampoco los vuelve a guardar.
- Letra mínima de 12 px y contraste 4,5:1 en contadores, cantidad de tecnologías, textos de ejemplo, errores y botón de ingreso (#42029).

### Changed
- La portada muestra 6 proyectos en celular y 9 en escritorio, con «Ver más proyectos»; reemplaza la paginación. En celular, Navi es un botón de ícono y los controles miden al menos 44 px (#42030).

### Security
- Dependencias sin vulnerabilidades en la raíz: `overrides` de `@grpc/grpc-js`, `undici` y `postcss-selector-parser` sin cambio de versión mayor (#42401).

## [1.1.6] - 2026-12-27

### Added
- Enlaces directos a **Privacidad** (`/privacidad`) y **Términos** (`/terminos`) en la barra superior (`Header`) de escritorio y móvil.

## [1.1.5] - 2026-12-27

### Added
- Páginas legales públicas `/privacidad` (Política de Privacidad) y `/terminos` (Condiciones del Servicio) con enlaces en el footer, navegación desde subrutas, HTML estático con metadatos Open Graph/Twitter propios y entrada en `sitemap.xml`.

## [1.1.4] - 2026-12-24

### Security
- `/debug/projects` pide sesión de administrador; antes la podía abrir cualquiera.
- Dependencias actualizadas por fallas de seguridad.

### Added
- Vista previa con imagen al compartir el sitio (`og:image`, 1200x630).

## [1.1.3] - 2026-12-04

### Fixed
- Restaura el logo (`/logo-header.png`) en el encabezado reemplazando el recuadro de texto `TF`.

## [1.1.2] - 2026-12-04

### Fixed
- Actualiza el celular de contacto a +54 9 11 3251-6970 y los enlaces de WhatsApp a wa.me/5491132516970.

## [1.1.1] - 2026-11-20

### Fixed
- Enlaces de navegación (menú, Hero, Servicios y footer) no desplazaban: los ids de sección (`proyectos`, `Servicios`, `Contacto`) no coincidían con los anchors `#projects`, `#servicios`, `#contact`.

## [1.1.0] - 2026-11-20

### Added
- Rediseño editorial completo *The well-kept board* (Tablero Editorial & Muro Asimétrico) con tipografía `Bricolage Grotesque` y `JetBrains Mono` y paleta Charcoal & Sage (`#F2EFE9` / `#DFDCD2` / `#1C1C1C` / `#8FA68E`).
- Enfoque explícito en **Sistemas Distribuidos**, Ingeniería Full-Stack, IA Aplicada y Productos SaaS propios en Hero, Servicios, Footer, SEO/OpenGraph y `BLUEPRINT.md`.
- Endpoint HTTP `addProject` protegido con API key en Cloud Functions y subida de imágenes de proyectos a Garage (S3-compatible).
- Resiliencia local cuando Firebase corre sin credenciales (`.env`), evitando pantalla en blanco y cayendo al catálogo estático.
- Archivo `VERSION`, `CHANGELOG.md`, `BLUEPRINT.md`, `docs/DECISIONS.md` y `.vscode/tasks.json`.
