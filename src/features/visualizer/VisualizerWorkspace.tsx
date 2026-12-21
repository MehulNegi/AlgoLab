import { languages } from '@/algorithms/languages';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { Dices, PanelLeft, Rows2, SlidersHorizontal } from 'lucide-react';
import {
  algorithmRegistry,
  getImplementation,
  implementationMessage,
  type AlgorithmRegistration,
  type LanguageImplementation,
} from '@/algorithms/registry';
import type { LanguageId } from '@/algorithms/languages';
import { RecursiveVisualization } from './RecursiveView';
import type { PreparedExecutionTrace } from '@/execution/trace';
import { syntheticTrace } from './fixtures';
import { generateInput, parseArrayInput, presets, type InputPreset } from './input';
import {
  createExecutionRequest,
  prepareVisualizerTrace,
  sameInput,
  type ExecutionUpdate,
} from './session';
import { playbackShortcut } from './shortcuts';
import { TraceCanvas, type CanvasMode } from './TraceCanvas';
import { AlgorithmInfo, Inspector, MetricsStrip } from './ExecutionPanels';
import { PlaybackToolbar } from './PlaybackToolbar';
import { usePreparedPlayback } from './usePlayback';
import { WorkspaceDivider } from './WorkspaceDivider';
import {
  clampPaneRatio,
  readWorkspacePreferences,
  saveWorkspacePreferences,
  splitBounds,
  type WorkspaceLayout,
} from './workspacePreferences';
import './visualizer.css';

const demoInput = [-12, 7, 24, 0, 31, 7] as const;

function prepareDemo() {
  return prepareVisualizerTrace(
    {
      ...syntheticTrace,
      initial: { ...syntheticTrace.initial, input: demoInput },
    },
    demoInput,
  );
}

function PlaybackWorkspace({ trace, ...props }: PanelProps & { trace: PreparedExecutionTrace }) {
  const playback = usePreparedPlayback(trace);
  return <WorkspacePanels {...props} trace={trace} playback={playback} />;
}

interface PanelProps {
  entry?: AlgorithmRegistration;
  implementation?: LanguageImplementation;
  mode: CanvasMode;
  setMode: (mode: CanvasMode) => void;
  layout: WorkspaceLayout;
  ratio: number;
  setRatio: (ratio: number) => void;
}

function WorkspacePanels({
  entry,

  implementation,
  mode,
  setMode,
  layout,
  ratio,
  setRatio,
  trace,
  playback,
}: PanelProps & {
  trace?: PreparedExecutionTrace;
  playback?: ReturnType<typeof usePreparedPlayback>;
}) {
  const snapshot = playback?.snapshot;
  const actions = playback?.actions;
  const frame = snapshot?.frame;

  const workbench = useRef<HTMLDivElement>(null);
  const panes = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1024);
  const [expanded, setExpanded] = useState(false);
  const effectiveRatio = clampPaneRatio(ratio, width);
  const paneWidth = effectiveRatio * splitBounds(width).available;

  useLayoutEffect(() => {
    const node = panes.current;
    if (!node) return;
    const measure = () => setWidth(node.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const panel = workbench.current;
    const syncFullscreen = () => setExpanded(document.fullscreenElement === panel);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      if (document.fullscreenElement === panel) void document.exitFullscreen?.().catch(() => {});
    };
  }, []);

  async function toggleExpanded() {
    if (expanded) {
      if (document.fullscreenElement === workbench.current) await document.exitFullscreen();
      else setExpanded(false);
      return;
    }
    try {
      if (!workbench.current?.requestFullscreen || !document.fullscreenEnabled) {
        setExpanded(true);
        return;
      }
      await workbench.current.requestFullscreen();
    } catch {
      setExpanded(true);
    }
  }

  function onShortcut(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && expanded && !document.fullscreenElement) {
      setExpanded(false);
      return;
    }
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
      className="studio-workbench"
      data-expanded={expanded}
      data-recursive={entry?.traceKind === 'recursive'}
      ref={workbench}
      tabIndex={0}
      role="region"
      aria-label="Playback workspace"
      aria-describedby="studio-shortcuts"
      aria-keyshortcuts={trace ? 'Space ArrowLeft ArrowRight Home End' : undefined}
      onKeyDown={onShortcut}
    >
      <MetricsStrip frame={frame} metrics={entry?.displayedMetrics} />
      <div
        ref={panes}
        className="studio-panes"
        data-layout={expanded ? 'visual' : layout}
        style={
          layout === 'split' && !expanded
            ? ({ '--studio-left': `${paneWidth}px` } as CSSProperties)
            : undefined
        }
      >
        <TraceCanvas
          frame={frame}
          recursive={entry?.traceKind === 'recursive'}
          visualization={frame?.recursive && <RecursiveVisualization state={frame.recursive} />}
          mode={mode}
          setMode={setMode}
          expanded={expanded}
          onExpand={() => void toggleExpanded()}
        >
          <PlaybackToolbar snapshot={snapshot} actions={actions} />
        </TraceCanvas>
        {!expanded && layout === 'split' && (
          <WorkspaceDivider width={width} ratio={effectiveRatio} setRatio={setRatio} />
        )}
        {!expanded && (
          <Inspector
            source={implementation?.source}
            trace={trace}
            frame={frame}
            recursive={entry?.traceKind === 'recursive'}
            step={snapshot?.step}
            seek={actions?.seek}
          />
        )}
      </div>
    </div>
  );
}

