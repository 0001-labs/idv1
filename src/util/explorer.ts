export type ExplorerNode = { qualifiedId: string; namespace: string; shape: string; label: string; group: string; at?: number };
export type ExplorerLink = { subject: string; relation: string; object: string };
export type ExplorerTaxonomy = { tag: string; name: string; shape: string; pattern: string };
export type ExplorerShape = { name: string; label: string; pattern: string };
export type ExplorerIdentifier = { namespace: string; code: string; name: string; shape: string; on?: string };
export type ExplorerData = {
  name: string;
  namespace: string;
  namespaces: { pair: string; name: string }[];
  nodes: ExplorerNode[];
  links: ExplorerLink[];
  taxonomy: ExplorerTaxonomy[];
  shapes: ExplorerShape[];
  identifiers: ExplorerIdentifier[];
};
type Node = ExplorerNode;
type Taxonomy = ExplorerTaxonomy;
type Identifier = ExplorerIdentifier;
export type ExplorerEntry = { path: string[]; id: string; label: string; kind: string; count: number };
type Entry = ExplorerEntry;

export function createExplorer(data: ExplorerData) {
  const { taxonomy, shapes, identifiers } = data;
  const nodes = new Map(data.nodes.map(node => [node.qualifiedId, node]));
  const children = new Map<string, string[]>();
  const parents = new Map<string, string[]>();
  const add = (map: Map<string, string[]>, parent: string, child: string) => {
    const list = map.get(parent) ?? [];
    if (!list.includes(child)) map.set(parent, [...list, child]);
  };
  for (const { subject, relation, object } of data.links) {
    if (!nodes.has(subject) || !nodes.has(object)) continue;
    if (['part of', 'defined by', 'member of'].includes(relation)) {
      add(children, object, subject);
      add(parents, subject, object);
    } else if (relation === 'uses') {
      add(children, subject, object);
      add(children, object, subject);
    }
  }
  const namespaces = () => [...new Set([...nodes.values()].map(node => node.namespace))]
    .sort((a, b) => (a === data.namespace ? -1 : b === data.namespace ? 1 : a.localeCompare(b)));
  const topLevel = (namespace: string) => [...nodes.values()].filter(node => node.namespace === namespace && node.at === undefined
    && !(parents.get(node.qualifiedId) ?? []).some(parent => nodes.get(parent)?.namespace === namespace));
  const owner = (namespace: string) => data.namespaces.find(entry => entry.pair === namespace);
  const short = (id: string) => id.length === 2 ? id : id.slice(1, 3) + id.slice(4);
  const byKind = (a: Node, b: Node) => (b.at ?? 0) - (a.at ?? 0) || a.group.localeCompare(b.group) || a.label.localeCompare(b.label);

  const tagged = (entry: Taxonomy) => [...nodes.values()].filter(node =>
    node.shape === entry.shape && node.qualifiedId.slice(4).slice(entry.pattern.indexOf(entry.tag)).startsWith(entry.tag));
  const identifierKey = (entry: Identifier) => `-${entry.namespace}-${entry.code}`;
  const named = (id: string) => {
    const entry = identifiers.find(entry => identifierKey(entry) === id);
    const target = entry && 'on' in entry && entry.on ? `-${entry.namespace}-${entry.on}` : id;
    return [...nodes.values()].filter(node => node.qualifiedId === target);
  };
  const lists: Record<string, string> = { shapes: 'Shapes', namespaces: 'Namespaces', taxonomies: 'Taxonomies', identifiers: 'Identifiers' };
  const shapeName = (name: string) => shapes.find(kind => kind.name === name)?.label ?? name;
  const ofShape = (name: string) => [...nodes.values()].filter(node => node.shape === name);
  const scope = (path: string[]) => { const at = path.at(-1); return !at || lists[at] ? data.namespace : at.length === 2 ? at : at.includes(':') ? '' : nodes.get(at)?.namespace ?? ''; };
  const idIn = (id: string, namespace: string) => id.length > 2 && id.slice(1, 3) === namespace ? id.slice(4) : short(id);
  const kindOf = (node: Node) => taxonomy.find(entry => entry.shape === node.shape && node.qualifiedId.slice(4).slice(entry.pattern.indexOf(entry.tag)).startsWith(entry.tag))?.name ?? shapeName(node.shape);
  const rowsOf = (path: string[], list: Node[]): Entry[] => list.sort(byKind).map(node => ({
    path: [...path, node.qualifiedId], id: idIn(node.qualifiedId, scope(path)), label: node.label, kind: kindOf(node), count: children.get(node.qualifiedId)?.length ?? 0,
  }));

  function entries(path: string[]): Entry[] {
    const at = path.at(-1);
    if (!at) return [
      { path: ['shapes'], id: '', label: 'Shapes', kind: '', count: shapes.length },
      { path: ['namespaces'], id: '', label: 'Namespaces', kind: '', count: namespaces().length },
      { path: ['taxonomies'], id: '', label: 'Taxonomies', kind: '', count: taxonomy.length },
      { path: ['identifiers'], id: '', label: 'Identifiers', kind: '', count: identifiers.length },
    ];
    if (at === 'namespaces') return namespaces().map(namespace => ({
      path: [namespace], id: namespace, label: owner(namespace)?.name ?? namespace, kind: 'Namespace', count: topLevel(namespace).length,
    }));
    if (at === 'shapes') return shapes.map(kind => ({ path: [`sh:${kind.name}`], id: kind.pattern, label: kind.label, kind: 'Shape', count: ofShape(kind.name).length }));
    if (at === 'taxonomies') return taxonomy.map(entry => ({
      path: [`tx:${entry.tag}`], id: entry.pattern, label: entry.name, kind: shapeName(entry.shape), count: tagged(entry).length,
    }));
    if (at === 'identifiers') return identifiers.map(entry => ({
      path: [`id:${identifierKey(entry)}`], id: idIn(identifierKey(entry), scope(path)), label: entry.name, kind: named(identifierKey(entry))[0] ? kindOf(named(identifierKey(entry))[0]) : shapeName(entry.shape), count: named(identifierKey(entry)).length,
    }));
    if (at.startsWith('id:')) return rowsOf(path, named(at.slice(3)));
    if (at.startsWith('sh:')) return rowsOf(path, ofShape(at.slice(3)));
    if (at.startsWith('tx:')) { const entry = taxonomy.find(item => item.tag === at.slice(3)); return entry ? rowsOf(path, tagged(entry)) : []; }
    if (at.length === 2) return rowsOf(path, topLevel(at));
    return rowsOf(path, (children.get(at) ?? []).flatMap(id => nodes.get(id) ?? []));
  }

  const stepName = (path: string[], depth: number) => { const step = path[depth - 1]; return lists[step] ?? (step.startsWith('sh:') ? shapeName(step.slice(3)) : step.startsWith('tx:') ? step.slice(3) : step.startsWith('id:') ? idIn(step.slice(3), scope(path.slice(0, depth - 1))) : idIn(step, scope(path.slice(0, depth - 1)))); };
  function title(path: string[]) {
    const at = path.at(-1);
    if (!at) return data.name;
    if (lists[at]) return lists[at];
    if (at.startsWith('sh:')) return `${shapeName(at.slice(3))} · Shape`;
    if (at.startsWith('tx:')) return `${taxonomy.find(entry => entry.tag === at.slice(3))?.name ?? at.slice(3)} · Taxonomy`;
    if (at.startsWith('id:')) return `${identifiers.find(entry => identifierKey(entry) === at.slice(3))?.name ?? at.slice(3)} · Identifier`;
    if (at.length === 2) return `${owner(at)?.name ?? at} · Namespace`;
    const node = nodes.get(at);
    return node ? `${node.label} · ${kindOf(node)}` : '';
  }
  return { entries, title, stepName };
}

