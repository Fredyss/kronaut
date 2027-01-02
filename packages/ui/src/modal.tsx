import { type ReactNode, useEffect, useRef } from 'react';
import { cn } from './cn.ts';

interface ModalProps {
  readonly labelledBy?: string;
  readonly label?: string;
  readonly describedBy?: string;
  readonly wide?: boolean;
  readonly fill?: boolean;
  readonly children: ReactNode;
  onCancel(): void;
}

const OPEN_SELECT = 'select:open';

// Escape that closes a select's list also reaches the dialog as a cancel, which would close the form.
function selectIsOpen(dialog: HTMLDialogElement): boolean {
  return CSS.supports(`selector(${OPEN_SELECT})`) && dialog.querySelector(OPEN_SELECT) !== null;
}

// The native modal dialog makes the page behind it inert and keeps Tab inside, so no trap is needed.
export function Modal({
  labelledBy,
  label,
  describedBy,
  wide = false,
  fill = false,
  children,
  onCancel,
}: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = useRef(false);
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element?.showModal();
    shown.current = true;
    return () => {
      shown.current = false;
      if (element?.open === true) element.close();
      if (opener?.isConnected === true) opener.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={labelledBy}
      aria-label={label}
      aria-describedby={describedBy}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (!selectIsOpen(event.currentTarget)) onCancel();
      }}
      onKeyDown={(event) => {
        // ProseMirror swallows Escape, so the browser never sends the dialog its cancel.
        if (event.key === 'Escape' && event.defaultPrevented) onCancel();
      }}
      onClose={(event) => {
        // A repeated Escape fires a cancel the browser won't let us prevent; stay open until React unmounts us.
        if (shown.current && !event.currentTarget.open) event.currentTarget.showModal();
      }}
      className={cn(
        'm-auto wrap-break-word w-[calc(100%-2rem)] rounded-xl border bg-card p-5 text-foreground shadow-lg backdrop:bg-black/60',
        wide ? 'max-h-[calc(100svh-2rem)] max-w-3xl' : 'max-w-md',
        fill &&
          'h-[calc(100svh-2rem)] max-w-7xl overflow-hidden p-0 max-sm:h-svh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none max-sm:border-0',
      )}
    >
      {children}
    </dialog>
  );
}
