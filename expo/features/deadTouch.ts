/** On the iPhone alone (deadTouch.ios.ts). */
export const tagsIn = (_view: object | null): ReadonlySet<number> => new Set();
export const onDeadTouch = (_heard: (x: number, y: number) => boolean, _tags: ReadonlySet<number>, _ms: number): void => {};