export function mountExplorer(surface: HTMLElement, data: ExplorerData) {
  const document = surface.ownerDocument;
  const window = document.defaultView!;
  const abort = new AbortController();
  const { entries, title, stepName } = createExplorer(data);
  const taxonomy = data.taxonomy;
  surface.classList.add('explorer');
  const pathLine = document.createElement('nav');
  pathLine.className = 'explorer-path';
  pathLine.setAttribute('aria-label', 'Path');
  const rows = document.createElement('div');
  rows.className = 'explorer-rows';
  surface.replaceChildren(pathLine, rows);
  const readPath = () => (new URLSearchParams(window.location.search).get('path') ?? '').split(',').filter(Boolean);
  const href = (path: string[]) => path.length ? `?path=${path.join(',')}` : window.location.pathname;

  function link(path: string[], className: string, parts: [string, string][]) {
    const anchor = document.createElement('a');
    anchor.className = className;
    anchor.href = href(path);
    anchor.dataset.path = path.join(',');
    for (const [text, part] of parts) {
      const span = document.createElement('span');
      span.className = part;
      span.textContent = text;
      const pattern = part === 'explorer-mono' && taxonomy.find(entry => entry.pattern === text.trim());
      if (pattern) {
        const start = text.indexOf(pattern.tag);
        const letters = document.createElement('span');
        letters.className = 'explorer-taxonomy';
        letters.textContent = pattern.tag;
        span.replaceChildren(text.slice(0, start), letters, text.slice(start + pattern.tag.length));
      }
      anchor.append(span);
    }
    return anchor;
  }

  function render(focusFirst = false) {
    const path = readPath();
    const corner = document.createElement('span');
    corner.className = 'explorer-title';
    corner.textContent = title(path);
    pathLine.replaceChildren(...[data.name, ...path].map((step, depth) =>
      link(path.slice(0, depth), 'explorer-step', [[`${depth ? stepName(path, depth) : step} /`, '']])), corner);
    const list = entries(path);
    rows.replaceChildren(...list.map(entry => link(entry.path, 'explorer-row', [
      [entry.id.padEnd(8), 'explorer-mono'],
      [entry.label, ''],
      [entry.kind, 'explorer-dim'],
      [entry.count ? `${String(entry.count).padStart(3)}/` : '    ', 'explorer-mono explorer-dim'],
    ])));
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'explorer-row explorer-dim';
      empty.textContent = 'Nothing recorded inside.';
      rows.append(empty);
    }
    if (focusFirst) (rows.querySelector<HTMLElement>('a') ?? pathLine.lastElementChild as HTMLElement)?.focus();
  }

  function go(path: string[]) {
    window.history.pushState(null, '', href(path));
    render(true);
  }

  surface.addEventListener('click', event => {
    const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-path]');
    if (!anchor || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    go(anchor.dataset.path!.split(',').filter(Boolean));
  }, { signal: abort.signal });
  surface.addEventListener('keydown', event => {
    const links = [...rows.querySelectorAll<HTMLElement>('a')];
    const at = links.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      links[Math.max(0, Math.min(links.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1)))]?.focus();
    } else if (event.key === 'ArrowRight' && at >= 0) {
      event.preventDefault();
      links[at].click();
    } else if ((event.key === 'ArrowLeft' || event.key === 'Backspace') && readPath().length) {
      event.preventDefault();
      go(readPath().slice(0, -1));
    }
  }, { signal: abort.signal });
  window.addEventListener('popstate', () => render(true), { signal: abort.signal });

  render();
  return () => { abort.abort(); surface.replaceChildren(); };
}
