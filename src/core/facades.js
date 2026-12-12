// Разбивка фасадной части на ячейки.
//
// Ответ — массив секций по ширине (слева направо); каждая секция — массив
// ячеек по высоте (сверху вниз). Ячейка: 'facade' — закрыта фасадом,
// 'none' — без фасада (открытая). В каждой секции своё количество ячеек.
// Ширина и высота делятся поровну.
//
//   [['facade', 'facade'], ['none']]  — две секции: слева два фасада друг над другом,
//                                       справа открытая ниша

export const CELL = { facade: 'facade', none: 'none' };
export const CELL_NAMES = { facade: 'фасад', none: 'без фасада' };

export const defaultGrid = () => [[CELL.facade]];

/** Меняет количество секций по ширине: новые секции — один фасад, лишние справа убираются. */
export function setColumns(grid, n) {
  const out = grid.slice(0, n).map((col) => [...col]);
  while (out.length < n) out.push([CELL.facade]);
  return out;
}

/** Меняет количество ячеек по высоте в секции: новые — фасады, лишние снизу убираются. */
export function setRows(grid, col, n) {
  return grid.map((cells, i) => {
    if (i !== col) return [...cells];
    const out = cells.slice(0, n);
    while (out.length < n) out.push(CELL.facade);
    return out;
  });
}

/** Ставит или убирает фасад в ячейке. */
export function toggleCell(grid, col, row) {
  return grid.map((cells, i) => cells.map((c, j) => (i === col && j === row ? (c === CELL.facade ? CELL.none : CELL.facade) : c)));
}

/** Ошибка в структуре ответа или null. */
export function gridError(grid, { maxColumns, maxRows }) {
  if (!Array.isArray(grid) || grid.length === 0) return 'Задайте разбивку по фасадам';
  if (grid.length > maxColumns) return `По ширине не больше ${maxColumns}`;
  for (const cells of grid) {
    if (!Array.isArray(cells) || cells.length === 0) return 'В каждой секции нужна хотя бы одна ячейка';
    if (cells.length > maxRows) return `По высоте не больше ${maxRows}`;
    if (cells.some((c) => !CELL_NAMES[c])) return 'Неизвестный вид ячейки';
  }
  return null;
}

/** Короткое описание: «2 по ширине; секция 1: 2 по высоте (фасад, без фасада); …». */
export function describeGrid(grid) {
  const cols = grid.map((cells, i) => `секция ${i + 1}: ${cells.length} по высоте (${cells.map((c) => CELL_NAMES[c]).join(', ')})`);
  return `${grid.length} по ширине; ${cols.join('; ')}`;
}
