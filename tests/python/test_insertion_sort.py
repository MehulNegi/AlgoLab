import unittest

from insertion_sort import insertion_sort


class InsertionSortTest(unittest.TestCase):
    def assert_sorts(self, values: list[int], expected: list[int]) -> None:
        insertion_sort(values)
        self.assertEqual(values, expected)

    def test_unsorted(self):
        self.assert_sorts([4, 1, 3, 2], [1, 2, 3, 4])

    def test_reverse_sorted(self):
        self.assert_sorts([5, 4, 3, 2, 1], [1, 2, 3, 4, 5])

    def test_already_sorted(self):
        self.assert_sorts([1, 2, 3, 4], [1, 2, 3, 4])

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

    def test_in_place_mutation(self):
        values = [2, 1]
        original = values

        self.assertIsNone(insertion_sort(values))
        self.assertEqual(original, [1, 2])

    def test_smallest_at_final_index(self):
        self.assert_sorts([3, 4, 2, 1], [1, 2, 3, 4])

    def test_all_equal(self):
        self.assert_sorts([7, 7, 7, 7], [7, 7, 7, 7])

    def test_largest_at_first_index(self):
        self.assert_sorts([4, 2, 3, 1], [1, 2, 3, 4])
