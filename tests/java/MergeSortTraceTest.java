import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class MergeSortTraceTest {
    public static void main(String[] args) {
        int[] observed = {2, 1};
        int[] standalone = observed.clone();
        List<String> calls = new ArrayList<>();
        List<String> copies = new ArrayList<>();
        MergeSort.mergeSort(standalone);
        MergeSort.mergeSort(observed, (site, type, call, a, b, i, j, value, c) -> {
            if (type.equals("sort") || type.equals("merge") || type.equals("return")) {
                calls.add(type + ":" + call);
            }
            if (type.equals("copy")) copies.add(a + "[" + i + "]→" + b + "[" + j + "]=" + value);
        });
        if (!Arrays.equals(observed, standalone) ||
            !calls.equals(List.of("sort:root", "sort:rootL", "return:rootL", "sort:rootR",
                "return:rootR", "merge:rootM", "return:rootM", "return:root")) ||
            !copies.equals(List.of("rootR[0]→root[0]=1", "rootL[0]→root[1]=2"))) {
            throw new AssertionError("Unexpected Merge Sort observer result: " + calls + " " + copies);
        }
        System.out.println("PASS  Merge Sort observer preserves the original result and records actual call order and stores");
    }
}
