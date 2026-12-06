import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { allocate } from './commands.mjs'
const { foldCode } = await import('./src/identifier.ts')
const { readDirectory } = await import('./src/idv1.ts')

test('look-alikes and case fold to one key', () => {
  assert.equal(foldCode('coIlO0'), 'colloo')
  assert.equal(foldCode('coIlO0'), foldCode('col1Oo'))
  assert.equal(foldCode('Ab12Cd'), foldCode('aBl2cD'))
  assert.notEqual(foldCode('Ab12Cd'), foldCode('Ab13Cd'))
})

test('allocate never claims a code that folds onto an existing claim', async () => {
  const root = await mkdtemp(join(tmpdir(), 'idv1-fold-'))
  try {
    const free = ['07', '18', '29', '35', '46', '57', '68', '79', '84', '93']
    const held = Array.from({ length: 100 }, (_, index) => String(index).padStart(2, '0')).filter(digits => !free.includes(digits))
    const claims = held.map((digits, index) => `AR ${index % 2 ? 'agOo' : 'agoO'}${digits} held${index}`)
    await writeFile(join(root, '.id'), `LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\nAR Architecture\n${claims.join('\n')}\n`)
    for (let index = 0; index < free.length; index++) await allocate(join(root, '.id'), 'AR', `key${index}`, 'ag00NN')
    const directory = readDirectory(await readFile(join(root, '.id'), 'utf8'))
    const added = directory.allocations.filter(entry => entry.key.startsWith('key')).map(entry => entry.code.slice(4))
    assert.deepEqual(added.sort(), free)
    assert.equal(new Set(directory.allocations.map(entry => foldCode(entry.code))).size, directory.allocations.length)
  } finally { await rm(root, { recursive: true, force: true }) }
})
