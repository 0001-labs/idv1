import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { allocate, commands } from './commands.mjs'
const { readDirectory, writeDirectory, directoryHealth, resolveCode, describeResolved, describeDirectory } = await import('./src/idv1.ts')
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
  const directory = readDirectory('LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\nAB First\nCD Second\ncoLLLL Component\nAB coAbCd button\nAB coWxYz fridge\nCD coAbCd button\n')
  assert.deepEqual(directoryHealth(directory), [])
  assert.deepEqual(directory.allocations.map(entry => entry.key), ['button', 'fridge', 'button'])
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
  assert.ok(directoryHealth(readDirectory(text.replace('AR coKind kind\n', ''))).some(error => error.includes('AR coAbCd already belongs to button')))
})
test('the file\'s own namespace stays on line 6 and the rest go in alphabetical order', async () => {
  const directory = readDirectory('LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\nST Studio\nWO Workshop\nBA Bath\nenNNNN Engineer\nST Al4821-en4821 Alma\n')
  assert.ok(directoryHealth(directory).some(error => error.includes('alphabetical')))
  const text = writeDirectory(directory)
  assert.deepEqual(text.split('\n').slice(5, 8), ['ST Studio', 'BA Bath', 'WO Workshop'])
  assert.deepEqual(directoryHealth(readDirectory(text)), [])
  const root = await mkdtemp(join(tmpdir(), 'idv1-'))
  try {
    await writeFile(join(root, '.id'), text)
    const { out } = await commands.overview.run({ cwd: root })
    assert.ok(out.startsWith('Structure\n'))
    assert.ok(out.includes('Identifiers\n\nST Al4821-en4821  Alma'))
  } finally { await rm(root, { recursive: true, force: true }) }
})
const SHAPES = 'LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\n'
test('a line is one entry, whatever capitals its name holds', () => {
  const directory = readDirectory(SHAPES + 'AR Architecture for US clients\nSH Shop\ncoLLLL Component for US clients\n')
  assert.deepEqual(directory.namespaces, [{ shorthand: 'AR', name: 'Architecture for US clients' }, { shorthand: 'SH', name: 'Shop' }])
  assert.deepEqual(directory.taxonomies.map(entry => entry.name), ['Component for US clients'])
  assert.deepEqual(directoryHealth(directory), [])
})
test('the first line of a namespace declares it, even when its name looks like an allocation', () => {
  const directory = readDirectory(SHAPES + 'DS Design system 1\nAR Design studio\nAR Design studio\n')
  assert.deepEqual(directory.namespaces, [{ shorthand: 'DS', name: 'Design system 1' }, { shorthand: 'AR', name: 'Design studio' }])
  assert.deepEqual(directory.allocations, [{ namespace: 'AR', code: 'Design', key: 'studio' }])
})
test('comments and blank lines are skipped, also among the shapes', () => {
  const text = SHAPES.replace('LLNNLL\n', 'LLNNLL\n\n# words\n') + 'SH Shop\n'
  assert.deepEqual(readDirectory('# shapes\n' + text), readDirectory(SHAPES + 'SH Shop\n'))
  assert.deepEqual(readDirectory('# shapes\n' + text).shapes, {})
})
test('a link reads the same above or below its allocations', () => {
  const lines = ['AR coAbCd coKind', 'AR coAbCd button', 'AR coKind kind']
  const above = readDirectory(SHAPES + 'AR Architecture\n' + lines.join('\n')), below = readDirectory(SHAPES + 'AR Architecture\n' + [...lines.slice(1), lines[0]].join('\n'))
  assert.deepEqual(above, below)
  assert.deepEqual(above.links, [{ namespace: 'AR', code: 'coAbCd', kind: 'coKind' }])
  assert.deepEqual(directoryHealth(above), [])
})
test('a code-shaped key stays an allocation unless it is a claimed code', () => {
  const directory = readDirectory(SHAPES + 'AR Architecture\nAR coAbCd system\nAR coKind kind\nAR coAbCd coKind\n')
  assert.deepEqual(directory.allocations.map(entry => entry.key), ['system', 'kind'])
  assert.deepEqual(directory.links, [{ namespace: 'AR', code: 'coAbCd', kind: 'coKind' }])
  assert.deepEqual(directoryHealth(directory), [])
  directory.allocations.push({ namespace: 'AR', code: 'coLamp', key: 'coKind' })
  assert.ok(directoryHealth(directory).some(error => error.includes('reads as a link')))
  directory.allocations.splice(-1, 1, { namespace: 'AR', code: 'coLamp', key: 'two words' })
  assert.ok(directoryHealth(directory).some(error => error.includes('one word')))
})
test('a line nothing reads fails health', async () => {
  const root = await mkdtemp(join(tmpdir(), 'idv1-'))
  try {
    await writeFile(join(root, '.id'), SHAPES + 'SH Shop\nsomething else\n')
    assert.deepEqual(await commands.health.run({ cwd: root }), { code: 1, out: 'Unknown .id entry: something else' })
  } finally { await rm(root, { recursive: true, force: true }) }
})
test('allocate refuses a key that is a code or holds a space, and never mints an existing key', async () => {
  const root = await mkdtemp(join(tmpdir(), 'idv1-'))
  try {
    await writeFile(join(root, '.id'), SHAPES + 'SH Shop\ncoLLLL Component\nSH coAbCd button\nSH coQrSt coWxYz\n')
    await assert.rejects(allocate(join(root, '.id'), 'SH', 'coAbCd', 'coLLLL'), /reads as a link/)
    await assert.rejects(allocate(join(root, '.id'), 'SH', 'two words', 'coLLLL'), /one word/)
    await assert.rejects(allocate(join(root, '.id'), 'SH', 'other', 'coWxYz'), /pool is full/)
    assert.equal((await allocate(join(root, '.id'), 'SH', 'other', 'coWxYa')).code, 'coWxYa')
    assert.deepEqual(commands.health.run({ cwd: root }), { code: 0, out: 'healthy' })
  } finally { await rm(root, { recursive: true, force: true }) }
})
test('allocate never draws a pair another taxonomy reserves', async () => {
  const root = await mkdtemp(join(tmpdir(), 'idv1-'))
  try {
    const reserved = [...'abcdefghijklmnoprstuvwxyz']
    await writeFile(join(root, '.id'), SHAPES + 'SH Shop\n' + reserved.map(letter => `c${letter}LLLL Kind ${letter}\n`).join(''))
    for (let index = 0; index < 12; index++) assert.ok(!reserved.includes((await allocate(join(root, '.id'), 'SH', `key${index}`, 'cLLLLL')).code[1]))
  } finally { await rm(root, { recursive: true, force: true }) }
})
test('an alias is another code for a claimed record and round trips between chains and links', async () => {
  const text = SHAPES + 'AR Architecture\nenNNNN Engineer\ncoLLLL Component\nAR enQrSt engineer\nAR coAbCd button\nAR coKind kind\nAR Lamp01-coAbCd Lamp button\nAR Al4821 enQrSt Alma\nAR coAbCd coKind\n'
  const directory = readDirectory(text)
  assert.deepEqual(directory.aliases, [{ namespace: 'AR', code: 'Al4821', of: 'enQrSt', name: 'Alma' }])
  assert.deepEqual(directoryHealth(directory), [])
  assert.equal(writeDirectory(directory), text)
  assert.ok(directoryHealth(readDirectory(text.replace('AR enQrSt engineer\n', ''))).some(error => error.includes('enQrSt, which nothing claims')))
  assert.ok(directoryHealth(readDirectory(text + 'AR Al4821 other\n')).some(error => error.includes('claimed elsewhere')))
  assert.ok(directoryHealth(readDirectory(text + 'AR Al4821 coAbCd Alma\n')).some(error => error.includes('declared twice')))
  const [alias] = resolveCode(directory, 'AR Al4821'), [record] = resolveCode(directory, 'AR enQrSt')
  assert.deepEqual(alias.alias, directory.aliases[0])
  assert.deepEqual(record.aliases, directory.aliases)
  assert.ok(describeResolved(directory, [alias]).includes('alias of   enQrSt · Alma'))
  assert.ok(describeResolved(directory, [record]).includes('aliases    Al4821'))
  assert.ok(describeDirectory(directory).includes('Aliases\n\nAR Al4821 enQrSt  Alma'))
  const root = await mkdtemp(join(tmpdir(), 'idv1-'))
  try {
    await writeFile(join(root, '.id'), text)
    await assert.rejects(allocate(join(root, '.id'), 'AR', 'other', 'Al4821'), /pool is full/)
  } finally { await rm(root, { recursive: true, force: true }) }
})
test('a first line still declares a namespace, and later lines read as aliases only when both words are codes', () => {
  const directory = readDirectory(SHAPES + 'DS Design system 1\nDS Design system 1\nDS Design sys 1\n')
  assert.deepEqual(directory.namespaces, [{ shorthand: 'DS', name: 'Design system 1' }])
  assert.deepEqual(directory.aliases, [{ namespace: 'DS', code: 'Design', of: 'system', name: '1' }])
  assert.deepEqual(directory.allocations, [{ namespace: 'DS', code: 'Design', key: 'sys 1' }])
})
test('a directory without aliases writes no alias line and no Aliases section', () => {
  const text = SHAPES + 'AR Architecture\ncoLLLL Component\nAR coAbCd button\nAR coKind kind\nAR Lamp01-coAbCd Lamp button\nAR coAbCd coKind\n'
  const directory = readDirectory(text)
  assert.deepEqual(directory.aliases, [])
  assert.equal(writeDirectory(directory), text)
  delete directory.aliases
  assert.equal(writeDirectory(directory), text)
  assert.ok(!describeDirectory(directory).includes('Aliases'))
})
