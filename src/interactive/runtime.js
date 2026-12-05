// Browser runtime for the interactive HTML export.
//
// `renderInteractive()` serialises this function with `toString()` and inlines
// it in the exported page, so it must stay self-contained: no imports, no
// references to module scope, and no closing script tag inside a string.
// Everything it needs arrives as JSON in `#dti-data`.

export function runtime() {
  const doc = document;
  const $ = (selector, scope = doc) => scope.querySelector(selector);
  const $$ = (selector, scope = doc) => Array.from(scope.querySelectorAll(selector));
  const data = JSON.parse($("#dti-data").textContent);
  const L = data.labels;
  const stage = $(".dti-stage");
  const svg = $("svg", stage);
  const tip = $(".dti-tip");
  const panel = $(".dti-panel");
  const deck = $(".dti-deck");
  const menu = $(".dti-menu");
  const finder = $(".dti-search");
  const help = $(".dti-help");
  const live = $(".dti-live");
  const zoomLabel = $("[data-zoom]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const W = data.width;
  const H = data.height;
  const SVG_NS = "http://www.w3.org/2000/svg";
  let still = !data.presentation.animate;
  // Motion sounds: off until the visitor turns them on (browsers need a click).
  // The background music loops under them, across slides, while sound is on.
  const sound = { on: false, playing: null, music: null };
  const STILL = "[class*=dt-anim-]{animation:none!important}.dt-anim-draw{stroke-dasharray:none!important;stroke-dashoffset:0!important;opacity:1}.dt-anim-draw-head{opacity:1}.dt-anim-flow,.dt-anim-travel,.dt-anim-type,.dt-anim-caret,.dt-anim-caret-rest{display:none}";

  const nodes = new Map(data.nodes.map((node) => [node.id, node]));
  const slides = data.slides;
  for (const node of data.nodes) node.el = $(`[data-node="${window.CSS.escape(node.id)}"]`, svg);
  for (const edge of data.edges) edge.el = $(`[data-edge="${edge.index}"]`, svg);
  for (const group of data.groups) group.el = $(`[data-group="${group.index}"]`, svg);

  for (const edge of data.edges) {
    const line = edge.el && $("polyline", edge.el);
    if (!line) continue;
    const hit = line.cloneNode(false);
    for (const name of ["marker-start", "marker-end", "class", "style", "stroke-dasharray", "stroke-dashoffset", "pathLength"]) hit.removeAttribute(name);
    hit.setAttribute("stroke", "transparent");
    hit.setAttribute("stroke-width", "18");
    hit.setAttribute("class", "dti-hit");
    edge.el.append(hit);
  }

  const state = {
    view: { x: 0, y: 0, w: W, h: H },
    hover: null,
    pin: null,
    slide: -1,
    presenting: false,
    playing: false,
    timer: 0,
    frame: 0,
    dragged: false,
    hoverTimer: 0,
  };

  // ── Small DOM helpers ───────────────────────────────────────────────────
  function el(tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const typeLabel = (node) => [node.type === "rect" ? "" : node.type, node.technology || node.kind].filter(Boolean).join(" · ").replace(/-/g, " ");
  const sameTarget = (a, b) => (!a && !b) || (a && b && a.kind === b.kind && a.id === b.id);

  // ── Camera ──────────────────────────────────────────────────────────────
  // The viewBox always has the aspect ratio of the stage, so one number
  // (pixels per diagram unit) describes the zoom.
  function stageSize() {
    const box = stage.getBoundingClientRect();
    return { left: box.left, top: box.top, w: Math.max(1, box.width), h: Math.max(1, box.height) };
  }
  function insets() {
    return {
      top: 20,
      left: 20,
      right: panel.hidden ? 20 : panel.offsetWidth + 20,
      bottom: deck.hidden ? 20 : deck.offsetHeight + 20,
    };
  }
  function frame(box, pad, maxScale) {
    const size = stageSize();
    const inset = insets();
    const safeW = Math.max(120, size.w - inset.left - inset.right);
    const safeH = Math.max(120, size.h - inset.top - inset.bottom);
    const scale = Math.min(safeW / (box.w + pad * 2), safeH / (box.h + pad * 2), maxScale || Infinity);
    return {
      x: box.x + box.w / 2 - (inset.left + safeW / 2) / scale,
      y: box.y + box.h / 2 - (inset.top + safeH / 2) / scale,
      w: size.w / scale,
      h: size.h / scale,
    };
  }
  const fullView = () => frame({ x: 0, y: 0, w: W, h: H }, 0);
  const scaleOf = (view) => stageSize().w / view.w;

  function applyView(view) {
    state.view = view;
    svg.setAttribute("viewBox", `${view.x.toFixed(2)} ${view.y.toFixed(2)} ${view.w.toFixed(2)} ${view.h.toFixed(2)}`);
    if (zoomLabel) zoomLabel.textContent = `${Math.round((scaleOf(view) / scaleOf(fullView())) * 100)}%`;
  }
  function moveTo(target, animate = true) {
    window.cancelAnimationFrame(state.frame);
    if (!animate || reduce.matches || still) return applyView(target);
    const from = state.view;
    const started = window.performance.now();
    const duration = 560;
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const tick = (now) => {
      const t = clamp((now - started) / duration, 0, 1);
      const k = ease(t);
      applyView({
        x: from.x + (target.x - from.x) * k,
        y: from.y + (target.y - from.y) * k,
        w: from.w + (target.w - from.w) * k,
        h: from.h + (target.h - from.h) * k,
      });
      if (t < 1) state.frame = window.requestAnimationFrame(tick);
    };
    state.frame = window.requestAnimationFrame(tick);
  }
  function zoomAt(factor, clientX, clientY, animate = false) {
    const size = stageSize();
    const base = scaleOf(fullView());
    const scale = scaleOf(state.view);
    const next = clamp(scale * factor, base * 0.4, base * 8);
    const px = (clientX ?? size.left + size.w / 2) - size.left;
    const py = (clientY ?? size.top + size.h / 2) - size.top;
    const ux = state.view.x + px / scale;
    const uy = state.view.y + py / scale;
    moveTo({ x: ux - px / next, y: uy - py / next, w: size.w / next, h: size.h / next }, animate);
  }
  function unionBox(ids) {
    const boxes = ids.map((id) => nodes.get(id)).filter(Boolean);
    if (!boxes.length) return null;
    const x = Math.min(...boxes.map((box) => box.x));
    const y = Math.min(...boxes.map((box) => box.y));
    const right = Math.max(...boxes.map((box) => box.x + box.width));
    const bottom = Math.max(...boxes.map((box) => box.y + box.height));
    return { x, y, w: right - x, h: bottom - y };
  }
  function fit(animate = true) {
    const slide = state.presenting ? slides[state.slide] : null;
    if (slide && slide.box) return moveTo(frame(slide.box, 24), animate);
    const box = slide && slide.focus.length ? unionBox(slide.focus) : null;
    const base = slide && slide.within ? scaleOf(frame(slide.within, 24)) : scaleOf(fullView());
    moveTo(box ? frame(box, 90, base * 1.9) : fullView(), animate);
  }
  function ensureVisible(id) {
    const node = nodes.get(id);
    if (!node) return;
    const size = stageSize();
    const inset = insets();
    const scale = scaleOf(state.view);
    const left = (node.x - state.view.x) * scale;
    const top = (node.y - state.view.y) * scale;
    const right = left + node.width * scale;
    const bottom = top + node.height * scale;
    const inside = left >= inset.left && top >= inset.top && right <= size.w - inset.right && bottom <= size.h - inset.bottom;
    if (inside) return;
    const safeW = size.w - inset.left - inset.right;
    const safeH = size.h - inset.top - inset.bottom;
    moveTo({
      x: node.x + node.width / 2 - (inset.left + safeW / 2) / scale,
      y: node.y + node.height / 2 - (inset.top + safeH / 2) / scale,
      w: state.view.w,
      h: state.view.h,
    });
  }

  // ── Emphasis: what is lit, dimmed, hidden and flowing ───────────────────
  function neighbours(id) {
    const set = new Set([id]);
    for (const edge of data.edges) {
      if (edge.from === id) set.add(edge.to);
      if (edge.to === id) set.add(edge.from);
    }
    return set;
  }
  function shownNodes() {
    if (!state.presenting || !data.presentation.progressive) return null;
    const slide = slides[state.slide];
    if (!slide || !slide.focus.length) return null;
    const shown = new Set();
    for (let index = 0; index <= state.slide; index += 1) for (const id of slides[index].focus) shown.add(id);
    return shown;
  }
  function ensureFlow(edge) {
    if (edge.flow !== undefined) return;
    edge.flow = null;
    const line = edge.el && $("polyline", edge.el);
    if (!line || $(".dt-anim-flow,.dt-anim-travel", edge.el)) return;
    const flow = line.cloneNode(false);
    for (const name of ["marker-start", "marker-end", "class", "style", "stroke-dashoffset"]) flow.removeAttribute(name);
    flow.setAttribute("stroke-width", String((parseFloat(line.getAttribute("stroke-width")) || 1.6) + 4));
    flow.setAttribute("pathLength", "100");
    flow.setAttribute("stroke-dasharray", "10 90");
    flow.setAttribute("opacity", "0.24");
    flow.setAttribute("class", "dt-anim-flow dti-flow");
    line.after(flow);
    edge.flow = flow;
  }
  function paint() {
    const target = state.hover || state.pin;
    const slide = state.presenting ? slides[state.slide] : null;
    const shown = shownNodes();
    let lit = null;
    const liveEdges = new Set();
    if (target && target.kind === "node") {
      lit = neighbours(target.id);
      for (const edge of data.edges) if (edge.from === target.id || edge.to === target.id) liveEdges.add(edge.index);
    } else if (target && target.kind === "edge") {
      const edge = data.edges[target.id];
      lit = new Set([edge.from, edge.to]);
      liveEdges.add(edge.index);
    } else if (target && target.kind === "group") {
      lit = new Set(data.groups[target.id].members);
    } else if (slide && slide.focus.length) {
      lit = new Set(slide.focus);
      for (const edge of data.edges) if (lit.has(edge.from) && lit.has(edge.to)) liveEdges.add(edge.index);
    }
    let order = 0;
    for (const node of data.nodes) {
      if (!node.el) continue;
      const off = Boolean(shown) && !shown.has(node.id);
      if (!off && node.el.classList.contains("is-off")) {
        node.el.style.transitionDelay = `${order * 90}ms`;
        order += 1;
      } else {
        node.el.style.transitionDelay = "";
      }
      node.el.classList.toggle("is-off", off);
      node.el.classList.toggle("is-dim", Boolean(lit) && !lit.has(node.id));
      node.el.classList.toggle("is-hot", Boolean(target) && target.kind === "node" && target.id === node.id);
    }
    for (const edge of data.edges) {
      if (!edge.el) continue;
      const off = Boolean(shown) && !(shown.has(edge.from) && shown.has(edge.to));
      const on = liveEdges.has(edge.index) && !off;
      if (on) ensureFlow(edge);
      edge.el.classList.toggle("is-off", off);
      edge.el.classList.toggle("is-live", on);
      edge.el.classList.toggle("is-dim", Boolean(lit) && !on);
    }
    for (const group of data.groups) {
      if (!group.el) continue;
      const off = Boolean(shown) && group.members.length > 0 && !group.members.some((id) => shown.has(id));
      const dim = Boolean(lit) && !(target && target.kind === "group" && target.id === group.index) && !group.members.some((id) => lit.has(id));
      group.el.classList.toggle("is-off", off);
      group.el.classList.toggle("is-dim", dim);
    }
  }

  // ── Tooltip and details panel ───────────────────────────────────────────
  function describe(target) {
    if (target.kind === "node") {
      const node = nodes.get(target.id);
      const incoming = data.edges.filter((edge) => edge.to === node.id);
      const outgoing = data.edges.filter((edge) => edge.from === node.id);
      return {
        eyebrow: typeLabel(node) || L.node,
        title: node.label,
        subtitle: node.subtitle,
        info: node.info,
        details: node.details,
        href: node.href,
        incoming,
        outgoing,
        count: incoming.length + outgoing.length,
      };
    }
    if (target.kind === "edge") {
      const edge = data.edges[target.id];
      const from = nodes.get(edge.from);
      const to = nodes.get(edge.to);
      return {
        eyebrow: L.edge,
        title: `${from ? from.label : edge.from} → ${to ? to.label : edge.to}`,
        subtitle: edge.label,
        info: edge.info,
        details: [],
        ends: [edge.from, edge.to],
      };
    }
    const group = data.groups[target.id];
    return {
      eyebrow: L.group,
      title: group.label,
      subtitle: `${group.members.length} ${L.members}`,
      info: group.info,
      details: [],
      ends: group.members,
    };
  }
  function detailList(details, limit) {
    const list = el("dl", "dti-details");
    for (const item of details.slice(0, limit)) {
      list.append(el("dt", null, item.key), el("dd", null, item.value));
    }
    return list;
  }
  function showTip(target, x, y) {
    const info = describe(target);
    tip.replaceChildren(el("span", "dti-eyebrow", info.eyebrow), el("strong", "dti-tip__title", info.title));
    if (info.subtitle) tip.append(el("span", "dti-tip__sub", info.subtitle));
    if (info.info) tip.append(el("p", "dti-tip__info", info.info));
    if (info.details.length) tip.append(detailList(info.details, 3));
    const hint = [];
    if (info.count) hint.push(`${info.count} ${L.connections.toLowerCase()}`);
    hint.push(L.pin);
    tip.append(el("span", "dti-tip__hint", hint.join(" · ")));
    tip.hidden = false;
    placeTip(x, y);
  }
  function placeTip(x, y) {
    if (tip.hidden) return;
    const box = tip.getBoundingClientRect();
    const left = x + 18 + box.width > window.innerWidth - 8 ? x - box.width - 14 : x + 18;
    const top = y + 18 + box.height > window.innerHeight - 8 ? y - box.height - 14 : y + 18;
    tip.style.left = `${Math.max(8, left)}px`;
    tip.style.top = `${Math.max(8, top)}px`;
  }
  function hideTip() {
    tip.hidden = true;
  }
  function setHover(target, x, y) {
    window.clearTimeout(state.hoverTimer);
    if (sameTarget(state.hover, target)) return placeTip(x, y);
    state.hover = target;
    if (target) showTip(target, x, y);
    else hideTip();
    paint();
  }
  function queueHover(target, x, y) {
    if (sameTarget(state.hover, target)) return placeTip(x, y);
    window.clearTimeout(state.hoverTimer);
    if (!target) return setHover(null);
    state.hoverTimer = window.setTimeout(() => setHover(target, x, y), reduce.matches ? 0 : 90);
  }

  function nodeButton(id, prefix) {
    const node = nodes.get(id);
    const button = el("button", "dti-row");
    button.type = "button";
    button.append(el("span", "dti-row__mark", prefix), el("span", "dti-row__label", node ? node.label : id));
    button.addEventListener("click", () => select({ kind: "node", id }));
    return button;
  }
  function openPanel(target) {
    const info = describe(target);
    const body = $(".dti-panel__body", panel);
    body.replaceChildren(el("span", "dti-eyebrow", info.eyebrow), el("h2", "dti-panel__title", info.title));
    if (info.subtitle) body.append(el("p", "dti-panel__sub", info.subtitle));
    if (info.info) body.append(el("p", "dti-panel__info", info.info));
    if (info.details.length) body.append(detailList(info.details, 40));
    if (info.href) {
      const link = el("a", "dti-btn dti-btn--text", L.open);
      link.href = info.href;
      link.target = "_blank";
      link.rel = "noreferrer noopener";
      body.append(link);
    }
    const section = (title, items) => {
      if (!items.length) return;
      body.append(el("h3", "dti-panel__section", title));
      const list = el("div", "dti-rows");
      for (const item of items) list.append(item);
      body.append(list);
    };
    if (target.kind === "node") {
      section(L.incoming, info.incoming.map((edge) => nodeButton(edge.from, edge.label ? `← ${edge.label}` : "←")));
      section(L.outgoing, info.outgoing.map((edge) => nodeButton(edge.to, edge.label ? `→ ${edge.label}` : "→")));
    } else {
      section(L.connections, info.ends.map((id) => nodeButton(id, "·")));
    }
    panel.hidden = false;
  }
  function select(target) {
    state.pin = target;
    state.hover = null;
    hideTip();
    if (target) {
      openPanel(target);
      if (target.kind === "node") {
        ensureVisible(target.id);
        if (!state.presenting) setHash(`node=${encodeURIComponent(target.id)}`);
      }
    } else {
      panel.hidden = true;
      if (!state.presenting) setHash("");
    }
    paint();
  }
  function targetOf(element) {
    const hit = element && element.closest ? element.closest("[data-node],[data-edge],[data-group]") : null;
    if (!hit || !svg.contains(hit)) return null;
    if (hit.hasAttribute("data-node")) return { kind: "node", id: hit.getAttribute("data-node") };
    if (hit.hasAttribute("data-edge")) return { kind: "edge", id: Number(hit.getAttribute("data-edge")) };
    return { kind: "group", id: Number(hit.getAttribute("data-group")) };
  }

  // ── Presentation ────────────────────────────────────────────────────────
  function setHash(value) {
    try {
      window.history.replaceState(null, "", value ? `#${value}` : window.location.pathname + window.location.search);
    } catch (error) {
      // Some embedders forbid history changes; deep links are optional.
    }
  }
  function showSlide(index) {
    state.slide = clamp(index, 0, slides.length - 1);
    const slide = slides[state.slide];
    const pad = (value) => String(value).padStart(2, "0");
    $("[data-slide-count]", deck).textContent = `${pad(state.slide + 1)} / ${pad(slides.length)}`;
    $("[data-slide-title]", deck).textContent = slide.title;
    $("[data-slide-notes]", deck).textContent = slide.notes || "";
    $$("[data-slide-dot]", deck).forEach((dot, dotIndex) => {
      dot.classList.toggle("is-done", dotIndex < state.slide);
      if (dotIndex === state.slide) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });
    $("[data-act=prev]", deck).disabled = state.slide === 0 && !data.presentation.loop;
    $("[data-act=next]", deck).disabled = state.slide === slides.length - 1 && !data.presentation.loop;
    live.textContent = `${L.slide} ${state.slide + 1} ${L.of} ${slides.length}: ${slide.title}`;
    state.pin = null;
    state.hover = null;
    panel.hidden = true;
    hideTip();
    paint();
    fit();
    setHash(`slide=${state.slide + 1}`);
    schedule();
  }
  function step(delta) {
    if (!state.presenting) return;
    let next = state.slide + delta;
    if (data.presentation.loop) next = (next + slides.length) % slides.length;
    if (next < 0 || next >= slides.length) return setPlaying(false);
    showSlide(next);
  }
  function schedule() {
    window.clearTimeout(state.timer);
    if (!state.playing || !state.presenting) return;
    state.timer = window.setTimeout(() => step(1), data.presentation.autoplay * 1000);
  }
  function setPlaying(on) {
    state.playing = Boolean(on) && state.presenting;
    const button = $("[data-act=play]", deck);
    button.setAttribute("aria-pressed", String(state.playing));
    button.setAttribute("aria-label", state.playing ? L.pause : L.play);
    button.title = state.playing ? L.pause : L.play;
    schedule();
  }
  function present(index) {
    if (!slides.length) return;
    state.presenting = true;
    doc.body.classList.add("is-presenting");
    deck.hidden = false;
    closeLayers();
    showSlide(index || 0);
    if (data.presentation.autoplay && !reduce.matches) setPlaying(true);
    $("[data-act=next]", deck).focus({ preventScroll: true });
  }
  function leave() {
    if (!state.presenting) return;
    setPlaying(false);
    state.presenting = false;
    state.slide = -1;
    doc.body.classList.remove("is-presenting");
    deck.hidden = true;
    if (doc.fullscreenElement && doc.exitFullscreen) doc.exitFullscreen();
    setHash("");
    paint();
    fit();
  }
  function fullscreen() {
    if (doc.fullscreenElement) doc.exitFullscreen();
    else if (doc.documentElement.requestFullscreen) doc.documentElement.requestFullscreen().catch(() => {});
  }
  // Animations on or off: off, the camera jumps and nothing in the diagram moves.
  function setMotion(on, announce = false) {
    still = !on;
    if (still) stopSound();
    let rule = $("style[data-dti-still]", svg);
    if (still && !rule) {
      rule = doc.createElementNS(SVG_NS, "style");
      rule.setAttribute("data-dti-still", "");
      rule.textContent = STILL;
      svg.append(rule);
    } else if (!still && rule) {
      rule.remove();
      replay();
    }
    $$("[data-act=motion]").forEach((button) => {
      button.setAttribute("aria-pressed", String(on));
      button.setAttribute("aria-label", on ? L.motionOn : L.motionOff);
      button.title = on ? L.motionOn : L.motionOff;
    });
    if (announce) toast(on ? L.motionOn : L.motionOff);
  }
  function replay() {
    svg.classList.add("dti-reset");
    svg.getBoundingClientRect();
    svg.classList.remove("dti-reset");
    if (sound.on && !still) startSound();
  }
  function stopSound() {
    if (sound.playing) sound.playing.stop();
    sound.playing = null;
  }
  function startSound() {
    stopSound();
    if (data.sound && window.GSSound) sound.playing = window.GSSound.play(data.sound, { volume: data.sound.volume });
  }
  function startMusic() {
    if (sound.music || !data.music) return;
    if (data.music.src) {
      // The user's own song, embedded in the page: it loops, fading in.
      const song = new Audio(data.music.src);
      const level = Math.min(1, data.music.volume * (data.music.gain || 1));
      let step = 0;
      song.loop = true;
      song.volume = 0;
      const fade = window.setInterval(() => {
        step += 1;
        song.volume = Math.min(level, (level * step) / 12);
        if (step >= 12) window.clearInterval(fade);
      }, 50);
      song.play().catch(() => {});
      sound.music = { stop() { window.clearInterval(fade); song.pause(); } };
      return;
    }
    if (!window.GSMusic) return;
    sound.music = window.GSMusic.play(data.music.track, { volume: data.music.volume });
  }
  function stopMusic() {
    if (sound.music) sound.music.stop();
    sound.music = null;
  }
  // On: the animation starts again with its sounds. Off: silence at once.
  function setSound(on) {
    const motionSound = data.sound && window.GSSound && window.GSSound.available;
    const music = data.music && (data.music.src || (window.GSMusic && window.GSMusic.available));
    if (!motionSound && !music) return toast(L.failed);
    sound.on = on;
    $$("[data-act=sound]").forEach((button) => {
      button.setAttribute("aria-pressed", String(on));
      button.setAttribute("aria-label", on ? L.soundOn : L.soundOff);
      button.title = on ? L.soundOn : L.soundOff;
    });
    toast(on ? L.soundOn : L.soundOff);
    // iPhone and iPad: sound even with the ring switch on silent.
    try {
      if (on && navigator.audioSession) navigator.audioSession.type = "playback";
    } catch (error) {
      // Older browsers have no audio session.
    }
    if (!on) {
      stopMusic();
      return stopSound();
    }
    startMusic();
    if (!motionSound) return;
    if (still) setMotion(true);
    else replay();
  }

  // ── Export ──────────────────────────────────────────────────────────────
  function cleanSvg(still, scale) {
    const copy = svg.cloneNode(true);
    $$(".dti-flow,.dti-hit,style[data-dti-still]", copy).forEach((node) => node.remove());
    for (const node of [copy, ...$$("[data-node],[data-edge],[data-group]", copy)]) {
      node.classList.remove("is-dim", "is-off", "is-hot", "is-live", "dti-reset");
      for (const name of ["tabindex", "role", "aria-label", "style"]) if (node !== copy) node.removeAttribute(name);
      if (!node.getAttribute("class")) node.removeAttribute("class");
    }
    copy.setAttribute("width", String(W * (scale || 1)));
    copy.setAttribute("height", String(H * (scale || 1)));
    copy.setAttribute("viewBox", `0 0 ${W} ${H}`);
    if (still) {
      const style = doc.createElementNS(SVG_NS, "style");
      style.textContent = STILL;
      copy.append(style);
    }
    return new window.XMLSerializer().serializeToString(copy);
  }
  function download(name, blob) {
    const url = URL.createObjectURL(blob);
    const link = el("a");
    link.href = url;
    link.download = name;
    doc.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function toast(message) {
    live.textContent = message;
    const note = $(".dti-toast");
    note.textContent = message;
    note.hidden = false;
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => { note.hidden = true; }, 1800);
  }
  // Rasterise by enlarging the SVG itself, which stays sharper than scaling
    // the canvas, and stay under a 16 megapixel budget.
  function raster() {
    return new Promise((resolve, reject) => {
      let scale = 3;
      while (scale > 1 && W * scale * H * scale > 16e6) scale -= 1;
      const url = URL.createObjectURL(new Blob([cleanSvg(true, scale)], { type: "image/svg+xml" }));
      const image = new window.Image();
      image.onload = () => {
        const canvas = el("canvas");
        canvas.width = W * scale;
        canvas.height = H * scale;
        canvas.getContext("2d").drawImage(image, 0, 0);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("empty"))), "image/png");
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("image"));
      };
      image.src = url;
    });
  }
  const exporters = {
    svg() {
      download(`${data.slug}.svg`, new Blob([cleanSvg(false)], { type: "image/svg+xml" }));
    },
    png() {
      raster().then((blob) => download(`${data.slug}.png`, blob), () => toast(L.failed));
    },
    copy() {
      if (!window.ClipboardItem || !window.navigator.clipboard || !window.navigator.clipboard.write) return toast(L.failed);
      // The item is built from a pending promise so the write stays inside the click.
      window.navigator.clipboard.write([new window.ClipboardItem({ "image/png": raster() })]).then(() => toast(L.copiedImage), () => toast(L.failed));
    },
    json() {
      download(`${data.slug}.json`, new Blob([JSON.stringify(data.spec, null, 2)], { type: "application/json" }));
    },
    print() {
      window.print();
    },
    link() {
      const done = () => toast(L.copied);
      if (window.navigator.clipboard && window.navigator.clipboard.writeText) {
        window.navigator.clipboard.writeText(window.location.href).then(done, () => window.prompt(L.link, window.location.href));
      } else {
        window.prompt(L.link, window.location.href);
      }
    },
  };
  let printView = null;
  window.addEventListener("beforeprint", () => {
    printView = state.view;
    window.cancelAnimationFrame(state.frame);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  });
  window.addEventListener("afterprint", () => {
    if (printView) applyView(printView);
    printView = null;
  });

  // ── Layers: export menu, search, help ───────────────────────────────────
  function closeLayers() {
    menu.hidden = true;
    finder.hidden = true;
    help.hidden = true;
    $$("[aria-expanded=true]").forEach((button) => button.setAttribute("aria-expanded", "false"));
  }
  function toggleLayer(layer, button) {
    const open = layer.hidden;
    closeLayers();
    layer.hidden = !open;
    if (button) button.setAttribute("aria-expanded", String(open));
    return open;
  }
  function runSearch() {
    const query = $("input", finder).value.trim().toLowerCase();
    const list = $(".dti-search__list", finder);
    const matches = data.nodes.filter((node) => !query || node.search.includes(query)).slice(0, 8);
    list.replaceChildren();
    if (!matches.length) return list.append(el("p", "dti-search__empty", L.noResults));
    matches.forEach((node, index) => {
      const button = el("button", "dti-row");
      button.type = "button";
      if (index === 0) button.classList.add("is-active");
      button.append(el("span", "dti-row__mark", typeLabel(node)), el("span", "dti-row__label", node.label));
      button.addEventListener("click", () => {
        closeLayers();
        select({ kind: "node", id: node.id });
      });
      list.append(button);
    });
  }
  function openSearch() {
    if (!toggleLayer(finder, $("[data-act=search]"))) return;
    const input = $("input", finder);
    input.value = "";
    runSearch();
    input.focus();
  }

  const actions = {
    search: openSearch,
    "zoom-in": () => zoomAt(1.25, undefined, undefined, true),
    "zoom-out": () => zoomAt(0.8, undefined, undefined, true),
    fit: () => fit(),
    replay,
    present: () => (state.presenting ? leave() : present(0)),
    export: (button) => toggleLayer(menu, button),
    help: (button) => toggleLayer(help, button),
    "close-panel": () => select(null),
    "close-help": closeLayers,
    prev: () => step(-1),
    next: () => step(1),
    play: () => setPlaying(!state.playing),
    motion: () => setMotion(still, true),
    sound: () => setSound(!sound.on),
    fullscreen,
    exit: leave,
  };
  doc.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act],[data-export],[data-slide-dot]");
    if (button) {
      if (button.hasAttribute("data-export")) {
        closeLayers();
        exporters[button.getAttribute("data-export")]();
      } else if (button.hasAttribute("data-slide-dot")) {
        showSlide(Number(button.getAttribute("data-slide-dot")));
      } else {
        actions[button.getAttribute("data-act")](button);
      }
      return;
    }
    if (!event.target.closest(".dti-menu,.dti-search,.dti-help")) closeLayers();
  });
  $("input", finder).addEventListener("input", runSearch);
  $("input", finder).addEventListener("keydown", (event) => {
    const rows = $$(".dti-row", finder);
    const current = rows.findIndex((row) => row.classList.contains("is-active"));
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!rows.length) return;
      const next = (current + (event.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
      rows.forEach((row, index) => row.classList.toggle("is-active", index === next));
    } else if (event.key === "Enter" && rows[Math.max(0, current)]) {
      rows[Math.max(0, current)].click();
    }
  });

  // ── Pointer: hover, click, pan, pinch, wheel ────────────────────────────
  const pointers = new Map();
  let gesture = null;
  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    state.dragged = false;
    if (pointers.size === 1) {
      gesture = { kind: "pan", x: event.clientX, y: event.clientY, view: state.view };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = { kind: "pinch", distance: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
      state.dragged = true;
    }
  });
  stage.addEventListener("pointermove", (event) => {
    if (pointers.has(event.pointerId)) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (gesture && gesture.kind === "pinch" && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        zoomAt(distance / gesture.distance, (a.x + b.x) / 2, (a.y + b.y) / 2);
        gesture.distance = distance;
        return;
      }
      if (gesture && gesture.kind === "pan") {
        const dx = event.clientX - gesture.x;
        const dy = event.clientY - gesture.y;
        if (!state.dragged && Math.hypot(dx, dy) < 5) return;
        if (!state.dragged) {
          state.dragged = true;
          try {
            stage.setPointerCapture(event.pointerId);
          } catch (error) {
            // The pointer already ended: panning works without capture.
          }
          stage.classList.add("is-panning");
          setHover(null);
        }
        const scale = stageSize().w / gesture.view.w;
        window.cancelAnimationFrame(state.frame);
        applyView({ x: gesture.view.x - dx / scale, y: gesture.view.y - dy / scale, w: gesture.view.w, h: gesture.view.h });
        return;
      }
    }
    if (event.pointerType === "touch" || state.dragged) return;
    queueHover(targetOf(event.target), event.clientX, event.clientY);
  });
  const release = (event) => {
    pointers.delete(event.pointerId);
    if (pointers.size === 0) {
      gesture = null;
      stage.classList.remove("is-panning");
    }
  };
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);
  stage.addEventListener("pointerleave", () => {
    if (!pointers.size) setHover(null);
  });
  stage.addEventListener("click", (event) => {
    if (state.dragged) {
      state.dragged = false;
      return;
    }
    select(targetOf(event.target));
  });
  stage.addEventListener("wheel", (event) => {
    event.preventDefault();
    hideTip();
    zoomAt(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0018)), event.clientX, event.clientY);
  }, { passive: false });
  stage.addEventListener("dblclick", (event) => {
    if (!targetOf(event.target)) zoomAt(1.6, event.clientX, event.clientY, true);
  });

  // ── Keyboard ────────────────────────────────────────────────────────────
  for (const node of data.nodes) {
    if (!node.el) continue;
    node.el.setAttribute("tabindex", "0");
    node.el.setAttribute("role", "button");
    node.el.setAttribute("aria-label", [node.label, typeLabel(node), node.info].filter(Boolean).join(". "));
    node.el.addEventListener("focus", () => {
      if (!node.el.matches(":focus-visible")) return;
      const box = node.el.getBoundingClientRect();
      setHover({ kind: "node", id: node.id }, box.right - 8, box.top + box.height / 2);
    });
    node.el.addEventListener("blur", () => setHover(null));
    node.el.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        event.stopPropagation();
        select({ kind: "node", id: node.id });
      }
    });
  }
  doc.addEventListener("keydown", (event) => {
    const typing = event.target.matches && event.target.matches("input,textarea,select");
    if (event.key === "Escape") {
      if (!menu.hidden || !finder.hidden || !help.hidden) closeLayers();
      else if (state.pin) {
        select(null);
        const active = doc.activeElement;
        if (active && active.closest && active.closest(".dti-stage")) active.blur();
      } else if (state.presenting) leave();
      return;
    }
    if (typing || event.altKey || event.metaKey) return;
    if (event.ctrlKey) {
      if (event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
      return;
    }
    const key = event.key;
    if (state.presenting) {
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(key)) {
        if ((key === " " || key === "Enter") && event.target.closest("button,a,[data-node]")) return;
        event.preventDefault();
        return step(1);
      }
      if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(key)) {
        event.preventDefault();
        return step(-1);
      }
      if (key === "Home") return showSlide(0);
      if (key === "End") return showSlide(slides.length - 1);
      if (/^[1-9]$/.test(key) && Number(key) <= slides.length) return showSlide(Number(key) - 1);
    } else if (key.startsWith("Arrow")) {
      event.preventDefault();
      const stepSize = 80 / scaleOf(state.view);
      const dx = key === "ArrowLeft" ? -stepSize : key === "ArrowRight" ? stepSize : 0;
      const dy = key === "ArrowUp" ? -stepSize : key === "ArrowDown" ? stepSize : 0;
      return applyView({ x: state.view.x + dx, y: state.view.y + dy, w: state.view.w, h: state.view.h });
    }
    const shortcut = {
      "+": "zoom-in", "=": "zoom-in", "-": "zoom-out", "0": "fit", f: "fullscreen", p: "present",
      r: "replay", e: "export", "?": "help", "/": "search", a: "motion", s: "sound",
    }[key.length === 1 ? key.toLowerCase() : key];
    if (!shortcut || (shortcut === "sound" && !data.sound && !data.music)) return;
    event.preventDefault();
    actions[shortcut]($(`[data-act=${shortcut}]`));
  });

  // ── Start ───────────────────────────────────────────────────────────────
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  if (!slides.length) $$("[data-act=present]").forEach((button) => { button.hidden = true; });
  // Where the browser has no full screen for a page (an iPhone), no button for it.
  if (!doc.fullscreenEnabled || !doc.documentElement.requestFullscreen) $$("[data-act=fullscreen]").forEach((button) => { button.hidden = true; });
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => fit(false), 80);
  });
  if (still) setMotion(false);
  applyView(fullView());
  paint();
  function readHash() {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.has("slide") && slides.length) {
      const index = clamp(Number(hash.get("slide")) - 1 || 0, 0, slides.length - 1);
      if (!state.presenting) present(index);
      else if (index !== state.slide) showSlide(index);
    } else if (hash.has("node") && nodes.has(hash.get("node"))) {
      if (!state.pin || state.pin.id !== hash.get("node")) select({ kind: "node", id: hash.get("node") });
    }
  }
  window.addEventListener("hashchange", readHash);
  readHash();
  doc.documentElement.setAttribute("data-dti", "ready");
}
