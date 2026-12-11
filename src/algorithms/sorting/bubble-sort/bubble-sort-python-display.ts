export function bubbleSortPythonDisplay(raw: string) {
  const source = raw.split(/\r?\n/);
  const signature =
    'def bubble_sort(values: list[int], observe: ArrayObserver | None = None) -> None:';
  const swap = '                values[j], values[j + 1] = written = values[j + 1], values[j]';
  const selection = [
    [9, signature, 'def bubble_sort(values: list[int]) -> None:'],
    [10, '    n = len(values)'],
    [13, ''],
    [14, '    for i in range(n - 1):'],
    [17, '        swapped = False'],
    [21, ''],
    [22, '        for j in range(n - i - 1):'],
    [28, '            if values[j] > values[j + 1]:'],
    [32, swap, swap.replace(' = written', '')],
    [40, '                swapped = True'],
    [44, ''],
    [45, '        if not swapped:'],
    [48, '            break'],
  ] as const;
  if (selection.some(([line, expected]) => source[line - 1] !== expected)) return undefined;
  return {
    text: selection.map(([line, , replacement]) => replacement ?? source[line - 1]).join('\n'),
    lines: Object.fromEntries(selection.map(([line], index) => [line, index + 1])),
  };
}
