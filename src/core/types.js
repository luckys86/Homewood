// Типы изделий: чем конструкция отличается от обычного шкафа и с каких
// параметров начинается новый проект этого типа.
//
//   top      — 'panel': сплошная крышка; 'rails': две царги под столешницу/раковину
//   back     — есть ли задняя стенка из ХДФ
//   sliding  — двери-купе на направляющих вместо распашных
//   defaults — стартовые размеры, способ установки и секции

export const PRODUCT_TYPES = {
  wardrobe: {
    id: 'wardrobe',
    name: 'Шкаф',
    top: 'panel',
    back: true,
    sliding: false,
    defaults: {
      width: 1200, height: 2100, depth: 550, plinth: 80, mount: 'floor',
      columns: [{ shelves: 2, rod: true, doors: 1 }, { shelves: 3, drawers: 2, doors: 1 }],
    },
  },
  coupe: {
    id: 'coupe',
    name: 'Шкаф-купе',
    top: 'panel',
    back: true,
    sliding: true,
    defaults: {
      width: 1800, height: 2400, depth: 600, plinth: 80, mount: 'floor', slidingDoors: 2,
      columns: [{ shelves: 2, rod: true }, { shelves: 4, drawers: 2 }, { shelves: 2, rod: true }],
    },
  },
  tv: {
    id: 'tv',
    name: 'Тумба ТВ',
    top: 'panel',
    back: true,
    sliding: false,
    defaults: {
      width: 1600, height: 500, depth: 400, plinth: 60, mount: 'floor',
      columns: [{ shelves: 1, doors: 1 }, { shelves: 1, doors: 0 }, { shelves: 1, doors: 1 }],
    },
  },
  vanity: {
    id: 'vanity',
    name: 'Тумба СУ',
    top: 'rails',
    back: false,
    sliding: false,
    defaults: {
      width: 600, height: 550, depth: 450, plinth: 0, mount: 'wall',
      columns: [{ shelves: 0, doors: 2 }],
    },
  },
  installation: {
    id: 'installation',
    name: 'Шкаф над инсталляцией',
    top: 'panel',
    back: true,
    sliding: false,
    defaults: {
      width: 600, height: 800, depth: 200, plinth: 0, mount: 'wall',
      columns: [{ shelves: 2, doors: 1 }],
    },
  },
};

export const MOUNTS = { floor: 'На полу', wall: 'Подвесной' };
