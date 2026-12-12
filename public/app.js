import { calculate, MATERIALS, DEFAULTS, PRODUCT_TYPES, MOUNTS } from '/core/index.js';

const STORAGE_KEY = 'homewood:project';
const editor = document.getElementById('editor');
const columnsEl = document.getElementById('columns');
const tpl = document.getElementById('column-tpl');
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Number(n).toLocaleString('ru-RU');

let lastResult = null;

// ---------- форма ----------

for (const name of ['bodyMaterial', 'facadeMaterial', 'backMaterial']) {
  const sel = editor.querySelector(`[name=${name}]`);
  for (const m of Object.values(MATERIALS)) sel.add(new Option(m.name, m.id));
}
for (const t of Object.values(PRODUCT_TYPES)) editor.querySelector('[name=type]').add(new Option(t.name, t.id));
for (const [id, name] of Object.entries(MOUNTS)) editor.querySelector('[name=mount]').add(new Option(name, id));

const field = (n) => editor.querySelector(`[name=${n}]`);

// Поля, которые зависят от типа изделия и способа установки
function syncForm() {
  const type = PRODUCT_TYPES[field('type').value];
  editor.classList.toggle('sliding', type.sliding);
  const wall = field('mount').value === 'wall';
  field('plinth').disabled = wall;
  if (wall) field('plinth').value = 0;
}

// Новый тип изделия: стартовые размеры и секции этого типа, материалы остаются
function applyType(typeId) {
  const t = PRODUCT_TYPES[typeId];
  loadSpec({
    type: typeId,
    name: t.name,
    ...t.defaults,
    bodyMaterial: field('bodyMaterial').value,
    facadeMaterial: field('facadeMaterial').value,
    backMaterial: field('backMaterial').value,
    facadeGap: Number(field('facadeGap').value),
  });
}

function addColumn(data = {}) {
  const node = tpl.content.firstElementChild.cloneNode(true);
  for (const [k, v] of Object.entries(data)) {
    const input = node.querySelector(`[name=${k}]`);
    if (!input) continue;
    if (input.type === 'checkbox') input.checked = Boolean(v);
    else input.value = v;
  }
  node.querySelector('.remove').addEventListener('click', () => {
    if (columnsEl.children.length > 1) {
      node.remove();
      renumber();
      update();
    }
  });
  columnsEl.append(node);
  renumber();
}

function renumber() {
  [...columnsEl.children].forEach((c, i) => (c.querySelector('legend').textContent = `Секция ${i + 1}`));
}

function readSpec() {
  const val = (n) => editor.querySelector(`[name=${n}]`).value;
  const sliding = PRODUCT_TYPES[val('type')].sliding;
  return {
    type: val('type'),
    name: val('name'),
    mount: val('mount'),
    width: Number(val('width')),
    height: Number(val('height')),
    depth: Number(val('depth')),
    plinth: Number(val('plinth')),
    facadeGap: Number(val('facadeGap')),
    bodyMaterial: val('bodyMaterial'),
    facadeMaterial: val('facadeMaterial'),
    backMaterial: val('backMaterial'),
    ...(sliding ? { slidingDoors: Number(val('slidingDoors')) } : {}),
    columns: [...columnsEl.children].map((c) => ({
      shelves: Number(c.querySelector('[name=shelves]').value),
      drawers: Number(c.querySelector('[name=drawers]').value),
      drawerHeight: Number(c.querySelector('[name=drawerHeight]').value),
      doors: Number(c.querySelector('[name=doors]').value),
      rod: c.querySelector('[name=rod]').checked,
    })),
  };
}

function loadSpec(input) {
  const type = PRODUCT_TYPES[input.type] || PRODUCT_TYPES.wardrobe;
  const spec = {
    plinth: DEFAULTS.plinth,
    facadeGap: DEFAULTS.facadeGap,
    bodyMaterial: DEFAULTS.bodyMaterial,
    facadeMaterial: DEFAULTS.facadeMaterial,
    backMaterial: DEFAULTS.backMaterial,
    slidingDoors: 2,
    name: type.name,
    ...type.defaults,
    ...input,
    type: type.id,
  };
  for (const k of ['type', 'name', 'mount', 'width', 'height', 'depth', 'plinth', 'facadeGap', 'slidingDoors', 'bodyMaterial', 'facadeMaterial', 'backMaterial']) {
    if (spec[k] !== undefined) editor.querySelector(`[name=${k}]`).value = spec[k];
  }
  columnsEl.innerHTML = '';
  (spec.columns?.length ? spec.columns : [{}]).forEach(addColumn);
  update();
}

// ---------- расчёт и отрисовка ----------

function update() {
  syncForm();
  const spec = readSpec();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(spec));
  try {
    lastResult = calculate(spec);
    $('error').hidden = true;
  } catch (err) {
    lastResult = null;
    $('error').hidden = false;
    $('error').textContent = err.message;
    return;
  }
  renderDrawing(lastResult);
  $('warnings').innerHTML = lastResult.warnings.map((w) => `<div>${esc(w)}</div>`).join('');
  renderCutting(lastResult);
  renderCost(lastResult);
}

