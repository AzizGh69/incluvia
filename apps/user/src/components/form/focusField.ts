/**
 * Moves the focus to a form field by id. For a group (the stars), the focus goes to the chosen option,
 * or to the first one.
 */
export function focusField(id: string) {
  const element = document.getElementById(id);
  if (!element) return;
  const target = element.matches('input, textarea, select, button')
    ? element
    : element.querySelector<HTMLElement>('input:checked, input, textarea, select, button');
  (target ?? element).focus();
}
