import { rect, connector, text, svg, group, theme, tag, connectorMotions, motionTiming } from "./components.js";
import { icon, iconTile } from "./icons.js";
import { escapeXml, wrapText } from "./utils.js";

/** Person node with name, role and optional initials/status/icon. */
export function personCard(x, y, {
  name = "Name",
  role = "Role",
  initials = "",
  status = null,
  width = 210,
  height = 84,
  accent = false,
  icon: iconName = null,
} = {}) {
  const stroke = accent ? theme.accent : theme.line;
  const avatar = initials || name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  const statusColor = status === "active" ? theme.accent : status === "warning" ? theme.warning : theme.line;
  const nameLines = wrapText(name, { maxChars: Math.floor((width - 62) / 8), maxLines: 1 });
  const roleLines = wrapText(role, { maxChars: Math.floor((width - 62) / 6.2), maxLines: 2 });
  const avatarMarkup = iconName
    ? iconTile(x + 12, y + 16, { name: iconName, size: 38, iconSize: 22, accent })
    : `<circle cx="${x + 27}" cy="${y + 29}" r="16" fill="${theme.surfaceRaised}" stroke="${stroke}"/><text x="${x + 27}" y="${y + 33}" fill="${theme.text}" font-size="10" font-weight="700" text-anchor="middle" font-family="var(--dt-font-mono)">${escapeXml(avatar)}</text>`;
  return `<g><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10" fill="${theme.surface}" stroke="${stroke}" stroke-width="1.5"/>${accent ? `<rect x="${x}" y="${y + 10}" width="4" height="${height - 20}" rx="2" fill="${theme.accent}"/>` : ""}${avatarMarkup}<text x="${x + 52}" y="${y + 30}" fill="${theme.text}" font-size="13" font-weight="600" font-family="var(--dt-font-body)">${escapeXml(nameLines[0])}</text>${roleLines.map((line, index) => `<text x="${x + 52}" y="${y + 50 + index * 13}" fill="${theme.textMuted}" font-size="11" font-family="var(--dt-font-body)">${escapeXml(line)}</text>`).join("")}<circle cx="${x + width - 15}" cy="${y + 15}" r="4" fill="${statusColor}"/></g>`;
}

