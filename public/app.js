import { PRODUCT_TYPES, getType, isAsked, validateAnswers, cleanAnswers, CELL_NAMES, defaultGrid, setColumns, setRows, toggleCell, describeGrid } from '/core/index.js';

const STORAGE_KEY = 'homewood:draft';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Number(n).toLocaleString('ru-RU');

// Состояние: выбранный тип, ответы, текущий шаг (0 — выбор типа, 1..N — разделы, N+1 — итог)
let state = { type: null, answers: {}, step: 0 };
let showErrors = false;

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---------- шаги ----------

function stepTitles() {
  const type = getType(state.type);
  return ['Тип изделия', ...(type ? type.sections.map((s) => s.title) : ['Вопросы']), 'Итог'];
}

function renderSteps() {
  const titles = stepTitles();
  $('steps').innerHTML = titles
    .map((t, i) => `<li class="${i === state.step ? 'current' : i < state.step ? 'done' : ''}">${esc(t)}</li>`)
    .join('');
}

function render() {
  const type = getType(state.type);
  const last = type ? type.sections.length + 1 : 1;
  if (!type) state.step = 0;
  state.step = Math.min(state.step, last);
  renderSteps();
  $('btn-reset').hidden = !type;
  $('step-type').hidden = state.step !== 0;
  $('step-questions').hidden = state.step === 0 || state.step === last;
  $('step-summary').hidden = state.step !== last;
  if (state.step === 0) renderTypes();
  else if (state.step === last) renderSummary();
  else renderSection(type.sections[state.step - 1]);
  save();
}

// ---------- выбор типа ----------

function renderTypes() {
  $('types').innerHTML = PRODUCT_TYPES.map(
    (t) => `<button type="button" class="type ${t.id === state.type ? 'selected' : ''}" data-type="${t.id}">
      ${typeIcon(t.id)}<span>${esc(t.name)}</span></button>`,
  ).join('');
}

$('types').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-type]');
  if (!btn) return;
  if (btn.dataset.type !== state.type) state.answers = {};
  state.type = btn.dataset.type;
  state.step = 1;
  showErrors = false;
  render();
});

// ---------- вопросы ----------

function sectionErrors(section) {
  const all = validateAnswers(state.type, state.answers);
  return Object.fromEntries(section.questions.filter((q) => all[q.id]).map((q) => [q.id, all[q.id]]));
}

function renderSection(section) {
  const type = getType(state.type);
  $('section-title').textContent = section.title;
  $('type-badge').textContent = type.name;
  // у разбивки по фасадам есть стартовое значение: один фасад на всю тумбу
  for (const q of section.questions) {
    if (q.kind === 'facadeGrid' && !Array.isArray(state.answers[q.id])) state.answers[q.id] = defaultGrid();
  }
  const errors = showErrors ? sectionErrors(section) : {};
  $('questions').innerHTML = section.questions
    .filter((q) => isAsked(q, state.answers))
    .map((q) => questionHtml(q, state.answers[q.id], errors[q.id]))
    .join('');
  $('btn-next').textContent = state.step === type.sections.length ? 'К итогу' : 'Далее';
  renderFigure($('plan'), section.figure);
}

function renderFigure(el, figure) {
  el.hidden = !figure;
  if (figure === 'plan') renderPlan(el);
  else if (figure === 'side') renderSide(el);
  else if (figure === 'front') renderFront(el, el.id === 'plan');
}

function questionHtml(q, value, error) {
  const hint = q.hint ? `<small>${esc(q.hint)}</small>` : '';
  const err = error ? `<div class="field-error">${esc(error)}</div>` : '';
  if (q.kind === 'facadeGrid') return gridHtml(q, value, error);
  if (q.kind === 'yesno') {
    const opt = (v, label) => `<label class="choice"><input type="radio" name="${q.id}" value="${v}" ${value === v ? 'checked' : ''}><span>${label}</span></label>`;
    return `<fieldset class="q ${error ? 'invalid' : ''}" data-q="${q.id}"><legend>${esc(q.label)}</legend>${hint}
      <div class="choices">${opt(true, 'Да')}${opt(false, 'Нет')}</div>${err}</fieldset>`;
  }
  return `<label class="q ${error ? 'invalid' : ''}" data-q="${q.id}"><span class="q-label">${esc(q.label)}</span>${hint}
    <input name="${q.id}" type="number" inputmode="numeric" min="${q.min}" max="${q.max}" step="1" value="${value ?? ''}" placeholder="${q.min}–${q.max}">${err}</label>`;
}

