public final class BubbleSort {
    public static void bubbleSort(int[] values) {
        bubbleSort(values, null);
    }

    public static void bubbleSort(int[] values, ArrayObserver observe) {
        int n = values.length;
        if (observe != null) {
            observe.variable(7, "Set n to the input length (" + n + ").", "n", n);
        }

        for (int i = 0; i < n - 1; i++) {
            if (observe != null) {
                observe.variable(12, "Begin pass " + (i + 1) + " (i = " + i + ").", "i", i);
            }
            boolean swapped = false;
            if (observe != null) {
                observe.flag(16, "Start this pass with swapped = false.", "swapped", swapped);
            }

            for (int j = 0; j < n - i - 1; j++) {
                if (observe != null) {
                    observe.variable(21, "Set j to " + j + " for the next adjacent pair.", "j", j);
                    observe.read(28, "Read index " + j + " for comparison.", j);
                    observe.read(28, "Read index " + (j + 1) + " for comparison.", j + 1);
                    observe.pair(28, "compare", "Compare adjacent indices " + j + " and " + (j + 1) + ".", j, j + 1);
                }
                if (values[j] > values[j + 1]) {
                    if (observe != null) {
                        observe.read(32, "Read index " + j + " into temp.", j);
                    }
                    int temp = values[j];
                    if (observe != null) {
                        observe.variable(32, "Set temp to " + temp + ".", "temp", temp);
                        observe.read(37, "Read index " + (j + 1) + " for the exchange.", j + 1);
                    }
                    int written = (values[j] = values[j + 1]);
                    values[j + 1] = temp;
                    boolean firstSwap = observe != null && !swapped;
                    swapped = true;
                    if (observe != null) {
                        observe.pair(38, "swap", "Swap adjacent indices " + j + " and " + (j + 1) + ".", j, j + 1);
                        observe.write(37, "Write " + written + " to index " + j + ".", j, written);
                        observe.write(38, "Write " + temp + " to index " + (j + 1) + ".", j + 1, temp);
                        if (firstSwap) {
                            observe.flag(40, "The first exchange of this pass sets swapped to true.", "swapped", swapped);
                        }
                    }
                }
            }

            if (!swapped) {
                if (observe != null) {
                    observe.note(56, "describe", "Pass " + (i + 1) + " made no swaps. Exit early.");
                }
                break;
            }
        }
        if (observe != null) {
            observe.note(60, "complete", "Bubble Sort is complete.");
        }
    }
}
