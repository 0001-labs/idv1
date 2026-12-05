const LETTERS = 52
const DIGITS = 10
export const TOTAL_ID_CAPACITY = (LETTERS + DIGITS) ** 6
const accounts = LETTERS ** 2 * DIGITS ** 4
const lists = DIGITS ** 2 * LETTERS ** 4
const projects = LETTERS ** 4 * DIGITS ** 2
const items = LETTERS ** 2 * DIGITS ** 2 * ((LETTERS + DIGITS) ** 2 - DIGITS ** 2)

export const ID_CAPACITY = { accounts, lists, projects, items, events: TOTAL_ID_CAPACITY - accounts - lists - projects - items } as const
export type IdCapacityKind = keyof typeof ID_CAPACITY

export function idUsage(kind: IdCapacityKind, used: number): { used: number; capacity: number; left: number; percent: number } {
  const capacity = ID_CAPACITY[kind]
  if (!Number.isSafeInteger(used) || used < 0) throw new RangeError('Usage must be a nonnegative safe integer.')
  return { used, capacity, left: Math.max(0, capacity - used), percent: (used / capacity) * 100 }
}