// Разбивка по фасадам: количество по ширине и по высоте в каждой секции
function stepper(label, value, min, max, action) {
  return `<div class="stepper-row"><span>${esc(label)}</span>
    <div class="stepper">
      <button type="button" data-grid="${action}" data-delta="-1" ${value <= min ? 'disabled' : ''} aria-label="${esc(label)}: меньше">−</button>
      <output>${value}</output>
      <button type="button" data-grid="${action}" data-delta="1" ${value >= max ? 'disabled' : ''} aria-label="${esc(label)}: больше">+</button>
    </div></div>`;
}

function gridHtml(q, grid, error) {
  const err = error ? `<div class="field-error">${esc(error)}</div>` : '';
  const rows = grid.map((cells, i) => stepper(grid.length > 1 ? `Секция ${i + 1}: по высоте` : 'Количество по высоте', cells.length, 1, q.maxRows, `rows:${i}`));
  return `<fieldset class="q ${error ? 'invalid' : ''}" data-q="${q.id}"><legend>${esc(q.label)}</legend>
    ${stepper('Количество по ширине', grid.length, 1, q.maxColumns, 'cols')}
    <div class="stepper-group">${rows.join('')}</div>
    <small>На схеме нажмите на ячейку, чтобы убрать или вернуть фасад.</small>${err}</fieldset>`;
}

function gridQuestion() {
  return getType(state.type).sections[state.step - 1].questions.find((q) => q.kind === 'facadeGrid');
}

function updateGrid(fn) {
  const q = gridQuestion();
  state.answers[q.id] = fn(state.answers[q.id]);
  renderSection(getType(state.type).sections[state.step - 1]);
  save();
}

$('questions').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-grid]');
  if (!btn) return;
  const [action, col] = btn.dataset.grid.split(':');
  const delta = Number(btn.dataset.delta);
  updateGrid((grid) => (action === 'cols' ? setColumns(grid, grid.length + delta) : setRows(grid, Number(col), grid[col].length + delta)));
  // после перерисовки возвращаем фокус на ту же кнопку (или на соседнюю, если эта стала неактивной)
  const same = $('questions').querySelector(`[data-grid="${btn.dataset.grid}"][data-delta="${btn.dataset.delta}"]`);
  (same && !same.disabled ? same : $('questions').querySelector(`[data-grid="${btn.dataset.grid}"]:not([disabled])`))?.focus();
});

$('plan').addEventListener('click', (e) => {
  const cell = e.target.closest('[data-cell]');
  if (!cell) return;
  const [col, row] = cell.dataset.cell.split(':').map(Number);
  updateGrid((grid) => toggleCell(grid, col, row));
  $('plan').querySelector(`[data-cell="${col}:${row}"]`)?.focus();
});

$('questions').addEventListener('input', (e) => {
  const { name, type, value } = e.target;
  if (!name) return;
  if (type === 'radio') state.answers[name] = value === 'true';
  else state.answers[name] = value === '' ? undefined : Number(value);
  const section = getType(state.type).sections[state.step - 1];
  if (type === 'radio') {
    // появился или исчез зависимый вопрос — перерисовываем форму
    renderSection(section);
  } else {
    if (showErrors) {
      // ошибка может относиться и к другому полю (проверка связи ответов)
      const errors = sectionErrors(section);
      for (const field of $('questions').querySelectorAll('.q')) {
        const id = field.dataset.q;
        field.classList.toggle('invalid', Boolean(errors[id]));
        field.querySelector('.field-error')?.remove();
        if (errors[id]) field.insertAdjacentHTML('beforeend', `<div class="field-error">${esc(errors[id])}</div>`);
      }
    }
    renderFigure($('plan'), section.figure);
  }
  save();
});

$('btn-next').addEventListener('click', () => {
  const section = getType(state.type).sections[state.step - 1];
  if (Object.keys(sectionErrors(section)).length) {
    showErrors = true;
    renderSection(section);
    $('questions').querySelector('.invalid input')?.focus();
    return;
  }
  showErrors = false;
  state.step += 1;
  render();
});

$('btn-back').addEventListener('click', () => {
  showErrors = false;
  state.step -= 1;
  render();
});

// ---------- итог ----------

function renderSummary() {
  const type = getType(state.type);
  $('summary-badge').textContent = type.name;
  const rows = [`<dt>Тип изделия</dt><dd>${esc(type.name)}</dd>`];
  for (const section of type.sections) {
    rows.push(`<dt class="section">${esc(section.title)}</dt><dd class="section"></dd>`);
    for (const q of section.questions) {
      if (!isAsked(q, state.answers)) continue;
      const v = state.answers[q.id];
      const shown = q.kind === 'yesno' ? (v ? 'да' : 'нет') : q.kind === 'facadeGrid' ? describeGrid(v).split('; ').map(esc).join('<br>') : `${fmt(v)} мм`;
      rows.push(`<dt>${esc(q.label.replace(/, мм$/, ''))}</dt><dd>${shown}</dd>`);
    }
  }
  $('summary').innerHTML = rows.join('');
  const figures = [...new Set(type.sections.map((s) => s.figure).filter(Boolean))];
  $('figures-summary').innerHTML = figures.map(() => '<figure class="plan"></figure>').join('');
  figures.forEach((f, i) => renderFigure($('figures-summary').children[i], f));
}

