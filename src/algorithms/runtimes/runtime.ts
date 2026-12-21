import type { ExecutionTrace } from '@/execution/recursive-trace';
import type { LanguageId } from '../languages';

export interface RuntimeSession {
  /** Receives a validated, owned snapshot of the submitted input. */
  execute(input: readonly number[], signal: AbortSignal): Promise<ExecutionTrace>;
  /** Release this run's resources, including when execution has been aborted. */
  dispose(): void | Promise<void>;
}

export interface RuntimeAdapter {
  readonly language: LanguageId;
  readonly capabilities: {
    readonly environment: 'browser-main' | 'browser-worker' | 'local' | 'remote';
    readonly cancellation: 'before-start' | 'interruptible';
    readonly code: 'bundled-only';
  };
  /** Whether an initialized runtime is ready to be reused. */
  isReady?(): boolean;
  /** Release cached resources when the workspace closes. */
  releaseIdle?(): void;
  /** If initialization rejects, the adapter must release any partially acquired resources. */
  initialize(signal: AbortSignal): Promise<RuntimeSession>;
}
