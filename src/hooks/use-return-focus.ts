import { useRef } from "react";

/**
 * For dialogs opened without a trigger element, which would otherwise drop keyboard focus when
 * they close. Call `remember` as the dialog opens and pass `restore` to `onCloseAutoFocus`.
 */
export function useReturnFocus() {
  const origin = useRef<HTMLElement | null>(null);
  return {
    remember: (element: Element | null = document.activeElement) => {
      origin.current = element instanceof HTMLElement ? element : null;
    },
    restore: (event: Event) => {
      event.preventDefault();
      if (origin.current?.isConnected) origin.current.focus();
      else document.querySelector<HTMLElement>('[role="application"]')?.focus();
    },
  };
}