$('btn-edit').addEventListener('click', () => {
  state.step = 1;
  render();
});

$('btn-save').addEventListener('click', () => {
  const type = getType(state.type);
  const data = { type: state.type, typeName: type.name, answers: cleanAnswers(state.type, state.answers) };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = `${type.name}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

$('btn-reset').addEventListener('click', () => {
  if (!confirm('Начать заново? Ответы будут удалены.')) return;
  state = { type: null, answers: {}, step: 0 };
  showErrors = false;
  render();
});

// ---------- план помещения (вид сверху) ----------

function renderPlan(el) {
  const a = state.answers;
  const W = a.backWallWidth >= 300 ? a.backWallWidth : 2000;
  const L = a.leftWall ? (a.leftWallLength >= 100 ? a.leftWallLength : 600) : 0;
  const R = a.rightWall ? (a.rightWallLength >= 100 ? a.rightWallLength : 600) : 0;
  const depth = Math.max(L, R, W * 0.3);
  const fs = Math.max(W, depth) / 22; // размер шрифта
  const wall = fs * 0.6; // толщина стены на схеме
  const m = fs * 3.2; // поля под подписи
  const svg = [];
  const label = (x, y, text, rotate) =>
    svg.push(`<text x="${x}" y="${y}" style="font-size:${fs}px" text-anchor="middle"${rotate ? ` transform="rotate(-90 ${x} ${y})"` : ''}>${text}</text>`);

  // задняя стена
  svg.push(`<rect class="wall" x="${-wall}" y="${-wall}" width="${W + 2 * wall}" height="${wall}"/>`);
  label(W / 2, -wall - fs * 0.6, a.backWallWidth >= 300 ? `${fmt(a.backWallWidth)}` : 'ширина ?');
  // левая и правая стены
  const side = (x, has, len, dir) => {
    const tx = dir < 0 ? x - wall - fs * 0.9 : x + wall + fs * 1.6;
    if (has) {
      svg.push(`<rect class="wall" x="${dir < 0 ? x - wall : x}" y="0" width="${wall}" height="${len}"/>`);
      const known = dir < 0 ? a.leftWallLength >= 100 : a.rightWallLength >= 100;
      label(tx, len / 2, known ? fmt(len) : 'длина ?', true);
    } else if (has === false) {
      svg.push(`<line class="open" x1="${x}" y1="0" x2="${x}" y2="${depth}"/>`);
      label(tx, depth / 2, 'нет стены', true);
    } else {
      label(tx, depth / 2, '?', true);
    }
  };
  side(0, a.leftWall, L, -1);
  side(W, a.rightWall, R, 1);
  // высота помещения
  const h = a.roomHeight >= 1500 ? `${fmt(a.roomHeight)}` : '?';
  svg.push(`<text class="muted" x="${W / 2}" y="${depth / 2}" style="font-size:${fs}px" text-anchor="middle">высота ${h}</text>`);

  el.innerHTML = `<svg viewBox="${-m} ${-m} ${W + 2 * m} ${depth + 1.5 * m}" xmlns="http://www.w3.org/2000/svg">${svg.join('')}</svg>
    <figcaption>План помещения, вид сверху, мм</figcaption>`;
}

// ---------- тумба на стене (вид сбоку) ----------

function renderSide(el) {
  const a = state.answers;
  const ok = (v, min) => Number.isFinite(v) && v >= min;
  const RH = ok(a.roomHeight, 1500) ? a.roomHeight : 2700;
  const F = ok(a.heightFromFloor, 0) ? a.heightFromFloor : 0;
  const H = ok(a.cabinetHeight, 200) ? a.cabinetHeight : 500;
  const D = ok(a.cabinetDepth, 200) ? a.cabinetDepth : 450;
  // показываем нижнюю часть стены: до верха тумбы с запасом
  const viewH = Math.min(RH, Math.max(F + H + 400, 1200));
  const viewW = Math.max(D + 500, 900);
  const fs = viewH / 24;
  const wall = fs * 0.6;
  const m = fs * 3.4;
  const y = (h) => viewH - h; // высота от пола → координата SVG
  const svg = [];
  const text = (x, yy, t, opts = '') => svg.push(`<text x="${x}" y="${yy}" style="font-size:${fs}px" text-anchor="middle" ${opts}>${t}</text>`);
  const dim = (x1, y1, x2, y2) => svg.push(`<line class="dim" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);

  svg.push(`<rect class="wall" x="${-wall}" y="0" width="${wall}" height="${viewH}"/>`); // стена
  svg.push(`<line class="floor" x1="${-wall}" y1="${viewH}" x2="${viewW}" y2="${viewH}"/>`); // пол
  svg.push(`<rect class="cabinet" x="0" y="${y(F + H)}" width="${D}" height="${H}"/>`);

  // размеры: высота от пола и высота тумбы — справа, глубина — сверху
  const dx = D + fs * 1.2;
  const show = (v, min) => (ok(v, min) ? fmt(v) : '?');
  if (F > 0 || a.heightFromFloor === 0) {
    dim(dx, y(0), dx, y(F));
    text(dx + fs * 1.1, y(F / 2), show(a.heightFromFloor, 0), `transform="rotate(-90 ${dx + fs * 1.1} ${y(F / 2)})" dominant-baseline="middle"`);
  }
  dim(dx, y(F), dx, y(F + H));
  text(dx + fs * 1.1, y(F + H / 2), show(a.cabinetHeight, 200), `transform="rotate(-90 ${dx + fs * 1.1} ${y(F + H / 2)})" dominant-baseline="middle"`);
  dim(0, y(F + H) - fs * 0.8, D, y(F + H) - fs * 0.8);
  text(D / 2, y(F + H) - fs * 1.3, show(a.cabinetDepth, 200));

  el.innerHTML = `<svg viewBox="${-m} ${-fs} ${viewW + m} ${viewH + fs * 2}" xmlns="http://www.w3.org/2000/svg">${svg.join('')}</svg>
    <figcaption>Тумба на стене, вид сбоку, мм</figcaption>`;
}

