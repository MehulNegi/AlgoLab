import type { RuntimeAdapter } from './runtime';
import { isExecutionTraceEnvelope, type WorkerReply, type WorkerRequest } from './worker-protocol';

const requestTimeoutMs = 60_000;

/** One active lease per worker. Successful runs may reuse it while idle. */
export function createWorkerAdapter(
  language: 'python' | 'java',
  name: 'Python' | 'Java',
  algorithm: string,
  spawn: () => Worker,
): RuntimeAdapter {
  type Connection = {
    worker: Worker;
    leased: boolean;
    stopped?: boolean;
    cancelPending?: () => void;
  };
  let current: Connection | undefined;
  let sequence = 0;
  function stop(connection: Connection) {
    if (connection.stopped) return;
    connection.stopped = true;
    connection.cancelPending?.();
    connection.worker.terminate();
    if (current === connection) current = undefined;
  }

  function exchange(
    connection: Connection,
    request: WorkerRequest,
    signal: AbortSignal,
  ): Promise<WorkerReply> {
    return new Promise((resolve, reject) => {
      const { worker } = connection;
      const timeout = setTimeout(
        () => fail(new Error(`${name} runtime request timed out.`)),
        requestTimeoutMs,
      );
      function clean() {
        connection.cancelPending = undefined;
        clearTimeout(timeout);
        worker.removeEventListener('message', receive);
        worker.removeEventListener('error', crash);
        worker.removeEventListener('messageerror', crash);
        signal.removeEventListener('abort', abort);
      }
      function fail(error: unknown) {
        clean();
        stop(connection);
        reject(error);
      }
      function abort() {
        fail(signal.reason);
      }
      function crash() {
        fail(new Error(`${name} Worker could not load or stopped unexpectedly.`));
      }
      function receive(event: MessageEvent<WorkerReply>) {
        const reply = event.data;
        if (!reply || reply.id !== request.id) return;
        if (reply.type === 'error' && typeof reply.message === 'string') {
          fail(new Error(reply.message));
          return;
        }
        if (
          request.type === 'initialize'
            ? reply.type !== 'ready'
            : reply.type !== 'trace' || !isExecutionTraceEnvelope(reply.trace)
        ) {
          fail(new Error(`${name} Worker returned an invalid response.`));
          return;
        }
        clean();
        resolve(reply);
      }

      connection.cancelPending = () =>
        fail(new DOMException(`${name} session was disposed.`, 'AbortError'));
      worker.addEventListener('message', receive);
      worker.addEventListener('error', crash);
      worker.addEventListener('messageerror', crash);
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) {
        abort();
        return;
      }
      try {
        worker.postMessage(request);
      } catch (error) {
        fail(error);
      }
    });
  }

  return {
    language,
    capabilities: {
      environment: 'browser-worker',
      cancellation: 'interruptible',
      code: 'bundled-only',
    },
    isReady: () => current !== undefined && !current.leased,
    releaseIdle: () => {
      if (current && !current.leased) stop(current);
    },
    async initialize(signal) {
      signal.throwIfAborted();
      if (current?.leased) throw new Error(`${name} runtime is already in use.`);
      const warm = current;
      const connection = warm ?? { worker: spawn(), leased: true };
      connection.leased = true;
      current ??= connection;
      if (!warm) {
        try {
          await exchange(connection, { id: ++sequence, type: 'initialize' }, signal);
        } catch (error) {
          throw new Error(
            `Could not initialize ${name}. ${error instanceof Error ? error.message : String(error)}`,
            { cause: error },
          );
        }
      }
      let started = false;
      let reusable = false;
      let disposed = false;
      return {
        async execute(input, executionSignal) {
          if (disposed || started)
            throw new Error(`${name} runtime session has already been used.`);
          started = true;
          const reply = await exchange(
            connection,
            { id: ++sequence, type: 'execute', algorithm, input },
            executionSignal,
          );
          if (reply.type !== 'trace') throw new Error(`${name} Worker did not return a trace.`);
          reusable = true;
          return reply.trace;
        },
        dispose() {
          if (disposed) return;
          disposed = true;
          if (!reusable || signal.aborted || current !== connection) {
            stop(connection);
            return;
          }
          connection.leased = false;
        },
      };
    },
  };
}
