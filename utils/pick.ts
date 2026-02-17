/** Pick a random element from an array. */
export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Resolve a dialogue sequence: for each beat, pick one variant from its pool.
 * Input:  { at: number, text: string[] }[]
 * Output: { at: number, text: string }[]
 */
export function rollDialogue(
  beats: { at: number; text: string[] }[]
): { at: number; text: string }[] {
  return beats.map(beat => ({ at: beat.at, text: pick(beat.text) }));
}
