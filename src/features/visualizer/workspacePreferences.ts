export type WorkspaceLayout = 'visual' | 'split';

const key = 'algolab.visualizer.layout';
const dividerWidth = 8;
const minimumPane = 312;
const defaults = { layout: 'split', ratio: 0.54 } as const;

interface WorkspacePreferences {
  layout: WorkspaceLayout;
  ratio: number;
}

export function splitBounds(width: number) {
  const available = Math.max(1, width - dividerWidth);
  const low = Math.min(0.5, Math.max(0.25, minimumPane / available));
  return { available, low, high: 1 - low };
}

export function clampPaneRatio(ratio: number, width: number) {
  const { low, high } = splitBounds(width);
  return Math.min(high, Math.max(low, Number.isFinite(ratio) ? ratio : defaults.ratio));
}

export function readWorkspacePreferences(storage: Pick<Storage, 'getItem'>): WorkspacePreferences {
  try {
    const value = JSON.parse(storage.getItem(key) ?? 'null');
    return {
      layout: value?.layout === 'visual' ? 'visual' : defaults.layout,
      ratio:
        typeof value?.ratio === 'number' ? clampPaneRatio(value.ratio, Infinity) : defaults.ratio,
    };
  } catch {
    return { ...defaults };
  }
}

export function saveWorkspacePreferences(
  storage: Pick<Storage, 'setItem'>,
  value: WorkspacePreferences,
) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // The workspace remains usable when storage is unavailable.
  }
}
