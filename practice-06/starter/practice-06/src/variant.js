export const variantNumber = 4;

const VARIANT_FILTERS = {
  1: { completed: false },
  2: { completed: true },
  3: { priority: 'high' },
  4: { priority: 'medium' },
  5: { categoryId: 1 },
  6: { categoryId: 2 },
  7: { q: 'провер' },
  8: { completed: false, priority: 'high', categoryId: 2 },
};

export function getVariantFilters(number) {
  if (!Number.isInteger(number) || !VARIANT_FILTERS[number]) {
    throw new RangeError('Номер варианта должен быть от 1 до 8.');
  }
  return { ...VARIANT_FILTERS[number] };
}
