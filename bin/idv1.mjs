#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import '../register.mjs'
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
