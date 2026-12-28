type Click = Pick<MouseEvent, "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">;

/** False for a click that opens the link in another tab or window, or saves it. This page stays as it is then. */
export const opensHere = ({ button, metaKey, ctrlKey, shiftKey, altKey }: Click) =>
  !button && !metaKey && !ctrlKey && !shiftKey && !altKey;
