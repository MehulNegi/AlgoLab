from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from recording import ArrayObserver


def selection_sort(values: list[int], observe: ArrayObserver | None = None) -> None:
    n = len(values)
    if observe is not None:
        observe(10, "variable", f"Array length is {n}.", name="n", value=n)

    for i in range(n - 1):
        if observe is not None:
            observe(14, "variable", f"Start pass {i + 1} at index {i}.", name="i", value=i)
        min_index = i
        if observe is not None:
            observe(17, "variable", f"Start with minimum index {min_index}.", name="minIndex", value=min_index)
            observe(17, "highlight", "Highlight the current minimum.", indices=[min_index])

        for j in range(i + 1, n):
            if observe is not None:
                observe(22, "variable", f"Inspect index {j}.", name="j", value=j)
                observe(28, "read", f"Read candidate at index {j}.", index=j)
                observe(28, "read", f"Read minimum at index {min_index}.", index=min_index)
                observe(28, "compare", f"Compare index {j} with minimum index {min_index}.", indices=[j, min_index])
            if values[j] < values[min_index]:
                min_index = j
                if observe is not None:
                    observe(29, "variable", f"New minimum at index {min_index}.", name="minIndex", value=min_index)
                    observe(29, "highlight", "Highlight the new minimum.", indices=[min_index])

        if min_index != i:
            if observe is not None:
                observe(38, "read", f"Read index {min_index} for the exchange.", index=min_index)
                observe(38, "read", f"Read index {i} for the exchange.", index=i)
            values[i], values[min_index] = written = values[min_index], values[i]
            if observe is not None:
                observe(38, "swap", f"Exchange indices {i} and {min_index}.", indices=[i, min_index])
                observe(38, "write", f"Write the minimum to index {i}.", index=i, value=written[0])
                observe(38, "write", f"Write the displaced value to index {min_index}.", index=min_index, value=written[1])
        if observe is not None:
            observe(44, "describe", f"Pass {i + 1} complete. The sorted prefix ends at index {i}.")

    if observe is not None:
        observe(47, "complete", "Selection Sort is complete.")
