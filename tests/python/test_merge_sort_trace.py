import unittest

from merge_sort import merge_sort
from recording import record_recursive_operations


class MergeSortTraceTest(unittest.TestCase):
    def test_observer_preserves_result_and_keeps_left_first_ties(self):
        original = [3, 1, 3, 2]
        expected = original.copy()
        merge_sort(expected)
        operations = record_recursive_operations(merge_sort, original, 4000)
        self.assertEqual(original, expected)
        root_copies = [event for event in operations if event[1:3] == ("copy", "rootM")]
        self.assertEqual([(event[3], event[6], event[7]) for event in root_copies], [
            ("rootL", 0, 1), ("rootR", 1, 2), ("rootL", 2, 3), ("rootR", 3, 3),
        ])
