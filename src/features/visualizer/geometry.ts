export function barScale(values: readonly number[]) {
  const minimum = Math.min(0, ...values);
  const maximum = Math.max(0, ...values);
  if (minimum === maximum) return { baseline: 50, position: () => 50 };
  const position = (value: number) => ((maximum - value) / (maximum - minimum)) * 100;
  return { baseline: position(0), position };
}
