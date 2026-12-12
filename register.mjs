import { readFileSync } from 'node:fs'
import { registerHooks, stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'

const source = new URL('./src/', import.meta.resolve('@0001-labs/id-1/register')).href
function strip(url) {
  const text = readFileSync(fileURLToPath(url), 'utf8')
  const warn = process.emitWarning
  process.emitWarning = () => {}
  try { return stripTypeScriptTypes(text) } finally { process.emitWarning = warn }
}
registerHooks({
  resolve: (specifier, context, next) => context.parentURL?.startsWith(source) && /^\.\.?\//.test(specifier) && !/\.[cm]?[jt]s$/.test(specifier) ? next(specifier + '.ts', context) : next(specifier, context),
  load: (url, context, next) => url.startsWith(source) && url.endsWith('.ts') ? { format: 'module', source: strip(url), shortCircuit: true } : next(url, context),
})
