// Tidy tree layout for org charts and other hierarchies.
//
// The generator places nodes where the specification says. This helper is the
// one exception a person asks for by name: it reads the edges as
// parent → child links and returns a specification with new coordinates.
import { toNumber } from "../svg/utils.js";

const clone = (value) => JSON.parse(JSON.stringify(value));

/**
 * Arrange the nodes that take part in a hierarchy as a top-down tree.
 * Parents are centred over their children, siblings keep their order in
 * `edges`, and nodes without any link stay where they are.
 *
 * Options: `gapX` between siblings, `gapY` between levels, `top` for the first
 * level, `margin` around the tree, `ports` to send reporting lines from the
 * bottom of the parent to the top of the child, `grow` to enlarge the canvas
 * when the tree does not fit.
 */
export function layoutTree(spec, { gapX = 40, gapY = 96, top = null, margin = 64, ports = true, grow = true } = {}) {
  const next = clone(spec);
  const nodes = Array.isArray(next.nodes) ? next.nodes : [];
  const edges = Array.isArray(next.edges) ? next.edges : [];
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const children = new Map();
  const parentOf = new Map();
  const linked = new Set();
  for (const edge of edges) {
    if (!byId.has(edge.from) || !byId.has(edge.to) || edge.from === edge.to) continue;
    linked.add(edge.from);
    linked.add(edge.to);
    if (parentOf.has(edge.to)) continue; // the first parent wins; later links are cross-references
    // Refuse a link that would close a cycle.
    let cursor = edge.from;
    let cycle = false;
    while (cursor !== undefined) {
      if (cursor === edge.to) { cycle = true; break; }
      cursor = parentOf.get(cursor);
    }
    if (cycle) continue;
    parentOf.set(edge.to, edge.from);
    if (!children.has(edge.from)) children.set(edge.from, []);
    children.get(edge.from).push(edge.to);
  }
  const roots = nodes.filter((node) => linked.has(node.id) && !parentOf.has(node.id)).map((node) => node.id);
  if (!roots.length) return next;

  const width = (id) => Math.max(24, toNumber(byId.get(id).width, 180));
  const height = (id) => Math.max(24, toNumber(byId.get(id).height, 64));
  const span = new Map();
  const measure = (id) => {
    const kids = children.get(id) || [];
    const inner = kids.reduce((sum, kid) => sum + measure(kid), 0) + Math.max(0, kids.length - 1) * gapX;
    const value = Math.max(width(id), inner);
    span.set(id, value);
    return value;
  };
  const levelHeight = new Map();
  const depthOf = new Map();
  const mark = (id, depth) => {
    depthOf.set(id, depth);
    levelHeight.set(depth, Math.max(levelHeight.get(depth) || 0, height(id)));
    for (const kid of children.get(id) || []) mark(kid, depth + 1);
  };
  for (const root of roots) { measure(root); mark(root, 0); }

  const startY = top === null ? Math.min(...roots.map((id) => toNumber(byId.get(id).y, margin))) : top;
  const levelY = new Map();
  let cursorY = startY;
  for (const depth of [...levelHeight.keys()].sort((a, b) => a - b)) {
    levelY.set(depth, cursorY);
    cursorY += levelHeight.get(depth) + gapY;
  }
  const place = (id, left) => {
    const node = byId.get(id);
    const kids = children.get(id) || [];
    const inner = kids.reduce((sum, kid) => sum + span.get(kid), 0) + Math.max(0, kids.length - 1) * gapX;
    let cursorX = left + (span.get(id) - inner) / 2;
    for (const kid of kids) {
      place(kid, cursorX);
      cursorX += span.get(kid) + gapX;
    }
    node.x = Math.round(left + (span.get(id) - width(id)) / 2);
    node.y = Math.round(levelY.get(depthOf.get(id)));
  };
  const total = roots.reduce((sum, root) => sum + span.get(root), 0) + (roots.length - 1) * gapX * 2;
  const canvasWidth = toNumber(next.width, 1100);
  const needed = total + margin * 2;
  if (grow && needed > canvasWidth) next.width = Math.ceil(needed);
  let cursorX = Math.max(margin, (toNumber(next.width, 1100) - total) / 2);
  for (const root of roots) {
    place(root, cursorX);
    cursorX += span.get(root) + gapX * 2;
  }
  const bottom = cursorY - gapY + margin;
  if (grow && bottom > toNumber(next.height, 680)) next.height = Math.ceil(bottom);

  for (const edge of edges) {
    if (parentOf.get(edge.to) !== edge.from) continue;
    delete edge.points;
    delete edge.labelPosition;
    if (ports) {
      edge.fromPort = "bottom";
      edge.toPort = "top";
    }
  }
  return next;
}
