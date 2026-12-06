import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { setTimeout } from 'node:timers/promises'
import { randomUUID } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import './register.mjs'
const { readDirectory, writeDirectory, directoryHealth, resolveCode, describeResolved, describeDirectory, hardcodedCodes } = await import('./src/idv1.ts')
const { mintCode, foldCode } = await import('./src/identifier.ts')

export function findDirectory(cwd = process.cwd()) {
  let dir = resolve(cwd)
  while (!existsSync(join(dir, '.id')) && dirname(dir) !== dir) dir = dirname(dir)
  const file = join(dir, '.id')
  if (!existsSync(file)) throw Object.assign(new Error('No .id file here or above. See https://id.0001.dev/docs/annotate'), { code: 2 })
  return file
}

const read = cwd => readDirectory(readFileSync(findDirectory(cwd), 'utf8'))

export async function allocate(file, namespace, key, pattern) {
  if (!namespace || !key || !pattern) throw Object.assign(new Error(`Usage: ${commands.allocate.usage}`), { code: 2 })
  const lock = `${file}.lock`
  const temporary = `${file}.${randomUUID()}.tmp`
  let acquired = false
  try {
    for (let attempt = 0; attempt < 100; attempt++) {
      try { await mkdir(lock); acquired = true; break }
      catch (error) { if (error.code !== 'EEXIST') throw error; await setTimeout(50) }
    }
    if (!acquired) throw new Error(`Allocation locked: ${lock}; check its owner before removing an abandoned lock`)
    const directory = readDirectory(await readFile(file, 'utf8'))
    const problems = directoryHealth(directory)
    if (problems.length) throw new Error(problems.join('\n'))
    if (!directory.namespaces.some(entry => entry.shorthand === namespace)) throw new Error(`Undeclared namespace: ${namespace}`)
    const existing = directory.allocations?.find(entry => entry.namespace === namespace && entry.key === key)
    if (existing) return existing
    const taken = new Set([...(directory.allocations ?? []).filter(entry => entry.namespace === namespace).flatMap(entry => [entry.code, entry.key]), ...(directory.identifiers ?? []).filter(entry => entry.namespace === namespace).flatMap(entry => entry.chain), ...(directory.aliases ?? []).filter(entry => entry.namespace === namespace).map(entry => entry.code)].map(foldCode))
    const entry = { namespace, code: mintCode(pattern, { taken: code => taken.has(foldCode(code)), reserved: directory.taxonomies.map(taxonomy => taxonomy.pattern) }), key }
    directory.allocations = [...(directory.allocations ?? []), entry]
    const errors = directoryHealth(directory)
    if (errors.length) throw new Error(errors.join('\n'))
    await writeFile(temporary, writeDirectory(directory), { flag: 'wx' })
    await rename(temporary, file)
    return entry
  } finally {
    await rm(temporary, { force: true })
    if (acquired) await rm(lock, { recursive: true })
  }
}

const SOURCE = /\.(c|m)?(j|t)sx?$|\.swift$/
const sources = paths => {
  const files = {}
  const walk = path => {
    if (statSync(path).isDirectory()) { for (const name of readdirSync(path)) if (!name.startsWith('.') && !['node_modules', 'dist', 'build'].includes(name)) walk(join(path, name)) }
    else if (SOURCE.test(path)) files[path] = readFileSync(path, 'utf8')
  }
  for (const path of paths) walk(path)
  return files
}

export const commands = {
  overview: {
    usage: 'overview',
    summary: 'The structure of .id (shapes, namespaces, taxonomies), its identifiers, and whether it is healthy',
    run: ({ cwd } = {}) => ({ code: 0, out: describeDirectory(read(cwd)) }),
  },
  health: {
    usage: 'health',
    summary: 'Check every line of .id; exits 1 with each problem',
    run: ({ cwd } = {}) => { const problems = directoryHealth(read(cwd)); return { code: problems.length ? 1 : 0, out: problems.length ? problems.join('\n') : 'healthy' } },
  },
  resolve: {
    usage: 'resolve <code | junction | NS code | NS code with check character>',
    summary: 'The shape, taxonomy, namespace and claim a code reads as, its check character, and near matches; exits 1 when a check fails',
    run: ({ args = [], cwd } = {}) => {
      if (!args.length) return { code: 2, out: `Usage: ${commands.resolve.usage}` }
      const directory = read(cwd)
      const values = args.reduce((all, word) => /^[A-Z]{2}$/.test(all.at(-1) ?? '') ? [...all.slice(0, -1), `${all.at(-1)} ${word}`] : [...all, word], [])
      const resolved = values.map(value => resolveCode(directory, value))
      return { code: resolved.flat().some(entry => entry.check === 'failed') ? 1 : 0, out: resolved.map(entries => describeResolved(directory, entries)).join('\n\n') }
    },
  },
  hardcoded: {
    usage: 'hardcoded [path…]',
    summary: 'Quoted "NS code" strings written into source; exits 1 when any',
    run: ({ args = [], cwd = process.cwd() } = {}) => {
      const found = hardcodedCodes(sources((args.length ? args : ['.']).map(path => resolve(cwd, path))))
      return { code: found.length ? 1 : 0, out: found.length ? found.map(({ path, line, code }) => `${path}:${line} ${code}`).join('\n') : 'no codes written into source' }
    },
  },
  allocate: {
    usage: 'allocate <namespace> <key> <pattern>',
    summary: 'Claim a code for a key in .id; the same key returns the same code',
    run: async ({ args = [], cwd } = {}) => ({ code: 0, out: JSON.stringify(await allocate(findDirectory(cwd), ...args)) }),
  },
}
