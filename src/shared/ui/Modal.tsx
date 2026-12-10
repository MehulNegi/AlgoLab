import * as Dialog from '@radix-ui/react-dialog';
import type { ComponentProps } from 'react';

export function ModalContent({
  className = '',
  children,
  ...props
}: ComponentProps<typeof Dialog.Content>) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="modal-overlay" />
      <Dialog.Content className={`modal ${className}`} {...props}>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
