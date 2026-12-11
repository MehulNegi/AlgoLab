import type { ArrayTrace } from '@/execution/trace';
import type { RuntimeAdapter } from './runtime';

export function createTypeScriptAdapter(execute: (input: number[]) => ArrayTrace): RuntimeAdapter {
  return {
    language: 'typescript',
    capabilities: {
      environment: 'browser-main',
      cancellation: 'before-start',
      code: 'bundled-only',
    },
    async initialize(signal) {
      signal.throwIfAborted();
      return {
        async execute(input, signal) {
          signal.throwIfAborted();
          return execute([...input]);
        },
        dispose() {
          // The bundled implementation owns no runtime resources.
        },
      };
    },
  };
}
