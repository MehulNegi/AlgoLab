// Guard the executable lines behind the clean source projection.
const projections = {
  typescript: [
    [
      21,
      'export function insertionSort(values: number[], observe?: ArrayObserver): void {',
      'export function insertionSort(values: number[]): void {',
    ],
    [47, '  const n = values.length;'],
    [48, ''],
    [49, '  for (let i = 1; i < n; i++) {'],
    [56, '    const key = values[i];'],
    [64, '    let j = i - 1;'],
    [71, ''],
    [
      72,
      '    while (j >= 0 && values[comparisonIndex?.(j) ?? j] > key) {',
      '    while (j >= 0 && values[j] > key) {',
    ],
    [74, '      values[j + 1] = values[j];'],
    [81, '      j--;'],
    [88, '    }'],
    [89, ''],
    [90, '    if (j + 1 !== i) {'],
    [91, '      values[j + 1] = key;'],
    [103, '    }'],
    [108, '  }'],
    [110, '}'],
  ],
  python: [
    [
      9,
      'def insertion_sort(values: list[int], observe: ArrayObserver | None = None) -> None:',
      'def insertion_sort(values: list[int]) -> None:',
    ],
    [16, '    n = len(values)'],
    [17, ''],
    [18, '    for i in range(1, n):'],
    [21, '        key = values[i]'],
    [25, '        j = i - 1'],
    [28, ''],
    [
      29,
      '        while j >= 0 and values[j if observe is None else comparison_index(j)] > key:',
      '        while j >= 0 and values[j] > key:',
    ],
    [32, '            values[j + 1] = values[j]'],
    [36, '            j -= 1'],
    [39, ''],
    [40, '        if j + 1 != i:'],
    [41, '            values[j + 1] = key'],
  ],
  java: [
    [1, 'public final class InsertionSort {'],
    [
      6,
      '    public static void insertionSort(int[] values, ArrayObserver observe) {',
      '    public static void insertionSort(int[] values) {',
    ],
    [7, '        int n = values.length;'],
    [8, ''],
    [9, '        for (int i = 1; i < n; i++) {'],
    [13, '            int key = values[i];'],
    [18, '            int j = i - 1;'],
    [22, ''],
    [
      23,
      '            while (j >= 0 && values[observe == null ? j : comparisonIndex(observe, j)] > key) {',
      '            while (j >= 0 && values[j] > key) {',
    ],
    [27, '                values[j + 1] = values[j];'],
    [31, '                j--;'],
    [35, '            }'],
    [36, ''],
    [37, '            if (j + 1 != i) {'],
    [38, '                values[j + 1] = key;'],
    [44, '            }'],
    [48, '        }'],
    [53, '    }'],
    [60, '}'],
  ],
} as const;

export function insertionSortDisplay(text: string, language: keyof typeof projections) {
  const source = text.split(/\r?\n/);
  const projection: readonly (readonly [number, string, string?])[] = projections[language];
  if (projection.some(([line, expected]) => source[line - 1] !== expected)) return undefined;

  return {
    text: projection.map(([, expected, clean]) => clean ?? expected).join('\n'),
    lines: Object.fromEntries(projection.map(([line], index) => [line, index + 1])),
  };
}
