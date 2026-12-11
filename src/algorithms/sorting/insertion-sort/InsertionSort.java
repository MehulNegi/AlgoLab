public final class InsertionSort {
    public static void insertionSort(int[] values) {
        insertionSort(values, null);
    }

    public static void insertionSort(int[] values, ArrayObserver observe) {
        int n = values.length;

        for (int i = 1; i < n; i++) {
            if (observe != null) {
                observe.variable(9, "Start pass at index " + i + ".", "i", i);
            }
            int key = values[i];
            if (observe != null) {
                observe.read(13, "Read the key at index " + i + ".", i);
                observe.variable(13, "Save key " + key + " outside the array.", "key", key);
            }
            int j = i - 1;
            if (observe != null) {
                observe.variable(18, "Start scanning from index " + j + ".", "j", j);
            }

            while (j >= 0 && values[observe == null ? j : comparisonIndex(observe, j)] > key) {
                if (observe != null) {
                    observe.read(27, "Read index " + j + " for the shift.", j);
                }
                values[j + 1] = values[j];
                if (observe != null) {
                    observe.pair(27, "shift", "Shift index " + j + " right to " + (j + 1) + ". The key remains saved.", j, j + 1);
                }
                j--;
                if (observe != null) {
                    observe.variable(31, "Move the cursor to " + j + ".", "j", j);
                }
            }

            if (j + 1 != i) {
                values[j + 1] = key;
                if (observe != null) {
                    observe.write(38, "Insert the saved key at index " + (j + 1) + ".", j + 1, key);
                }
            } else if (observe != null) {
                observe.note(37, "describe", "The key is already in place. Skip the write.");
            }
            if (observe != null) {
                observe.note(48, "describe", "Pass complete. The sorted prefix ends at index " + i + ".");
            }
        }

        if (observe != null) {
            observe.note(51, "complete", "Insertion Sort is complete.");
        }
    }

    private static int comparisonIndex(ArrayObserver observe, int index) {
        observe.read(23, "Read index " + index + " for comparison.", index);
        observe.event(23, "compare", "Compare index " + index + " with the saved key.", index, -1, null, 0, false);
        return index;
    }
}
