import { readFileSync } from 'node:fs'
import { registerHooks, stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'

const source = new URL('./src/', import.meta.url).href
const warn = process.emitWarning
process.emitWarning = (warning, ...rest) => String(warning).includes('stripTypeScriptTypes') ? undefined : warn.call(process, warning, ...rest)
registerHooks({
  resolve: (specifier, context, next) => context.parentURL?.startsWith(source) && /^\.\.?\//.test(specifier) && !/\.[cm]?[jt]s$/.test(specifier) ? next(specifier + '.ts', context) : next(specifier, context),
  load: (url, context, next) => url.startsWith(source) && url.endsWith('.ts') ? { format: 'module', source: stripTypeScriptTypes(readFileSync(fileURLToPath(url), 'utf8')), shortCircuit: true } : next(url, context),
})
