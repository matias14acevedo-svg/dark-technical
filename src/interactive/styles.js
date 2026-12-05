// Page styles for the interactive HTML export.
// Same tokens as assets/css/tokens.css and the gallery: Carbon Black canvas,
// Graphite panels, silver linework and one lime accent. No new colours.

export const interactiveStyles = `
*{box-sizing:border-box}
:root{color-scheme:dark;--c:#101214;--s:#171A1C;--r:#252A2D;--ls:#303639;--l:#62696D;--lst:#C7CCCE;--t:#F3F5F5;--m:#92999D;--a:#B9F21D;--a2:#8DBB18;--hover:#d2ff45;--bar:rgba(16,18,20,.92);--veil:rgba(16,18,20,.72);--grid:rgba(98,105,109,.09);--shadow:rgba(0,0,0,.45);--display:"Chakra Petch","Space Grotesk",Arial,sans-serif;--sans:"Space Grotesk",Inter,Arial,sans-serif;--body:Inter,Arial,sans-serif;--mono:"IBM Plex Mono",Consolas,monospace;--ease:cubic-bezier(.2,.7,.2,1)}
html,body{height:100%}
body{margin:0;overflow:hidden;display:flex;flex-direction:column;background:var(--c);color:var(--t);font:14px/1.5 var(--body);background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:64px 64px}
[hidden]{display:none!important}
button{font:inherit;color:inherit}
.dti-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

.dti-bar{flex:none;display:flex;align-items:center;gap:20px;height:60px;padding:0 20px;border-bottom:1px solid var(--ls);background:var(--bar)}
.dti-brand{display:flex;align-items:center;gap:12px;flex:none}
.dti-mark{display:none;width:32px;height:32px}
.dti-word{display:block;width:auto;height:24px}
.dti-heading{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px;padding-left:20px;border-left:1px solid var(--ls)}
.dti-heading h1{margin:0;font:600 16px/1.2 var(--display);letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dti-eyebrow{color:var(--a);font:10px/1.2 var(--mono);letter-spacing:.18em;text-transform:uppercase}
.dti-tools{display:flex;align-items:center;gap:6px;flex:none}
.dti-zoom{min-width:48px;text-align:center;color:var(--m);font:10px var(--mono);letter-spacing:.08em}
.dti-sep{width:1px;height:20px;margin:0 6px;background:var(--ls)}

.dti-btn{display:inline-grid;place-items:center;width:36px;height:36px;padding:0;border:1px solid var(--ls);border-radius:8px;background:transparent;color:var(--lst);cursor:pointer;text-decoration:none;transition:border-color 160ms var(--ease),color 160ms var(--ease),background 160ms var(--ease)}
.dti-btn:hover,.dti-btn[aria-expanded=true],.dti-btn[aria-pressed=true]{border-color:var(--a);color:var(--a)}
.dti-btn:disabled{opacity:.35;cursor:default;border-color:var(--ls);color:var(--lst)}
.dti-btn--text{width:auto;padding:0 14px;gap:8px;grid-auto-flow:column;font:500 10px/1 var(--mono);letter-spacing:.14em;text-transform:uppercase}
.dti-btn--accent{background:var(--a);border-color:var(--a);color:var(--c)}
.dti-btn--accent:hover{background:var(--hover);color:var(--c)}
:focus-visible{outline:1.5px solid var(--a);outline-offset:3px}

.dti-stage{position:relative;flex:1;min-height:0;overflow:hidden;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.dti-stage.is-panning{cursor:grabbing}
.dti-stage>svg{display:block;width:100%;height:100%;overflow:visible}
.dti-stage>svg>rect:first-of-type{fill:transparent}
.dt-node,.dt-edge,.dt-group{transition:opacity .22s var(--ease)}
.dt-node{cursor:pointer}
.is-presenting .dt-node,.is-presenting .dt-edge,.is-presenting .dt-group{transition:opacity .5s cubic-bezier(.2,0,0,1),transform .6s cubic-bezier(.2,0,0,1)}
.dt-edge,.dt-group{cursor:help}
.dt-node:focus{outline:none}
.dt-node:focus-visible{outline:1.5px solid var(--a);outline-offset:5px;border-radius:6px}
.is-dim{opacity:.18}
.dt-node.is-off,.dt-edge.is-off,.dt-group.is-off{opacity:0;pointer-events:none}
.dt-node.is-off{transform:translateY(8px)}
.dti-hit{fill:none;pointer-events:stroke;vector-effect:non-scaling-stroke}
.dti-flow{display:none;pointer-events:none}
.dt-edge.is-live .dti-flow{display:inline}
.dti-reset [class*="dt-anim-"]{animation:none!important}

.dti-card{border:1px solid var(--ls);border-radius:12px;background:var(--s);box-shadow:0 24px 80px var(--shadow)}
.dti-tip{position:fixed;z-index:30;max-width:320px;padding:14px 16px;display:flex;flex-direction:column;gap:4px;pointer-events:none}
.dti-tip__title{font:600 15px/1.25 var(--sans)}
.dti-tip__sub{color:var(--lst);font:11px/1.4 var(--mono)}
.dti-tip__info{margin:6px 0 0;color:var(--lst);font-size:13px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.dti-tip__hint{margin-top:8px;padding-top:8px;border-top:1px solid var(--r);color:var(--m);font:9px/1.2 var(--mono);letter-spacing:.12em;text-transform:uppercase}
.dti-details{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:8px 0 0;font-size:12px}
.dti-details dt{color:var(--m);font:10px/1.6 var(--mono);letter-spacing:.08em;text-transform:uppercase}
.dti-details dd{margin:0;color:var(--t);overflow-wrap:anywhere}

.dti-panel{position:fixed;z-index:20;top:76px;right:16px;bottom:16px;width:min(340px,calc(100vw - 32px));display:flex;flex-direction:column;overflow:hidden}
.dti-panel__head{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 12px 18px;border-bottom:1px solid var(--r);color:var(--m);font:10px var(--mono);letter-spacing:.14em;text-transform:uppercase}
.dti-panel__body{flex:1;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.dti-panel__title{margin:4px 0 0;font:600 22px/1.2 var(--display);letter-spacing:.01em}
.dti-panel__sub{margin:0;color:var(--lst);font:12px/1.5 var(--mono)}
.dti-panel__info{margin:10px 0 4px;color:var(--lst);line-height:1.6}
.dti-panel__section{margin:18px 0 4px;color:var(--m);font:10px var(--mono);letter-spacing:.14em;text-transform:uppercase}
.dti-panel .dti-details{align-self:stretch;margin-top:12px;padding-top:12px;border-top:1px solid var(--r)}
.dti-panel .dti-btn--text{height:34px;margin-top:12px}
.dti-rows{align-self:stretch;display:flex;flex-direction:column;gap:4px}
.dti-row{display:flex;align-items:baseline;gap:10px;width:100%;padding:9px 10px;border:1px solid transparent;border-radius:8px;background:transparent;text-align:left;cursor:pointer}
.dti-row:hover,.dti-row.is-active{border-color:var(--ls);background:var(--r)}
.dti-row__mark{flex:none;max-width:45%;color:var(--a);font:10px/1.4 var(--mono);letter-spacing:.06em;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dti-row__label{font:500 13px/1.4 var(--sans)}

.dti-menu,.dti-search{position:fixed;z-index:40;top:68px;right:20px;width:280px;padding:8px;display:flex;flex-direction:column;gap:2px}
.dti-menu .dti-row__mark{min-width:44px}
.dti-search{width:min(380px,calc(100vw - 40px))}
.dti-search input{width:100%;height:40px;margin-bottom:6px;padding:0 12px;border:1px solid var(--ls);border-radius:8px;background:var(--c);color:var(--t);font:14px var(--body)}
.dti-search input:focus{outline:none;border-color:var(--a)}
.dti-search__empty{margin:8px 10px;color:var(--m);font:11px var(--mono)}
.dti-help{position:fixed;z-index:50;inset:0;display:grid;place-items:center;padding:20px;background:var(--veil)}
.dti-help__card{width:min(520px,100%);max-height:100%;overflow:auto;padding:22px}
.dti-help__head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
.dti-help__head h2{margin:0;font:600 18px var(--display)}
.dti-keys{display:grid;grid-template-columns:auto 1fr;gap:10px 18px;margin:0;align-items:baseline}
.dti-keys dt{color:var(--a);font:11px var(--mono);letter-spacing:.06em;white-space:nowrap}
.dti-keys dd{margin:0;color:var(--lst);font-size:13px}
.dti-toast{position:fixed;z-index:60;left:50%;bottom:28px;transform:translateX(-50%);padding:10px 16px;color:var(--t);font:10px var(--mono);letter-spacing:.14em;text-transform:uppercase}

.dti-deck{position:fixed;z-index:20;left:16px;right:16px;bottom:16px;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:18px;padding:14px 16px}
.dti-deck__nav,.dti-deck__tools{display:flex;align-items:center;gap:6px}
.dti-deck__count{min-width:64px;text-align:center;color:var(--a);font:11px var(--mono);letter-spacing:.12em}
.dti-deck__text{min-width:0}
.dti-deck__title{margin:0;font:600 18px/1.25 var(--display);letter-spacing:.01em}
.dti-deck__notes{margin:4px 0 0;color:var(--lst);font-size:13px;line-height:1.5;max-width:90ch}
.dti-deck__notes:empty{display:none}
.dti-dots{grid-column:1/-1;display:flex;gap:4px}
.dti-dot{flex:1;height:14px;padding:0;border:0;background:transparent;cursor:pointer;position:relative}
.dti-dot::before{content:"";position:absolute;left:0;right:0;top:6px;height:2px;border-radius:2px;background:var(--r);transition:background 200ms var(--ease)}
.dti-dot.is-done::before{background:var(--l)}
.dti-dot[aria-current]::before{background:var(--a)}
.dti-dot:hover::before{background:var(--lst)}
.dti-play .dti-ico--stop,.dti-play[aria-pressed=true] .dti-ico--start{display:none}
.dti-play[aria-pressed=true] .dti-ico--stop{display:block}
.is-presenting .dti-tools [data-act=search],.is-presenting .dti-tools [data-act=replay]{display:none}

/* The bar never squeezes the title out: the logo becomes its mark and the
   zoom readout goes first, then Present keeps only its icon. */
@media (max-width:1024px){
  .dti-word,.dti-zoom{display:none}
  .dti-mark{display:block}
}
@media (max-width:900px){
  .dti-present{width:36px;padding:0}
  .dti-present span{display:none}
}
/* Phones: the title on its own row, the tools in an even row under it that
   always fits, menus and panels as sheets from the bottom, clear of the notch
   and the home bar. */
@media (max-width:760px){
  .dti-sep,.dti-eyebrow{display:none}
  .dti-bar{flex-wrap:wrap;height:auto;gap:8px 12px;padding:max(8px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) 8px max(12px,env(safe-area-inset-left))}
  .dti-mark{width:28px;height:28px}
  .dti-heading{flex:1 1 0;padding-left:12px}
  .dti-heading h1{font-size:15px}
  .dti-tools{order:3;flex:1 1 100%;gap:4px}
  .dti-tools>.dti-btn{flex:1 1 0;width:auto;min-width:0;max-width:48px;height:40px}
  .dti-panel{top:auto;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));width:auto;max-height:55vh}
  .dti-menu,.dti-search{top:auto;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));width:auto;max-height:70vh;overflow:auto}
  .dti-row{padding:11px 10px}
  .dti-deck{left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));grid-template-columns:1fr auto;gap:10px 12px;padding:12px}
  .dti-deck__text{grid-column:1/-1;grid-row:1;max-height:30vh;overflow:auto}
  .dti-deck__title{font-size:16px}
  .dti-deck__count{min-width:52px}
  .dti-deck .dti-btn{width:40px;height:40px}
  .dti-toast{bottom:calc(16px + env(safe-area-inset-bottom));max-width:calc(100vw - 24px);text-align:center;letter-spacing:.08em}
  .dti-help{padding:12px}
}
/* On a touch screen two fingers zoom and the keyboard shortcuts do not apply. */
@media (max-width:760px) and (pointer:coarse){
  .dti-tools [data-act=zoom-in],.dti-tools [data-act=zoom-out],.dti-tools [data-act=help]{display:none}
}
@media (prefers-reduced-motion:reduce){
  .dt-node,.dt-edge,.dt-group,.dti-btn,.dti-dot::before{transition:none}
  .dt-node.is-off{transform:none}
}
@media print{
  body{overflow:visible;display:block;background:var(--c);-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .dti-bar,.dti-tip,.dti-panel,.dti-menu,.dti-search,.dti-help,.dti-deck,.dti-toast{display:none!important}
  .dti-stage{height:auto}
  .dti-stage>svg{height:auto}
  .is-dim,.is-off{opacity:1!important;transform:none!important}
  [class*="dt-anim-"]{animation:none!important}
  .dt-anim-draw{stroke-dasharray:none!important;stroke-dashoffset:0!important;opacity:1}
  .dt-anim-draw-head{opacity:1}
  .dt-anim-flow,.dt-anim-travel,.dt-anim-type,.dt-anim-caret,.dt-anim-caret-rest{display:none}
}
`.replace(/\n\s*/g, "").trim();
