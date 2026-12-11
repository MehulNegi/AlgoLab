from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from recording import ArrayObserver


def bubble_sort(values: list[int], observe: ArrayObserver | None = None) -> None:
    n = len(values)
    if observe:
        observe(10, "variable", f"Set n to the input length ({n}).", name="n", value=n)

    for i in range(n - 1):
        if observe:
            observe(14, "variable", f"Begin pass {i + 1} (i = {i}).", name="i", value=i)
        swapped = False
        if observe:
            observe(17, "variable", "Start this pass with swapped = false.",
                    name="swapped", value=swapped)

        for j in range(n - i - 1):
            if observe:
                observe(22, "variable", f"Set j to {j} for the next adjacent pair.", name="j", value=j)
                observe(28, "read", f"Read index {j} for comparison.", index=j)
                observe(28, "read", f"Read index {j + 1} for comparison.", index=j + 1)
                observe(28, "compare", f"Compare adjacent indices {j} and {j + 1}.", indices=[j, j + 1])
            if values[j] > values[j + 1]:
                if observe:
                    observe(32, "read", f"Read index {j + 1} for the exchange.", index=j + 1)
                    observe(32, "read", f"Read index {j} for the exchange.", index=j)
                values[j], values[j + 1] = written = values[j + 1], values[j]
                if observe:
                    observe(32, "swap", f"Swap adjacent indices {j} and {j + 1}.", indices=[j, j + 1])
                    observe(32, "write", f"The exchange writes {written[0]} to index {j}.",
                            index=j, value=written[0])
                    observe(32, "write", f"The exchange writes {written[1]} to index {j + 1}.",
                            index=j + 1, value=written[1])
                    first_swap = not swapped
                swapped = True
                if observe and first_swap:
                    observe(40, "variable", "The first exchange of this pass sets swapped to true.",
                            name="swapped", value=swapped)

        if not swapped:
            if observe:
                observe(48, "describe", f"Pass {i + 1} made no swaps. Exit early.")
            break

    if observe:
        observe(51, "complete", "Bubble Sort is complete.")
