import java.util.Arrays;

public final class MergeSort {
    @FunctionalInterface
    public interface Observer {
        void emit(String site, String type, String call, String a, String b,
                  int i, int j, int value, String c);

        default void note(String site, String type, String call) {
            emit(site, type, call, "", "", 0, 0, 0, "");
        }

        default void variable(String site, String call, String name, int value) {
            emit(site, "variable", call, name, "", value, 0, 0, "");
        }

        default void operation(String site, String type, String call, String a, String b,
                               int i, int j, int value) {
            emit(site, type, call, a, b, i, j, value, "");
        }
    }

    public static void mergeSort(int[] values) {
        mergeSort(values, null);
    }

    public static void mergeSort(int[] values, Observer observer) {
        mergeSort(values, observer, "root", "", "sortEntry");
    }

    private static void mergeSort(int[] values, Observer observer, String array, String parent,
                                  String entry) { // @step sortEntry
        if (observer != null) observer.operation(entry, "sort", array, parent, "", 0, 0, 0);
        if (values.length <= 1) { // @step base
            if (observer != null) {
                observer.note("base", "base", array);
                observer.note("baseReturn", "return", array);
            }
            return; // @step baseReturn
        }

        int mid = values.length / 2; // @step midpoint
        if (observer != null) observer.variable("midpoint", array, "mid", mid);
        int[] left = Arrays.copyOfRange(values, 0, mid); // @step splitLeft
        if (observer != null) observer.operation("splitLeft", "subarray", array, array + "L", "", 0, mid, 0);
        int[] right = Arrays.copyOfRange(values, mid, values.length); // @step splitRight
        if (observer != null) observer.operation("splitRight", "subarray", array, array + "R", "", mid, values.length, 0);

        mergeSort(left, observer, array + "L", array, "sortLeft"); // @step sortLeft
        mergeSort(right, observer, array + "R", array, "sortRight"); // @step sortRight

        merge(values, left, right, observer, array); // @step mergeCall
        if (observer != null) observer.note("sortReturn", "return", array);
    } // @step sortReturn

    public static void merge(int[] result, int[] left, int[] right) {
        merge(result, left, right, null, "root");
    }

    private static void merge(int[] result, int[] left, int[] right, Observer observer, String array) {
        String call = array + "M";
        String leftId = array + "L";
        String rightId = array + "R";
        if (observer != null) observer.emit("mergeCall", "merge", call, array, leftId, 0, 0, 0, rightId);
        int i = 0; // @step initI
        int j = 0; // @step initJ
        int k = 0; // @step initK
        if (observer != null) {
            observer.variable("initI", call, "i", i);
            observer.variable("initJ", call, "j", j);
            observer.variable("initK", call, "k", k);
        }

        while (i < left.length && j < right.length) {
            int leftValue = left[i];
            int rightValue = right[j];
            if (observer != null) observer.operation("compare", "compare", call, leftId, rightId, i, j, 0);
            if (leftValue <= rightValue) { // @step compare
                int destination = k++;
                int index = i++;
                int value = left[index];
                result[destination] = value; // @step takeLeft
                if (observer != null) {
                    observer.operation("takeLeft", "copy", call, leftId, array, index, destination, value);
                    observer.operation("takeLeft", "pointers", call, leftId, rightId, i, j, k);
                }
            } else {
                int destination = k++;
                int index = j++;
                int value = right[index];
                result[destination] = value; // @step takeRight
                if (observer != null) {
                    observer.operation("takeRight", "copy", call, rightId, array, index, destination, value);
                    observer.operation("takeRight", "pointers", call, leftId, rightId, i, j, k);
                }
            }
        }

        while (i < left.length) {
            int destination = k++;
            int index = i++;
            int value = left[index];
            result[destination] = value; // @step drainLeft
            if (observer != null) {
                observer.operation("drainLeft", "copy", call, leftId, array, index, destination, value);
                observer.operation("drainLeft", "pointers", call, leftId, rightId, i, j, k);
            }
        }

        while (j < right.length) {
            int destination = k++;
            int index = j++;
            int value = right[index];
            result[destination] = value; // @step drainRight
            if (observer != null) {
                observer.operation("drainRight", "copy", call, rightId, array, index, destination, value);
                observer.operation("drainRight", "pointers", call, leftId, rightId, i, j, k);
            }
        }
        if (observer != null) {
            observer.note("mergeReturn", "merged", call);
            observer.note("mergeReturn", "return", call);
        }
    } // @step mergeReturn
}
