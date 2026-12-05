// Dependency-free validation for JSON diagram specifications.
// The JSON Schema in schema/diagram.schema.json mirrors these rules for editors;
// this module is the runtime check used by the CLI and tests.
import { arrowheadShapes, backgroundPatternIds, connectorMotions, nodeMotions } from "../svg/components.js";
import { documentKeys, pageKeys, pageSpec } from "./pages.js";
import { getIcon } from "../svg/icons.js";
import { fontIds, fontRoles } from "../svg/fonts.js";
import { shapeIds, shapeDirections } from "../svg/shapes.js";
import { terminalTones, windowSystems } from "../svg/windows.js";
import { geometryIds } from "../svg/geometry.js";
import { fileFontFamily, textAligns, textColorIds, textEffectIds, textFonts, textMarkUnits, textMotionUnits, textValigns, textWeights } from "../svg/text.js";
import { formatIds } from "./formats.js";
import { hexPattern, themeKeys, themeModes } from "../svg/theme.js";
import { imageSourcePattern } from "../svg/utils.js";
import { illustrationNames } from "../svg/illustrations.js";
import { soundStyleIds } from "./sound.js";
import { isFileTrack, musicIds } from "./music.js";

export const nodeTypes = [
  "rect", "decision", "event", "database", "hexagon", "service", "person", "metric", "entity",
  ...shapeIds,
  "window", "terminal", "table",
  ...geometryIds,
  "text", "icon", "image", "illustration", "chart", "data-table", "matrix", "raci", "roster",
];
export const imageFits = ["contain", "cover"];
export { illustrationNames };
export { themeKeys, themeModes };
export const chartKinds = ["bar", "line", "area", "donut", "progress"];
export const iconVariants = ["tile", "badge", "plain"];
export const gridTableTypes = ["data-table", "matrix", "raci"];
export const rosterStatuses = ["active", "away"];
export const textFontNames = Object.keys(textFonts);
export { textAligns, textColorIds, textEffectIds, textMarkUnits, textMotionUnits, textValigns, textWeights, formatIds };
export const nodeSystems = windowSystems;
export const nodeDirections = shapeDirections;
export const nodeSides = ["left", "right"];
export const fontRoleNames = Object.keys(fontRoles);
export { fontIds, terminalTones };
export const nodeStatuses = ["active", "warning", "error"];
export const nodeKinds = ["api", "worker", "gateway", "queue", "auth", "cache", "database", "monitoring", "service"];
export const edgePorts = ["auto", "top", "right", "bottom", "left"];
export const textAnchors = ["start", "middle", "end"];
export const arrowTones = ["accent", "muted", "danger", "warning", "info"];
export const arrowPositions = ["start", "end", "both", "none"];
export const motionPresets = ["build"];
export const linkPattern = /^(https?:|mailto:|#)/i;
export const nodeAnimations = nodeMotions.map((motion) => motion.id);

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const isString = (value) => typeof value === "string";

function fail(errors, path, message) {
  errors.push(`${path}: ${message}`);
}

function checkOptionalNumber(value, path, errors, { min = -Infinity, max = Infinity } = {}) {
  if (value === undefined) return;
  if (!isNumber(value)) return fail(errors, path, "must be a finite number");
  if (value < min) fail(errors, path, `must be >= ${min}`);
  if (value > max) fail(errors, path, `must be <= ${max}`);
}

function checkOptionalString(value, path, errors) {
  if (value !== undefined && !isString(value)) fail(errors, path, "must be a string");
}

function checkOptionalBoolean(value, path, errors) {
  if (value !== undefined && typeof value !== "boolean") fail(errors, path, "must be a boolean");
}

function checkEnum(value, path, errors, allowed) {
  if (value !== undefined && !allowed.includes(value)) {
    fail(errors, path, `must be one of ${allowed.join(", ")}`);
  }
}

function checkArrowHead(value, path, errors) {
  if (value === undefined || value === null || typeof value === "boolean") return;
  if (!isString(value)) return fail(errors, path, "must be a boolean, shape, tone or null");
  if (!arrowheadShapes.includes(value) && !arrowTones.includes(value)) {
    fail(errors, path, `must be a shape (${arrowheadShapes.join(", ")}) or a tone (${arrowTones.join(", ")})`);
  }
}

function checkArrow(value, path, errors) {
  if (value === undefined || typeof value === "boolean") return;
  if (isString(value)) {
    if (value === "both" || value === "start" || value === "end" || value === "none") return;
    if (arrowheadShapes.includes(value) || arrowTones.includes(value)) return;
    fail(errors, path, `must be a boolean, a shape, a tone, or one of start, end, both, none`);
    return;
  }
  if (!isObject(value)) return fail(errors, path, "must be a boolean, string or object");
  if ("start" in value || "end" in value) {
    checkArrowHead(value.start, `${path}.start`, errors);
    checkArrowHead(value.end, `${path}.end`, errors);
    return;
  }
  if (!("shape" in value) && !("at" in value)) {
    fail(errors, path, "must include shape/at or start/end");
    return;
  }
  checkArrowHead(value.shape, `${path}.shape`, errors);
  checkEnum(value.at, `${path}.at`, errors, arrowPositions);
}

function checkFields(fields, path, errors) {
  if (fields === undefined) return;
  if (!Array.isArray(fields)) return fail(errors, path, "must be an array");
  fields.forEach((field, index) => {
    const at = `${path}[${index}]`;
    if (isString(field)) return;
    if (!isObject(field)) return fail(errors, at, "must be a string or field object");
    if (!isString(field.name) || !field.name.trim()) fail(errors, `${at}.name`, "is required");
    checkOptionalString(field.type, `${at}.type`, errors);
    if (field.key !== undefined && (!isString(field.key) || !field.key.trim())) {
      fail(errors, `${at}.key`, "must be a non-empty string");
    }
  });
}

function checkLines(lines, path, errors) {
  if (lines === undefined) return;
  if (!Array.isArray(lines)) return fail(errors, path, "must be an array");
  lines.forEach((line, index) => {
    const at = `${path}[${index}]`;
    if (isString(line)) return;
    if (!isObject(line)) return fail(errors, at, "must be a string or a line object");
    const kinds = ["text", "command", "banner"].filter((key) => key in line);
    if (kinds.length !== 1) return fail(errors, at, "must include exactly one of text, command or banner");
    if (!isString(line[kinds[0]])) fail(errors, `${at}.${kinds[0]}`, "must be a string");
    checkEnum(line.tone, `${at}.tone`, errors, terminalTones);
    checkOptionalString(line.prompt, `${at}.prompt`, errors);
  });
}

function checkRows(rows, path, errors) {
  if (rows === undefined) return;
  if (!Array.isArray(rows)) return fail(errors, path, "must be an array");
  rows.forEach((row, index) => {
    const at = `${path}[${index}]`;
    if (Array.isArray(row)) {
      if (row.length !== 2 || !isString(row[0])) fail(errors, at, "must be a [key, value] pair");
      return;
    }
    if (!isObject(row)) return fail(errors, at, "must be a [key, value] pair or an object");
    if (!isString(row.key) || !row.key.trim()) fail(errors, `${at}.key`, "is required");
    checkOptionalBoolean(row.accent, `${at}.accent`, errors);
  });
}

function checkMarks(marks, path, errors) {
  if (marks === undefined) return;
  if (!Array.isArray(marks)) return fail(errors, path, "must be an array");
  marks.forEach((mark, index) => {
    const at = `${path}[${index}]`;
    if (!isObject(mark)) return fail(errors, at, "must be an object");
    if (mark.match !== undefined) {
      if (!isString(mark.match) || !mark.match.trim()) fail(errors, `${at}.match`, "must be a non-empty string");
    } else {
      checkEnum(mark.unit ?? "word", `${at}.unit`, errors, textMarkUnits);
      if (!Number.isInteger(mark.index) || mark.index < 0) fail(errors, `${at}.index`, "must be an integer >= 0 (or use match)");
    }
    checkEnum(mark.color, `${at}.color`, errors, textColorIds);
    checkEnum(mark.weight, `${at}.weight`, errors, textWeights);
    if (mark.color === undefined && mark.weight === undefined) fail(errors, at, "must set color or weight");
  });
}

function checkTextMotion(motion, path, errors) {
  if (motion === undefined || motion === null || motion === false) return;
  if (isString(motion)) return checkEnum(motion, path, errors, textMotionUnits);
  if (!isObject(motion)) return fail(errors, path, "must be a unit name or an object");
  if (motion.by === undefined) fail(errors, `${path}.by`, "is required");
  checkEnum(motion.by, `${path}.by`, errors, textMotionUnits);
  checkEnum(motion.effect, `${path}.effect`, errors, textEffectIds);
  checkOptionalNumber(motion.step, `${path}.step`, errors, { min: 0.01 });
  checkOptionalNumber(motion.delay, `${path}.delay`, errors, { min: 0 });
  checkOptionalNumber(motion.duration, `${path}.duration`, errors, { min: 0.01 });
}

function checkStrings(value, path, errors) {
  if (value === undefined) return;
  if (!Array.isArray(value)) return fail(errors, path, "must be an array of strings");
  value.forEach((item, index) => {
    if (!isString(item)) fail(errors, `${path}[${index}]`, "must be a string");
  });
}

function checkContent(node, at, errors) {
  const type = node.type;
  if (type === "text") {
    checkOptionalNumber(node.size, `${at}.size`, errors, { min: 6 });
    checkEnum(node.weight, `${at}.weight`, errors, textWeights);
    if (!fileFontFamily(node.font)) checkEnum(node.font, `${at}.font`, errors, textFontNames);
    checkEnum(node.color, `${at}.color`, errors, textColorIds);
    checkEnum(node.align, `${at}.align`, errors, textAligns);
    checkEnum(node.valign, `${at}.valign`, errors, textValigns);
    checkOptionalNumber(node.lineHeight, `${at}.lineHeight`, errors, { min: 0.8 });
    checkOptionalNumber(node.tracking, `${at}.tracking`, errors);
    checkOptionalBoolean(node.uppercase, `${at}.uppercase`, errors);
  }
  checkMarks(node.marks, `${at}.marks`, errors);
  checkTextMotion(node.textMotion, `${at}.textMotion`, errors);
  if (type === "icon" && node.icon === undefined) fail(errors, `${at}.icon`, "is required for an icon node");
  if (type === "image" && node.src === undefined) fail(errors, `${at}.src`, "is required for an image node");
  if (node.src !== undefined && (!isString(node.src) || !imageSourcePattern.test(node.src))) {
    fail(errors, `${at}.src`, "must be a base64 data:image URI (png, jpeg, gif, webp, svg+xml) or an https link");
  }
  if (type === "illustration" && node.art === undefined) fail(errors, `${at}.art`, "is required for an illustration node");
  checkEnum(node.art, `${at}.art`, errors, illustrationNames);
  checkOptionalBoolean(node.draw, `${at}.draw`, errors);
  checkOptionalBoolean(node.live, `${at}.live`, errors);
  checkOptionalBoolean(node.grow, `${at}.grow`, errors);
  if (node.ports !== undefined && (!Array.isArray(node.ports) || !node.ports.every((value) => Number.isInteger(value) && value >= 1 && value <= 96))) {
    fail(errors, `${at}.ports`, "must be a list of port numbers from 1 to 96");
  }
  checkEnum(node.fit, `${at}.fit`, errors, imageFits);
  checkOptionalBoolean(node.border, `${at}.border`, errors);
  checkEnum(node.variant, `${at}.variant`, errors, iconVariants);
  checkOptionalBoolean(node.caption, `${at}.caption`, errors);
  checkEnum(node.chart, `${at}.chart`, errors, chartKinds);
  if (node.values !== undefined) {
    if (!Array.isArray(node.values)) fail(errors, `${at}.values`, "must be an array");
    else node.values.forEach((value, index) => {
      const ok = isNumber(value) || (Array.isArray(value) && value.every(isNumber));
      if (!ok) fail(errors, `${at}.values[${index}]`, "must be a number or an array of numbers");
    });
  }
  if (type === "chart" && !(Array.isArray(node.values) && node.values.length)) fail(errors, `${at}.values`, "must be a non-empty array for a chart node");
  checkStrings(node.labels, `${at}.labels`, errors);
  checkOptionalNumber(node.max, `${at}.max`, errors, { min: 0 });
  if (node.center !== undefined && !isString(node.center) && !isNumber(node.center)) fail(errors, `${at}.center`, "must be a string or a number");
  checkStrings(node.columns, `${at}.columns`, errors);
  if (gridTableTypes.includes(type) && !(Array.isArray(node.columns) && node.columns.length >= 2)) {
    fail(errors, `${at}.columns`, "needs at least two headers");
  }
  if (node.data !== undefined) {
    if (!Array.isArray(node.data)) fail(errors, `${at}.data`, "must be an array of rows");
    else node.data.forEach((row, index) => {
      if (!Array.isArray(row) || !row.every((value) => isString(value) || isNumber(value) || typeof value === "boolean")) {
        fail(errors, `${at}.data[${index}]`, "must be an array of strings, numbers or booleans");
      }
    });
  }
  if (node.highlight !== undefined && (!Number.isInteger(node.highlight) || node.highlight < 0)) fail(errors, `${at}.highlight`, "must be an integer >= 0");
  checkOptionalBoolean(node.legend, `${at}.legend`, errors);
  if (node.people !== undefined) {
    if (!Array.isArray(node.people)) fail(errors, `${at}.people`, "must be an array");
    else node.people.forEach((person, index) => {
      const where = `${at}.people[${index}]`;
      if (!isObject(person)) return fail(errors, where, "must be an object");
      if (!isString(person.name) || !person.name.trim()) fail(errors, `${where}.name`, "is required");
      for (const key of ["role", "team", "location"]) checkOptionalString(person[key], `${where}.${key}`, errors);
      checkEnum(person.status, `${where}.status`, errors, rosterStatuses);
      checkOptionalBoolean(person.lead, `${where}.lead`, errors);
    });
  }
}

function checkInfo(item, at, errors) {
  checkOptionalString(item.info, `${at}.info`, errors);
}

/**
 * Validate a diagram specification, or a document with `pages`, before
 * rendering. Returns `{ ok, errors }`; errors are human-readable paths
 * (`pages[1].nodes[0].label: is required`).
 */
export function validateSpec(spec) {
  if (!isObject(spec) || spec.pages === undefined) return validateSheet(spec);
  const errors = [];
  if (!Array.isArray(spec.pages) || spec.pages.length === 0) {
    fail(errors, "pages", "must be a non-empty array");
    return { ok: false, errors };
  }
  for (const key of pageKeys) {
    if (spec[key] !== undefined) fail(errors, key, "belongs inside a page when the document has pages");
  }
  const shared = new Set();
  spec.pages.forEach((page, index) => {
    const at = `pages[${index}]`;
    if (!isObject(page)) return fail(errors, at, "must be an object");
    for (const key of documentKeys) {
      if (page[key] !== undefined) fail(errors, `${at}.${key}`, "is shared by every page; set it on the document");
    }
    if (page.name !== undefined && (!isString(page.name) || !page.name.trim())) fail(errors, `${at}.name`, "must be a non-empty string");
    for (const problem of validateSheet(pageSpec(spec, index)).errors) {
      // Errors in shared fields are reported once, at the top level.
      if (documentKeys.some((key) => problem === key || problem.startsWith(`${key}:`) || problem.startsWith(`${key}.`))) shared.add(problem);
      else errors.push(`${at}.${problem}`);
    }
  });
  return { ok: errors.length + shared.size === 0, errors: [...shared, ...errors] };
}

function validateSheet(spec) {
  const errors = [];
  if (!isObject(spec)) return { ok: false, errors: ["spec: must be an object"] };

  if (!isString(spec.title) || !spec.title.trim()) fail(errors, "title", "is required");
  checkOptionalString(spec.description, "description", errors);
  checkOptionalString(spec.lang, "lang", errors);
  checkOptionalNumber(spec.width, "width", errors, { min: 1 });
  checkOptionalNumber(spec.height, "height", errors, { min: 1 });
  checkOptionalNumber(spec.videoDuration, "videoDuration", errors, { min: 1, max: 120 });
  if (spec.background !== undefined) {
    const pattern = isObject(spec.background) ? spec.background.pattern : spec.background;
    if (!backgroundPatternIds.includes(pattern)) fail(errors, "background", `must be one of ${backgroundPatternIds.join(", ")}, or { pattern, size }`);
    if (isObject(spec.background)) {
      checkOptionalNumber(spec.background.size, "background.size", errors, { min: 8, max: 200 });
      for (const key of Object.keys(spec.background)) if (!["pattern", "size"].includes(key)) fail(errors, `background.${key}`, "unknown setting; use pattern or size");
    }
  }
  if (spec.fonts !== undefined && spec.fonts !== null) {
    if (!isObject(spec.fonts)) {
      fail(errors, "fonts", "must be an object");
    } else {
      for (const [role, id] of Object.entries(spec.fonts)) {
        if (!fontRoleNames.includes(role)) fail(errors, `fonts.${role}`, `unknown role; use one of ${fontRoleNames.join(", ")}`);
        else checkEnum(id, `fonts.${role}`, errors, fontIds);
      }
    }
  }
  if (spec.theme !== undefined && spec.theme !== null) {
    if (!isObject(spec.theme)) {
      fail(errors, "theme", "must be an object");
    } else {
      for (const [key, value] of Object.entries(spec.theme)) {
        if (key === "mode") checkEnum(value, "theme.mode", errors, themeModes);
        else if (!themeKeys.includes(key)) fail(errors, `theme.${key}`, `unknown colour; use one of ${themeKeys.join(", ")}`);
        else if (!isString(value) || !hexPattern.test(value)) fail(errors, `theme.${key}`, "must be a #RRGGBB colour");
      }
    }
  }
  if (spec.motion !== undefined && spec.motion !== null && spec.motion !== false) {
    if (isString(spec.motion)) {
      checkEnum(spec.motion, "motion", errors, motionPresets);
    } else if (!isObject(spec.motion)) {
      fail(errors, "motion", "must be a preset name or an object");
    } else {
      if (spec.motion.preset === undefined) fail(errors, "motion.preset", "is required");
      checkEnum(spec.motion.preset, "motion.preset", errors, motionPresets);
      checkOptionalNumber(spec.motion.step, "motion.step", errors, { min: 0.1 });
      checkOptionalNumber(spec.motion.start, "motion.start", errors, { min: 0 });
    }
  }

  const rawNodes = spec.nodes;
  if (!Array.isArray(rawNodes) || rawNodes.length === 0) {
    fail(errors, "nodes", "must be a non-empty array");
  }
  const ids = new Set();
  if (Array.isArray(rawNodes)) {
    rawNodes.forEach((node, index) => {
      const at = `nodes[${index}]`;
      if (!isObject(node)) return fail(errors, at, "must be an object");
      if (!isString(node.id) || !node.id.trim()) {
        fail(errors, `${at}.id`, "is required");
      } else if (ids.has(node.id)) {
        fail(errors, `${at}.id`, `duplicate id "${node.id}"`);
      } else {
        ids.add(node.id);
      }
      if (!isString(node.label) || !node.label.trim()) fail(errors, `${at}.label`, "is required");
      checkEnum(node.type, `${at}.type`, errors, nodeTypes);
      checkOptionalNumber(node.x, `${at}.x`, errors);
      checkOptionalNumber(node.y, `${at}.y`, errors);
      checkOptionalNumber(node.width, `${at}.width`, errors, { min: 24 });
      checkOptionalNumber(node.height, `${at}.height`, errors, { min: 24 });
      checkOptionalBoolean(node.accent, `${at}.accent`, errors);
      checkOptionalString(node.subtitle, `${at}.subtitle`, errors);
      checkOptionalString(node.technology, `${at}.technology`, errors);
      checkOptionalString(node.tag, `${at}.tag`, errors);
      checkEnum(node.kind, `${at}.kind`, errors, nodeKinds);
      checkEnum(node.status, `${at}.status`, errors, nodeStatuses);
      if (node.icon !== undefined) {
        if (!isString(node.icon)) fail(errors, `${at}.icon`, "must be a string");
        else if (!getIcon(node.icon)) fail(errors, `${at}.icon`, `unknown icon "${node.icon}"`);
      }
      checkFields(node.fields, `${at}.fields`, errors);
      checkRows(node.rows, `${at}.rows`, errors);
      checkLines(node.lines, `${at}.lines`, errors);
      checkEnum(node.os, `${at}.os`, errors, nodeSystems);
      checkOptionalBoolean(node.typing, `${at}.typing`, errors);
      checkOptionalNumber(node.speed, `${at}.speed`, errors, { min: 1 });
      checkOptionalString(node.prompt, `${at}.prompt`, errors);
      checkEnum(node.direction, `${at}.direction`, errors, nodeDirections);
      checkEnum(node.side, `${at}.side`, errors, nodeSides);
      if (node.animate !== undefined && node.animate !== null && node.animate !== false) {
        checkEnum(node.animate, `${at}.animate`, errors, nodeAnimations);
      }
      checkOptionalNumber(node.delay, `${at}.delay`, errors, { min: 0 });
      checkOptionalBoolean(node.sound, `${at}.sound`, errors);
      checkOptionalNumber(node.duration, `${at}.duration`, errors, { min: 0.1, max: 30 });
      checkOptionalNumber(node.textScale, `${at}.textScale`, errors, { min: 0.5, max: 4 });
      checkContent(node, at, errors);
      checkInfo(node, at, errors);
      checkRows(node.details, `${at}.details`, errors);
      if (node.href !== undefined && (!isString(node.href) || !linkPattern.test(node.href))) {
        fail(errors, `${at}.href`, "must be an http, https, mailto or # link");
      }
    });
  }

  if (spec.edges !== undefined) {
    if (!Array.isArray(spec.edges)) {
      fail(errors, "edges", "must be an array");
    } else {
      spec.edges.forEach((edge, index) => {
        const at = `edges[${index}]`;
        if (!isObject(edge)) return fail(errors, at, "must be an object");
        if (!isString(edge.from) || !edge.from.trim()) fail(errors, `${at}.from`, "is required");
        else if (!ids.has(edge.from)) fail(errors, `${at}.from`, `unknown node "${edge.from}"`);
        if (!isString(edge.to) || !edge.to.trim()) fail(errors, `${at}.to`, "is required");
        else if (!ids.has(edge.to)) fail(errors, `${at}.to`, `unknown node "${edge.to}"`);
        checkOptionalString(edge.label, `${at}.label`, errors);
        checkInfo(edge, at, errors);
        checkEnum(edge.fromPort, `${at}.fromPort`, errors, edgePorts);
        checkEnum(edge.toPort, `${at}.toPort`, errors, edgePorts);
        checkOptionalBoolean(edge.accent, `${at}.accent`, errors);
        checkOptionalBoolean(edge.dashed, `${at}.dashed`, errors);
        checkArrow(edge.arrow, `${at}.arrow`, errors);
        checkOptionalString(edge.color, `${at}.color`, errors);
        if (edge.animate !== undefined && edge.animate !== null && edge.animate !== false) {
          if (!isString(edge.animate) || !connectorMotions.some((motion) => motion.id === edge.animate)) {
            fail(errors, `${at}.animate`, `must be one of ${connectorMotions.map((motion) => motion.id).join(", ")}`);
          }
        }
        checkOptionalNumber(edge.delay, `${at}.delay`, errors, { min: 0 });
        checkOptionalNumber(edge.duration, `${at}.duration`, errors, { min: 0.1 });
        checkOptionalBoolean(edge.sound, `${at}.sound`, errors);
        checkOptionalNumber(edge.textScale, `${at}.textScale`, errors, { min: 0.5, max: 4 });
        checkOptionalNumber(edge.thickness, `${at}.thickness`, errors, { min: 0.5, max: 12 });
        if (edge.neon !== undefined && edge.neon !== false && edge.neon !== true && !["accent", "accentSecondary", "text", "lineStrong"].includes(edge.neon)) {
          fail(errors, `${at}.neon`, "must be true, false or one of accent, accentSecondary, text, lineStrong");
        }
        if (edge.points !== undefined) {
          if (!Array.isArray(edge.points) || edge.points.length < 2) {
            fail(errors, `${at}.points`, "must contain at least two [x, y] points");
          } else {
            edge.points.forEach((point, pointIndex) => {
              if (!Array.isArray(point) || point.length !== 2 || !isNumber(point[0]) || !isNumber(point[1])) {
                fail(errors, `${at}.points[${pointIndex}]`, "must be [x, y] with finite numbers");
              }
            });
          }
        }
        if (edge.labelPosition !== undefined) {
          if (!isObject(edge.labelPosition)) {
            fail(errors, `${at}.labelPosition`, "must be an object");
          } else {
            checkOptionalNumber(edge.labelPosition.x, `${at}.labelPosition.x`, errors);
            checkOptionalNumber(edge.labelPosition.y, `${at}.labelPosition.y`, errors);
            checkOptionalNumber(edge.labelPosition.dx, `${at}.labelPosition.dx`, errors);
            checkOptionalNumber(edge.labelPosition.dy, `${at}.labelPosition.dy`, errors);
            checkEnum(edge.labelPosition.anchor, `${at}.labelPosition.anchor`, errors, textAnchors);
          }
        }
      });
    }
  }

  if (spec.groups !== undefined) {
    if (!Array.isArray(spec.groups)) {
      fail(errors, "groups", "must be an array");
    } else {
      spec.groups.forEach((group, index) => {
        const at = `groups[${index}]`;
        if (!isObject(group)) return fail(errors, at, "must be an object");
        if (!isString(group.label) || !group.label.trim()) fail(errors, `${at}.label`, "is required");
        checkOptionalNumber(group.x, `${at}.x`, errors);
        checkOptionalNumber(group.y, `${at}.y`, errors);
        checkOptionalNumber(group.width, `${at}.width`, errors, { min: 1 });
        checkOptionalNumber(group.height, `${at}.height`, errors, { min: 1 });
        checkOptionalBoolean(group.accent, `${at}.accent`, errors);
        checkInfo(group, at, errors);
      });
    }
  }

  if (spec.annotations !== undefined) {
    if (!Array.isArray(spec.annotations)) {
      fail(errors, "annotations", "must be an array");
    } else {
      spec.annotations.forEach((annotation, index) => {
        const at = `annotations[${index}]`;
        if (!isObject(annotation)) return fail(errors, at, "must be an object");
        if (!isString(annotation.text) || !annotation.text.trim()) fail(errors, `${at}.text`, "is required");
        checkOptionalNumber(annotation.x, `${at}.x`, errors);
        checkOptionalNumber(annotation.y, `${at}.y`, errors);
        checkOptionalNumber(annotation.size, `${at}.size`, errors, { min: 1 });
        checkOptionalBoolean(annotation.mono, `${at}.mono`, errors);
        checkOptionalBoolean(annotation.accent, `${at}.accent`, errors);
        checkEnum(annotation.anchor, `${at}.anchor`, errors, textAnchors);
        checkOptionalString(annotation.tracking, `${at}.tracking`, errors);
      });
    }
  }

  if (spec.legend !== undefined) {
    if (!isObject(spec.legend)) {
      fail(errors, "legend", "must be an object");
    } else {
      checkOptionalNumber(spec.legend.x, "legend.x", errors);
      checkOptionalNumber(spec.legend.y, "legend.y", errors);
      checkEnum(spec.legend.direction, "legend.direction", errors, ["horizontal", "vertical"]);
      if (!Array.isArray(spec.legend.items) || spec.legend.items.length === 0) {
        fail(errors, "legend.items", "must be a non-empty array");
      } else {
        spec.legend.items.forEach((item, index) => {
          const at = `legend.items[${index}]`;
          if (!isObject(item)) return fail(errors, at, "must be an object");
          if (!isString(item.label) || !item.label.trim()) fail(errors, `${at}.label`, "is required");
          checkOptionalString(item.color, `${at}.color`, errors);
          checkOptionalString(item.dash, `${at}.dash`, errors);
        });
      }
    }
  }

  if (spec.slides !== undefined) {
    if (!Array.isArray(spec.slides)) {
      fail(errors, "slides", "must be an array");
    } else {
      spec.slides.forEach((slide, index) => {
        const at = `slides[${index}]`;
        if (!isObject(slide)) return fail(errors, at, "must be an object");
        if (!isString(slide.title) || !slide.title.trim()) fail(errors, `${at}.title`, "is required");
        checkOptionalString(slide.notes, `${at}.notes`, errors);
        if (slide.focus !== undefined) {
          if (!Array.isArray(slide.focus)) {
            fail(errors, `${at}.focus`, "must be an array of node ids");
          } else {
            slide.focus.forEach((id, focusIndex) => {
              if (!isString(id) || !ids.has(id)) fail(errors, `${at}.focus[${focusIndex}]`, `unknown node "${id}"`);
            });
          }
        }
      });
    }
  }

  if (spec.presentation !== undefined) {
    if (!isObject(spec.presentation)) {
      fail(errors, "presentation", "must be an object");
    } else {
      checkOptionalBoolean(spec.presentation.progressive, "presentation.progressive", errors);
      checkOptionalBoolean(spec.presentation.loop, "presentation.loop", errors);
      checkOptionalBoolean(spec.presentation.animate, "presentation.animate", errors);
      checkOptionalNumber(spec.presentation.autoplay, "presentation.autoplay", errors, { min: 2 });
    }
  }

  if (spec.sound !== undefined && typeof spec.sound !== "boolean") {
    if (!isObject(spec.sound)) {
      fail(errors, "sound", "must be true, false or an object");
    } else {
      checkOptionalBoolean(spec.sound.enabled, "sound.enabled", errors);
      checkOptionalNumber(spec.sound.volume, "sound.volume", errors, { min: 0, max: 1 });
      if (spec.sound.style !== undefined && !soundStyleIds.includes(spec.sound.style)) fail(errors, "sound.style", `must be one of: ${soundStyleIds.join(", ")}`);
      checkOptionalBoolean(spec.sound.typing, "sound.typing", errors);
      for (const key of Object.keys(spec.sound)) if (!["enabled", "volume", "style", "typing"].includes(key)) fail(errors, `sound.${key}`, "unknown setting; use enabled, volume, style or typing");
    }
  }

  if (spec.music !== undefined && spec.music !== null) {
    const tracks = `must be one of: ${musicIds.join(", ")}, or "file:Name" for your own audio file`;
    const known = (track) => musicIds.includes(track) || isFileTrack(track);
    if (typeof spec.music === "string") {
      if (!known(spec.music)) fail(errors, "music", tracks);
    } else if (!isObject(spec.music)) {
      fail(errors, "music", "must be a track name or an object");
    } else {
      if (!known(spec.music.track)) fail(errors, "music.track", tracks);
      checkOptionalNumber(spec.music.volume, "music.volume", errors, { min: 0, max: 1 });
      checkOptionalBoolean(spec.music.enabled, "music.enabled", errors);
      for (const key of Object.keys(spec.music)) if (!["track", "volume", "enabled"].includes(key)) fail(errors, `music.${key}`, "unknown setting; use track, volume or enabled");
    }
  }

  return { ok: errors.length === 0, errors };
}
