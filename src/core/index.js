// Публичный API ядра. Работает и в Node.js, и в браузере (без зависимостей).

export { PRODUCT_TYPES, getType } from './types.js';
export { isAsked, validateAnswers, cleanAnswers } from './answers.js';
export { CELL, CELL_NAMES, defaultGrid, setColumns, setRows, toggleCell, gridError, describeGrid } from './facades.js';