function VisualizerSession({ entry, implementation, ...workspace }: PanelProps) {
  const initial = entry?.defaultInput ?? demoInput;
  const [draft, setDraft] = useState(initial.join(', '));
  const [size, setSize] = useState(String(initial.length));
  const [preset, setPreset] = useState<InputPreset>('random');
  const [trace, setTrace] = useState<PreparedExecutionTrace | undefined>(() =>
    entry ? undefined : prepareDemo(),
  );
  const [execution, setExecution] = useState<ExecutionUpdate>({ status: 'idle' });
  const [request] = useState(createExecutionRequest);
  const adapter =
    implementation?.runtime.status === 'available' ? implementation.runtime.adapter : undefined;
  useLayoutEffect(
    () => () => {
      request.cancel();
      adapter?.releaseIdle?.();
    },
    [adapter, request],
  );
  const [cancelled, setCancelled] = useState(false);
  const constraints = implementation?.constraints ?? entry?.constraints;
  const unavailable = implementation && implementationMessage(implementation);
  const busy = execution.status === 'loading' || execution.status === 'running';
  function retireRun() {
    request.cancel();
    setExecution({ status: 'idle' });
    setCancelled(false);
  }
  let input: number[] | undefined;
  let inputError = '';
  if (constraints) {
    try {
      input = parseArrayInput(draft, constraints);
    } catch (error) {
      inputError = error instanceof Error ? error.message : 'Could not read the input.';
    }
  }
  const generatorSize = size.trim() ? Number(size) : NaN;
  const validSize = Boolean(
    constraints &&
    Number.isSafeInteger(generatorSize) &&
    generatorSize >= constraints.minSize &&
    generatorSize <= constraints.maxSize,
  );
  const stale = Boolean(entry && trace && (!input || !sameInput(input, trace.initialInput)));

  function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!entry) {
      setTrace(prepareDemo());
      return;
    }
    if (!implementation || unavailable || !input) return;
    setCancelled(false);
    void request.start(entry, input, implementation.language, (update) => {
      if (update.status === 'success') {
        setTrace(update.trace);
        setExecution({ status: 'idle' });
      } else {
        setExecution(update);
      }
    });
  }

  function reset() {
    setDraft(initial.join(', '));
    setSize(String(initial.length));
    setPreset('random');
    retireRun();
    setTrace(entry ? undefined : prepareDemo());
  }

  function applyPreset(next: InputPreset) {
    if (!constraints || !validSize) return;
    setDraft(generateInput(next, generatorSize, constraints).join(', '));
    setPreset(next);
    retireRun();
  }

  const panels = { entry, implementation, ...workspace };
  return (
    <>
      <form className="studio-input" onSubmit={run} aria-label="Trace input">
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
                retireRun();
              }}
            />
          </label>
          <div className="studio-run-buttons">
            <button
              type="submit"
              className="primary-button"
              disabled={Boolean(entry && (unavailable || !input || busy))}
            >
              {busy
                ? execution.status === 'loading'
                  ? 'Loading runtime…'
                  : 'Running…'
                : entry
                  ? 'Run algorithm'
                  : 'Load demo trace'}
            </button>
            <button type="button" className="secondary-button" onClick={reset}>
              Reset
            </button>
            {busy && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  retireRun();
                  setCancelled(true);
                }}
              >
                Cancel run
              </button>
            )}
          </div>
          {constraints && (
            <details className="studio-config">
              <summary className="secondary-button">
                <SlidersHorizontal size={15} aria-hidden="true" /> Input options
              </summary>
              <div className="studio-generators">
                <label className="studio-field" htmlFor="studio-size">
                  Generator size
                  <input
                    id="studio-size"
                    type="number"
                    min={constraints.minSize}
                    max={constraints.maxSize}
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
                <p className="studio-muted studio-constraints">
                  {constraints.minSize}–{constraints.maxSize} integers · values from{' '}
                  {constraints.minValue} to {constraints.maxValue}
                </p>
                {!validSize && (
                  <p className="studio-error studio-constraints" role="status">
                    Choose a size from {constraints.minSize} to {constraints.maxSize}.
                  </p>
                )}
              </div>
            </details>
          )}
        </div>
        <div id="studio-input-feedback" className="studio-feedback" aria-live="polite">
          {inputError ? <p className="studio-error">{inputError}</p> : null}
          {!entry && (
            <p>The demo uses a fixed, hand-authored trace. Select an algorithm to edit input.</p>
          )}
          {stale && (
            <p className="studio-warning">Input changed. Run again to replace the loaded trace.</p>
          )}
          {unavailable && <p>{unavailable}</p>}
          {implementation && adapter?.capabilities.environment === 'browser-worker' && (
            <p>
              {languages[implementation.language]} runtime ·{' '}
              {execution.status === 'loading'
                ? 'Loading runtime'
                : execution.status === 'running'
                  ? 'Executing'
                  : execution.status === 'error'
                    ? 'Failed'
                    : cancelled
                      ? 'Cancelled'
                      : adapter.isReady?.()
                        ? 'Ready'
                        : 'Not loaded'}
            </p>
          )}
          {execution.status === 'error' && (
            <p className="studio-error" role="alert">
              {execution.message}
            </p>
          )}
        </div>
      </form>
      {trace ? <PlaybackWorkspace trace={trace} {...panels} /> : <WorkspacePanels {...panels} />}
    </>
  );
}

