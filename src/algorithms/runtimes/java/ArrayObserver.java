@FunctionalInterface
public interface ArrayObserver {
    void event(int line, String type, String description, int index, int second,
               String name, int value, boolean booleanValue);

    default void note(int line, String type, String description) {
        event(line, type, description, 0, 0, null, 0, false);
    }

    default void variable(int line, String description, String name, int value) {
        event(line, "variable", description, 0, 0, name, value, false);
    }

    default void flag(int line, String description, String name, boolean value) {
        event(line, "variable", description, 0, 0, name, value ? 1 : 0, true);
    }

    default void read(int line, String description, int index) {
        event(line, "read", description, index, 0, null, 0, false);
    }

    default void write(int line, String description, int index, int value) {
        event(line, "write", description, index, 0, null, value, false);
    }

    default void pair(int line, String type, String description, int left, int right) {
        event(line, type, description, left, right, null, 0, false);
    }
}
