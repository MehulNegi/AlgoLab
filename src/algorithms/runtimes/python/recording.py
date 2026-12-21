"""Record explicit events from trusted array algorithms."""

from collections.abc import Callable
from typing import Protocol


class ArrayObserver(Protocol):
    def __call__(
        self, line: int, event_type: str, description: str, **details: object
    ) -> None: ...


def record_array_trace(
    algorithm_id: str,
    filename: str,
    values: list[int],
    algorithm: Callable[[list[int], ArrayObserver], None],
    max_events: int,
) -> dict:
    initial = list(values)
    events = []

    def emit(line: int, event_type: str, description: str, **details: object) -> None:
        if len(events) >= max_events:
            raise ValueError(f"A visualizer trace can contain at most {max_events} events.")
        events.append({
            **details,
            "id": f"{algorithm_id}-{len(events) + 1}",
            "type": event_type,
            "description": description,
            "source": {"file": filename, "line": line},
        })

    algorithm(list(initial), emit)
    return {
        "kind": "array",
        "id": algorithm_id,
        "initial": {"id": "initial", "description": "Load the input array.", "input": initial},
        "events": events,
    }


def record_recursive_operations(algorithm, values, max_events):
    operations = []

    def emit(*operation):
        if len(operations) >= max_events - 1:
            raise ValueError("Recursive trace event limit reached.")
        operations.append(operation)

    algorithm(values, emit)
    return operations
