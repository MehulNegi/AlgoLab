type Shortcut = 'toggle' | 'previous' | 'next' | 'restart' | 'end';

export function playbackShortcut(
  event: Pick<
    KeyboardEvent,
    | 'key'
    | 'target'
    | 'defaultPrevented'
    | 'altKey'
    | 'ctrlKey'
    | 'metaKey'
    | 'shiftKey'
    | 'isComposing'
    | 'repeat'
  >,
): Shortcut | undefined {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.isComposing ||
    event.repeat
  )
    return;
  const target = event.target as Element | null;
  if (
    target?.closest?.(
      'input, textarea, select, button, a, summary, [contenteditable], [role="textbox"], [role="slider"], [role="separator"], [role="tabpanel"], ol[tabindex], .recursive-tree',
    )
  )
    return;
  switch (event.key) {
    case ' ':
      return 'toggle';
    case 'ArrowLeft':
      return 'previous';
    case 'ArrowRight':
      return 'next';
    case 'Home':
      return 'restart';
    case 'End':
      return 'end';
  }
}
