import org.teavm.jso.JSExport;
import org.teavm.jso.JSFunctor;
import org.teavm.jso.JSObject;

/** Explicit exports for trusted algorithms bundled by AlgoLab. */
public final class JavaPrograms {
    @JSFunctor
    public interface Listener extends JSObject {
        void emit(int line, String type, String description, int index, int second,
                  String name, int value, boolean booleanValue);
    }

    @JSExport
    public static void traceBubbleSort(int[] values, Listener listener, int maxEvents) {
        BubbleSort.bubbleSort(values, limitedObserver(listener, maxEvents));
    }

    @JSExport
    public static void traceSelectionSort(int[] values, Listener listener, int maxEvents) {
        SelectionSort.selectionSort(values, limitedObserver(listener, maxEvents));
    }

    @JSExport
    public static void traceInsertionSort(int[] values, Listener listener, int maxEvents) {
        InsertionSort.insertionSort(values, limitedObserver(listener, maxEvents));
    }

    @JSFunctor
    public interface RecursiveListener extends JSObject {
        void emit(String site, String type, String call, String a, String b,
                  int i, int j, int value, String c);
    }

    @JSExport
    public static void traceMergeSort(int[] values, RecursiveListener listener, int maxEvents) {
        int[] count = {0};
        MergeSort.mergeSort(values, (site, type, call, a, b, i, j, value, c) -> {
            if (count[0]++ >= maxEvents - 1) {
                throw new IllegalStateException("Java recursive trace event limit reached.");
            }
            listener.emit(site, type, call, a, b, i, j, value, c);
        });
    }

    private static ArrayObserver limitedObserver(Listener listener, int maxEvents) {
        int[] count = {0};
        return (line, type, description, index, second, name, value, booleanValue) -> {
            if (count[0] >= maxEvents) {
                throw new IllegalStateException("Java trace event limit reached.");
            }
            count[0]++;
            listener.emit(line, type, description, index, second, name, value, booleanValue);
        };
    }
}
