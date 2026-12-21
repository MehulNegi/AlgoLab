import unittest

from merge_sort import merge_sort


class MergeSortTest(unittest.TestCase):
    def assert_sorts(self, values: list[int], expected: list[int]) -> None:
        merge_sort(values)
        self.assertEqual(values, expected)

    def test_unsorted(self):
        self.assert_sorts([4, 1, 3, 2], [1, 2, 3, 4])

    def test_already_sorted(self):
        self.assert_sorts([1, 2, 3, 4], [1, 2, 3, 4])

    def test_reverse_sorted(self):
        self.assert_sorts([5, 4, 3, 2, 1], [1, 2, 3, 4, 5])

    def test_nearly_sorted(self):
        self.assert_sorts([1, 2, 4, 3, 5], [1, 2, 3, 4, 5])

    def test_duplicates(self):
        self.assert_sorts([3, 1, 3, 2, 1], [1, 1, 2, 3, 3])

    def test_negative_values_and_zero(self):
        self.assert_sorts([0, -2, 4, -5], [-5, -2, 0, 4])

    def test_empty(self):
        self.assert_sorts([], [])

    def test_single_element(self):
        self.assert_sorts([7], [7])

    def test_all_equal(self):
        self.assert_sorts([7, 7, 7, 7], [7, 7, 7, 7])

    def test_two_elements_in_reverse_order(self):
        self.assert_sorts([2, 1], [1, 2])

    def test_odd_length(self):
        self.assert_sorts([6, 1, 4, 2, 8, 0, 5], [0, 1, 2, 4, 5, 6, 8])

    def test_even_length(self):
        self.assert_sorts([8, 1, 6, 3, 7, 2, 5, 4], [1, 2, 3, 4, 5, 6, 7, 8])

    def test_visualizer_maximum_length(self):
        values = [12, 3, 22, 1, 17, 9, 11, 21, 4, 18, 2, 24, 8, 15, 5, 23, 16, 6, 20, 14, 10, 19, 7, 13]
        self.assert_sorts(values, list(range(1, 25)))

    def test_in_place_mutation(self):
        values = [3, 1, 2]
        original = values

        self.assertIsNone(merge_sort(values))
        self.assertEqual(original, [1, 2, 3])
