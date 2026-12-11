export function bubbleSortJavaDisplay(raw: string) {
  const source = raw.split(/\r?\n/);
  const signature = '    public static void bubbleSort(int[] values, ArrayObserver observe) {';
  const assignment = '                    int written = (values[j] = values[j + 1]);';
  const selection = [
    [1, 'public final class BubbleSort {'],
    [6, signature, '    public static void bubbleSort(int[] values) {'],
    [7, '        int n = values.length;'],
    [11, ''],
    [12, '        for (int i = 0; i < n - 1; i++) {'],
    [16, '            boolean swapped = false;'],
    [20, ''],
    [21, '            for (int j = 0; j < n - i - 1; j++) {'],
    [28, '                if (values[j] > values[j + 1]) {'],
    [32, '                    int temp = values[j];'],
    [37, assignment, '                    values[j] = values[j + 1];'],
    [38, '                    values[j + 1] = temp;'],
    [40, '                    swapped = true;'],
    [49, '                }'],
    [50, '            }'],
    [51, ''],
    [52, '            if (!swapped) {'],
    [56, '                break;'],
    [57, '            }'],
    [58, '        }'],
    [62, '    }'],
    [63, '}'],
  ] as const;
  if (selection.some(([line, expected]) => source[line - 1] !== expected)) return undefined;
  return {
    text: selection.map(([line, , replacement]) => replacement ?? source[line - 1]).join('\n'),
    lines: Object.fromEntries(selection.map(([line], index) => [line, index + 1])),
  };
}
