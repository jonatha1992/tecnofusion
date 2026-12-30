# Auditoría de imágenes web — #41814

## Alcance de esta corrida: TecnoFusion

- `/`: PayAlert y Sentinel son ilustraciones SVG; no necesitan variantes raster. PayAlert es la única imagen con prioridad alta y carga inmediata; Sentinel y las portadas del catálogo cargan en diferido. La ficha carga su imagen al abrirse.
- `/privacidad` y `/terminos`: comparten el encabezado y pie con marcas SVG dimensionadas, sin un hero de imagen. `/tools/pdf-adjuntos/` conserva sus marcas SVG, dimensionadas, con carga diferida en el pie. Las imágenes Open Graph siguen en PNG para compatibilidad con las vistas previas.
- `/admin/dashboard`, alta/edición y `/debug/projects`: miniaturas y vista previa con dimensiones y carga diferida. Las URLs arbitrarias y los archivos recién elegidos no tienen variantes conocidas; no se inventan candidatos.
- El catálogo y sus fichas sirven 14 capturas con AVIF de 480 y 1200 px, WebP de respaldo y `sizes`. Los originales son de 1200 px: no se generan variantes de 1280/2400 por reescalado. A 1200 px, AVIF suma 341.010 bytes contra 494.446 de WebP (31% menos, no la mitad). Es una comparación de archivos, no una medición de red, LCP ni CLS.
- Queda pendiente auditar las demás webs. No se modificaron otros repositorios ni se midió el sitio publicado.

## Prompt para Claude

> En cada repositorio autorizado, inventariá rutas públicas, paneles y HTML estáticos. A 390 y 1366 px, con caché fría y Slow 4G, registrá `currentSrc`, bytes, LCP y CLS por ruta representativa. Para fotos y capturas, generá AVIF con `<picture>` y respaldo JPG o el formato actual compatible; usá candidatos reales de 480/1280/2400 px donde el original y el tamaño de render justifiquen esos anchos, sin ampliarlo, y escribí `sizes` según el layout. Conservá SVG e imágenes Open Graph apropiadas. Solo la imagen LCP de cada ruta lleva `fetchpriority="high"` sin lazy; diferí las que quedan debajo del primer pliegue. Reservá espacio con `width`/`height` o un contenedor de proporción conocida para contenido dinámico. En Next revisá HTML y red de `next/image`; no des por hecho AVIF, `sizes` ni prioridad. Compará antes/después con las mismas imágenes y configuración; verificá que los candidatos y el fallback carguen sin errores. Informá bytes, LCP/CLS y excepciones por ruta; no publiques sin aprobación.
