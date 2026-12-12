import { useEffect, type RefObject } from 'react';

/** After a refusal, the keyboard and the screen reader go to the first field to correct. */
export function useFocusFirstError(form: RefObject<HTMLFormElement | null>, errors: object) {
  useEffect(() => {
    if (Object.keys(errors).length === 0) return;
    const fields = form.current?.querySelectorAll<HTMLElement>('[data-invalid] :is(input, textarea, button)') ?? [];
    for (const field of fields) {
      field.focus();
      // A hidden field cannot take the focus: try the next one.
      if (document.activeElement === field) return;
    }
  }, [form, errors]);
}
