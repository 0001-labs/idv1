import { expect, test } from 'vite-plus/test'
import { isJunction, junction, junctionParts } from '../src/junction'

test('codes joined by a hyphen read back with their kinds', () => {
  expect(junction('1Syste', 'Sy10Us', 'Sy10Fl')).toBe('1Syste-Sy10Us-Sy10Fl')
  expect(junctionParts('1Ezoxx-Ez20Li')).toEqual([{ code: '1Ezoxx', kind: 'project' }, { code: 'Ez20Li', kind: 'item' }])
  expect(junctionParts('01Sysm-MJ99ST')?.map(part => part.kind)).toEqual(['list', 'item'])
})

test('a junction needs two codes and every part a code', () => {
  expect(isJunction('1Syste')).toBe(false)
  expect(isJunction('1Syste-nope')).toBe(false)
  expect(() => junction('1Syste')).toThrow()
  expect(() => junction('1Syste', 'x')).toThrow()
})
