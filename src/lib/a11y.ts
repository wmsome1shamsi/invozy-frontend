import type { KeyboardEvent } from "react";

/**
 * Arrow-key behaviour for a custom `role="radiogroup"`, matching native radio buttons:
 * Left/Up and Right/Down move to the previous/next enabled option and select it,
 * Home/End jump to the first/last. Put it on the group's `onKeyDown`, and give the
 * checked option `tabIndex={0}` and the rest `tabIndex={-1}` so Tab enters the group once.
 */
export function handleRadioGroupKeys(event: KeyboardEvent<HTMLElement>) {
  const keys = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown", "Home", "End"];
  if (!keys.includes(event.key)) return;

  const options = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled)'));
  if (!options.length) return;

  const current = options.indexOf(document.activeElement as HTMLElement);
  let next = current;
  if (event.key === "Home") next = 0;
  else if (event.key === "End") next = options.length - 1;
  else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = current <= 0 ? options.length - 1 : current - 1;
  else next = current === -1 || current === options.length - 1 ? 0 : current + 1;

  event.preventDefault();
  options[next].focus();
  options[next].click();
}

/** Roving tab stop: only the checked option (or the first one, when none is) is reachable with Tab. */
export function radioTabIndex(checked: boolean, index: number, anyChecked: boolean) {
  return checked || (!anyChecked && index === 0) ? 0 : -1;
}
