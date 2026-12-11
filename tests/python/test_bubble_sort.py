import unittest

from bubble_sort import bubble_sort


class BubbleSortTest(unittest.TestCase):
    def assert_sorts(self, values: list[int], expected: list[int]) -> None:
        bubble_sort(values)
        self.assertEqual(values, expected)

    def test_unsorted(self):
        self.assert_sorts([4, 1, 3, 2], [1, 2, 3, 4])

    def test_reverse_sorted(self):
        self.assert_sorts([5, 4, 3, 2, 1], [1, 2, 3, 4, 5])

    def test_already_sorted(self):
        self.assert_sorts([1, 2, 3, 4], [1, 2, 3, 4])

    def test_duplicates(self):
        self.assert_sorts([3, 1, 3, 2, 1], [1, 1, 2, 3, 3])

    def test_negative_values_and_zero(self):
        self.assert_sorts([0, -2, 4, -5], [-5, -2, 0, 4])

    def test_empty(self):
        self.assert_sorts([], [])

    def test_single_element(self):
        self.assert_sorts([7], [7])

    def test_in_place_mutation(self):
        values = [2, 1]
        original = values

        self.assertIsNone(bubble_sort(values))
        self.assertEqual(original, [1, 2])

    def test_initially_ordered_adjacent_pair(self):
        self.assert_sorts([1, 3, 2], [1, 2, 3])

    def test_all_equal(self):
        self.assert_sorts([7, 7, 7, 7], [7, 7, 7, 7])
