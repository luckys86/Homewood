// Типы изделий и вопросы для проектирования.
//
// У каждого типа свой список разделов с вопросами. Вопрос:
//   id       — ключ ответа
//   kind     — 'yesno' (да/нет) или 'number' (число, мм)
//   label    — текст вопроса, hint — подсказка
//   min, max — допустимый диапазон для чисел
//   showIf   — вопрос задаётся, только если на другой вопрос дан этот ответ

// Замер стен помещения: общий раздел для всех типов
const WALLS = {
  id: 'walls',
  title: 'Замер стен',
  questions: [
    { id: 'leftWall', kind: 'yesno', label: 'Есть левая стена?' },
    { id: 'leftWallLength', kind: 'number', label: 'Длина левой стены, мм', hint: 'от задней стены до края', min: 100, max: 10000, showIf: { leftWall: true } },
    { id: 'backWallWidth', kind: 'number', label: 'Задняя стена: ширина, мм', min: 300, max: 10000 },
    { id: 'rightWall', kind: 'yesno', label: 'Есть правая стена?' },
    { id: 'rightWallLength', kind: 'number', label: 'Длина правой стены, мм', hint: 'от задней стены до края', min: 100, max: 10000, showIf: { rightWall: true } },
    { id: 'roomHeight', kind: 'number', label: 'Высота помещения, мм', hint: 'от пола до потолка', min: 1500, max: 5000 },
  ],
};

export const PRODUCT_TYPES = [
  { id: 'vanity', name: 'Тумба СУ', sections: [WALLS] },
  { id: 'installation', name: 'Шкаф над инсталляцией', sections: [WALLS] },
  { id: 'tv', name: 'Тумба ТВ', sections: [WALLS] },
  { id: 'wardrobe', name: 'Шкаф', sections: [WALLS] },
  { id: 'coupe', name: 'Шкаф-купе', sections: [WALLS] },
];

export const getType = (id) => PRODUCT_TYPES.find((t) => t.id === id);
