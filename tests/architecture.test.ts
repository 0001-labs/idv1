import { expect, test } from 'vite-plus/test'
import { architectureHealth, readArchitecture, resolveCode, runArchitectureCommand, taxonomyOf } from '../src/index'

const shop = JSON.stringify({
  namespaces: [{ shorthand: 'SH', name: 'Shop' }],
  taxonomies: [
    { shorthand: 'co', name: 'Component', shape: 'item', pattern: 'co NN XX' },
    { shorthand: 'ep', name: 'Endpoint', shape: 'item', pattern: 'ep NN XX' },
    { shorthand: 'sv', name: 'Service', shape: 'list', pattern: 'NN sv LL' },
    { shorthand: 'ag', name: 'Agent', shape: 'account', pattern: 'ag NN NN' },
  ],
  parts: [
    { id: 'SHop01', shape: 'project', name: 'Shop', path: '.' },
    { id: 'co12Ca', shape: 'item', name: 'Cart', path: 'src/cart' },
    { id: 'co14Ch', shape: 'item', name: 'Checkout', path: 'src/checkout' },
    { id: 'ep20Pc', shape: 'item', name: 'POST /checkout', path: 'src/checkout/route.ts' },
    { id: '02svSt', shape: 'list', name: 'Stripe', path: null },
    { id: 'ag1204', shape: 'account', name: 'Review agent', path: null },
  ],
  facts: ['SHop01 rHasPt co12Ca', 'SHop01 rHasPt co14Ch', 'co14Ch rTools ep20Pc', 'co14Ch rNeeds 02svSt'],
})

test('the documented .id file is healthy', () => {
  expect(architectureHealth(readArchitecture(shop))).toEqual([])
  expect(runArchitectureCommand('health', [], shop)).toEqual({ code: 0, out: 'healthy' })
})

test('health names every broken rule', () => {
  const broken = readArchitecture(shop)
  broken.namespaces.push({ shorthand: 'sh', name: '' })
  broken.taxonomies.push({ shorthand: 'co', name: 'Again', shape: 'item', pattern: 'NN NN XX' })
  broken.parts.push({ id: 'co12Ca', shape: 'item', name: 'Twin', path: 'gone' }, { id: 'Sh1234', shape: 'item', name: 'Wrong', path: null })
  broken.facts.push('co12Ca rUsing Nope01', 'just words')
  const problems = architectureHealth(broken, path => path !== 'gone')
  for (const expected of ['Namespace sh is not two capitals', 'Namespace sh has no name', 'Taxonomy co is declared twice', 'Taxonomy co has no six-character pattern holding co', 'Id co12Ca is declared twice', 'co12Ca: gone is gone', 'Sh1234 reads as account, not item', 'Unknown id Nope01 in: co12Ca rUsing Nope01', 'Not a fact: just words']) expect(problems).toContain(expected)
  expect(runArchitectureCommand('health', [], JSON.stringify(broken), path => path !== 'gone').code).toBe(1)
})

test('resolve reads an id, a qualified id and a junction', () => {
  const architecture = readArchitecture(shop)
  expect(taxonomyOf(architecture, '02svSt')?.name).toBe('Service')
  const [checkout] = resolveCode(architecture, 'co14Ch')
  expect(checkout).toMatchObject({ shape: 'item', taxonomy: { name: 'Component' }, namespace: { shorthand: 'SH' }, part: { name: 'Checkout' } })
  expect(checkout.facts).toHaveLength(3)
  expect(resolveCode(architecture, '-SH-ep20Pc')[0].part?.name).toBe('POST /checkout')
  expect(resolveCode(architecture, 'SHop01-co14Ch-ep20Pc').map(part => part.part?.name)).toEqual(['Shop', 'Checkout', 'POST /checkout'])
  expect(runArchitectureCommand('resolve', ['co14Ch'], shop).out).toContain('co14Ch rNeeds 02svSt  Checkout → Stripe')
})

test('architecture and status describe the system', () => {
  const tree = runArchitectureCommand('architecture', [], shop).out
  expect(tree).toContain('  SH  Shop')
  expect(tree).toContain('    co14Ch  Checkout  (Component)  src/checkout')
  expect(runArchitectureCommand(undefined, [], shop).out).toBe(tree)
  const status = runArchitectureCommand('status', [], shop).out
  expect(status).toContain('6 parts · 4 facts · 1 namespace · 4 taxonomies')
  expect(status).toContain('healthy')
  expect(runArchitectureCommand('nope', [], shop).code).toBe(2)
})
