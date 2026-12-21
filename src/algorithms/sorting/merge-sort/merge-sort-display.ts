import type { LanguageId } from '../../languages';
import { sourceSites } from '../../recursive-recording';

// The developer's pre-instrumentation source, with explicit executable marker mappings.
const projections = {
  typescript: {
    text: `export function mergeSort(values: number[]): void {
  if (values.length <= 1) {
    return;
  }

  const mid = Math.floor(values.length / 2);
  const left = values.slice(0, mid);
  const right = values.slice(mid);

  mergeSort(left);
  mergeSort(right);

  merge(values, left, right);
}

export function merge(result: number[], left: number[], right: number[]): void {
  let i = 0;
  let j = 0;
  let k = 0;

  while (i < left.length && j < right.length) {
    if (left[i] <= right[j]) {
      result[k++] = left[i++];
    } else {
      result[k++] = right[j++];
    }
  }

  while (i < left.length) {
    result[k++] = left[i++];
  }

  while (j < right.length) {
    result[k++] = right[j++];
  }
}`,
    sites: {
      sortEntry: 1,
      base: 2,
      baseReturn: 3,
      midpoint: 6,
      splitLeft: 7,
      splitRight: 8,
      sortLeft: 10,
      sortRight: 11,
      mergeCall: 13,
      sortReturn: 14,
      initI: 17,
      initJ: 18,
      initK: 19,
      compare: 22,
      takeLeft: 23,
      takeRight: 25,
      drainLeft: 30,
      drainRight: 34,
      mergeReturn: 36,
    },
  },
  python: {
    text: `def merge_sort(values: list[int]) -> None:
    if len(values) <= 1:
        return

    mid = len(values) // 2
    left = values[:mid]
    right = values[mid:]

    merge_sort(left)
    merge_sort(right)

    merge(values, left, right)

def merge(result: list[int], left: list[int], right: list[int]) -> None:
    i = 0
    j = 0
    k = 0

    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result[k] = left[i]
            i += 1
        else:
            result[k] = right[j]
            j += 1
        k += 1

    while i < len(left):
        result[k] = left[i]
        i += 1
        k += 1

    while j < len(right):
        result[k] = right[j]
        j += 1
        k += 1`,
    sites: {
      sortEntry: 1,
      base: 2,
      baseReturn: 3,
      midpoint: 5,
      splitLeft: 6,
      splitRight: 7,
      sortLeft: 9,
      sortRight: 10,
      mergeCall: 12,
      initI: 15,
      initJ: 16,
      initK: 17,
      compare: 20,
      takeLeft: 21,
      takeRight: 24,
      drainLeft: 29,
      drainRight: 34,
    },
  },
  java: {
    text: `import java.util.Arrays;

public final class MergeSort {
    public static void mergeSort(int[] values) {
        if (values.length <= 1) {
            return;
        }

        int mid = values.length / 2;
        int left[] = Arrays.copyOfRange(values, 0, mid);
        int right[] = Arrays.copyOfRange(values, mid, values.length);


        mergeSort(left);
        mergeSort(right);

        merge(values, left, right);
    }

    public static void merge(int[] result, int[] left, int[] right) {
        int i = 0;
        int j = 0;
        int k = 0;

        while (i < left.length && j < right.length) {
            if (left[i] <= right[j]) {
                result[k++] = left[i++];
            } else {
                result[k++] = right[j++];
            }
        }

        while (i < left.length) {
            result[k++] = left[i++];
        }

        while (j < right.length) {
            result[k++] = right[j++];
        }


    }
}`,
    sites: {
      sortEntry: 4,
      base: 5,
      baseReturn: 6,
      midpoint: 9,
      splitLeft: 10,
      splitRight: 11,
      sortLeft: 14,
      sortRight: 15,
      mergeCall: 17,
      sortReturn: 18,
      initI: 21,
      initJ: 22,
      initK: 23,
      compare: 26,
      takeLeft: 27,
      takeRight: 29,
      drainLeft: 34,
      drainRight: 38,
      mergeReturn: 42,
    },
  },
};

export function mergeSortDisplay(source: string, language: LanguageId) {
  const { text, sites } = projections[language];
  const markers = sourceSites(source);
  const lines: Record<number, number> = {};
  for (const [site, cleanLine] of Object.entries(sites)) {
    const line = markers.get(site);
    if (!line) return undefined;
    lines[line] = cleanLine;
  }
  return { text, lines };
}
