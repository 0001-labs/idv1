#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { register } from 'node:module'

const source = new URL('../src/', import.meta.url).href
register('data:text/javascript,' + encodeURIComponent(`import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'
const source = ${JSON.stringify(source)}
export async function resolve(specifier, context, next) {
  if (context.parentURL?.startsWith(source) && /^\\.\\.?\\//.test(specifier) && !/\\.[cm]?[jt]s$/.test(specifier)) return next(specifier + '.ts', context)
  return next(specifier, context)
}
export async function load(url, context, next) {
  if (url.startsWith(source) && url.endsWith('.ts')) return { format: 'module', source: stripTypeScriptTypes(readFileSync(fileURLToPath(url), 'utf8')), shortCircuit: true }
  return next(url, context)
}`))
const { runArchitectureCommand } = await import('../src/architecture.ts')

const [command, ...args] = process.argv.slice(2)
let dir = resolve(process.cwd())
while (!existsSync(join(dir, '.id')) && dirname(dir) !== dir) dir = dirname(dir)
const file = join(dir, '.id')
if (!existsSync(file)) {
  console.error('No .id file here or above. See https://idv1.0001.dev/docs/annotate')
  process.exit(2)
}
const { code, out } = runArchitectureCommand(command, args, readFileSync(file, 'utf8'), path => existsSync(join(dir, path)))
console.log(out)
process.exit(code)