export function teamCard(x, y, {
  name = "Team",
  owner = "",
  members = "",
  width = 220,
  height = 100,
  accent = false,
  icon: iconName = "team",
  caption = null,
} = {}) {
  const stroke = accent ? theme.accent : theme.line;
  const hasIcon = Boolean(iconName);
  const textX = hasIcon ? x + 56 : x + 16;
  const parts = [
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="9" fill="${theme.surface}" stroke="${stroke}" stroke-width="1.5"/>`,
    `<rect x="${x}" y="${y + 8}" width="4" height="${height - 16}" rx="2" fill="${accent ? theme.accent : theme.line}"/>`,
    text(textX, y + 29, name, { size: 14, weight: 600 }),
  ];
  if (hasIcon) parts.push(iconTile(x + 14, y + 17, { name: iconName, size: 30, iconSize: 18, accent }));
  if (owner) parts.push(text(textX, y + 50, owner, { size: 11, fill: theme.textMuted }));
  if (members) parts.push(text(textX, y + 73, members, { size: 10, fill: theme.textMuted, family: "var(--dt-font-mono)" }));
  if (caption) parts.push(tag(x + 14, y + height - 32, caption, { color: accent ? theme.accent : theme.textMuted, stroke: accent ? theme.accent : theme.line }));
  return `<g>${parts.join("")}</g>`;
}

/**
 * Trunk-and-branch connector from one parent to a row of children.
 * `animate` accepts the connector motions; `true` means `"draw"`, the
 * structural motion. Motion always runs from the parent towards the children.
 */
export function hierarchyConnector(parentX, parentY, childCenters, childY, {
  color = theme.line,
  trunkY = (parentY + childY) / 2,
  arrow = false,
  animate = null,
  duration = null,
  delay = null,
} = {}) {
  const minX = Math.min(...childCenters);
  const maxX = Math.max(...childCenters);
  const motion = animate === true ? "draw" : connectorMotions.some((item) => item.id === animate) ? animate : null;
  const timing = motion ? motionTiming({ duration, delay }) : null;
  const timingAttr = timing ? ` style="${timing}"` : "";
  const structure = `<path d="M${parentX} ${parentY} V${trunkY}" fill="none" stroke="${color}" stroke-width="1.5"/><path d="M${minX} ${trunkY} H${maxX}" fill="none" stroke="${color}" stroke-width="1.5"/>${childCenters.map((x) => `<path d="M${x} ${trunkY} V${childY}" fill="none" stroke="${color}" stroke-width="1.5"/>`).join("")}`;
  const heads = (headClass = "") => (arrow
    ? childCenters.map((x) => `<path${headClass} d="M${x - 3.5} ${childY - 6} L${x} ${childY} L${x + 3.5} ${childY - 6}" fill="none" stroke="${color}" stroke-width="1.4"/>`).join("")
    : "");
  if (!motion) return `<g>${structure}${heads()}</g>`;

  // One route per child, each starting at the parent, so motion reads as a
  // single signal leaving the parent and splitting at the bus.
  const routes = childCenters.map((x) => (x === parentX
    ? [[parentX, parentY], [parentX, childY]]
    : [[parentX, parentY], [parentX, trunkY], [x, trunkY], [x, childY]]));
  const lengthOf = (route) => route.slice(1).reduce((sum, point, index) => sum + Math.abs(point[0] - route[index][0]) + Math.abs(point[1] - route[index][1]), 0);
  const longest = Math.max(1, ...routes.map(lengthOf));
  const polyline = (route) => route.map((point) => point.join(",")).join(" ");

  if (motion === "draw" || motion === "dash") {
    const lines = routes.map((route) => connector(route, { color, arrow: false, width: 1.5, animate: motion, duration, delay })).join("");
    return `<g>${lines}${heads(motion === "draw" ? ` class="dt-anim-draw-head"${timingAttr}` : "")}</g>`;
  }
  if (motion === "pulse") {
    return `<g class="dt-anim-pulse"${timingAttr}>${structure}${heads()}</g>`;
  }
  if (motion === "node") {
    const stops = [[parentX, parentY], [parentX, trunkY], ...childCenters.map((x) => [x, childY])];
    const dots = stops.map((point, index) => {
      const style = motionTiming({ duration, delay, offset: Math.min(index, 2) * 0.35 });
      return `<circle cx="${point[0]}" cy="${point[1]}" r="4" fill="${color}" class="dt-anim-node"${style ? ` style="${style}"` : ""}/>`;
    }).join("");
    return `<g>${structure}${heads()}${dots}</g>`;
  }
  // flow and travel: overlays share one scale, so pulses coincide on the
  // trunk and split at the bus. Group opacity keeps overlaps from stacking.
  const overlay = (route, width, dash) => `<polyline points="${polyline(route)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" pathLength="${Number((100 * lengthOf(route) / longest).toFixed(2))}" stroke-dasharray="${dash}" class="dt-anim-${motion}"${timingAttr}/>`;
  const overlays = motion === "flow"
    ? `<g opacity="0.24">${routes.map((route) => overlay(route, 5.5, "10 90")).join("")}</g>`
    : `<g opacity="0.18">${routes.map((route) => overlay(route, 7.5, "1 99")).join("")}</g>${routes.map((route) => overlay(route, 3.5, "1 99")).join("")}`;
  return `<g>${structure}${heads()}${overlays}</g>`;
}

/** Dotted-matrix avatar used for people nodes without photos. */
export function avatarDots(cx, cy, radius, { color = theme.textMuted } = {}) {
  const dots = [];
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      dots.push(`<circle cx="${cx - radius + column * radius}" cy="${cy - radius + row * radius}" r="1.2" fill="${color}"/>`);
    }
  }
  return `<g>${dots.join("")}</g>`;
}

export function orgChart(content, {
  width = 1100,
  height = 650,
  title = "Organization chart",
  description = "Organizational hierarchy",
} = {}) {
  return svg(content, { width, height, title, description });
}
