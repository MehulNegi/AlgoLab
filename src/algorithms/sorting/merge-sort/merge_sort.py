from collections.abc import Callable
from typing import Optional

RecursiveObserver = Callable[..., None]


def merge_sort(values: list[int], observe: Optional[RecursiveObserver] = None,
               array: str = "root", parent: str = "", entry: str = "sortEntry") -> None:  # @step sortEntry
    if observe is not None:
        observe(entry, "sort", array, parent)
    if len(values) <= 1:  # @step base
        if observe is not None:
            observe("base", "base", array)
            observe("baseReturn", "return", array)
        return  # @step baseReturn

    mid = len(values) // 2  # @step midpoint
    if observe is not None:
        observe("midpoint", "variable", array, "mid", "", mid)
    left = values[:mid]  # @step splitLeft
    if observe is not None:
        observe("splitLeft", "subarray", array, array + "L", "", 0, mid)
    right = values[mid:]  # @step splitRight
    if observe is not None:
        observe("splitRight", "subarray", array, array + "R", "", mid, len(values))

    merge_sort(left, observe, array + "L", array, "sortLeft")  # @step sortLeft
    merge_sort(right, observe, array + "R", array, "sortRight")  # @step sortRight

    merge(values, left, right, observe, array)  # @step mergeCall
    if observe is not None:
        observe("sortReturn", "return", array)  # @step sortReturn


def merge(result: list[int], left: list[int], right: list[int],
          observe: Optional[RecursiveObserver] = None, array: str = "root") -> None:
    call = array + "M"
    left_id = array + "L"
    right_id = array + "R"
    if observe is not None:
        observe("mergeCall", "merge", call, array, left_id, 0, 0, 0, right_id)
    i = 0  # @step initI
    j = 0  # @step initJ
    k = 0  # @step initK
    if observe is not None:
        observe("initI", "variable", call, "i", "", i)
        observe("initJ", "variable", call, "j", "", j)
        observe("initK", "variable", call, "k", "", k)

    while i < len(left) and j < len(right):
        left_value = left[i]
        right_value = right[j]
        if observe is not None:
            observe("compare", "compare", call, left_id, right_id, i, j)
        if left_value <= right_value:  # @step compare
            value = left[i]
            result[k] = value  # @step takeLeft
            if observe is not None:
                observe("takeLeft", "copy", call, left_id, array, i, k, value)
            i += 1
            site = "takeLeft"
        else:
            value = right[j]
            result[k] = value  # @step takeRight
            if observe is not None:
                observe("takeRight", "copy", call, right_id, array, j, k, value)
            j += 1
            site = "takeRight"
        k += 1
        if observe is not None:
            observe(site, "pointers", call, left_id, right_id, i, j, k)

    while i < len(left):
        value = left[i]
        result[k] = value  # @step drainLeft
        if observe is not None:
            observe("drainLeft", "copy", call, left_id, array, i, k, value)
        i += 1
        k += 1
        if observe is not None:
            observe("drainLeft", "pointers", call, left_id, right_id, i, j, k)

    while j < len(right):
        value = right[j]
        result[k] = value  # @step drainRight
        if observe is not None:
            observe("drainRight", "copy", call, right_id, array, j, k, value)
        j += 1
        k += 1
        if observe is not None:
            observe("drainRight", "pointers", call, left_id, right_id, i, j, k)
    if observe is not None:
        observe("mergeReturn", "merged", call)  # @step mergeReturn
        observe("mergeReturn", "return", call)