export function VisualizerWorkspace({
  algorithmId,
  language = 'typescript',
}: {
  algorithmId?: string;
  language?: LanguageId;
}) {
  const [mode, setMode] = useState<CanvasMode>('bars');
  const [preferences, setPreferences] = useState(() =>
    readWorkspacePreferences(window.localStorage),
  );
  useEffect(() => saveWorkspacePreferences(window.localStorage, preferences), [preferences]);
  const entry = algorithmId ? algorithmRegistry.get(algorithmId) : undefined;
  return (
    <div className="visualizer-studio" data-embedded={Boolean(algorithmId)}>
      <header className="studio-heading">
        {algorithmId ? (
          <h2 className="studio-embedded-title">Visualization workspace</h2>
        ) : (
          <div className="studio-identity">
            <h1>Synthetic array demonstration</h1>
            <span className="studio-muted">Development fixture</span>
          </div>
        )}
        <div className="studio-workspace-actions">
          <div className="studio-modes" role="group" aria-label="Workspace layout">
            <button
              type="button"
              aria-pressed={preferences.layout === 'visual'}
              onClick={() => setPreferences({ ...preferences, layout: 'visual' })}
            >
              <Rows2 size={15} aria-hidden="true" /> Visual
            </button>
            <button
              type="button"
              aria-pressed={preferences.layout === 'split'}
              onClick={() => setPreferences({ ...preferences, layout: 'split' })}
            >
              <PanelLeft size={15} aria-hidden="true" /> Split
            </button>
          </div>
          <AlgorithmInfo entry={entry} />
        </div>
      </header>
      <VisualizerSession
        key={entry ? `${entry.id}:${language}` : 'fixture'}
        entry={entry}
        implementation={entry && getImplementation(entry, language)}
        mode={mode}
        setMode={setMode}
        layout={preferences.layout}
        ratio={preferences.ratio}
        setRatio={(ratio) => setPreferences((current) => ({ ...current, ratio }))}
      />
    </div>
  );
}
