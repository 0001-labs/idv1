import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { commands } from './commands.mjs'
const { readDirectory } = await import('./src/idv1.ts')
const { systemPath, systemTree } = await import('./src/system.ts')
const { layoutGraph } = await import('./src/util/graph.ts')
const { createExplorer } = await import('./src/util/explorer.ts')

const SHAPES = 'LLNNNN\nLLNNLL\nLLLLNN\nLLLLLL\nXXXXXX\n'
const files = {
  SY: SHAPES + 'SY System\nDS Design\nVI Visual\ncoLLLL Component\nSY coAbCd button\n',
  DS: SHAPES + 'DS Design\ncoLLLL Component\nDS coQrSt colour\n',
  VI: SHAPES + 'VI Visual\nCS Shop\nDS Design\nSY System\ncoLLLL Component\nVI coWxYz film\n',
  CS: SHAPES + 'CS Shop\ncoLLLL Component\nCS coLamp lamp\n',
}
const directories = Object.fromEntries(Object.entries(files).map(([namespace, text]) => [namespace, readDirectory(text)]))

test('the first file to list a namespace is its parent, and a child opens only when asked for', () => {
  const opened = [], catalogues = namespace => { opened.push(namespace); return directories[namespace] }
  assert.deepEqual(systemPath(directories.SY, catalogues, 'VI'), ['SY', 'VI'])
  assert.deepEqual(opened, [])
  assert.deepEqual(systemPath(directories.SY, catalogues, 'CS'), ['SY', 'VI', 'CS'])
  assert.ok(!opened.includes('CS'))
  assert.equal(systemPath(directories.SY, catalogues, 'ZZ'), null)
  assert.deepEqual(systemTree(directories.SY, catalogues), { entries: [['SY'], ['SY', 'DS'], ['SY', 'VI'], ['SY', 'VI', 'CS']].map(path => ({ path, name: directories[path.at(-1)].namespaces[0].name })), problems: [] })
})
test('two files at one depth listing the same new namespace is a problem', () => {
  const tied = { ...directories, DS: readDirectory(files.DS.replace('DS Design\n', 'DS Design\nCS Shop\n')) }
  assert.match(systemTree(tied.SY, namespace => tied[namespace]).problems[0], /CS is listed by DS and VI/)
})
test('resolve and system follow the master across folders', async () => {
  const root = await mkdtemp(join(tmpdir(), 'idv1-'))
  const at = { SY: 'system', DS: 'design', VI: 'visual', CS: 'visual/shop', ZZ: 'stray' }
  try {
    for (const [namespace, folder] of Object.entries(at)) {
      await mkdir(join(root, folder), { recursive: true })
      await writeFile(join(root, folder, '.id'), files[namespace] ?? SHAPES + 'ZZ Stray\n')
    }
    const master = join(root, 'system/.id'), roots = [root]
    const system = commands.system.run({ master, roots })
    assert.equal(system.code, 0)
    assert.equal(system.out, ['SY System     1  system/.id', '  DS Design   1  design/.id', '  VI Visual   1  visual/.id', '    CS Shop   1  visual/shop/.id', '              4', '', 'Unregistered', 'ZZ Stray      0  stray/.id'].join('\n'))
    const far = commands.resolve.run({ cwd: join(root, 'system'), args: ['CS', 'coLamp'], master, roots }).out
    assert.ok(far.startsWith('SY › VI › CS  visual/shop/.id\ncoLamp'))
    assert.ok(far.includes('claimed    key lamp'))
    const up = commands.resolve.run({ cwd: join(root, 'visual/shop'), args: ['coAbCd'], master, roots }).out
    assert.ok(up.startsWith('SY  system/.id\ncoAbCd'))
    assert.ok(up.includes('claimed    key button'))
    assert.ok(!commands.resolve.run({ cwd: join(root, 'visual/shop'), args: ['coAbCd'] }).out.includes('claimed'))
    assert.ok(commands.resolve.run({ cwd: tmpdir(), args: ['DS', 'coQrSt'], master, roots }).out.includes('claimed    key colour'))
    assert.ok(!commands.resolve.run({ cwd: join(root, 'system'), args: ['ZZ', 'coLamp'], master, roots }).out.includes('ZZ'))
    await mkdir(join(root, 'copy'))
    await writeFile(join(root, 'copy/.id'), files.CS)
    assert.match(commands.system.run({ master, roots }).out, /Namespace CS is the namespace of 2 files/)
    assert.throws(() => commands.resolve.run({ cwd: join(root, 'system'), args: ['CS', 'coLamp'], master, roots }), /2 files/)
  } finally { await rm(root, { recursive: true, force: true }) }
})
test('the graph shows the children of each open step', () => {
  const entries = systemTree(directories.SY, namespace => directories[namespace]).entries
  assert.deepEqual(layoutGraph(entries, []).nodes.map(node => node.path.join(' ')), ['SY'])
  const { nodes, edges } = layoutGraph(entries, ['SY', 'VI'])
  assert.deepEqual(nodes.map(node => [node.path.at(-1), node.column, node.row, node.open]), [['SY', 0, 0, true], ['DS', 1, 0, false], ['VI', 1, 1, true], ['CS', 2, 0, false]])
  assert.deepEqual(edges, [{ from: [0, 0], to: [1, 0] }, { from: [0, 0], to: [1, 1] }, { from: [1, 1], to: [2, 0] }])
})
test('the explorer opens a namespace to the namespaces under it', () => {
  const node = (namespace, code) => ({ qualifiedId: `${namespace} ${code}`, namespace, shape: 'LLLLLL', label: code, group: '' })
  const { entries } = createExplorer({ name: 'System', namespace: 'SY', namespaces: [{ pair: 'SY', name: 'System' }, { pair: 'VI', name: 'Visual' }, { pair: 'CS', name: 'Shop', under: 'VI' }], nodes: [node('SY', 'coAbCd'), node('VI', 'coWxYz'), node('CS', 'coLamp')], links: [], taxonomy: [], shapes: [], identifiers: [] })
  assert.deepEqual(entries(['namespaces']).map(entry => [entry.id, entry.count]), [['SY', 1], ['VI', 2]])
  assert.deepEqual(entries(['VI']).map(entry => [entry.path, entry.id]), [[['VI', 'CS'], 'CS'], [['VI', 'VI coWxYz'], 'coWxYz']])
  assert.deepEqual(entries(['VI', 'CS']).map(entry => entry.id), ['coLamp'])
})
test('resolve asks the host what each code is and prints the record it returns', async () => {
  const root = await mkdtemp(join(tmpdir(), 'idv1-'))
  try {
    await writeFile(join(root, '.id'), files.DS)
    const asked = [], ask = async question => { asked.push(question); return question.id === 'coLive' ? { kind: 'Component', title: 'Live one', parent: 'Design', items: [{ id: 'coQrSt' }], link: 'https://example.test/coLive' } : null }
    const { code, out } = await commands.resolve.run({ cwd: root, args: ['DS', 'coLive', 'DS', 'coQrSt', 'DS', 'coNone'], ask })
    assert.equal(code, 0)
    assert.deepEqual(asked, [{ namespace: 'DS', id: 'coLive' }, { namespace: 'DS', id: 'coQrSt' }, { namespace: 'DS', id: 'coNone' }])
    assert.ok(out.includes('  record     Component · Live one\n  within     Design\n  holds      1\n  link       https://example.test/coLive'))
    assert.equal(out.split('record').length, 2)
  } finally { await rm(root, { recursive: true, force: true }) }
})
