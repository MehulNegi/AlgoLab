import * as Tooltip from '@radix-ui/react-tooltip';
import type { ButtonHTMLAttributes, ReactElement } from 'react';

export function Hint({
  label,
  children,
  side = 'bottom',
}: {
  label: string;
  children: ReactElement;
  side?: 'bottom' | 'right';
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tooltip" side={side} sideOffset={8}>
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function IconButton({
  label,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <Hint label={label}>
      <button type="button" className="icon-button" aria-label={label} {...props} />
    </Hint>
  );
}
