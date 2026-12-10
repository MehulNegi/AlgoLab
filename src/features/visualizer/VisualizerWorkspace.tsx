import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Dices, Maximize2, Minimize2 } from 'lucide-react';
import { algorithmRegistry, type AlgorithmRegistration } from '@/algorithms/registry';
import type { PreparedArrayTrace } from '@/execution/trace';
import { syntheticTrace } from './fixtures';
import { generateInput, parseArrayInput, presets, type InputPreset } from './input';
import { prepareVisualizerTrace, runRegisteredAlgorithm, sameInput } from './session';
import { playbackShortcut } from './shortcuts';
import { TraceCanvas, type CanvasMode } from './TraceCanvas';
import { AlgorithmInfo, Inspector, SourcePanel } from './ExecutionPanels';
import { PlaybackToolbar } from './PlaybackToolbar';
import { usePreparedPlayback } from './usePlayback';
import './visualizer.css';

const demoId = '';
const demoInput = [-12, 7, 24, 0, 31, 7] as const;
const categories = [...new Set(algorithmRegistry.entries.map(({ category }) => category))];

function prepareDemo() {
  return prepareVisualizerTrace(
    {
      ...syntheticTrace,
      initial: { ...syntheticTrace.initial, input: demoInput },
    },
    demoInput,
  );
}

function PlaybackWorkspace({ trace, ...props }: PanelProps & { trace: PreparedArrayTrace }) {
  const playback = usePreparedPlayback(trace);
  return <WorkspacePanels {...props} trace={trace} playback={playback} />;
}

interface PanelProps {
  entry?: AlgorithmRegistration;
  mode: CanvasMode;
  setMode: (mode: CanvasMode) => void;
  focused: boolean;
}

function WorkspacePanels({
  entry,
  mode,
  setMode,
  focused,
  trace,
  playback,
}: PanelProps & {
  trace?: PreparedArrayTrace;
  playback?: ReturnType<typeof usePreparedPlayback>;
}) {
  const snapshot = playback?.snapshot;
  const actions = playback?.actions;
  const frame = snapshot?.frame;

  function onShortcut(event: KeyboardEvent<HTMLDivElement>) {
    if (!snapshot || !actions) return;
    const command = playbackShortcut(event.nativeEvent);
    if (!command) return;
    event.preventDefault();
    if (command === 'toggle') {
      if (snapshot.status === 'playing') actions.pause();
      else actions.play();
    } else if (command === 'end') {
      actions.jumpToEnd();
    } else {
      actions[command]();
    }
  }

  return (
    <div
      className={`studio-grid ${focused ? 'studio-focused' : ''}`}
      tabIndex={0}
      role="region"
      aria-label="Playback workspace"
      aria-describedby="studio-shortcuts"
      aria-keyshortcuts={trace ? 'Space ArrowLeft ArrowRight Home End' : undefined}
      onKeyDown={onShortcut}
    >
      <div className="studio-primary">
        <TraceCanvas frame={frame} mode={mode} setMode={setMode} />
        <PlaybackToolbar snapshot={snapshot} actions={actions} />
        <AlgorithmInfo entry={entry} />
      </div>
      {!focused && (
        <aside className="studio-side" aria-label="Supporting panels">
          <SourcePanel source={entry?.source} frame={frame} />
          <Inspector trace={trace} frame={frame} step={snapshot?.step} seek={actions?.seek} />
        </aside>
      )}
    </div>
  );
}

