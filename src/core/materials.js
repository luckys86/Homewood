// Справочники материалов, кромки и фурнитуры.
// Все размеры в миллиметрах, цены в рублях. Цены — примерные, их нужно
// заменить на цены своего поставщика.

export const MATERIALS = {
  ldsp16: {
    id: 'ldsp16',
    name: 'ЛДСП 16 мм',
    thickness: 16,
    sheetLength: 2800,
    sheetWidth: 2070,
    grain: false, // true — детали нельзя поворачивать при раскрое (текстура)
    pricePerSheet: 4200,
  },
  ldsp18: {
    id: 'ldsp18',
    name: 'ЛДСП 18 мм',
    thickness: 18,
    sheetLength: 2800,
    sheetWidth: 2070,
    grain: false,
    pricePerSheet: 4900,
  },
  mdf18: {
    id: 'mdf18',
    name: 'МДФ 18 мм (фасадный)',
    thickness: 18,
    sheetLength: 2800,
    sheetWidth: 2070,
    grain: false,
    pricePerSheet: 6500,
  },
  hdf3: {
    id: 'hdf3',
    name: 'ХДФ 3 мм',
    thickness: 3,
    sheetLength: 2800,
    sheetWidth: 2070,
    grain: false,
    pricePerSheet: 1100,
  },
};

export const EDGES = {
  '0.4': { id: '0.4', name: 'Кромка ПВХ 0.4 мм', thickness: 0.4, pricePerMeter: 12 },
  '2': { id: '2', name: 'Кромка ПВХ 2 мм', thickness: 2, pricePerMeter: 35 },
};

export const HARDWARE = {
  confirmat: { name: 'Конфирмат 7×50', unit: 'шт', price: 3 },
  hinge: { name: 'Петля накладная с доводчиком', unit: 'шт', price: 180 },
  shelfSupport: { name: 'Полкодержатель', unit: 'шт', price: 4 },
  slides: { name: 'Направляющие шариковые', unit: 'компл', price: 450 },
  handle: { name: 'Ручка', unit: 'шт', price: 150 },
  rod: { name: 'Штанга для одежды', unit: 'шт', price: 250 },
  rodHolder: { name: 'Штангодержатель', unit: 'шт', price: 40 },
  hanger: { name: 'Навес мебельный регулируемый', unit: 'шт', price: 120 },
  coupeRailTop: { name: 'Направляющая купе верхняя', unit: 'м', price: 600 },
  coupeRailBottom: { name: 'Направляющая купе нижняя', unit: 'м', price: 350 },
  coupeDoorKit: { name: 'Профили и ролики на дверь купе', unit: 'компл', price: 2500 },
};

// Стандартные длины шариковых направляющих.
export const SLIDE_LENGTHS = [250, 300, 350, 400, 450, 500, 550, 600];

export const DEFAULTS = {
  bodyMaterial: 'ldsp16',
  facadeMaterial: 'ldsp16',
  backMaterial: 'hdf3',
  drawerBottomMaterial: 'hdf3',
  facadeGap: 3, // зазор между фасадами
  shelfSetback: 10, // отступ полки от переднего края
  shelfClearance: 2, // зазор полки по ширине
  slideClearance: 13, // зазор под направляющую с каждой стороны ящика
  drawerHeight: 200, // высота фасада ящика по умолчанию
  plinth: 80, // высота цоколя
  railWidth: 100, // ширина царги тумбы под раковину
  // Шкаф-купе. Припуски зависят от системы профилей — сверьте с каталогом поставщика.
  coupeRailZone: 100, // глубина зоны дверей купе перед внутренним наполнением
  coupeDoorOverlap: 26, // нахлёст соседних дверей (ширина вертикального профиля)
  coupeDoorHeightGap: 40, // проём по высоте минус высота двери
  coupeFillHeightDeduct: 50, // высота двери минус высота наполнения
  coupeFillWidthDeduct: 30, // ширина двери минус ширина наполнения
  kerf: 4, // ширина пропила
  trim: 10, // обпил кромки листа с каждой стороны
};
