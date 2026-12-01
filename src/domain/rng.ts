/**
 * Deterministic randomness keyed by a string. The sample is made from keys
 * like `simon|2026-12-01|in`, so any day for any person can be worked out on
 * its own, in any order, and comes out the same every time.
 */

/** 32-bit FNV-1a, then avalanched (murmur3's finaliser) so close keys spread. */
export function hash(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  h ^= h >>> 16
  return h >>> 0
}

/** A number in [0, 1) for this key. */
export const rand = (key: string): number => hash(key) / 4_294_967_296

/** A whole number from `min` to `max`, both included. */
export const between = (key: string, min: number, max: number): number =>
  min + Math.floor(rand(key) * (max - min + 1))

export const pick = <T,>(key: string, list: readonly T[]): T => list[Math.floor(rand(key) * list.length)]

/** True with probability `p`. */
export const chance = (key: string, p: number): boolean => rand(key) < p
