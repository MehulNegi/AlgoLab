import mergeSort from '../../sorting/merge-sort/merge_sort.py?raw';
import { mergeSortLimits } from '../../sorting/merge-sort/limits';
import {
  recordRecursiveTrace,
  sourceSites,
  type RecursiveObserver,
} from '../../recursive-recording';
import insertionSort from '../../sorting/insertion-sort/insertion_sort.py?raw';
import { insertionSortLimits } from '../../sorting/insertion-sort/limits';
import selectionSort from '../../sorting/selection-sort/selection_sort.py?raw';
import { selectionSortLimits } from '../../sorting/selection-sort/limits';
import bubbleSort from '../../sorting/bubble-sort/bubble_sort.py?raw';
import { bubbleSortLimits } from '../../sorting/bubble-sort/limits';
import recorder from './recording.py?raw';
import { MAX_TRACE_EVENTS } from '../../recording';
import { PYODIDE_CDN, PYODIDE_VERSION } from './config';
import { isExecutionTraceEnvelope, type WorkerReply, type WorkerRequest } from '../worker-protocol';

interface PythonRuntime {
  version: string;
  globals: { set(name: string, value: string | number): void };
  runPython(source: string): unknown;
}
type PyodideModule = { loadPyodide(options: { indexURL: string }): Promise<PythonRuntime> };

const mergeSites = sourceSites(mergeSort);
const programs = new Map([
  [
    'merge-sort',
    {
      source: mergeSort,
      filename: 'merge_sort.py',
      functionName: 'merge_sort',
      limits: mergeSortLimits,
    },
  ],
  [
    'bubble-sort',
    {
      source: bubbleSort,
      filename: 'bubble_sort.py',
      functionName: 'bubble_sort',
      limits: bubbleSortLimits,
    },
  ],
  [
    'selection-sort',
    {
      source: selectionSort,
      filename: 'selection_sort.py',
      functionName: 'selection_sort',
      limits: selectionSortLimits,
    },
  ],
  [
    'insertion-sort',
    {
      source: insertionSort,
      filename: 'insertion_sort.py',
      functionName: 'insertion_sort',
      limits: insertionSortLimits,
    },
  ],
]);

let runtime: PythonRuntime | undefined;
async function initialize() {
  const configured = import.meta.env.VITE_PYODIDE_INDEX_URL as string | undefined;
  const indexURL = new URL(configured || PYODIDE_CDN, self.location.href).href.replace(/\/?$/, '/');
  const loader = new URL('pyodide.mjs', indexURL).href;
  const { loadPyodide } = (await import(/* @vite-ignore */ loader)) as PyodideModule;
  const python = await loadPyodide({ indexURL });
  if (python.version !== PYODIDE_VERSION) throw new Error(`Expected Pyodide ${PYODIDE_VERSION}.`);
  python.runPython(`import json\n${recorder}`);
  runtime = python;
}

function execute(algorithm: string, input: readonly number[]) {
  if (!runtime) throw new Error('Python runtime is not initialized.');
  const program = programs.get(algorithm);
  if (!program) throw new Error('Unknown bundled Python algorithm.');
  const { limits } = program;
  if (
    !Array.isArray(input) ||
    input.length < limits.minSize ||
    input.length > limits.maxSize ||
    input.some(
      (value) => !Number.isSafeInteger(value) || value < limits.minValue || value > limits.maxValue,
    )
  ) {
    throw new Error('Invalid Python algorithm input.');
  }
  runtime.globals.set('_source', program.source);
  runtime.globals.set('_filename', program.filename);
  runtime.globals.set('_function_name', program.functionName);
  runtime.globals.set('_algorithm_id', algorithm);
  runtime.globals.set('_input_json', JSON.stringify(input));
  runtime.globals.set('_max_events', MAX_TRACE_EVENTS);
  const invocation =
    algorithm === 'merge-sort'
      ? 'record_recursive_operations(_algorithm_namespace[_function_name], json.loads(_input_json), _max_events)'
      : 'record_array_trace(_algorithm_id, _filename, json.loads(_input_json), _algorithm_namespace[_function_name], _max_events)';
  const result = runtime.runPython(`
_algorithm_namespace = {"__name__": "__algolab_algorithm__"}
exec(compile(_source, _filename, "exec"), _algorithm_namespace)
json.dumps(${invocation})
  `);
  if (typeof result !== 'string') throw new Error('Python did not return a trace.');
  const trace: unknown = JSON.parse(result);
  if (algorithm === 'merge-sort') {
    if (!Array.isArray(trace)) throw new Error('Python returned invalid recursive operations.');
    return recordRecursiveTrace(
      algorithm,
      input,
      program.filename,
      mergeSites,
      (_values, observe) => {
        for (const operation of trace as Parameters<RecursiveObserver>[]) observe(...operation);
      },
    );
  }
  if (!isExecutionTraceEnvelope(trace)) throw new Error('Python returned an invalid trace.');
  return trace;
}

function send(reply: WorkerReply) {
  self.postMessage(reply);
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const { data } = event;
  try {
    if (data.type === 'initialize') {
      await initialize();
      send({ id: data.id, type: 'ready' });
    } else if (data.type === 'execute') {
      send({ id: data.id, type: 'trace', trace: execute(data.algorithm, data.input) });
    }
  } catch (error) {
    send({
      id: data.id,
      type: 'error',
      message: (error instanceof Error ? error.message : String(error)).trim().slice(0, 1200),
    });
  }
});
