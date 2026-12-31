// The ref of something that can go away while it holds the focus, for example a button whose file is deleted meanwhile.
// It hands the focus to the panel or the page around it, so the next Tab doesn't start at the top.
export function handFocusOn(element: HTMLElement | null) {
  return () => {
    if (element?.contains(document.activeElement) !== true) return;
    element.closest<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
  };
}
