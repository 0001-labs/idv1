import { expect, test } from 'vite-plus/test'
import { isJunction, junction, junctionParts } from '../src/junction'

test('codes joined by a hyphen read back with their kinds', () => {
  expect(junction('ARbd42', 'Sy10Us', 'Sy10Fl')).toBe('ARbd42-Sy10Us-Sy10Fl')
  expect(junctionParts('EXab12-Ez20Li')).toEqual([{ code: 'EXab12', kind: 'project' }, { code: 'Ez20Li', kind: 'item' }])
  expect(junctionParts('01Sysm-MJ99ST')?.map(part => part.kind)).toEqual(['list', 'item'])
})

test('a junction needs two codes and every part a code', () => {
  expect(isJunction('ARbd42')).toBe(false)
  expect(isJunction('ARbd42-nope')).toBe(false)
  expect(() => junction('ARbd42')).toThrow()
  expect(() => junction('ARbd42', 'x')).toThrow()
})

test('Event junction members use the same classifier and strict boundaries', () => {
  expect(junctionParts('ARbd42-tcGE8q')).toEqual([{ code: 'ARbd42', kind: 'project' }, { code: 'tcGE8q', kind: 'event' }])
  expect(junctionParts('ARbd42-tcGE8q\n')).toBeNull()
})
