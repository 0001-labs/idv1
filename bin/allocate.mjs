import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { setTimeout } from 'node:timers/promises'
import { randomUUID } from 'node:crypto'
import '../register.mjs'
const { readDirectory, writeDirectory, directoryHealth } = await import('../src/idv1.ts')
const { mintCode } = await import('../src/identifier.ts')

export async function allocate(file, namespace, key, pattern) {
  if (!namespace || !key || !pattern) throw new Error('idv1 allocate <namespace> <key> <pattern>')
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
    const taken = new Set([...(directory.allocations ?? []).filter(entry => entry.namespace === namespace).map(entry => entry.code), ...(directory.identifiers ?? []).filter(entry => entry.namespace === namespace).flatMap(entry => entry.chain)])
    const entry = { namespace, code: mintCode(pattern, { taken: code => taken.has(code) }), key }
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
