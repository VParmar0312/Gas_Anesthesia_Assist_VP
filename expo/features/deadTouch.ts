/** T-C3.7a: a finger that came down on a view React has already let go. Heard on iOS alone (features/deadTouch.ios.ts). */
export function onDeadTouch(_heard: (x: number, y: number) => void): () => void {
  return () => {};
}
