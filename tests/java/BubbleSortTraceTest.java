import java.util.Arrays;

public final class BubbleSortTraceTest {
    public static void main(String[] args) {
        int[] plain = {2, 1, 3, 4, 5};
        int[] observed = plain.clone();
        BubbleSort.bubbleSort(plain);

        int[] counts = new int[6];
        BubbleSort.bubbleSort(observed, (line, type, description, index, second, name, value, booleanValue) -> {
            if (line < 1 || description.isEmpty()) throw new AssertionError("Missing event location");
            switch (type) {
                case "compare" -> counts[0]++;
                case "swap" -> counts[1]++;
                case "read" -> counts[2]++;
                case "write" -> counts[3]++;
                case "describe" -> counts[4]++;
                case "complete" -> counts[5]++;
                default -> {}
            }
        });
        if (!Arrays.equals(plain, observed) || !Arrays.equals(counts, new int[]{7, 1, 16, 2, 1, 1})) {
            throw new AssertionError("Unexpected observed Java result or counts: " + Arrays.toString(counts));
        }
        System.out.println("PASS  observer-free equivalence, trace metrics, early exit and completion");
    }
}
