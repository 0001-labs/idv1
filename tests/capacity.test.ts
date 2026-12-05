import { expect, test } from 'vite-plus/test'
import { ID_SPACE, TOTAL_ID_SPACE, idUsage } from '../src/capacity'

test('the five structural spaces exactly partition all six-character base62 IDs', () => {
  expect(ID_SPACE).toEqual({ accounts: 27_040_000, lists: 731_161_600, projects: 731_161_600, items: 1_012_377_600, events: 54_298_494_784 })
  expect(TOTAL_ID_SPACE).toBe(56_800_235_584)
  expect(Object.values(ID_SPACE).reduce((sum, space) => sum + space, 0)).toBe(TOTAL_ID_SPACE)
})

test('usage reports structural space, without claiming allocation or filtered capacity', () => {
  expect(idUsage('accounts', 1352)).toEqual({ used: 1352, space: 27_040_000, left: 27_038_648, percent: 0.005 })
  expect(idUsage('lists', 0).space).toBe(731_161_600)
  expect(idUsage('accounts', 30_000_000).left).toBe(0)
  for (const count of [-1, 0.5, NaN, Infinity]) expect(() => idUsage('accounts', count)).toThrow(RangeError)
})
