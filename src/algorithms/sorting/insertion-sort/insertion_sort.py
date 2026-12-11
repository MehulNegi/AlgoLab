from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from recording import ArrayObserver


def insertion_sort(values: list[int], observe: ArrayObserver | None = None) -> None:
    def comparison_index(index: int) -> int:
        if observe is not None:
            observe(29, "read", f"Read index {index} for comparison.", index=index)
            observe(29, "compare", f"Compare index {index} with the saved key.", indices=[index])
        return index

    n = len(values)

    for i in range(1, n):
        if observe is not None:
            observe(18, "variable", f"Start pass at index {i}.", name="i", value=i)
        key = values[i]
        if observe is not None:
            observe(21, "read", f"Read the key at index {i}.", index=i)
            observe(21, "variable", f"Save key {key} outside the array.", name="key", value=key)
        j = i - 1
        if observe is not None:
            observe(25, "variable", f"Start scanning from index {j}.", name="j", value=j)

        while j >= 0 and values[j if observe is None else comparison_index(j)] > key:
            if observe is not None:
                observe(32, "read", f"Read index {j} for the shift.", index=j)
            values[j + 1] = values[j]
            if observe is not None:
                observe(32, "shift", f"Shift index {j} right to {j + 1}. The key remains saved.",
                        **{"from": j, "to": j + 1})
            j -= 1
            if observe is not None:
                observe(36, "variable", f"Move the cursor to {j}.", name="j", value=j)

        if j + 1 != i:
            values[j + 1] = key
            if observe is not None:
                observe(41, "write", f"Insert the saved key at index {j + 1}.", index=j + 1, value=key)
        elif observe is not None:
            observe(40, "describe", "The key is already in place. Skip the write.")
        if observe is not None:
            observe(47, "describe", f"Pass complete. The sorted prefix ends at index {i}.")

    if observe is not None:
        observe(50, "complete", "Insertion Sort is complete.")
