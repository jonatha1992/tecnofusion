// Enlaces que hoy no abren: repositorios privados, dominios inexistentes una carpeta borrada y un almacenamiento suspendido (402).
// Quitar la entrada cuando el destino vuelva a ser público.
const BROKEN_LINKS = [
  'github.com/jonatha1992/voxnote-ai',
  'github.com/jonatha1992/gestorcoc',
  'github.com/jonatha1992/spinpredictor2',
  'github.com/jonatha1992/aesfron',
  'github.com/jonatha1992/vue_aplicacion_expenses',
  'spinpredictor.site',
  'aesfron.com',
  'drive.google.com/drive/folders/1xQjfPNuMF6r0xZRcek96iU9X9TViqP21',
  'firebasestorage.googleapis.com/v0/b/tecnofuision-it.firebasestorage.app',
];

// Los README "raw" dependen del mismo repositorio; en GitHub las mayúsculas no cambian el destino.
function linkKey(url) {
  if (!URL.canParse(url)) return '';
  const { hostname, pathname } = new URL(url);
  const host = hostname.replace(/^www\./, '').replace(/^raw\.githubusercontent\.com$/, 'github.com');
  const path = pathname.replace(/\/+$/, '').replace(/\.git$/i, '');
  return host + (host === 'github.com' ? path.toLowerCase() : path);
}

export function liveLink(url) {
  const key = linkKey(url);
  return BROKEN_LINKS.some((broken) => key === broken || key.startsWith(`${broken}/`)) ? '' : url;
}
