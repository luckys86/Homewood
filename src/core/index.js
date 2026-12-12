// Публичный API ядра. Работает и в Node.js, и в браузере (без зависимостей).

export { PRODUCT_TYPES, getType } from './types.js';
export { isAsked, validateAnswers, cleanAnswers } from './answers.js';
