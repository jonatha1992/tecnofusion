# Tecnofusion.dev — Project Blueprint

## Versión 1.1.7 — #42028 / #42029 / #42030 / #42401
- `src/data/brokenLinks.js` lista los destinos que no abren; lo aplican `publicProjects` y `sync-projects`. Quitar la entrada cuando vuelvan a ser públicos.
- El catálogo público usa tandas («Ver más proyectos»: 6 en celular, 9 desde 768 px) en lugar de páginas.
- `overrides` en `package.json` fuerza versiones corregidas dentro de la misma mayor; revisarlos al subir Firebase.
- `tools/pdf-adjuntos` se publica en dos sitios (`tecnofusion.dev/tools/pdf-adjuntos` y `tecnofusion-tools`): su código va en `app.js`, nunca escrito en la página (lo bloquea la CSP), y `write-version.mjs` le agrega la base y la versión al compilar.
- Pendiente: `getProjects` responde 500 en producción; revisar registros e IAM/despliegue de la función.

## Limpieza del panel de proyectos — #38675
- La sección de importación README está separada de `ProjectForm`; `projectFormData` prepara los datos de alta/edición sin montar React. Se retiró la ruta de diagnóstico y la bitácora existente registra fallas antes silenciadas.

## Lector de documentación y formulario — #40113 / #40115
- El catálogo monta Ficha y Docs bajo demanda; el lector Markdown/GFM queda fuera de la carga inicial, verificado sobre el build de Vite.
- El formulario delega GitHub y análisis README a `projectReadmeImport`, con clientes inyectables. `projectDraft` conserva la clave de borradores nuevos, valida los campos recuperados y permite guardar proyectos aunque el navegador no permita limpiar ese borrador.

## Páginas de proyectos — #40111
- El panel ordena por ID de Firestore para incluir fichas históricas sin fecha o con formatos distintos. Trae hasta 13 documentos (12 filas y un indicador de próxima página), usa cursores de ID y obtiene el total con un conteo agregado.
- El catálogo público conserva el snapshot generado antes del build y su orden. Renderiza hasta 10 fichas por página y vuelve a la primera al cambiar de categoría.

## README acotado — #40114
- Los README locales, de GitHub y del modal aceptan hasta 128 KiB de contenido; el modal corta la descarga al cerrarse. El análisis de IA recibe como máximo los primeros 16.000 caracteres UTF-16.

## Aviso de nueva versión — #40397
- Vite incorpora versión y SHA con el mismo origen que `/version.json`. La app compara ambos al abrir y al recuperar foco sin caché; el pie público identifica el build y el botón Actualizar recarga la página.

## Imágenes responsive — #41814
- Catálogo y ficha usan `ProjectImage` para servir AVIF de 480/1200 px con respaldo WebP y conservar los SVG. La auditoría por ruta de TecnoFusion y el prompt para el resto están en `docs/analisis/auditoria-imagenes.md`.

## Feedback de interfaz — #38764
- Portada y panel comparten `LoadingSkeleton`: shimmer solo cuando no se pidió movimiento reducido.
- El panel usa `ConfirmDialog` nativo para confirmar la eliminación, con foco inicial en Cancelar y botones inactivos durante la operación. Mantiene el único contenedor de notificaciones de React Toastify; el error de eliminación no se autocierra.
- El pie de las páginas públicas enlaza a TecnoFusion con el logo local SVG y carga diferida.

## Páginas legales públicas
- `/privacidad` y `/terminos` usan el layout público, están enlazadas desde el pie e incluyen los contactos de TecnoFusion y el alcance de TecnoFusion Auth con Google.
- `src/data/legalPages.js` comparte rutas y metadatos entre React y `scripts/legal-html.mjs`. Vite genera `dist/{privacidad,terminos}/index.html` con canonical, Open Graph y Twitter Card propios, reutilizando los assets del build y `https://tecnofusion.dev/og-image.png`.
- Firebase resuelve ambas URLs antes del fallback de la SPA. El sitemap las incluye; `npm test` verifica los HTML generados por Vite y las reglas de hosting.

