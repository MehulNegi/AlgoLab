import { mergeSort } from './sorting/merge-sort/merge-sort';
import mergeTypeScript from './sorting/merge-sort/merge-sort.ts?raw';
import mergePython from './sorting/merge-sort/merge_sort.py?raw';
import mergeJava from './sorting/merge-sort/MergeSort.java?raw';
import { mergeSortDisplay } from './sorting/merge-sort/merge-sort-display';
import { mergeSortLimits } from './sorting/merge-sort/limits';
import { recordRecursiveTrace, sourceSites } from './recursive-recording';
import type { ExecutionMetrics } from '@/execution/trace';
import { insertionSort } from './sorting/insertion-sort/insertion-sort';
import insertionTypeScript from './sorting/insertion-sort/insertion-sort.ts?raw';
import insertionPython from './sorting/insertion-sort/insertion_sort.py?raw';
import insertionJava from './sorting/insertion-sort/InsertionSort.java?raw';
import { insertionSortDisplay } from './sorting/insertion-sort/insertion-sort-display';
import { insertionSortLimits } from './sorting/insertion-sort/limits';
import { selectionSort } from './sorting/selection-sort/selection-sort';
import selectionTypeScript from './sorting/selection-sort/selection-sort.ts?raw';
import selectionPython from './sorting/selection-sort/selection_sort.py?raw';
import selectionJava from './sorting/selection-sort/SelectionSort.java?raw';
import { selectionSortDisplay } from './sorting/selection-sort/selection-sort-display';
import { selectionSortLimits } from './sorting/selection-sort/limits';
import { createPythonAdapter } from './runtimes/python/adapter';
import { createJavaAdapter } from './runtimes/java/adapter';
import { bubbleSortLimits } from './sorting/bubble-sort/limits';
import { bubbleSortJavaDisplay } from './sorting/bubble-sort/bubble-sort-java-display';
import { bubbleSortPythonDisplay } from './sorting/bubble-sort/bubble-sort-python-display';
import pythonSource from './sorting/bubble-sort/bubble_sort.py?raw';
import javaSource from './sorting/bubble-sort/BubbleSort.java?raw';
import { languages, type LanguageId } from './languages';
import type { RuntimeAdapter } from './runtimes/runtime';
import { createTypeScriptAdapter } from './runtimes/typescript';
import {
  bubbleSortTopic,
  selectionSortTopic,
  insertionSortTopic,
  mergeSortTopic,
  sortingCategory,
} from '@/content/dsa';
import { bubbleSort } from './sorting/bubble-sort/bubble-sort';
import bubbleSortSource from './sorting/bubble-sort/bubble-sort.ts?raw';
import { recordArrayTrace } from './recording';
import { bubbleSortDisplay } from './sorting/bubble-sort/bubble-sort-display';

export const MAX_INPUT_SIZE = 64;
export const MAX_ABSOLUTE_VALUE = 1_000_000;

export interface InputConstraints {
  readonly minSize: number;
  readonly maxSize: number;
  readonly minValue: number;
  readonly maxValue: number;
}

export interface AlgorithmSource {
  readonly file: string;
  readonly language: (typeof languages)[LanguageId] | 'Plain text';
  readonly displayName?: string;
  readonly text: string;
  readonly algorithmView?: {
    readonly text: string;
    readonly lines: Readonly<Partial<Record<number, number>>>;
  };
}

export interface AlgorithmDefinition {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  readonly description: string;
  readonly inputType: 'integer-array';
  readonly traceKind?: 'recursive';
  readonly defaultInput: readonly number[];
  readonly constraints: InputConstraints;
  readonly displayedMetrics?: readonly (keyof ExecutionMetrics)[];
  readonly complexity?: {
    readonly best?: string;
    readonly average?: string;
    readonly worst?: string;
    readonly space?: string;
    readonly stable?: boolean;
    readonly inPlace?: boolean;
    readonly adaptive?: boolean;
    readonly comparisons?: string;
    readonly maxSwaps?: string;
  };
}

type UnavailableRuntime = { readonly status: 'unavailable'; readonly reason: string };

export type LanguageImplementation = {
  readonly language: LanguageId;
  readonly source?: AlgorithmSource;
  readonly constraints?: InputConstraints;
} & (
  | {
      readonly status: 'planned';
      readonly runtime:
        UnavailableRuntime | { readonly status: 'available'; readonly adapter?: never };
    }
  | {
      readonly status: 'implemented';
      readonly runtime:
        UnavailableRuntime | { readonly status: 'available'; readonly adapter: RuntimeAdapter };
    }
);

export interface AlgorithmRegistration extends AlgorithmDefinition {
  readonly implementations: readonly LanguageImplementation[];
}

export function getImplementation(
  entry: AlgorithmRegistration | undefined,
  language: LanguageId,
): LanguageImplementation {
  return (
    entry?.implementations.find((item) => item.language === language) ?? {
      language,
      status: 'planned',
      runtime:
        language === 'typescript'
          ? { status: 'available' }
          : { status: 'unavailable', reason: `${languages[language]} runtime is not configured.` },
    }
  );
}

