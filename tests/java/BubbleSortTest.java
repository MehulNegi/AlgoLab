import java.util.Arrays;

public final class BubbleSortTest {
    public static void main(String[] args) {
        int failures = 0;
        failures += check("unsorted", new int[]{4, 1, 3, 2}, new int[]{1, 2, 3, 4});
        failures += check("reverse sorted", new int[]{5, 4, 3, 2, 1}, new int[]{1, 2, 3, 4, 5});
        failures += check("already sorted", new int[]{1, 2, 3, 4}, new int[]{1, 2, 3, 4});
        failures += check("duplicates", new int[]{3, 1, 3, 2, 1}, new int[]{1, 1, 2, 3, 3});
        failures += check("negative values and zero", new int[]{0, -2, 4, -5}, new int[]{-5, -2, 0, 4});
        failures += check("empty", new int[]{}, new int[]{});
        failures += check("single element", new int[]{7}, new int[]{7});
        failures += check("in-place mutation", new int[]{2, 1}, new int[]{1, 2});
        failures += check("initially ordered adjacent pair", new int[]{1, 3, 2}, new int[]{1, 2, 3});
        failures += check("all equal", new int[]{7, 7, 7, 7}, new int[]{7, 7, 7, 7});

        System.out.printf("Java Bubble Sort: %d passed, %d failed%n", 10 - failures, failures);
        if (failures > 0) {
            System.exit(1);
        }
    }

    private static int check(String name, int[] input, int[] expected) {
        BubbleSort.bubbleSort(input);
        // Inspect the caller's array after the void method returns.
        if (Arrays.equals(input, expected)) {
            System.out.printf("PASS  %s%n", name);
            return 0;
        }

        System.err.printf("FAIL  %s: expected %s, got %s%n",
                name, Arrays.toString(expected), Arrays.toString(input));
        return 1;
    }
}
