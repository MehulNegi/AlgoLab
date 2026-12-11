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
import { bubbleSortTopic, sortingCategory } from '@/content/dsa';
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
  readonly defaultInput: readonly number[];
  readonly constraints: InputConstraints;
  readonly complexity?: {
    readonly best?: string;
    readonly average?: string;
    readonly worst?: string;
    readonly space?: string;
    readonly stable?: boolean;
    readonly inPlace?: boolean;
    readonly adaptive?: boolean;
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
]);
