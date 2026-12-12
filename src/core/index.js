// Публичный API ядра. Работает и в Node.js, и в браузере (без зависимостей).

export { PRODUCT_TYPES, getType } from './types.js';
export { isHttpUrl, isAsked, visibleSections, validateAnswers, cleanAnswers } from './answers.js';
export { UTILITY_KINDS, utilityName, newUtility, utilitiesError, describeUtility } from './utilities.js';
export { CELL, CELL_NAMES, defaultGrid, setColumns, setRows, toggleCell, gridError, describeGrid } from './facades.js';
