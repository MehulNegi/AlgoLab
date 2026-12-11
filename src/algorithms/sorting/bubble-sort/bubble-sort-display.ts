/**
 * Presentation-only projection of the developer's instrumented source.
 * The two replacements remove the observer parameter and the capture of the
 * assignment's result. All other displayed statements come from the raw file.
 */
export function bubbleSortDisplay(text: string) {
  const source = text.split(/\r\n?|\n/);
  const declaration =
    'export function bubbleSort(values: number[], observe?: ArrayObserver): void {';
  const exchange =
    '        const written = ([values[j], values[j + 1]] = [values[j + 1], values[j]]);';
  const selection = [
    [21, declaration, declaration.replace(', observe?: ArrayObserver', '')],
    [31, '  const n = values.length;'],
    [38, ''],
    [39, '  for (let i = 0; i < n - 1; i++) {'],
    [46, '    let swapped = false;'],
    [53, ''],
    [54, '    for (let j = 0; j < n - i - 1; j++) {'],
    [76, '      if (values[j] > values[j + 1]) {'],
    [87, exchange, exchange.replace('const written = (', '').replace(');', ';')],
    [106, '        swapped = true;'],
    [115, '      }'],
    [116, '    }'],
    [117, ''],
    [118, '    if (!swapped) {'],
    [123, '      break;'],
    [124, '    }'],
    [125, '  }'],
    [127, '}'],
  ] as const;

  if (selection.some(([line, expected]) => source[line - 1] !== expected)) return undefined;
  return {
    text: selection.map(([line, , replacement]) => replacement ?? source[line - 1]).join('\n'),
    lines: Object.fromEntries(selection.map(([line], index) => [line, index + 1])),
  };
}
