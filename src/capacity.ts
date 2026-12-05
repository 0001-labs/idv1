const LETTERS = 52
const DIGITS = 10
export const TOTAL_ID_SPACE = (LETTERS + DIGITS) ** 6
const accounts = LETTERS ** 2 * DIGITS ** 4
const lists = DIGITS ** 2 * LETTERS ** 4
const projects = LETTERS ** 4 * DIGITS ** 2
const items = LETTERS ** 2 * DIGITS ** 2 * ((LETTERS + DIGITS) ** 2 - DIGITS ** 2)

export const ID_SPACE = { accounts, lists, projects, items, events: TOTAL_ID_SPACE - accounts - lists - projects - items } as const
export type IdSpaceKind = keyof typeof ID_SPACE

export function idUsage(kind: IdSpaceKind, used: number): { used: number; space: number; left: number; percent: number } {
  const space = ID_SPACE[kind]
  if (!Number.isSafeInteger(used) || used < 0) throw new RangeError('Usage must be a nonnegative safe integer.')
  return { used, space, left: Math.max(0, space - used), percent: (used / space) * 100 }
}
