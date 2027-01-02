const FILE_ATTACHMENT = 17;
const canPickDir = 'showDirectoryPicker' in window;
const groups = [];
const $ = id => document.getElementById(id);
const drop = $('drop'), input = $('file'), out = $('out'), total = $('total');

const MIME = {
  pdf:'application/pdf', png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', webp:'image/webp', bmp:'image/bmp', svg:'image/svg+xml',
  txt:'text/plain', csv:'text/plain', xml:'text/plain', json:'text/plain', html:'text/plain', htm:'text/plain', log:'text/plain', md:'text/plain',
  mp4:'video/mp4', webm:'video/webm', mp3:'audio/mpeg', wav:'audio/wav', ogg:'audio/ogg'
};
const ext = n => (n.split('.').pop() || '').toLowerCase();
const mime = n => MIME[ext(n)] || 'application/octet-stream';

drop.onclick = async () => {
  if (!('showOpenFilePicker' in window)) return input.click();
  let hs;
  try { hs = await showOpenFilePicker({ multiple: true, id: 'pdfs', types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }] }); }
  catch { return; }
  for (const h of hs) await handle(await h.getFile(), h);
};
input.onchange = async () => { for (const f of input.files) await handle(f, null); input.value = ''; };
drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = async e => {
  e.preventDefault(); drop.classList.remove('over');
  const entries = [...e.dataTransfer.items].filter(i => i.kind === 'file')
    .map(i => ({ file: i.getAsFile(), h: i.getAsFileSystemHandle ? i.getAsFileSystemHandle() : null }));
  for (const en of entries) await handle(en.file, en.h ? await en.h : null);
};

$('clear').onclick = () => { groups.length = 0; out.innerHTML = ''; refresh(); };
$('zip').onclick = async () => {
  const zip = new JSZip();
  for (const g of groups) unique(g.items).forEach((n, i) => zip.file(`${base(g.pdf)}/${n}`, g.items[i].data));
  save(await zip.generateAsync({ type: 'blob' }), 'adjuntos.zip');
};
$('all').onclick = async () => {
  const withItems = groups.filter(g => g.items.length);
  if (!canPickDir) return $('zip').click();
  const dir = await pickDir(withItems[0].handle);
  if (!dir) return;
  for (const g of withItems) g.status.textContent = await writeGroup(dir, g);
};

function base(n) { return n.replace(/\.pdf$/i, ''); }
function unique(items) {
  const used = new Set();
  return items.map(it => {
    let n = it.name, k = 1;
    while (used.has(n.toLowerCase())) n = it.name.replace(/(\.[^.]*)?$/, m => ` (${k++})${m}`);
    used.add(n.toLowerCase());
    return n;
  });
}

function explainPerm() {
  if (localStorage.getItem('tfPermOk')) return Promise.resolve(true);
  return new Promise(res => {
    const d = document.getElementById('perm');
    d.querySelector('#permGo').onclick = () => { if (d.querySelector('#permRemember').checked) localStorage.setItem('tfPermOk', '1'); d.close(); res(true); };
    d.querySelector('#permNo').onclick = () => { d.close(); res(false); };
    d.showModal();
  });
}

async function pickDir(handle) {
  if (!(await explainPerm())) return null;
  try { return await showDirectoryPicker({ id: 'destino', mode: 'readwrite', startIn: handle || 'downloads' }); }
  catch { return null; }
}

async function writeGroup(dir, g) {
  const sub = await dir.getDirectoryHandle(`${base(g.pdf)}_adjuntos`, { create: true });
  const names = unique(g.items);
  for (let i = 0; i < names.length; i++) {
    const w = await (await sub.getFileHandle(names[i], { create: true })).createWritable();
    await w.write(g.items[i].data);
    await w.close();
  }
  return `✔ ${names.length} archivo(s) guardados en: ${dir.name}\\${sub.name}\\  (${names.join(', ')})`;
}