## Seguridad web (tarea 38644) — 2026-12-21
- `firebase.json` hosting[0]: CSP + HSTS + XFO + nosniff + Referrer-Policy (verificado local: 0 violaciones CSP en / y /admin).
- `functions/rate-limit.js`: límite por IP inyectable en getProjects/addProject; tests en `functions/test/rate-limit.test.js`.
- Reglas Firestore (`firestore.rules`) y Storage (`storage.rules`): `isAdmin()` exige `request.auth != null`, `email_verified == true` y correo `tecnofusion.it@gmail.com` o claim `admin == true`. Firestore aplica `isAdmin()` en create/update/delete de `projects/{projectId}` conservando validaciones de `title`/`category`/`status`; Storage en write/delete de `projects/{projectId}/{fileName}` conservando límite 10MB y contentType. Lectura pública y denegación comodín se mantienen.
- Frontend: `src/constants/admin.js` exporta `ADMIN_EMAIL` e `isAdminByEmail`; `AuthContext` expone `isAdmin` (correo admin verificado o claim `admin` del ID token); `PrivateRoute` bloquea `/admin` si `!isAdmin` y `Header` muestra «Gestión» solo a admin.
- Tests: `test/rules-admin.test.js` (estático + `isAdminByEmail`) en `npm test`; `test/emulator/firestore-rules.test.js` (7 casos reales con emulador Firestore + `@firebase/rules-unit-testing`) vía `npm run test:emulator`. Storage no tiene emulador probado (escenario sin red/caché); queda cubierto por test estático.
- Commit en `dev` (tarea 38894). Nada quedó desplegado: las reglas de producción siguen con el `email_verified` solo; falta `firebase deploy --only firestore:rules,storage` (pendiente en Control Apps).

## Catálogo estático desde Control Apps — 2026-12-04
- `prebuild` ejecuta `scripts/sync-projects.mjs`: GET a `CONTROL_APPS_PUBLIC_URL/v1/projects?destino=tecnofusion&idioma=es`, paginación completa, contrato validado y timeout global de 5 s. Si falta la URL o falla red/HTTP/JSON/contrato, avisa y conserva el snapshot sin romper el build.
- `src/data/projects.json`: 28 fichas contrastadas con la fuente de Control Apps y GET público Firestore REST; orden histórico por fecha con milisegundos. Textos, tecnologías, demo y repositorio vienen del snapshot; dos valores históricos de demo que no eran URL quedan vacíos, no se convierten en enlaces relativos.
- `src/services/publicProjects.js` adapta el catálogo sin solicitudes de proyectos en el navegador. Reutiliza `resolveProjectImage` y portadas existentes; preserva estados y README en `presentation`. La ficha usa descripción larga cuando la API la entrega.
- `Projects.jsx` elimina efectos de carga, spinner de catálogo y fallback parcial de seis fichas. CRUD administrativo, formularios y autenticación siguen intactos en `projectService.js`.
- Tests con fetch simulado: paginación ES/EN, atomicidad, contrato, URLs, error HTTP/red/JSON y timeout; pruebas de fidelidad de las 28 fichas. Ejecutar `npm test` (Node Test Runner).
- `.vscode/launch.json`, `tasks.json` y `settings.json` ya existían y se conservan.

## Versión 1.1.3 — 2026-12-04
- Restaura el logo (`/logo-header.png`) en el encabezado. Publicación por el desplegador de Control Apps tras promover dev → test → main.

## Versión 1.1.2 — 2026-12-04
- Celular actualizado a +54 9 11 3251-6970. Publicación por el desplegador de Control Apps tras promover dev → test → main.

> Estado vivo del proyecto. Lee este archivo al empezar cada sesión y actualízalo antes de terminar.
> Última actualización: 2026-11-19 — Rediseño completo 'The well-kept board' (Tablero Editorial & Muro Asimétrico) en rama `dev`.

## Estado de despliegue (2026-11-20)
- Menú: ya corregido en prod (version.json sha a038146). Fichas sin Demo/Código: el build de prod no traía `VITE_FIREBASE_*` (desde 6862616 quitó GitHub Actions y el desplegador builda sin env) -> `db=null` -> `fallbackProjects`. Fix: `.env.production` versionado con la config web pública de Firebase (de `/__/firebase/init.json`; sin keys de IA) + links reales en `fallbackProjects`.
- Bloqueo de deploy: en `home-server/deployer/apps.json` tecnofusion tiene `main.deploy=false` y componente `hosting` con `deploy: []`; solo hay preview `test`. Para publicar vía desplegador hay que activar `main.deploy=true` y agregar `npx firebase-tools@13 deploy --only hosting:tecnofusion-dev --project tecnofuision-it` (+ credenciales Firebase en el host).