function VisualizerSession({ entry, focused, mode, setMode }: PanelProps) {
  const initial = entry?.defaultInput ?? demoInput;
  const [draft, setDraft] = useState(initial.join(', '));
  const [size, setSize] = useState(String(initial.length));
  const [preset, setPreset] = useState<InputPreset>('random');
  const [trace, setTrace] = useState<PreparedArrayTrace | undefined>(() =>
    entry ? undefined : prepareDemo(),
  );
  const [executionError, setExecutionError] = useState('');
  let input: number[] | undefined;
  let inputError = '';
  if (entry) {
    try {
      input = parseArrayInput(draft, entry.constraints);
    } catch (error) {
      inputError = error instanceof Error ? error.message : 'Could not read the input.';
    }
  }
  const generatorSize = size.trim() ? Number(size) : NaN;
  const validSize = Boolean(
    entry &&
    Number.isSafeInteger(generatorSize) &&
    generatorSize >= entry.constraints.minSize &&
    generatorSize <= entry.constraints.maxSize,
  );
  const stale = Boolean(entry && trace && (!input || !sameInput(input, trace.initialInput)));

  function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setExecutionError('');
    try {
      if (!entry) setTrace(prepareDemo());
      else if (entry.availability === 'implemented' && input)
        setTrace(runRegisteredAlgorithm(entry, input));
    } catch (error) {
      setExecutionError(error instanceof Error ? error.message : 'Execution failed.');
    }
  }

  function reset() {
    setDraft(initial.join(', '));
    setSize(String(initial.length));
    setPreset('random');
    setExecutionError('');
    setTrace(entry ? undefined : prepareDemo());
  }

  function applyPreset(next: InputPreset) {
    if (!entry || !validSize) return;
    setDraft(generateInput(next, generatorSize, entry.constraints).join(', '));
    setPreset(next);
    setExecutionError('');
  }

  const panels = { entry, mode, setMode, focused };
  return (
    <>
      <div hidden={focused}>
        <form className="panel studio-input" onSubmit={run} aria-label="Trace input">
          <div className="studio-input-main">
            <label className="studio-field" htmlFor="studio-input">
              Input array
              <input
                id="studio-input"
                value={draft}
                readOnly={!entry}
                spellCheck={false}
                placeholder="e.g. 12, -4, 0, 12"
                aria-invalid={Boolean(inputError)}
                aria-describedby="studio-input-feedback"
                onChange={(event) => {
                  setDraft(event.currentTarget.value);
                  setExecutionError('');
                }}
              />
            </label>
            <div className="studio-run-buttons">
              <button
                type="submit"
                className="primary-button"
                disabled={Boolean(entry && (entry.availability === 'unimplemented' || !input))}
              >
                {entry ? 'Run algorithm' : 'Load demo trace'}
              </button>
              <button type="button" className="secondary-button" onClick={reset}>
                Reset
              </button>
            </div>
          </div>
          {entry && (
            <div className="studio-generators">
              <label className="studio-field" htmlFor="studio-size">
                Generator size
                <input
                  id="studio-size"
                  type="number"
                  min={entry.constraints.minSize}
                  max={entry.constraints.maxSize}
                  value={size}
                  aria-invalid={!validSize}
                  onChange={(event) => setSize(event.currentTarget.value)}
                />
              </label>
              <label className="studio-field" htmlFor="studio-preset">
                Input preset
                <select
                  id="studio-preset"
                  value={preset}
                  onChange={(event) => setPreset(event.currentTarget.value as InputPreset)}
                >
                  {presets.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="secondary-button"
                disabled={!validSize}
                onClick={() => applyPreset(preset)}
              >
                Apply preset
              </button>
              <button
                type="button"
                className="secondary-button"
                disabled={!validSize}
                onClick={() => applyPreset('random')}
              >
                <Dices size={16} aria-hidden="true" /> Randomize
              </button>
            </div>
          )}
          <div id="studio-input-feedback" className="studio-feedback" aria-live="polite">
            {inputError ? <p className="studio-error">{inputError}</p> : null}
            {!entry && (
              <p>The demo uses a fixed, hand-authored trace. Select an algorithm to edit input.</p>
            )}
            {entry && !inputError && (
              <p>
                {entry.constraints.minSize}–{entry.constraints.maxSize} integers · values from{' '}
                {entry.constraints.minValue} to {entry.constraints.maxValue}
              </p>
            )}
            {entry && !validSize && (
              <p className="studio-error">
                Choose a generator size from {entry.constraints.minSize} to{' '}
                {entry.constraints.maxSize}.
              </p>
            )}
            {stale && (
              <p className="studio-warning">
                Input changed. Run again to replace the loaded trace.
              </p>
            )}
            {entry?.availability === 'unimplemented' && (
              <p>Execution becomes available when you register your implementation.</p>
            )}
            {executionError && (
              <p className="studio-error" role="alert">
                {executionError}
              </p>
            )}
          </div>
        </form>
      </div>
      {trace ? <PlaybackWorkspace trace={trace} {...panels} /> : <WorkspacePanels {...panels} />}
    </>
  );
}

export function VisualizerWorkspace() {
  const [selection, setSelection] = useState('bubble-sort');
  const [mode, setMode] = useState<CanvasMode>('bars');
  const [focused, setFocused] = useState(false);
  const entry = algorithmRegistry.get(selection);
  return (
    <div className="visualizer-studio">
      <header className="studio-heading">
        <div>
          <h1>Algorithm Visualizer</h1>
          <span className="studio-heading-status" hidden={!focused}>
            {entry?.name ?? 'Synthetic array demonstration'}
            {focused && entry?.availability === 'unimplemented' ? ' · Not implemented' : ''}
          </span>
        </div>
        <button
          type="button"
          className="secondary-button"
          aria-pressed={focused}
          onClick={() => setFocused(!focused)}
        >
          {focused ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          {focused ? 'Exit focus mode' : 'Focus mode'}
        </button>
      </header>
      <div className="studio-selection" hidden={focused}>
        <label className="studio-field" htmlFor="studio-algorithm">
          Algorithm or fixture
          <select
            id="studio-algorithm"
            value={selection}
            onChange={(event) => setSelection(event.currentTarget.value)}
          >
            <optgroup label="Development fixtures">
              <option value={demoId}>Synthetic array demonstration</option>
            </optgroup>
            {categories.map((category) => (
              <optgroup key={category} label={category}>
                {algorithmRegistry.entries
                  .filter((item) => item.category === category)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                      {item.availability === 'unimplemented' ? ' (not implemented)' : ''}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <span className="studio-availability" data-availability={entry?.availability}>
          {!entry
            ? 'Synthetic fixture'
            : entry.availability === 'implemented'
              ? 'Implemented'
              : 'Not implemented'}
        </span>
      </div>
      <VisualizerSession
        key={selection}
        entry={entry}
        mode={mode}
        setMode={setMode}
        focused={focused}
      />
    </div>
  );
}
