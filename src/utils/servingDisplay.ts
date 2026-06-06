type ServingLike = {
  portionSizeG?: number | null;
  servingSizeG?: number | null;
  displayServingLabel?: string | null;
  displayServingGrams?: number | null;
  calories?: number | null;
};

export function servingLabel(item: ServingLike): string {
  const label = item.displayServingLabel?.trim();
  if (label) return label;

  const grams = item.displayServingGrams ?? item.portionSizeG ?? item.servingSizeG;
  return grams ? `${Math.round(grams)}g` : '1 phần';
}

export function servingGramNote(item: ServingLike): string | null {
  const grams = item.displayServingGrams ?? item.portionSizeG ?? item.servingSizeG;
  if (!grams) return null;
  return `Tương đương khoảng ${Math.round(grams)}g`;
}

export function servingWithCalories(item: ServingLike, formatNumber: (value: number) => string): string {
  const calories = item.calories;
  if (typeof calories === 'number') {
    return `${servingLabel(item)} · khoảng ${formatNumber(calories)} kcal`;
  }
  return servingLabel(item);
}
