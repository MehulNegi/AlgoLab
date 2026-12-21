import java.util.Arrays;

public final class MergeSortTest {
    public static void main(String[] args) {
        int failures = 0;
        failures += check("unsorted", new int[]{4, 1, 3, 2}, new int[]{1, 2, 3, 4});
        failures += check("already sorted", new int[]{1, 2, 3, 4}, new int[]{1, 2, 3, 4});
        failures += check("reverse sorted", new int[]{5, 4, 3, 2, 1}, new int[]{1, 2, 3, 4, 5});
        failures += check("nearly sorted", new int[]{1, 2, 4, 3, 5}, new int[]{1, 2, 3, 4, 5});
        failures += check("duplicates", new int[]{3, 1, 3, 2, 1}, new int[]{1, 1, 2, 3, 3});
        failures += check("negative values and zero", new int[]{0, -2, 4, -5}, new int[]{-5, -2, 0, 4});
        failures += check("empty", new int[]{}, new int[]{});
        failures += check("single element", new int[]{7}, new int[]{7});
        failures += check("all equal", new int[]{7, 7, 7, 7}, new int[]{7, 7, 7, 7});
        failures += check("two elements in reverse order", new int[]{2, 1}, new int[]{1, 2});
        failures += check("odd length", new int[]{6, 1, 4, 2, 8, 0, 5}, new int[]{0, 1, 2, 4, 5, 6, 8});
        failures += check("even length", new int[]{8, 1, 6, 3, 7, 2, 5, 4}, new int[]{1, 2, 3, 4, 5, 6, 7, 8});
        failures += check("24 values",
                new int[]{12, 3, 22, 1, 17, 9, 11, 21, 4, 18, 2, 24, 8, 15, 5, 23, 16, 6, 20, 14, 10, 19, 7, 13},
                new int[]{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24});
        failures += check("in-place mutation", new int[]{3, 1, 2}, new int[]{1, 2, 3});

        System.out.printf("Java Merge Sort: %d passed, %d failed%n", 14 - failures, failures);
        if (failures > 0) {
            System.exit(1);
        }
    }

    private static int check(String name, int[] input, int[] expected) {
        MergeSort.mergeSort(input);
        if (Arrays.equals(input, expected)) {
            System.out.printf("PASS  %s%n", name);
            return 0;
        }

        System.err.printf("FAIL  %s: expected %s, got %s%n",
                name, Arrays.toString(expected), Arrays.toString(input));
        return 1;
    }
}