function refresh() {
  const n = groups.reduce((s, g) => s + g.items.length, 0);
  $('all').disabled = $('zip').disabled = n === 0;
  $('clear').disabled = out.children.length === 0;
  total.textContent = n ? `${n} adjunto(s) encontrados` : '';
}

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function saveOne(it, handle) {
  if (!('showSaveFilePicker' in window)) return save(new Blob([it.data]), it.name);
  try {
    const h = await showSaveFilePicker({ suggestedName: it.name, startIn: handle || 'downloads' });
    const w = await h.createWritable(); await w.write(it.data); await w.close();
    return `✔ Guardado: ${h.name}`;
  } catch { return ''; }
}

function size(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(1)} MB`;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

let vUrl = null, vItem = null, vHandle = null;
function view(it, handle) {
  vItem = it; vHandle = handle;
  const type = mime(it.name), body = $('vbody');
  body.innerHTML = '';
  $('vname').textContent = it.name;
  if (vUrl) URL.revokeObjectURL(vUrl);
  vUrl = URL.createObjectURL(new Blob([it.data], { type }));
  if (type === 'application/pdf') body.append(Object.assign(el('iframe'), { src: vUrl }));
  else if (type.startsWith('image/')) body.append(Object.assign(el('img'), { src: vUrl }));
  else if (type.startsWith('video/')) body.append(Object.assign(el('video'), { src: vUrl, controls: true }));
  else if (type.startsWith('audio/')) body.append(Object.assign(el('audio'), { src: vUrl, controls: true }));
  else if (type === 'text/plain') body.append(el('pre', null, new TextDecoder().decode(it.data)));
  else body.append(el('div', 'msg', `No se puede previsualizar un archivo .${ext(it.name)}. Descargalo para abrirlo con su programa.`));
  $('viewer').showModal();
}
$('vclose').onclick = () => $('viewer').close();
$('vdl').onclick = () => saveOne(vItem, vHandle);

async function handle(file, handle) {
  const card = el('div', 'pdf');
  card.append(el('h2', null, file.name));
  const msg = el('div', 'msg', 'Procesando…');
  card.append(msg);
  out.prepend(card);
  refresh();
  try {
    const items = await extract(file);
    msg.remove();
    const status = el('div', 'ok');
    const g = { pdf: file.name, handle, items, status };
    groups.push(g);
    if (!items.length) { card.append(el('div', 'msg', 'Este PDF no tiene adjuntos.')); return refresh(); }
    const ul = el('ul');
    for (const it of items) {
      const li = el('li');
      const info = el('div', 'info');
      info.append(el('div', 'name', it.name), el('div', 'meta', `${size(it.data.length)} · ${it.origin}`));
      const acts = el('div', 'acts');
      const v = el('button', 'sec', 'Ver'); v.dataset.i='eye';
      v.onclick = () => view(it, handle);
      const d = el('button', null, 'Guardar'); d.dataset.i='save';
      d.onclick = async () => { status.textContent = await saveOne(it, handle) || status.textContent; };
      acts.append(v, d);
      li.append(info, acts);
      ul.append(li);
    }
    card.append(ul);
    if (canPickDir) {
      const bar = el('div', 'bar');
      const b = el('button', 'sec', `Guardar los ${items.length} en la carpeta del PDF`); b.dataset.i='folder';
      b.onclick = async () => { const dir = await pickDir(handle); if (dir) status.textContent = await writeGroup(dir, g); };
      bar.append(b);
      card.append(bar);
    }
    card.append(status);
  } catch (e) {
    msg.className = 'msg err';
    msg.textContent = e.name === 'PasswordException' ? 'El PDF está protegido con contraseña.' : `No se pudo leer el PDF: ${e.message}`;
  }
  refresh();
}

async function extract(file) {
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const items = [];
  const atts = await doc.getAttachments();
  if (atts) for (const [key, a] of Object.entries(atts)) {
    items.push({ name: a.filename || key, data: a.content, origin: 'Adjunto del documento' });
  }
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    for (const ann of await page.getAnnotations()) {
      if (ann.annotationType === FILE_ATTACHMENT && ann.file) {
        items.push({ name: ann.file.filename, data: ann.file.content, origin: `Anotación en página ${p}` });
      }
    }
  }
  await doc.destroy();
  return items;
}

document.getElementById('tfy').textContent = new Date().getFullYear();
