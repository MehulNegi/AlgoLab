public final class SelectionSort {
    public static void selectionSort(int[] values) {
        selectionSort(values, null);
    }

    public static void selectionSort(int[] values, ArrayObserver observe) {
        int n = values.length;
        if (observe != null) {
            observe.variable(7, "Array length is " + n + ".", "n", n);
        }

        for (int i = 0; i < n - 1; i++) {
            if (observe != null) {
                observe.variable(12, "Start pass " + (i + 1) + " at index " + i + ".", "i", i);
            }
            int minIndex = i;
            if (observe != null) {
                observe.variable(16, "Start with minimum index " + minIndex + ".", "minIndex", minIndex);
                observe.event(16, "highlight", "Highlight the current minimum.", minIndex, 0, null, 0, false);
            }

            for (int j = i + 1; j < n; j++) {
                if (observe != null) {
                    observe.variable(22, "Inspect index " + j + ".", "j", j);
                    observe.read(29, "Read candidate at index " + j + ".", j);
                    observe.read(29, "Read minimum at index " + minIndex + ".", minIndex);
                    observe.pair(29, "compare", "Compare index " + j + " with minimum index " + minIndex + ".", j, minIndex);
                }
                if (values[j] < values[minIndex]) {
                    minIndex = j;
                    if (observe != null) {
                        observe.variable(30, "New minimum at index " + minIndex + ".", "minIndex", minIndex);
                        observe.event(30, "highlight", "Highlight the new minimum.", minIndex, 0, null, 0, false);
                    }
                }
            }

            if (minIndex != i) {
                if (observe != null) {
                    observe.read(42, "Read index " + i + " into temp.", i);
                }
                int temp = values[i];
                if (observe != null) {
                    observe.read(46, "Read index " + minIndex + " for the exchange.", minIndex);
                }
                int written = (values[i] = values[minIndex]);
                values[minIndex] = temp;
                if (observe != null) {
                    observe.pair(47, "swap", "Exchange indices " + i + " and " + minIndex + ".", i, minIndex);
                    observe.write(46, "Write the minimum to index " + i + ".", i, written);
                    observe.write(47, "Write the displaced value to index " + minIndex + ".", minIndex, temp);
                }
            }
            if (observe != null) {
                observe.note(57, "describe", "Pass " + (i + 1) + " complete. The sorted prefix ends at index " + i + ".");
            }
        }

        if (observe != null) {
            observe.note(60, "complete", "Selection Sort is complete.");
        }
    }
}
