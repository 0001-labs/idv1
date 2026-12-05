import { expect, test } from 'vite-plus/test'
import { encodeScan, scanPath, scanColumns } from '../src/util/scan'

function covered(d: string): Set<number> {
  const cells = new Set<number>()
  for (const [, x, y, w] of d.matchAll(/M(-?[\d.]+) (-?[\d.]+)h(-?[\d.]+)v1h-?[\d.]+z/g))
    for (let column = Number(x); column < Number(x) + Number(w); column++) cells.add(Number(y) * scanColumns + column)
  return cells
}

test('a code is one path covering exactly its inked cells, each row\'s neighbours one run', () => {
  const bits = encodeScan('12abcd')!
  const d = scanPath(bits)
  const inked = bits.flatMap((bit, index) => bit ? [] : [index])
  expect([...covered(d)].sort((a, b) => a - b)).toEqual(inked)
  const runs = d.split('M').length - 1
  expect(runs).toBeLessThan(inked.length)
})

test('the ink can be the set bits, and the path scaled and placed', () => {
  const bits = encodeScan('Jo4712')!
  const d = scanPath(bits, { ink: bit => bit, cell: 0.25, x: 2, y: 3 })
  expect(d.startsWith('M')).toBe(true)
  const area = [...d.matchAll(/h(-?[\d.]+)v(-?[\d.]+)/g)].reduce((sum, [, w, h]) => sum + Number(w) * Number(h), 0)
  expect(area).toBeCloseTo(bits.filter(Boolean).length * 0.0625)
})
