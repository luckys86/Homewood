// Коммуникации на задней стене: розетки, краны, канализация и т. п.
//
// Ответ — список: [{ kind, name?, x, y }]
//   kind — вид из UTILITY_KINDS; для 'other' обязательно name (что это)
//   x    — от левого края задней стены до центра, мм
//   y    — от пола до центра, мм
// Список может быть пустым: коммуникаций нет.

export const UTILITY_KINDS = [
  { id: 'socket', name: 'Розетка' },
  { id: 'tap', name: 'Кран' },
  { id: 'sewer', name: 'Канализация' },
  { id: 'light', name: 'Кабель подсветки' },
  { id: 'other', name: 'Другое' },
];

export const utilityName = (u) => (u.kind === 'other' && u.name ? u.name : UTILITY_KINDS.find((k) => k.id === u.kind)?.name ?? u.kind);

export const newUtility = () => ({ kind: 'socket', x: undefined, y: undefined });

/** Ошибка в списке коммуникаций или null. Границы — ширина задней стены и высота помещения. */
export function utilitiesError(list, { maxItems }, answers) {
  if (!Array.isArray(list)) return 'Добавьте коммуникации или оставьте список пустым';
  if (list.length > maxItems) return `Не больше ${maxItems} коммуникаций`;
  const W = answers.backWallWidth;
  const H = answers.roomHeight;
  for (const [i, u] of list.entries()) {
    const n = `Коммуникация ${i + 1}`;
    if (!UTILITY_KINDS.some((k) => k.id === u?.kind)) return `${n}: выберите вид`;
    if (u.kind === 'other' && !String(u.name ?? '').trim()) return `${n}: укажите, что это`;
    for (const [key, label, max] of [['x', 'от левого края', W], ['y', 'от пола', H]]) {
      const v = u[key];
      if (v === undefined || v === null || v === '') return `${n}: укажите размер ${label}`;
      if (!Number.isFinite(v) || v < 0) return `${n}: размер ${label} — число от 0`;
      if (Number.isFinite(max) && v > max) return `${n}: размер ${label} больше ${key === 'x' ? 'ширины задней стены' : 'высоты помещения'} (${max} мм)`;
    }
  }
  return null;
}

/** «Розетка: 350 мм от левого края, 600 мм от пола» */
export const describeUtility = (u) => `${utilityName(u)}: ${u.x} мм от левого края, ${u.y} мм от пола`;
