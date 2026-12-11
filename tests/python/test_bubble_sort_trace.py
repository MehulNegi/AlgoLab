import unittest
from pathlib import Path

from bubble_sort import bubble_sort
from recording import record_array_trace


def trace(values, max_events=4000):
    return record_array_trace("bubble-sort", "bubble_sort.py", values, bubble_sort, max_events)


class BubbleSortTraceTest(unittest.TestCase):
    def test_native_and_observed_execution_mutate_the_same_way(self):
        initial = [0, -2, 4, -5, 0]
        native = initial.copy()
        bubble_sort(native)
        recorded = trace(initial)
        replayed = list(recorded["initial"]["input"])
        for event in recorded["events"]:
            if event["type"] == "swap":
                left, right = event["indices"]
                replayed[left], replayed[right] = replayed[right], replayed[left]
            if event["type"] == "write":
                replayed[event["index"]] = event["value"]
        self.assertEqual(replayed, native)
        self.assertEqual(initial, [0, -2, 4, -5, 0])

    def test_observer_adds_no_array_reads_or_writes(self):
        class MeasuredList(list):
            def __getitem__(self, key):
                accesses.append(("read", key))
                return super().__getitem__(key)

            def __setitem__(self, key, value):
                accesses.append(("write", key))
                super().__setitem__(key, value)

        accesses = []
        bubble_sort(MeasuredList([2, 1, 3]))
        expected = accesses.copy()
        accesses.clear()
        emitted = []

        def observe(_line, event_type, _description, **details):
            if event_type in {"read", "write"}:
                emitted.append((event_type, details["index"]))

        bubble_sort(MeasuredList([2, 1, 3]), observe)
        self.assertEqual(accesses, expected)
        self.assertEqual(emitted, expected)

    def test_event_locations_reference_executed_python(self):
        lines = (Path(__file__).resolve().parents[2] /
                 "src/algorithms/sorting/bubble-sort/bubble_sort.py").read_text().splitlines()
        events = trace([2, 1, 3])["events"]
        expected = {
            "compare": "if values[j] > values[j + 1]:",
            "swap": "values[j], values[j + 1] = written = values[j + 1], values[j]",
            "describe": "break",
        }
        for event in events:
            self.assertEqual(event["source"]["file"], "bubble_sort.py")
            line = event["source"]["line"]
            self.assertTrue(1 <= line <= len(lines))
            if event["type"] in expected:
                self.assertEqual(lines[line - 1].strip(), expected[event["type"]])

    def test_recorder_limits_events_including_worst_case_input(self):
        with self.assertRaisesRegex(ValueError, "at most 4 events"):
            trace([3, 2, 1], 4)
        self.assertLess(len(trace(list(range(24, 0, -1)))["events"]), 4000)
