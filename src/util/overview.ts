import { parseCode } from '../identifier'
import { junctionOf, type CodeRecord, type Directory } from '../idv1'
import { ID_CAPACITY, patternCapacity } from './capacity'
import { taxonomyOf } from '../taxonomy'

export type OverviewInput = { directory: Directory; records?: CodeRecord[]; namespaceIds?: Record<string, string> }
const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
const number = (value: number) => value.toLocaleString('en-US')
const code = (value: string, taxonomy = '') => `<span class="idv1-chip">${value.match(/.{1,2}/g)?.map((pair, index) => `<span${index === 0 && taxonomy ? ` class="idv1-literal" data-taxonomy="${escape(taxonomy)}"` : ''}>${escape(pair)}</span>`).join('') ?? ''}</span>`
const table = (title: string, headings: string[], rows: string[][]) => `<section><h3>${title}</h3><div class="idv1-scroll"><table class="ds-table"><thead><tr>${headings.map(heading => `<th scope="col">${heading}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`

export function overviewHtml({ directory, records = [], namespaceIds = {} }: OverviewInput): string {
  const shapes = Object.entries(ID_CAPACITY).map(([shape, capacity]) => [code(shape), escape(directory.shapes[shape as keyof typeof ID_CAPACITY] ?? ''), number(capacity), number(records.filter(record => parseCode(record.code)?.shape === shape).length)])
  const taxonomies = directory.taxonomies.map(taxonomy => [escape(taxonomy.name), code(taxonomy.pattern, taxonomy.shorthand), code(taxonomy.shape), number(patternCapacity(taxonomy.pattern)), number(records.filter(record => taxonomyOf(directory, record.code)?.shorthand === taxonomy.shorthand).length)])
  const namespaces = directory.namespaces.map(namespace => [escape(namespace.shorthand), escape(namespace.name), namespaceIds[namespace.shorthand] ? code(namespaceIds[namespace.shorthand]) : '', number(records.filter(record => record.namespace === namespace.shorthand).length)])
  const identifiers = (directory.identifiers ?? []).map(identifier => [escape(identifier.namespace), junctionOf(identifier).split('-').map(part => code(part)).join(''), escape(identifier.name)])
  return `<div class="idv1-vocabulary">${table('Shapes', ['Pattern', 'Name', 'Capacity', 'Used'], shapes)}${table('Taxonomies', ['Name', 'Pattern', 'Shape', 'Capacity', 'Used'], taxonomies)}${table('Namespaces', ['Namespace', 'Name', 'ID', 'Used'], namespaces)}${identifiers.length ? table('Identifiers', ['Namespace', 'ID', 'Name'], identifiers) : ''}</div>`
}
