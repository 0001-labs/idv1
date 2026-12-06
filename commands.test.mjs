import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { commands } from './commands.mjs'
const { readDirectory, writeDirectory, directoryHealth } = await import('./src/idv1.ts')
const host = new URL('./commands.mjs', import.meta.url).href
const run = (cwd, name, ...args) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, ['--input-type=module', '-e', `const { commands } = await import(${JSON.stringify(host)}); const r = await commands[${JSON.stringify(name)}].run({ args: ${JSON.stringify(args)} }); console.log(r.out); process.exit(r.code)`], { cwd })
  let output = '', error = ''
  child.stdout.on('data', value => output += value)
  child.stderr.on('data', value => error += value)
  child.on('error', reject)
  child.on('exit', code => code ? reject(new Error(error)) : resolve(output.trim()))
})
test('allocations round trip and are unique within each namespace', () => {
  const directory = readDirectory('LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\nAB First\nCD Second\ncoLLLL Component\nAB coAbCd button AB label\nAB coWxYz fridge\nCD coAbCd button\n')
  assert.deepEqual(directoryHealth(directory), [])
  assert.deepEqual(directory.allocations.map(entry => entry.key), ['button AB label', 'fridge', 'button'])
  assert.deepEqual(readDirectory(writeDirectory(directory).replace(/^([A-Z]{2} \w{6}) /gm, '$1 = ')), directory)
  assert.deepEqual(readDirectory(writeDirectory(directory)), directory)
  directory.allocations.push({ ...directory.allocations[0], key: 'other' })
  assert.ok(directoryHealth(directory).some(error => error.includes('already belongs')))
})
test('parallel processes preserve claims and repeated keys', async () => {
  const root = await mkdtemp(join(tmpdir(), 'idv1-'))
  try {
    await writeFile(join(root, '.id'), 'LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\nAB First\ncoLLLL Component\nAB coAbCd = preserved\n')
    await Promise.all(Array.from({ length: 12 }, (_, index) => run(root, 'allocate', 'AB', `key-${index % 6}`, 'coLLLL')))
    const directory = readDirectory(await readFile(join(root, '.id'), 'utf8'))
    assert.equal(directory.allocations.length, 7)
    assert.equal(directory.allocations[0].code, 'coAbCd')
    assert.deepEqual(directoryHealth(directory), [])
    assert.deepEqual(await commands.health.run({ cwd: root }), { code: 0, out: 'healthy' })
    assert.equal((await commands.resolve.run({ cwd: root, args: ['AB coAbCd'] })).code, 0)
    await writeFile(join(root, 'a.ts'), "const x = 'AB coAbCd'\n")
    assert.deepEqual(await commands.hardcoded.run({ cwd: root }), { code: 1, out: `${join(root, 'a.ts')}:1 AB coAbCd` })
  } finally { await rm(root, { recursive: true, force: true }) }
})
test('chains name a junction of any depth and links join two claimed codes', () => {
  const text = 'LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\nAR Architecture\ncoLLLL Component\ntdLLLL Tool definition\nAR Lamp01 lamp\nAR coAbCd button\nAR coKind kind\nAR Lamp01-coAbCd Lamp button\nAR Lamp01-coAbCd-tdQrSt Press it\nAR coAbCd coKind\n'
  const directory = readDirectory(text)
  assert.deepEqual(directoryHealth(directory), [])
  assert.deepEqual(directory.identifiers.map(entry => entry.chain), [['Lamp01', 'coAbCd'], ['Lamp01', 'coAbCd', 'tdQrSt']])
  assert.deepEqual(directory.links, [{ namespace: 'AR', code: 'coAbCd', kind: 'coKind' }])
  assert.equal(writeDirectory(directory), text)
  assert.ok(directoryHealth(readDirectory(text.replace('AR coAbCd button\n', '').replace('AR Lamp01-coAbCd Lamp button\n', ''))).some(error => error.includes('sits within coAbCd')))
  assert.ok(directoryHealth(readDirectory(text.replace('AR coKind kind\n', ''))).some(error => error.includes('names coKind')))
})
test('the file\'s own namespace stays on line 6 and the rest go in alphabetical order', async () => {
  const directory = readDirectory('LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\nSY System\nVI Visual\nAA Aa\nenNNNN Engineer\nSY Jo4712-en4712 Joachim\n')
  assert.ok(directoryHealth(directory).some(error => error.includes('alphabetical')))
  const text = writeDirectory(directory)
  assert.deepEqual(text.split('\n').slice(5, 8), ['SY System', 'AA Aa', 'VI Visual'])
  assert.deepEqual(directoryHealth(readDirectory(text)), [])
  const root = await mkdtemp(join(tmpdir(), 'idv1-'))
  try {
    await writeFile(join(root, '.id'), text)
    const { out } = await commands.overview.run({ cwd: root })
    assert.ok(out.startsWith('Structure\n'))
    assert.ok(out.includes('Identifiers\n\nSY Jo4712-en4712  Joachim'))
  } finally { await rm(root, { recursive: true, force: true }) }
})
