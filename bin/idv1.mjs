#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import '../register.mjs'
const { runDirectoryCommand, hardcodedCodes } = await import('../src/idv1.ts')

const [command, ...args] = process.argv.slice(2)
if (command === 'hardcoded') {
  const files = {}
  const walk = path => {
    if (statSync(path).isDirectory()) { for (const name of readdirSync(path)) if (!name.startsWith('.') && !['node_modules', 'dist', 'build'].includes(name)) walk(join(path, name)) }
    else if (/\.(c|m)?(j|t)sx?$|\.swift$/.test(path)) files[path] = readFileSync(path, 'utf8')
  }
  for (const path of args.length ? args : ['.']) walk(path)
  const found = hardcodedCodes(files)
  console.log(found.length ? found.map(({ path, line, code }) => `${path}:${line} ${code}`).join('\n') : 'no codes written into source')
  process.exit(found.length ? 1 : 0)
}
let dir = resolve(process.cwd())
while (!existsSync(join(dir, '.id')) && dirname(dir) !== dir) dir = dirname(dir)
const file = join(dir, '.id')
if (!existsSync(file)) {
  console.error('No .id file here or above. See https://idv1.0001.dev/docs/annotate')
  process.exit(2)
}
if (command === 'allocate') {
  try { const { allocate } = await import('./allocate.mjs'); console.log(JSON.stringify(await allocate(file, ...args))); process.exit(0) }
  catch (error) { console.error(error.message); process.exit(1) }
}
const { code, out } = runDirectoryCommand(command, args, readFileSync(file, 'utf8'))
console.log(out)
process.exit(code)
