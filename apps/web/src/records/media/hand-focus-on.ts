// The ref of a button that can go away after a click, for example when the file is deleted meanwhile. It hands the
// focus to the panel or the page around it, so the next Tab doesn't start at the top.
export function handFocusOn(button: HTMLButtonElement) {
  return () => {
    if (document.activeElement !== button) return;
    button.closest<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
  };
}
