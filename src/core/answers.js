// Проверка ответов на вопросы выбранного типа изделия.

import { getType } from './types.js';
import { gridError } from './facades.js';

/** Задаётся ли вопрос при текущих ответах. */
export function isAsked(question, answers) {
  if (!question.showIf) return true;
  return Object.entries(question.showIf).every(([id, value]) => answers[id] === value);
}

/** Ошибки в ответах: { [id вопроса]: текст }. Пустой объект — всё заполнено верно. */
export function validateAnswers(typeId, answers = {}) {
  const type = getType(typeId);
  if (!type) return { type: 'Выберите тип изделия' };
  const errors = {};
  for (const section of type.sections) {
    const before = Object.keys(errors).length;
    for (const q of section.questions) {
      if (!isAsked(q, answers)) continue;
      const v = answers[q.id];
      if (q.kind === 'yesno') {
        if (typeof v !== 'boolean') errors[q.id] = 'Выберите да или нет';
      } else if (q.kind === 'number') {
        if (v === undefined || v === null || v === '') errors[q.id] = 'Укажите размер';
        else if (!Number.isFinite(v)) errors[q.id] = 'Нужно число';
        else if (v < q.min || v > q.max) errors[q.id] = `От ${q.min} до ${q.max} мм`;
      } else if (q.kind === 'facadeGrid') {
        const err = gridError(v, q);
        if (err) errors[q.id] = err;
      }
    }
    // связи между ответами проверяем, когда сами ответы раздела верны
    if (section.checks && Object.keys(errors).length === before) {
      for (const [id, text] of Object.entries(section.checks(answers))) errors[id] ??= text;
    }
  }
  return errors;
}

/** Ответы только на заданные вопросы (лишние, например длина убранной стены, отбрасываются). */
export function cleanAnswers(typeId, answers = {}) {
  const type = getType(typeId);
  const out = {};
  if (!type) return out;
  for (const section of type.sections) {
    for (const q of section.questions) {
      if (isAsked(q, answers) && answers[q.id] !== undefined) out[q.id] = answers[q.id];
    }
  }
  return out;
}