export function isImplemented(entry: AlgorithmRegistration) {
  return entry.implementations.some(({ status }) => status === 'implemented');
}

export function implementationMessage(implementation: LanguageImplementation) {
  const name = languages[implementation.language];
  if (implementation.status === 'planned') return `No ${name} implementation is registered.`;
  if (implementation.runtime.status === 'unavailable') return implementation.runtime.reason;
  return undefined;
}

export function validateInput(input: readonly number[], limits: InputConstraints): void {
  if (input.length < limits.minSize || input.length > limits.maxSize) {
    throw new RangeError(`Enter between ${limits.minSize} and ${limits.maxSize} integers.`);
  }
  for (const value of input) {
    if (!Number.isSafeInteger(value) || value < limits.minValue || value > limits.maxValue) {
      throw new RangeError(
        `Values must be integers from ${limits.minValue} to ${limits.maxValue}.`,
      );
    }
  }
}

function validateConstraints(
  { minSize, maxSize, minValue, maxValue }: InputConstraints,
  id: string,
) {
  if (
    ![minSize, maxSize, minValue, maxValue].every(Number.isSafeInteger) ||
    minSize < 0 ||
    maxSize < minSize ||
    maxSize > MAX_INPUT_SIZE ||
    minValue < -MAX_ABSOLUTE_VALUE ||
    maxValue > MAX_ABSOLUTE_VALUE ||
    maxValue < minValue
  ) {
    throw new RangeError(`Invalid input constraints for ${id}.`);
  }
}

export function createAlgorithmRegistry(entries: readonly AlgorithmRegistration[]) {
  const registry = new Map<string, AlgorithmRegistration>();
  for (const entry of entries) {
    if (!entry.id.trim() || registry.has(entry.id)) {
      throw new Error(`Missing or duplicate algorithm ID: ${entry.id}`);
    }
    validateConstraints(entry.constraints, entry.id);
    validateInput(entry.defaultInput, entry.constraints);
    const seen = new Set<LanguageId>();
    for (const implementation of entry.implementations) {
      const { language, runtime, source, constraints } = implementation;
      if (seen.has(language))
        throw new Error(`Duplicate ${language} implementation for ${entry.id}.`);
      seen.add(language);
      if (
        runtime.status === 'available' &&
        runtime.adapter &&
        runtime.adapter.language !== language
      ) {
        throw new Error(`Runtime language mismatch for ${entry.id} (${language}).`);
      }
      if (source && source.language !== languages[language]) {
        throw new Error(`Source language mismatch for ${entry.id} (${language}).`);
      }
      if (constraints) {
        validateConstraints(constraints, entry.id);
        validateInput(entry.defaultInput, constraints);
      }
    }
    registry.set(entry.id, entry);
  }

  return {
    entries: Object.freeze([...registry.values()]),
    get: (id: string) => registry.get(id),
  };
}

const mergeTypeScriptSites = sourceSites(mergeTypeScript);

