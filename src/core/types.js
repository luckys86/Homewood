// Типы изделий и вопросы для проектирования.
//
// У каждого типа свой список разделов с вопросами. Вопрос:
//   id       — ключ ответа
//   kind     — 'yesno' (да/нет), 'number' (число, мм), 'choice' (один из options),
//              'text' (строка до maxLength), 'url' (ссылка http/https),
//              'images' (необязательные изображения, до maxItems; сами файлы хранятся в браузере),
//              'facadeGrid' (разбивка по фасадам, см. facades.js),
//              'utilities' (список коммуникаций, см. utilities.js)
//   label    — текст вопроса, hint — подсказка
//   min, max — допустимый диапазон для чисел
//   showIf   — вопрос задаётся, только если ответы подходят:
//              { id: значение } — ответ равен значению, { id: [a, b] } — один из,
//              { id: { gt: n } } — ответ больше n
//
// У раздела могут быть:
//   showIf — раздел задаётся только при таких ответах (формат как у вопроса)
//   figure — какую схему рисовать рядом с вопросами ('plan', 'side', 'front' или 'wall')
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
    { id: 'countertopHeight', kind: 'number', label: 'Высота столешницы, мм', hint: 'толщина столешницы; 0 — без столешницы', min: 0, max: 150 },
    { id: 'cabinetDepth', kind: 'number', label: 'Глубина тумбы, мм', hint: 'от стены до фасада', min: 200, max: 700 },
  ],
  checks: (a) => {
    const errors = {};
    if (a.cabinetWidth > a.backWallWidth) errors.cabinetWidth = `Тумба шире задней стены (${a.backWallWidth} мм)`;
    if (a.heightFromFloor + a.cabinetHeight + a.countertopHeight > a.roomHeight) {
      errors.cabinetHeight = `Тумба со столешницей выходит за высоту помещения (${a.roomHeight} мм)`;
    }
    return errors;
  },
};

// Мойка тумбы СУ
const VANITY_SINK = {
  id: 'vanitySink',
  title: 'Мойка',
  questions: [
    {
      id: 'sinkType',
      kind: 'choice',
      label: 'Тип мойки',
      options: [
        { id: 'integrated', name: 'Мойка — часть столешницы', hint: 'столешница и чаша одно целое' },
        { id: 'inset', name: 'Мойка врезная', hint: 'вставляется в вырез столешницы' },
        { id: 'overlay', name: 'Мойка накладная', hint: 'кладётся сверху на тумбу' },
      ],
    },
    { id: 'sinkUrl', kind: 'url', label: 'Ссылка на модель мойки', hint: 'страница мойки в магазине или у производителя', showIf: { sinkType: ['inset', 'overlay'] } },
    { id: 'sinkImages', kind: 'images', label: 'Изображения с размерами мойки', hint: 'необязательно; одно или несколько', maxItems: 10 },
  ],
};

// Разбивка фасадов тумбы СУ: размеры ячеек считаются от ширины и высоты тумбы
const MIN_CELL_WIDTH = 150;
const MIN_CELL_HEIGHT = 100;
const VANITY_FACADES = {
  id: 'vanityFacades',
  title: 'Фасады',
  figure: 'front',
  questions: [
    { id: 'facades', kind: 'facadeGrid', label: 'Разбивка по фасадам', maxColumns: 6, maxRows: 6 },
  ],
  checks: (a) => {
    const cols = a.facades.length;
    if (a.cabinetWidth / cols < MIN_CELL_WIDTH) {
      return { facades: `Секции уже ${MIN_CELL_WIDTH} мм: при ширине ${a.cabinetWidth} мм не больше ${Math.floor(a.cabinetWidth / MIN_CELL_WIDTH)} по ширине` };
    }
    const rows = Math.max(...a.facades.map((c) => c.length));
    if (a.cabinetHeight / rows < MIN_CELL_HEIGHT) {
      return { facades: `Ячейки ниже ${MIN_CELL_HEIGHT} мм: при высоте ${a.cabinetHeight} мм не больше ${Math.floor(a.cabinetHeight / MIN_CELL_HEIGHT)} по высоте` };
    }
    return {};
  },
};

// Как вешаем тумбу СУ: только для подвесной (высота от пола больше 0)
const VANITY_MOUNT = {
  id: 'vanityMount',
  title: 'Крепление',
  showIf: { heightFromFloor: { gt: 0 } },
  questions: [
    {
      id: 'mount',
      kind: 'choice',
      label: 'Как вешаем тумбу?',
      options: [
        { id: 'hangers', name: 'Навесы', hint: 'регулируемые навесы на крючки в стене' },
        { id: 'rail', name: 'Монтажная шина', hint: 'навесы цепляются за шину на стене' },
        { id: 'brackets', name: 'Скрытые кронштейны', hint: 'консоли в стене, тумба надевается сверху' },
        { id: 'studs', name: 'Шпильки', hint: 'анкерные шпильки через заднюю стенку' },
        { id: 'other', name: 'Другое' },
      ],
    },
    { id: 'mountNote', kind: 'text', label: 'Опишите крепление', maxLength: 300, showIf: { mount: 'other' } },
  ],
};

// Коммуникации на задней стене
const UTILITIES = {
  id: 'utilities',
  title: 'Коммуникации',
  figure: 'wall',
  questions: [
    {
      id: 'utilities',
      kind: 'utilities',
      label: 'Коммуникации на задней стене',
      hint: 'размеры до центра: от левого края задней стены и от пола',
      maxItems: 20,
    },
  ],
};

export const PRODUCT_TYPES = [
  { id: 'vanity', name: 'Тумба СУ', sections: [WALLS, VANITY_SIZE, VANITY_SINK, VANITY_FACADES, VANITY_MOUNT, UTILITIES] },
  { id: 'installation', name: 'Шкаф над инсталляцией', sections: [WALLS] },
  { id: 'tv', name: 'Тумба ТВ', sections: [WALLS] },
  { id: 'wardrobe', name: 'Шкаф', sections: [WALLS] },
  { id: 'coupe', name: 'Шкаф-купе', sections: [WALLS] },
];

export const getType = (id) => PRODUCT_TYPES.find((t) => t.id === id);
