import { ALPHABET, CAPITALS, parseCode, type Id } from './identifier'

const NAMESPACE = new RegExp(`^[${CAPITALS}]{2}$`)

function namespaceSum(namespace: string): number {
  if (!NAMESPACE.test(namespace)) throw new Error(`Namespace ${namespace} is not two capitals`)
  return ALPHABET.indexOf(namespace[0]) + 2 * ALPHABET.indexOf(namespace[1])
}

function check(sum: number, code: string): string {
  return ALPHABET[[...code].reduce((total, symbol, index) => total + (index + 3) * ALPHABET.indexOf(symbol), sum) % 61]
}

export function checkCharacter(namespace: string, code: string): string {
  const sum = namespaceSum(namespace)
  if (!parseCode(code)) throw new Error(`${code} is not an IDv1 ID.`)
  return check(sum, code)
}

export const checkedCode = (namespace: string, code: string): string => code + checkCharacter(namespace, code)

export function parseCheckedCode(namespace: string, value: string): Id | null {
  const sum = namespaceSum(namespace)
  const code = parseCode(value.slice(0, 6))
  return value.length === 7 && code && value[6] === check(sum, code.id) ? code.id : null
}