export const algorithmRegistry = createAlgorithmRegistry([
  {
    id: bubbleSortTopic.id,
    name: bubbleSortTopic.name,
    category: sortingCategory.name,
    difficulty: 'Beginner',
    description: bubbleSortTopic.description,
    complexity: {
      best: 'O(n)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1) excluding trace recording',
      stable: true,
      inPlace: true,
      adaptive: true,
    },
    implementations: [
      {
        language: 'typescript',
        status: 'implemented',
        source: {
          file: 'bubble-sort.ts',
          language: 'TypeScript',
          text: bubbleSortSource,
          algorithmView: bubbleSortDisplay(bubbleSortSource),
        },
        runtime: {
          status: 'available',
          adapter: createTypeScriptAdapter((input) =>
            recordArrayTrace(bubbleSortTopic.id, input, bubbleSort),
          ),
        },
      },
      {
        language: 'python',
        status: 'implemented',
        source: {
          file: 'bubble_sort.py',
          language: 'Python',
          text: pythonSource,
          algorithmView: bubbleSortPythonDisplay(pythonSource),
        },
        runtime: { status: 'available', adapter: createPythonAdapter(bubbleSortTopic.id) },
      },
      {
        language: 'java',
        status: 'implemented',
        source: {
          file: 'BubbleSort.java',
          language: 'Java',
          text: javaSource,
          algorithmView: bubbleSortJavaDisplay(javaSource),
        },
        runtime: { status: 'available', adapter: createJavaAdapter(bubbleSortTopic.id) },
      },
    ],
    inputType: 'integer-array',
    defaultInput: [12, 7, 24, -4, 0, 9],
    constraints: bubbleSortLimits,
  },
  {
    id: selectionSortTopic.id,
    name: selectionSortTopic.name,
    category: sortingCategory.name,
    difficulty: 'Beginner',
    description: selectionSortTopic.description,
    complexity: {
      best: 'O(n²)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1) excluding trace recording',
      stable: false,
      inPlace: true,
      adaptive: false,
      comparisons: 'n(n − 1)/2',
      maxSwaps: 'n − 1 for nonempty inputs',
    },
    implementations: [
      {
        language: 'typescript',
        status: 'implemented',
        source: {
          file: 'selection-sort.ts',
          language: 'TypeScript',
          text: selectionTypeScript,
          algorithmView: selectionSortDisplay(selectionTypeScript, 'typescript'),
        },
        runtime: {
          status: 'available',
          adapter: createTypeScriptAdapter((input) =>
            recordArrayTrace(selectionSortTopic.id, input, selectionSort),
          ),
        },
      },
      {
        language: 'python',
        status: 'implemented',
        source: {
          file: 'selection_sort.py',
          language: 'Python',
          text: selectionPython,
          algorithmView: selectionSortDisplay(selectionPython, 'python'),
        },
        runtime: { status: 'available', adapter: createPythonAdapter(selectionSortTopic.id) },
      },
      {
        language: 'java',
        status: 'implemented',
        source: {
          file: 'SelectionSort.java',
          language: 'Java',
          text: selectionJava,
          algorithmView: selectionSortDisplay(selectionJava, 'java'),
        },
        runtime: { status: 'available', adapter: createJavaAdapter(selectionSortTopic.id) },
      },
    ],
    inputType: 'integer-array',
    defaultInput: [64, 25, 12, 22, 11],
    constraints: selectionSortLimits,
  },
  {
    id: insertionSortTopic.id,
    name: insertionSortTopic.name,
    category: sortingCategory.name,
    difficulty: 'Beginner',
    description: insertionSortTopic.description,
    complexity: {
      best: 'O(n)',
      average: 'O(n²)',
      worst: 'O(n²)',
      space: 'O(1) excluding trace recording',
      stable: true,
      inPlace: true,
      adaptive: true,
    },
    implementations: [
      {
        language: 'typescript',
        status: 'implemented',
        source: {
          file: 'insertion-sort.ts',
          language: 'TypeScript',
          text: insertionTypeScript,
          algorithmView: insertionSortDisplay(insertionTypeScript, 'typescript'),
        },
        runtime: {
          status: 'available',
          adapter: createTypeScriptAdapter((input) =>
            recordArrayTrace(insertionSortTopic.id, input, insertionSort),
          ),
        },
      },
      {
        language: 'python',
        status: 'implemented',
        source: {
          file: 'insertion_sort.py',
          language: 'Python',
          text: insertionPython,
          algorithmView: insertionSortDisplay(insertionPython, 'python'),
        },
        runtime: { status: 'available', adapter: createPythonAdapter(insertionSortTopic.id) },
      },
      {
        language: 'java',
        status: 'implemented',
        source: {
          file: 'InsertionSort.java',
          language: 'Java',
          text: insertionJava,
          algorithmView: insertionSortDisplay(insertionJava, 'java'),
        },
        runtime: { status: 'available', adapter: createJavaAdapter(insertionSortTopic.id) },
      },
    ],
    displayedMetrics: ['comparisons', 'shifts', 'reads', 'writes'],
    inputType: 'integer-array',
    defaultInput: [5, 3, 4, 1, 2],
    constraints: insertionSortLimits,
  },
  {
    id: mergeSortTopic.id,
    name: mergeSortTopic.name,
    category: sortingCategory.name,
    difficulty: 'Intermediate',
    description: mergeSortTopic.description,
    complexity: {
      best: 'O(n log n)',
      average: 'O(n log n)',
      worst: 'O(n log n)',
      space: 'O(n) excluding trace recording',
      stable: true,
      inPlace: false,
      adaptive: false,
    },
    implementations: [
      {
        language: 'typescript',
        status: 'implemented',
        source: {
          file: 'merge-sort.ts',
          language: 'TypeScript',
          text: mergeTypeScript,
          algorithmView: mergeSortDisplay(mergeTypeScript, 'typescript'),
        },
        runtime: {
          status: 'available',
          adapter: createTypeScriptAdapter((input) =>
            recordRecursiveTrace(
              mergeSortTopic.id,
              input,
              'merge-sort.ts',
              mergeTypeScriptSites,
              mergeSort,
            ),
          ),
        },
      },
      {
        language: 'python',
        status: 'implemented',
        source: {
          file: 'merge_sort.py',
          language: 'Python',
          text: mergePython,
          algorithmView: mergeSortDisplay(mergePython, 'python'),
        },
        runtime: { status: 'available', adapter: createPythonAdapter(mergeSortTopic.id) },
      },
      {
        language: 'java',
        status: 'implemented',
        source: {
          file: 'MergeSort.java',
          language: 'Java',
          text: mergeJava,
          algorithmView: mergeSortDisplay(mergeJava, 'java'),
        },
        runtime: { status: 'available', adapter: createJavaAdapter(mergeSortTopic.id) },
      },
    ],
    displayedMetrics: [
      'comparisons',
      'reads',
      'writes',
      'subarrayWrites',
      'mergeWrites',
      'sortingCalls',
      'maxDepth',
      'merges',
      'auxiliaryElements',
    ],
    inputType: 'integer-array',
    traceKind: 'recursive',
    defaultInput: [6, 3, 8, 1, 3, 5],
    constraints: mergeSortLimits,
  },
]);
