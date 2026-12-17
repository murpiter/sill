import type { MouseEvent } from "react";

/**
 * Runs `act` on a single click only. A panel that changes under the pointer would otherwise take the second
 * click of a double click as a choice the person never saw. Keyboard presses report no clicks and always count.
 */
export const singleClick =
  (act: () => void) =>
  (e: MouseEvent): void => {
    if (e.detail <= 1) act();
  };
