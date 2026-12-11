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
        int[] count = {0};
        BubbleSort.bubbleSort(values, (line, type, description, index, second, name, value, booleanValue) -> {
            if (count[0] >= maxEvents) {
                throw new IllegalStateException("Java trace event limit reached.");
            }
            count[0]++;
            listener.emit(line, type, description, index, second, name, value, booleanValue);
        });
    }
}