## 1. Resumen
- **Qué hace**: Sitio oficial y estudio/portfolio técnico de Tecnofusion (`tecnofusion.dev`), enfocado en Sistemas Distribuidos, Ingeniería de Software Full-Stack, Sistemas con IA, Automatización Operativa y Productos SaaS propios en producción, con panel de administración en Firebase y asistente comercial con IA (Navi / Gemini).
- **Para quién**: Clientes de ingeniería de software, empresas que buscan desarrollo SaaS/IA a medida y presentación de productos propios en producción.
- **Stack**: React 18, Vite 8, Tailwind CSS v4, Firebase (Auth, Firestore, Storage, Hosting, Cloud Functions), Google Generative AI (Gemini), Vitest + Testing Library.
- **Repositorio**: `https://github.com/jonatha1992/tecnofusion.git` (carpeta local: `E:/tecnofusion`)
- **Rama activa**: `dev` (flujo obligatorio: `dev` -> `test` -> `main`)
- **URLs**: Prod: `https://tecnofusion.dev` (`https://tecnofusion-it.web.app`)

## 2. Arquitectura y estructura
```
E:/tecnofusion/
├── index.html                  # Fuentes Bricolage Grotesque + JetBrains Mono, SEO y metadatos
├── src/
│   ├── App.jsx                 # Ruteo público (/), legal (/privacidad, /terminos) y admin (/admin/*)
│   ├── index.css               # Tokens del tablero editorial (#F2EFE9, #DFDCD2, #1C1C1C, #8FA68E)
│   ├── components/
│   │   ├── Header.jsx          # Barra editorial compacta + acceso admin
│   │   ├── Layout.jsx          # Contenedor general + footer de celdas ('The mark, built large')
│   │   ├── Hero.jsx            # Tablero de primera pantalla ('The well-kept board', sin carrusel ni video)
│   │   ├── Projects.jsx        # Muro asimétrico de sistemas en producción (snapshot Control Apps)
│   │   ├── Servicios.jsx       # Capacidades Full-Stack, IA, SaaS y Datos ('Lead line' + 'Statement cell')
│   │   ├── Contact.jsx         # Celda de acción conectada a WhatsApp, Google Sheets y Navi AI
│   │   ├── CustomerAssistant.jsx # Asistente Navi AI con puente localStorage hacia Contact
│   │   └── modals/             # ProjectDetailsModal.jsx y ReadmeModal.jsx
│   ├── data/projectCovers.js   # Mapa de portadas SVG locales por proyecto
│   └── services/               # projectService.js, firebase.js, geminiService.js
├── public/assets/projects/     # Especímenes SVG reales de sistemas en producción
└── test/                       # Suite unitaria e integración (Vitest)
```

## 3. Cómo correr y probar
- **Instalar**: `npm install`
- **Desarrollo**: `npm run dev`
- **Tests**: `npm test -- --run`
- **Build**: `npm run build`
- **Lint**: `npm run lint`
- **VS Code (F5)**: `.vscode/launch.json` y `.vscode/tasks.json` configurados para levantar Vite y correr tests.

## 4. Estado de funcionalidades
| Módulo / Feature | Estado | Notas |
|---|---|---|
| Tablero Hero ('The well-kept board') | ✅ Listo | Grilla 12 cols, sin `react-slick` ni video pesado, especímenes SVG reales |
| Muro Asimétrico de Proyectos | ✅ Listo | Snapshot Control Apps resiliente, sin Firestore público runtime, modales de ficha y README |
| Sección Servicios (Full-Stack, IA, SaaS) | ✅ Listo | Sin CCTV, sin emojis, sin fotos genéricas de Unsplash |
| Contacto + Puente Navi AI | ✅ Listo | Envío a WhatsApp + Google Sheets + autocompletado desde el chat |
| Panel Admin (`/admin/dashboard`) | ✅ Listo | CRUD de proyectos protegido con Firebase Auth |

## 5. Historial de sesiones
### 2026-11-19
- **Hicimos**: Rediseño integral de `tecnofusion.dev` bajo la dirección 1 elegida por Jonatan (**Tablero Editorial & Muro Asimétrico / 'The well-kept board'**, seed `850491372` de `design-taste-frontend`). Eliminación de carrusel/video en Hero, retiro de Seguridad CCTV, emojis y fotos de Unsplash en Servicios, actualización tipográfica a `Bricolage Grotesque` y paleta cálida `#F2EFE9` + charcoal `#1C1C1C` + sage `#8FA68E`.
- **Decisiones**: Posicionar el estudio 100% en Ingeniería de Software Full-Stack, Sistemas con IA, Automatización y Productos SaaS propios.
- **Quedó pendiente**: Revisión visual final de Jonatan antes de commit/promote a `test`.
