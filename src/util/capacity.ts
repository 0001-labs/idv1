const LETTERS = 52
const DIGITS = 10
export const TOTAL_ID_CAPACITY = (LETTERS + DIGITS) ** 6
const LLNNNN = LETTERS ** 2 * DIGITS ** 4
const LLNNLL = DIGITS ** 2 * LETTERS ** 4
const LLLLNN = LETTERS ** 4 * DIGITS ** 2
const LLLLLL = LETTERS ** 6

export const ID_CAPACITY = { LLNNNN, LLNNLL, LLLLNN, LLLLLL, XXXXXX: TOTAL_ID_CAPACITY - LLNNNN - LLNNLL - LLLLNN - LLLLLL } as const
export type IdCapacityShape = keyof typeof ID_CAPACITY

export function idUsage(shape: IdCapacityShape, used: number): { used: number; capacity: number; left: number; percent: number } {
  const capacity = ID_CAPACITY[shape]
  if (!Number.isSafeInteger(used) || used < 0) throw new RangeError('Usage must be a nonnegative safe integer.')
  return { used, capacity, left: Math.max(0, capacity - used), percent: (used / capacity) * 100 }
}

export function patternCapacity(pattern: string): number {
  const slots = pattern.replace(/\s/g, '')
  if (!/^[A-Za-z0-9]{6}$/.test(slots)) return 0
  const choices = (slot: string, kind: string) => {
    if (slot === 'X') return kind === 'L' ? 52 : kind === 'N' ? 10 : 62
    if (slot === 'L' || slot === 'O' || slot === 'P') return kind === 'N' ? 0 : slot === 'L' ? 52 : 26
    if (slot === 'N') return kind === 'L' ? 0 : 10
    return kind === 'X' || (/[A-Za-z]/.test(slot) ? kind === 'L' : kind === 'N') ? 1 : 0
  }
  const count = (mask: string) => [...slots].reduce((total, slot, at) => total * choices(slot, mask[at]), 1)
  const total = count('XXXXXX')
  return slots.includes('X') ? total - ['LLNNNN', 'LLNNLL', 'LLLLNN', 'LLLLLL'].reduce((sum, mask) => sum + count(mask), 0) : total
}