function renderDrawing(r) {
  const { width: W, height: H } = r.dimensions;
  const showFacades = $('show-facades').checked;
  const fs = Math.max(W, H) / 45; // размер шрифта размерных подписей
  const m = fs * 3;
  const flip = (e) => H - e.y - e.h;
  const out = [];
  for (const e of r.layout) {
    if (e.kind === 'rod') {
      out.push(`<line class="rod" x1="${e.x + 10}" y1="${flip(e)}" x2="${e.x + e.w - 10}" y2="${flip(e)}"/>`);
    } else if (e.kind === 'slide') {
      if (!showFacades) continue;
      const y = flip(e);
      out.push(`<rect class="slide ${e.track ? 'back' : ''}" x="${e.x}" y="${y}" width="${e.w}" height="${e.h}"/>`);
      out.push(`<rect class="slide-profile" x="${e.x}" y="${y}" width="26" height="${e.h}"/><rect class="slide-profile" x="${e.x + e.w - 26}" y="${y}" width="26" height="${e.h}"/>`);
    } else if (e.kind === 'door' || e.kind === 'drawer') {
      if (!showFacades) continue;
      const y = flip(e);
      out.push(`<rect class="${e.kind}" x="${e.x}" y="${y}" width="${e.w}" height="${e.h}"/>`);
      if (e.kind === 'door') {
        const hx = e.hinge === 'left' ? e.x : e.x + e.w;
        const ox = e.hinge === 'left' ? e.x + e.w : e.x;
        out.push(`<polyline class="hinge-mark" points="${ox},${y} ${hx},${y + e.h / 2} ${ox},${y + e.h}"/>`);
        const handleX = e.hinge === 'left' ? e.x + e.w - 50 : e.x + 30;
        out.push(`<rect class="handle" x="${handleX}" y="${y + e.h / 2 - 80}" width="20" height="160" rx="6"/>`);
      } else {
        out.push(`<rect class="handle" x="${e.x + e.w / 2 - 80}" y="${y + 30}" width="160" height="18" rx="6"/>`);
      }
    } else {
      out.push(`<rect class="${e.kind}" x="${e.x}" y="${flip(e)}" width="${e.w}" height="${e.h}"/>`);
    }
  }
  // размеры
  out.push(`<line class="dim-line" x1="0" y1="${H + fs}" x2="${W}" y2="${H + fs}"/>`);
  out.push(`<text class="dim" style="font-size:${fs}px" x="${W / 2}" y="${H + fs * 2.3}" text-anchor="middle">${W}</text>`);
  out.push(`<line class="dim-line" x1="${-fs}" y1="0" x2="${-fs}" y2="${H}"/>`);
  out.push(`<text class="dim" style="font-size:${fs}px" x="${-fs * 1.5}" y="${H / 2}" text-anchor="middle" transform="rotate(-90 ${-fs * 1.5} ${H / 2})">${H}</text>`);
  $('drawing').innerHTML = `<svg viewBox="${-m} ${-20} ${W + m + 20} ${H + m}" xmlns="http://www.w3.org/2000/svg">${out.join('')}</svg>`;
}

function renderCutting(r) {
  $('tab-cutting').innerHTML = r.cutting
    .map((c) =>
      c.sheets
        .map((s) => {
          const rects = s.placements
            .map((p) => {
              const label = p.length > 120 && p.width > 60 ? `<text class="part-label" x="${p.x + p.length / 2}" y="${p.y + p.width / 2 + 14}" text-anchor="middle">${p.id} ${Math.round(p.rotated ? p.width : p.length)}×${Math.round(p.rotated ? p.length : p.width)}</text>` : '';
              return `<g><title>${esc(p.name)}: ${p.rotated ? p.width : p.length}×${p.rotated ? p.length : p.width}</title><rect class="part" x="${p.x}" y="${p.y}" width="${p.length}" height="${p.width}"/>${label}</g>`;
            })
            .join('');
          return `<div class="sheet"><h3>${esc(c.materialName)} — лист ${s.index} из ${c.sheets.length}, ${s.length}×${s.width}, заполнение ${s.usage}%</h3>
          <svg viewBox="0 0 ${s.length} ${s.width}" xmlns="http://www.w3.org/2000/svg">${rects}</svg></div>`;
        })
        .join(''),
    )
    .join('');
}

function renderCost(r) {
  const rows = r.cost.lines
    .map((l) => `<tr><td>${esc(l.group)}</td><td>${esc(l.name)}</td><td class="num">${fmt(l.qty)} ${esc(l.unit)}</td><td class="num">${fmt(l.price)}</td><td class="num">${fmt(l.total)}</td></tr>`)
    .join('');
  $('tab-cost').innerHTML = `<table>
    <thead><tr><th>Группа</th><th>Позиция</th><th class="num">Кол.</th><th class="num">Цена, ₽</th><th class="num">Сумма, ₽</th></tr></thead>
    <tbody>${rows}<tr class="total"><td colspan="4">Итого</td><td class="num">${fmt(r.cost.total)}</td></tr></tbody></table>
    <p class="subtitle">Цены примерные, задаются в src/core/materials.js.</p>`;
}

// ---------- события ----------

editor.addEventListener('input', (e) => (e.target.name === 'type' ? applyType(e.target.value) : update()));
$('show-facades').addEventListener('change', () => lastResult && renderDrawing(lastResult));
$('btn-add-col').addEventListener('click', () => {
  addColumn({ shelves: 3 });
  update();
});

document.querySelector('.tabs').addEventListener('click', (e) => {
  const tab = e.target.dataset?.tab;
  if (!tab) return;
  document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab').forEach((t) => (t.hidden = t.id !== `tab-${tab}`));
});

function download(name, content, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

$('btn-save').addEventListener('click', () => {
  const spec = readSpec();
  download(`${spec.name || 'project'}.json`, JSON.stringify(spec, null, 2), 'application/json');
});
$('btn-print').addEventListener('click', () => window.print());
$('file-open').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    loadSpec(JSON.parse(await file.text()));
  } catch {
    alert('Не удалось прочитать файл проекта');
  }
  e.target.value = '';
});

// ---------- старт ----------

const saved = localStorage.getItem(STORAGE_KEY);
loadSpec(saved ? JSON.parse(saved) : { type: 'wardrobe' });
