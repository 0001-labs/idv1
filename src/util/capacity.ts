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
