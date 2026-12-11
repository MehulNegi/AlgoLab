// Each row guards an executable line and optionally removes instrumentation from its display.
const projections = {
  typescript: [
    [
      20,
      'export function selectionSort(values: number[], observe?: ArrayObserver): void {',
      'export function selectionSort(values: number[]): void {',
    ],
    [31, '  const n = values.length;'],
    [38, ''],
    [39, '  for (let i = 0; i < n - 1; i++) {'],
    [46, '    let minIndex = i;'],
    [58, ''],
    [59, '    for (let j = i + 1; j < n; j++) {'],
    [81, '      if (values[j] < values[minIndex]) {'],
    [82, '        minIndex = j;'],
    [94, '      }'],
    [95, '    }'],
    [96, ''],
    [97, '    if (minIndex !== i) {'],
    [
      108,
      '      const written = ([values[i], values[minIndex]] = [values[minIndex], values[i]]);',
      '      [values[i], values[minIndex]] = [values[minIndex], values[i]];',
    ],
    [126, '    }'],
    [131, '  }'],
    [133, '}'],
  ],
  python: [
    [
      9,
      'def selection_sort(values: list[int], observe: ArrayObserver | None = None) -> None:',
      'def selection_sort(values: list[int]) -> None:',
    ],
    [10, '    n = len(values)'],
    [13, ''],
    [14, '    for i in range(n - 1):'],
    [17, '        min_index = i'],
    [21, ''],
    [22, '        for j in range(i + 1, n):'],
    [28, '            if values[j] < values[min_index]:'],
    [29, '                min_index = j'],
    [33, ''],
    [34, '        if min_index != i:'],
    [
      38,
      '            values[i], values[min_index] = written = values[min_index], values[i]',
      '            values[i], values[min_index] = values[min_index], values[i]',
    ],
  ],
  java: [
    [1, 'public final class SelectionSort {'],
    [
      6,
      '    public static void selectionSort(int[] values, ArrayObserver observe) {',
      '    public static void selectionSort(int[] values) {',
    ],
    [7, '        int n = values.length;'],
    [11, ''],
    [12, '        for (int i = 0; i < n - 1; i++) {'],
    [16, '            int minIndex = i;'],
    [21, ''],
    [22, '            for (int j = i + 1; j < n; j++) {'],
    [29, '                if (values[j] < values[minIndex]) {'],
    [30, '                    minIndex = j;'],
    [35, '                }'],
    [36, '            }'],
    [37, ''],
    [38, '            if (minIndex != i) {'],
    [42, '                int temp = values[i];'],
    [
      46,
      '                int written = (values[i] = values[minIndex]);',
      '                values[i] = values[minIndex];',
    ],
    [47, '                values[minIndex] = temp;'],
    [53, '            }'],
    [57, '        }'],
    [62, '    }'],
    [63, '}'],
  ],
} as const;

export function selectionSortDisplay(text: string, language: keyof typeof projections) {
  const source = text.split(/\r?\n/);
  const projection: readonly (readonly [number, string, string?])[] = projections[language];
  if (projection.some(([line, expected]) => source[line - 1] !== expected)) return undefined;

  return {
    text: projection.map(([, expected, clean]) => clean ?? expected).join('\n'),
    lines: Object.fromEntries(projection.map(([line], index) => [line, index + 1])),
  };
}
