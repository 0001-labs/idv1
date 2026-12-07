import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { commands } from './commands.mjs'
const { checkedCode, readDirectory, resolveCode } = await import('./src/directory.ts')

const ID = 'LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\nAR Architecture\nSH Shop\nenNNNN Engineer\ncoLLLL Component\nAR en4712 engineer\nAR coAbCd button\nAR coObCd lamp\nAR Lamp01-coQrSt Press it\nAR Lamp01-coObCd Lamp itself\nAR Al4821 en4712 Alma\n'
const root = await mkdtemp(join(tmpdir(), 'idv1-resolve-'))
await writeFile(join(root, '.id'), ID)
const resolve = (...args) => commands.resolve.run({ cwd: root, args })
test.after(() => rm(root, { recursive: true, force: true }))

test('a written form that passes resolves its six characters and says so', () => {
  const written = checkedCode('AR', 'coAbCd')
  const { code, out } = resolve(`AR ${written}`)
  assert.equal(code, 0)
  assert.equal(out, `coAbCd\n  shape      LLLLLL\n  taxonomy   co · Component\n  namespace  AR · Architecture\n  claimed    key button\n  check      ${written} passes`)
  assert.deepEqual(resolve('AR', written), { code, out })
})

test('a wrong check character fails with exit 1 and offers the near match', () => {
  const written = 'coAbCe' + checkedCode('AR', 'coAbCd').at(-1)
  assert.deepEqual(resolve(`AR ${written}`), { code: 1, out: `${written}  check failed: a character is wrong, or the ID belongs to another namespace\n  did you mean coAbCd · key button` })
})

test('a check character keeps only the near matches it fits, claimed or not', () => {
  const [record] = resolveCode(readDirectory(ID), 'AR coAb0d' + checkedCode('AR', 'coAbod').at(-1))
  assert.equal(record.check, 'failed')
  assert.deepEqual(record.near.map(entry => entry.code), ['coAbod'])
})

test('a seven-character form without a namespace cannot be checked', () => {
  assert.deepEqual(resolve('coAbCd9'), { code: 0, out: 'coAbCd9  not an ID\n  check      needs the namespace, as in NS coAbCd9' })
})

test('a claimed code says what claims it: a key, a chain or an alias and its record', () => {
  assert.ok(resolve('AR coAbCd').out.endsWith('\n  claimed    key button'))
  assert.ok(resolve('AR coQrSt').out.endsWith('\n  claimed    chain Lamp01-coQrSt · Press it'))
  assert.ok(resolve('AR Al4821').out.endsWith('\n  alias of   en4712 · Alma\n  record     key engineer'))
  assert.deepEqual(resolveCode(readDirectory(ID), 'AR coAbCd')[0].claim, { namespace: 'AR', code: 'coAbCd', key: 'button' })
  assert.ok(resolve('AR coObCd').out.endsWith('\n  claimed    key lamp\n  named      chain Lamp01-coObCd · Lamp itself'))
})

test('look-alikes, case slips and swaps of neighbours find the claimed code', () => {
  assert.ok(resolve('AR co0bCd').out.includes('\n  did you mean coObCd · key lamp\n'))
  assert.ok(resolve('AR coabcd').out.endsWith('\n  did you mean coAbCd · key button'))
  assert.ok(resolve('AR coAbdC').out.endsWith('\n  did you mean coAbCd · key button'))
  assert.ok(resolve('AR en47l2').out.endsWith('\n  did you mean en4712 · key engineer'))
  assert.deepEqual(resolveCode(readDirectory(ID), 'AR coabcd')[0].near, [{ code: 'coAbCd', how: 'case', claim: { namespace: 'AR', code: 'coAbCd', key: 'button' } }])
  assert.equal(resolve('AR co0bCd').code, 0)
})

test('an unknown code with nothing near and a junction print what they printed before', () => {
  assert.deepEqual(resolve('AR zz9999'), { code: 0, out: 'zz9999\n  shape      LLNNNN\n  namespace  AR · Architecture' })
  assert.deepEqual(resolve('AR Lamp01-coQrSt'), { code: 0, out: 'Lamp01\n  shape      LLLLNN\n  namespace  AR · Architecture\n\ncoQrSt\n  shape      LLLLLL\n  taxonomy   co · Component\n  namespace  AR · Architecture' })
  assert.deepEqual(resolve('SH coabcd'), { code: 0, out: 'coabcd\n  shape      LLLLLL\n  taxonomy   co · Component\n  namespace  SH · Shop' })
})