// ---------- фасады (вид спереди) ----------

function renderFront(el, interactive) {
  const a = state.answers;
  const grid = Array.isArray(a.facades) ? a.facades : defaultGrid();
  const W = a.cabinetWidth >= 300 ? a.cabinetWidth : 600;
  const H = a.cabinetHeight >= 200 ? a.cabinetHeight : 500;
  const tag = interactive ? 'button' : 'div';
  const cols = grid.map((cells, i) => {
    const w = Math.round(W / grid.length);
    const h = Math.round(H / cells.length);
    const items = cells.map((c, j) => {
      const attrs = interactive ? ` type="button" data-cell="${i}:${j}" aria-pressed="${c === 'facade'}" aria-label="Секция ${i + 1}, ячейка ${j + 1}: ${CELL_NAMES[c]}"` : '';
      return `<${tag} class="cell ${c}"${attrs}><span>${CELL_NAMES[c]}</span><small>${w}×${h}</small></${tag}>`;
    });
    return `<div class="front-col">${items.join('')}</div>`;
  });
  el.innerHTML = `<div class="front" style="aspect-ratio:${W}/${H};width:min(100%, ${Math.round((320 * W) / H)}px)">${cols.join('')}</div>
    <figcaption>Фасады, вид спереди: ${fmt(W)}×${fmt(H)} мм; размеры ячеек без зазоров</figcaption>`;
}

// ---------- иконки типов ----------

function typeIcon(id) {
  const icons = {
    vanity: '<rect x="8" y="22" width="48" height="26" rx="2"/><path d="M14 22c0-8 36-8 36 0"/><line x1="32" y1="26" x2="32" y2="48"/><line x1="32" y1="10" x2="32" y2="16"/>',
    installation: '<rect x="14" y="6" width="36" height="22" rx="2"/><line x1="32" y1="6" x2="32" y2="28"/><path d="M24 40h16v8c0 6-16 6-16 0z"/><rect x="22" y="34" width="20" height="6" rx="1"/>',
    tv: '<rect x="12" y="6" width="40" height="22" rx="2"/><rect x="6" y="36" width="52" height="16" rx="2"/><line x1="24" y1="36" x2="24" y2="52"/><line x1="40" y1="36" x2="40" y2="52"/>',
    wardrobe: '<rect x="12" y="4" width="40" height="54" rx="2"/><line x1="32" y1="4" x2="32" y2="58"/><line x1="28" y1="28" x2="28" y2="36"/><line x1="36" y1="28" x2="36" y2="36"/>',
    coupe: '<rect x="6" y="4" width="52" height="54" rx="2"/><rect x="10" y="8" width="24" height="46"/><rect x="30" y="8" width="24" height="46"/>',
  };
  return `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true">${icons[id] || ''}</svg>`;
}

// ---------- старт ----------

try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && typeof saved === 'object') state = { type: saved.type ?? null, answers: saved.answers ?? {}, step: saved.step ?? 0 };
} catch {
  // повреждённый черновик — начинаем с нуля
}
render();
