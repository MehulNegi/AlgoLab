import type { KeyboardEvent, PointerEvent } from 'react';
import { clampPaneRatio, splitBounds } from './workspacePreferences';

export function WorkspaceDivider({
  width,
  ratio,
  setRatio,
}: {
  width: number;
  ratio: number;
  setRatio: (ratio: number) => void;
}) {
  const { available, low, high } = splitBounds(width);

  function resize(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect();
    if (bounds) setRatio(clampPaneRatio((event.clientX - bounds.left - 4) / available, width));
  }

  function resizeWithKey(event: KeyboardEvent<HTMLDivElement>) {
    const target = {
      ArrowLeft: ratio - 0.025,
      ArrowRight: ratio + 0.025,
      Home: low,
      End: high,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setRatio(clampPaneRatio(target, width));
  }

  return (
    <div
      className="studio-divider"
      role="separator"
      aria-label="Visualization width"
      aria-orientation="vertical"
      aria-controls="studio-visual-pane studio-inspector"
      aria-valuemin={Math.round(low * 100)}
      aria-valuemax={Math.round(high * 100)}
      aria-valuenow={Math.round(ratio * 100)}
      tabIndex={0}
      onKeyDown={resizeWithKey}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.focus();
        resize(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) resize(event);
      }}
    />
  );
}
