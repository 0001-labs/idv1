import type { SystemEntry } from '../system'
export type GraphEntry = SystemEntry & { missing?: boolean }
export type GraphData = { entries: GraphEntry[]; load?: (path: string[]) => Promise<GraphEntry[]> }
export type GraphNode = GraphEntry & { column: number; row: number; open: boolean }
export type GraphEdge = { from: [number, number]; to: [number, number] }

const key = (path: string[]) => path.join(',')
const within = (path: string[], parent: string[]) => path.length === parent.length + 1 && parent.every((step, index) => path[index] === step)

export function layoutGraph(entries: GraphEntry[], open: string[]): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const root = entries.find(entry => entry.path.length === 1)
  if (!root) return { nodes: [], edges: [] }
  const nodes: GraphNode[] = [{ ...root, column: 0, row: 0, open: open[0] === root.path[0] }], edges: GraphEdge[] = []
  for (let depth = 1; depth <= open.length; depth++) {
    const parent = nodes.find(node => key(node.path) === key(open.slice(0, depth)))
    if (!parent) break
    entries.filter(entry => within(entry.path, parent.path)).forEach((entry, row) => {
      nodes.push({ ...entry, column: depth, row, open: key(entry.path) === key(open.slice(0, depth + 1)) })
      edges.push({ from: [parent.column, parent.row], to: [depth, row] })
    })
  }
  return { nodes, edges }
}

const SVG = 'http://www.w3.org/2000/svg', SPAN = 10, RISE = 2, WIDTH = 8

export function mountGraph(surface: HTMLElement, data: GraphData) {
  const document = surface.ownerDocument, window = document.defaultView!, abort = new AbortController()
  const entries = [...data.entries], loaded = new Set<string>()
  const read = () => (new URLSearchParams(window.location.search).get('system') ?? '').split(',').filter(Boolean)
  surface.classList.add('idgraph')

  async function show() {
    const open = read()
    for (let depth = 1; data.load && depth <= open.length; depth++) {
      const path = open.slice(0, depth)
      if (!loaded.has(key(path)) && !entries.some(entry => within(entry.path, path))) entries.push(...await data.load(path))
      loaded.add(key(path))
    }
    if (abort.signal.aborted || key(open) !== key(read())) return
    const { nodes, edges } = layoutGraph(entries, open)
    const columns = Math.max(...nodes.map(node => node.column), 0) + 1, rows = Math.max(...nodes.map(node => node.row), 0) + 1
    surface.style.setProperty('--columns', String(columns))
    surface.style.setProperty('--rows', String(rows))
    const lines = document.createElementNS(SVG, 'svg')
    lines.setAttribute('viewBox', `0 0 ${columns * SPAN} ${rows * RISE}`)
    lines.setAttribute('preserveAspectRatio', 'none')
    lines.setAttribute('aria-hidden', 'true')
    lines.append(...edges.map(({ from, to }) => {
      const line = document.createElementNS(SVG, 'line')
      for (const [name, value] of [['x1', from[0] * SPAN + WIDTH], ['y1', from[1] * RISE + 0.5], ['x2', to[0] * SPAN], ['y2', to[1] * RISE + 0.5]] as const) line.setAttribute(name, String(value))
      return line
    }))
    surface.replaceChildren(lines, ...nodes.map(node => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = node.missing ? 'idgraph-node idgraph-dim' : 'idgraph-node'
      button.dataset.path = key(node.path)
      button.setAttribute('aria-expanded', String(node.open))
      button.style.setProperty('--column', String(node.column))
      button.style.setProperty('--row', String(node.row))
      const pair = document.createElement('span')
      pair.className = 'idgraph-mono'
      pair.textContent = node.path[node.path.length - 1]
      button.append(pair, node.name)
      return button
    }))
  }

  surface.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('button[data-path]')
    if (!button) return
    const path = button.dataset.path!.split(','), isOpen = key(read().slice(0, path.length)) === key(path)
    const url = new URL(window.location.href), next = isOpen ? path.slice(0, -1) : path
    if (next.length) url.searchParams.set('system', key(next)); else url.searchParams.delete('system')
    window.history.pushState(null, '', url.pathname + url.search + url.hash)
    void show()
  }, { signal: abort.signal })
  window.addEventListener('popstate', () => { void show() }, { signal: abort.signal })

  void show()
  return () => { abort.abort(); surface.replaceChildren() }
}
