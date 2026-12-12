// Типы изделий и вопросы для проектирования.
//
// У каждого типа свой список разделов с вопросами. Вопрос:
//   id       — ключ ответа
//   kind     — 'yesno' (да/нет) или 'number' (число, мм)
//   label    — текст вопроса, hint — подсказка
//   min, max — допустимый диапазон для чисел
//   showIf   — вопрос задаётся, только если на другой вопрос дан этот ответ
//
// У раздела могут быть:
//   figure — какую схему рисовать рядом с вопросами ('plan' или 'side')
//   checks — проверки, связывающие несколько ответов: (answers) => { [id вопроса]: текст }

// Замер стен помещения: общий раздел для всех типов
const WALLS = {
  id: 'walls',
  title: 'Замер стен',
  figure: 'plan',
  questions: [
    { id: 'leftWall', kind: 'yesno', label: 'Есть левая стена?' },
    { id: 'leftWallLength', kind: 'number', label: 'Длина левой стены, мм', hint: 'от задней стены до края', min: 100, max: 10000, showIf: { leftWall: true } },
    { id: 'backWallWidth', kind: 'number', label: 'Задняя стена: ширина, мм', min: 300, max: 10000 },
    { id: 'rightWall', kind: 'yesno', label: 'Есть правая стена?' },
    { id: 'rightWallLength', kind: 'number', label: 'Длина правой стены, мм', hint: 'от задней стены до края', min: 100, max: 10000, showIf: { rightWall: true } },
    { id: 'roomHeight', kind: 'number', label: 'Высота помещения, мм', hint: 'от пола до потолка', min: 1500, max: 5000 },
  ],
};

// Размеры тумбы СУ
const VANITY_SIZE = {
  id: 'vanitySize',
  title: 'Размеры тумбы',
  figure: 'side',
  questions: [
    { id: 'heightFromFloor', kind: 'number', label: 'Высота от пола, мм', hint: 'от пола до низа тумбы; 0 — тумба стоит на полу', min: 0, max: 1200 },
    { id: 'cabinetWidth', kind: 'number', label: 'Ширина тумбы, мм', min: 300, max: 2000 },
    { id: 'cabinetHeight', kind: 'number', label: 'Высота тумбы, мм', hint: 'без столешницы и раковины', min: 200, max: 1000 },
    { id: 'cabinetDepth', kind: 'number', label: 'Глубина тумбы, мм', hint: 'от стены до фасада', min: 200, max: 700 },
  ],
  checks: (a) => {
    const errors = {};
    if (a.cabinetWidth > a.backWallWidth) errors.cabinetWidth = `Тумба шире задней стены (${a.backWallWidth} мм)`;
    if (a.heightFromFloor + a.cabinetHeight > a.roomHeight) errors.cabinetHeight = `Тумба выходит за высоту помещения (${a.roomHeight} мм)`;
    return errors;
  },
};

export const PRODUCT_TYPES = [
  { id: 'vanity', name: 'Тумба СУ', sections: [WALLS, VANITY_SIZE] },
  { id: 'installation', name: 'Шкаф над инсталляцией', sections: [WALLS] },
  { id: 'tv', name: 'Тумба ТВ', sections: [WALLS] },
  { id: 'wardrobe', name: 'Шкаф', sections: [WALLS] },
  { id: 'coupe', name: 'Шкаф-купе', sections: [WALLS] },
];

export const getType = (id) => PRODUCT_TYPES.find((t) => t.id === id);
