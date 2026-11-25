import{a as e,f as t,i as n,m as r}from"./index-D5C7UFAO.js";var i=class extends Error{say;constructor(e=`No browser for screenshots. Install Google Chrome or Microsoft Edge, or run: npx playwright install chromium`,t=`No browser on this machine (install Chrome or Edge to give me eyes), so I'm checking the colors in styles.css instead.`){super(e),this.say=t}};function a(e){let t=new Map,n=new Set;for(let r of e.devices){let e=r.device===`phone`?`the phone`:`desktop`;r.overflowPx>1&&n.add(`Sideways scrolling on a ${r.width}px ${r.device===`phone`?`phone`:`screen`}: the page is ${r.overflowPx}px too wide${r.overflowAt.length?` (widest: ${r.overflowAt.join(`, `)})`:``}.`);for(let n of r.lowContrast){let r=n.fg+n.bg,i=t.get(r)??{c:n,where:[]};i.where.push(e),t.set(r,i)}for(let e of r.smallText)n.add(`Tiny text: "${e.text}" is ${e.size}px; keep text at 12px or more.`);for(let e of r.errors)n.add(`Script error: ${e}`);for(let e of r.brokenImages)n.add(`Broken image: ${e}`);for(let e of r.missing)n.add(`Missing file: the page asks for ${e}, which doesn't exist.`);for(let e of r.blocked)n.add(`Outside request blocked: ${e}. The site has to work without the internet.`)}return[...[...t.values()].map(({c:e,where:t})=>`Low contrast: "${e.text}" is ${e.fg} on ${e.bg} (${e.ratio}:1); text this size needs ${e.need}:1. Seen on ${t.join(` and `)}.`),...n]}function o(e,t){switch(e){case`coffee`:return{kind:`coffee`,name:`Bean There`,tagline:`Small-batch coffee, big-hearted mornings.`,cta:`See the menu`,sections:[{type:`cards`,id:`menu`,title:`Menu`,items:[{title:`Espresso`,text:`Bright, syrupy, single origin.`,meta:`$3.00`},{title:`Flat white`,text:`Velvety milk, double shot.`,meta:`$4.50`},{title:`Cold brew`,text:`Steeped 18 hours, smooth as Sunday.`,meta:`$4.00`},{title:`Cardamom bun`,text:`Baked every morning at 6.`,meta:`$3.50`}]},{type:`info`,id:`visit`,title:`Visit us`,lines:[`12 Roast Lane, Brewton`,`Mon-Fri 7:00-18:00`,`Sat-Sun 8:00-16:00`]},{type:`form`,id:`newsletter`,title:`Join the newsletter`,text:`New beans, latte art nights, and the occasional free cookie.`,field:{label:`Your name`,name:`name`,type:`text`,placeholder:`e.g. Jordan`},button:`Sign me up`,thanks:[`Thanks, `,`! You're on the list.`]}],brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1}};case`todo`:return{kind:`todo`,name:`Tickit`,tagline:`A calm little list for the things that matter today.`,cta:`Add your first task`,sections:[{type:`todo`,id:`app`,title:`Today`}],brand:{palette:{bg:`#f8fafc`,surface:`#ffffff`,text:`#0f172a`,muted:`#64748b`,accent:`#0d9488`,accent2:`#0f766e`},font:`system-ui, -apple-system, 'Segoe UI', sans-serif`,tone:`calm and focused`,radius:12,headingScale:.9}};case`portfolio`:return{kind:`portfolio`,name:`Sam Rivera`,tagline:`Product designer crafting friendly, accessible interfaces.`,cta:`View my work`,sections:[{type:`cards`,id:`work`,title:`Selected work`,items:[{title:`Pocket Bank`,text:`Redesigned onboarding, +32% sign-ups.`,meta:`Fintech`},{title:`Trailmate`,text:`Offline-first hiking companion app.`,meta:`Mobile`},{title:`Clinic Desk`,text:`Calmer scheduling for small clinics.`,meta:`SaaS`}]},{type:`info`,id:`about`,title:`About`,lines:[`8 years designing products people enjoy.`,`Based in Lisbon, working worldwide.`,`Loves typography, trail running and good coffee.`]},{type:`form`,id:`contact`,title:`Say hello`,text:`Have a project in mind? Leave your name and I'll get back to you.`,field:{label:`Your name`,name:`name`,type:`text`,placeholder:`e.g. Priya`},button:`Send`,thanks:[`Thanks, `,`! I'll be in touch soon.`]}],brand:{palette:{bg:`#ffffff`,surface:`#f5f3ff`,text:`#1e1b4b`,muted:`#6b7280`,accent:`#7c3aed`,accent2:`#6d28d9`},font:`'Segoe UI', system-ui, sans-serif`,tone:`confident and minimal`,radius:16,headingScale:1.1}};default:{let e=s(t);return{kind:`custom`,name:e,tagline:`Everything you need from ${e}, in one place.`,cta:`Get started`,sections:[{type:`cards`,id:`features`,title:`Why people love it`,items:[{title:`Simple`,text:`Clear and easy from the first click.`,meta:`01`},{title:`Fast`,text:`Loads instantly on any device.`,meta:`02`},{title:`Friendly`,text:`Built for real people, not robots.`,meta:`03`}]},{type:`form`,id:`signup`,title:`Stay in the loop`,text:`Leave your name and we'll keep you posted.`,field:{label:`Your name`,name:`name`,type:`text`,placeholder:`e.g. Alex`},button:`Join`,thanks:[`Welcome aboard, `,`!`]}],brand:{palette:{bg:`#ffffff`,surface:`#f4f4f5`,text:`#18181b`,muted:`#71717a`,accent:`#2563eb`,accent2:`#1d4ed8`},font:`system-ui, -apple-system, 'Segoe UI', sans-serif`,tone:`friendly`,radius:12,headingScale:1}}}}}function s(e){let t=e.match(/(?:called|named)\s+["']?([A-Za-z0-9][\w' &-]{0,40}?)["']?(?:[.,!]|\s+(?:for|that|with|which)\b|$)/i)??e.match(/["']([^"']{2,40})["']/);return t?t[1].trim():`Your Project`}function c(e){return[`hero`,...e.sections.map(e=>e.type===`todo`?`the to-do app`:e.title.toLowerCase())].join(`, `)}function l(e){let t=e.replace(`#`,``);t.length===3&&(t=[...t].map(e=>e+e).join(``));let n=parseInt(t.slice(0,6),16);return[n>>16&255,n>>8&255,n&255]}var u=e=>`#`+e.map(e=>Math.round(Math.max(0,Math.min(255,e))).toString(16).padStart(2,`0`)).join(``),d=(e,t,n)=>{let r=l(e),i=l(t);return u(r.map((e,t)=>e+(i[t]-e)*n))};function f(e){let[t,n,r]=l(e).map(e=>{let t=e/255;return t<=.03928?t/12.92:((t+.055)/1.055)**2.4});return .2126*t+.7152*n+.0722*r}var p=e=>f(e.bg)<.2;function m(e,t){let n=f(e),r=f(t);return(Math.max(n,r)+.05)/(Math.min(n,r)+.05)}function h(e,t,n=4.5){let r=e=>Math.min(...t.map(t=>m(e,t)));if(r(e)>=n)return e;let i=t.every(e=>f(e)>.18)?`#000000`:`#ffffff`;for(let t=.05;t<1;t+=.05){let a=d(e,i,t);if(r(a)>=n)return a}return i}function ee(e){return{bg:d(`#0c0c0e`,e,.07),surface:d(`#18181b`,e,.1),text:`#f4f4f5`,muted:`#a1a1aa`,accent:d(e,`#ffffff`,.12),accent2:d(e,`#ffffff`,.35)}}function te(e){return{bg:d(`#ffffff`,e,.03),surface:`#ffffff`,text:`#18181b`,muted:`#71717a`,accent:e,accent2:d(e,`#000000`,.2)}}var g={blue:`#2563eb`,green:`#16a34a`,red:`#dc2626`,purple:`#9333ea`,orange:`#ea580c`,pink:`#db2777`,teal:`#0d9488`,yellow:`#ca8a04`,gold:`#ca8a04`,brown:`#92400e`};function _(e,t){let n=e.toLowerCase(),r=structuredClone(t),i=[];if(/\b(dark|darker|night|moody|black)\b/.test(n)){let e=p(t.palette);r.palette=e?{...t.palette}:ee(t.palette.accent),e&&(r.palette.bg=d(t.palette.bg,`#000000`,.5),r.palette.surface=d(t.palette.surface,`#000000`,.35)),i.push(`switched to a dark palette`)}else/\b(light|lighter|brighter|white)\b/.test(n)&&(r.palette=te(t.palette.accent),i.push(`switched to a light palette`));for(let[e,t]of Object.entries(g))if(RegExp(`\\b${e}\\b`).test(n)){let n=p(r.palette);r.palette.accent=n?d(t,`#ffffff`,.15):t,r.palette.accent2=n?d(t,`#ffffff`,.4):d(t,`#000000`,.2),n||(r.palette.bg=d(`#ffffff`,t,.03)),i.push(`accent color is now ${e}`);break}return/\b(bigger|larger|bolder|huge)\b/.test(n)?(r.headingScale=Math.min(1.8,+(r.headingScale+.25).toFixed(2)),i.push(`bigger headings`)):/\bsmaller\b/.test(n)&&(r.headingScale=Math.max(.7,+(r.headingScale-.2).toFixed(2)),i.push(`smaller headings`)),/\b(round|rounded|rounder|softer)\b/.test(n)?(r.radius=24,i.push(`rounder corners`)):/\b(sharp|square|sharper)\b/.test(n)&&(r.radius=2,i.push(`sharp corners`)),/\bsans\b/.test(n)?(r.font=`system-ui, -apple-system, 'Segoe UI', sans-serif`,i.push(`sans-serif font`)):/\bserif\b/.test(n)?(r.font=`Georgia, 'Times New Roman', serif`,i.push(`serif font`)):/\bmono(space)?\b/.test(n)&&(r.font=`ui-monospace, 'Cascadia Code', Consolas, monospace`,i.push(`monospace font`)),/\b(playful|fun)\b/.test(n)?(r.tone=`playful`,i.push(`playful tone`)):/\b(professional|serious|formal)\b/.test(n)&&(r.tone=`professional`,i.push(`professional tone`)),{brand:r,changes:i}}var v=e=>e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`),y=e=>`'${e.replace(/\\/g,`\\\\`).replace(/'/g,`\\'`)}'`;function b(e,t,n){let r={"index.html":x(e,n),"styles.css":n.stage===`wireframe`?ae(t):ie(e,t,n.stage===`polished`,n.mobile??!1,n.readable??!1)};return n.stage!==`wireframe`&&(r[`script.js`]=re(e,n)),r}function x(e,{stage:t,safe:n}){let r=t===`fixed`||t===`polished`||n,i=t===`polished`?` reveal`:``,a=e.sections[0],o=e.sections.map(e=>`<a href="#${e.id}">${v(e.title)}</a>`).join(`
        `),s=t===`built`&&!r?` onclick="document.getElementById('${a.id}').scrollIntoView()"`:``,c=e.sections.map(e=>ne(e,i)).join(`

`);return`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">${r?`
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; form-action 'none'">`:``}
  <title>${v(e.name)}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="site-header" data-label="header">
    <a class="logo" href="#top">${v(e.name)}</a>
    <nav>
        ${o}
    </nav>
  </header>

  <main id="top">
    <section class="hero" data-label="hero">
      <h1>${v(e.name)}</h1>
      <p class="tagline">${v(e.tagline)}</p>
      <button class="cta" id="cta" type="button"${s}>${v(e.cta)}</button>
    </section>

${c}
  </main>

  <footer class="site-footer" data-label="footer">
    <p>&copy; <span id="year">2026</span> ${v(e.name)}${t===`polished`?` &middot; Made with care by the AgentOffice team`:``}</p>
  </footer>${t===`wireframe`?``:`
  <script src="script.js"><\/script>`}
</body>
</html>
`}function ne(e,t){let n=`    <section class="block${t}" id="${e.id}" data-label="${v(e.title.toLowerCase())}">\n      <h2>${v(e.title)}</h2>`,r=`    </section>`;switch(e.type){case`cards`:return`${n}
      <div class="cards">
${e.items.map(e=>`        <article class="card">
          <h3>${v(e.title)}</h3>
          <p>${v(e.text)}</p>${e.meta?`\n          <span class="meta">${v(e.meta)}</span>`:``}
        </article>`).join(`
`)}
      </div>
${r}`;case`info`:return`${n}
      <div class="info">
${e.lines.map(e=>`        <p>${v(e)}</p>`).join(`
`)}
      </div>
${r}`;case`form`:return`${n}
      <p>${v(e.text)}</p>
      <form id="${e.id}-form" novalidate>
        <label class="sr-only" for="${e.id}-${e.field.name}">${v(e.field.label)}</label>
        <input id="${e.id}-${e.field.name}" name="${e.field.name}" type="${e.field.type}" placeholder="${v(e.field.placeholder)}" maxlength="100" autocomplete="off">
        <button type="submit">${v(e.button)}</button>
      </form>
      <p class="form-msg" id="form-msg" role="status" aria-live="polite"></p>
${r}`;case`todo`:return`${n}
      <div class="todo-app">
        <form id="todo-form">
          <label class="sr-only" for="todo-input">New task</label>
          <input id="todo-input" name="task" type="text" placeholder="What needs doing?" maxlength="120" autocomplete="off">
          <button type="submit">Add</button>
        </form>
        <ul id="todo-list" class="todo-list"></ul>
        <p class="todo-count" id="todo-count"></p>
      </div>
${r}`}}function re(e,{stage:t,safe:n}){let r=t!==`built`||n,i=t===`polished`,a=[`// ${e.name}: page interactions`],o=e.sections.find(e=>e.type===`form`),s=e.sections.find(e=>e.type===`todo`),c=e.sections[0];return r?(a[0]=`'use strict';\n\n${a[0]}`,a.push(`document.getElementById('cta').addEventListener('click', function () {
  ${s?`document.getElementById('todo-input').focus();`:`document.getElementById('${c.id}').scrollIntoView({ behavior: 'smooth' });`}
});`),o&&o.type===`form`&&a.push(`const form = document.getElementById('${o.id}-form');
const message = document.getElementById('form-msg');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = form.elements.namedItem('${o.field.name}').value.trim().slice(0, 100);
  if (!value) {
    message.textContent = 'Please fill in the field first.';
    return;
  }
  // textContent never parses HTML, so user input cannot inject markup or scripts.
  message.textContent = ${y(o.thanks[0])} + value + ${y(o.thanks[1])};
  form.reset();
});`),s&&a.push(`const STORAGE_KEY = 'tickit-items';
let items = load();

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((i) => typeof i.text === 'string') : [];
  } catch {
    return []; // storage can be unavailable (private mode, sandboxed preview)
  }
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* ignore */ }
}

function render() {
  const list = document.getElementById('todo-list');
  list.replaceChildren();
  items.forEach((item, i) => {
    const li = document.createElement('li');
    li.className = item.done ? 'done' : '';
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = item.done;
    box.addEventListener('change', () => { item.done = box.checked; save(); render(); });
    const text = document.createElement('span');
    text.textContent = item.text; // safe: never parsed as HTML
    label.append(box, ' ', text);
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = 'x';
    del.setAttribute('aria-label', 'Delete task');
    del.addEventListener('click', () => { items.splice(i, 1); save(); render(); });
    li.append(label, del);
    list.append(li);
  });
  const left = items.filter((i) => !i.done).length;
  document.getElementById('todo-count').textContent = items.length ? left + ' of ' + items.length + ' left' : 'Nothing yet. Enjoy the calm.';
}

document.getElementById('todo-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = document.getElementById('todo-input');
  const text = input.value.trim().slice(0, 120);
  if (!text) return;
  items.push({ text, done: false });
  input.value = '';
  save();
  render();
});

render();`),i&&a.push(`// Fade sections in as they scroll into view (CSS respects reduced motion).
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('visible'));
}

document.getElementById('year').textContent = String(new Date().getFullYear());`),a.join(`

`)+`
`):(o&&o.type===`form`&&a.push(`document.getElementById('${o.id}-form').addEventListener('submit', function (event) {
  event.preventDefault();
  var value = document.getElementById('${o.id}-${o.field.name}').value;
  // Show a friendly confirmation to the visitor
  document.getElementById('form-msg').innerHTML = ${y(o.thanks[0])} + value + ${y(o.thanks[1])};
});`),s&&a.push(`var items = [];

function render() {
  var list = document.getElementById('todo-list');
  list.innerHTML = '';
  items.forEach(function (item, i) {
    list.innerHTML += '<li class="' + (item.done ? 'done' : '') + '"><label><input type="checkbox" data-i="' + i + '"' + (item.done ? ' checked' : '') + '> <span>' + item.text + '</span></label><button data-del="' + i + '" aria-label="Delete">x</button></li>';
  });
  document.getElementById('todo-count').innerHTML = items.length + ' tasks';
}

document.getElementById('todo-form').addEventListener('submit', function (event) {
  event.preventDefault();
  var input = document.getElementById('todo-input');
  items.push({ text: input.value, done: false });
  input.value = '';
  render();
});

document.getElementById('todo-list').addEventListener('click', function (event) {
  var t = event.target;
  if (t.dataset.del) { items.splice(Number(t.dataset.del), 1); render(); }
  if (t.dataset.i) { items[Number(t.dataset.i)].done = t.checked; render(); }
});`),a.join(`

`)+`
`)}function S(e,t){if(!t)return[e,f(e)>.45?`#111111`:`#ffffff`];let n=m(e,`#ffffff`)>=m(e,`#111111`)?`#ffffff`:`#111111`;return[h(e,[n]),n]}function ie(e,t,n,r,i){let a=t.palette,[o,s]=S(a.accent,i),[c,l]=S(a.accent2,i),u=i?h(a.muted,[a.bg,a.surface]):a.muted,d=i?h(o,[a.bg,a.surface]):o,f=`/* ${e.name} styles. Brand tokens come from the team's shared memory. */
:root {
  --bg: ${a.bg};
  --surface: ${a.surface};
  --text: ${a.text};
  --muted: ${u};
  --accent: ${o};
  --accent-2: ${c};
  --accent-ink: ${d};
  --on-accent: ${s};
  --on-accent-2: ${l};
  --radius: ${t.radius}px;
  --font: ${t.font};
  --h-scale: ${t.headingScale};
  --line: color-mix(in srgb, var(--muted) 22%, transparent);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; font-family: var(--font); background: var(--bg); color: var(--text); line-height: 1.6; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.site-header {
  position: sticky; top: 0; z-index: 10;
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 14px clamp(16px, 4vw, 40px);
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--line);
}
.logo { font-weight: 800; font-size: 1.15rem; color: var(--text); text-decoration: none; }
nav a { margin-left: 18px; color: var(--muted); text-decoration: none; font-size: 0.95rem; }
nav a:hover { color: var(--accent-ink); }

.hero {
  text-align: center;
  padding: clamp(56px, 10vw, 110px) 24px clamp(48px, 8vw, 84px);
  background: radial-gradient(ellipse at top, color-mix(in srgb, var(--accent) 18%, transparent), transparent 65%);
}
h1 { font-size: calc(clamp(2.2rem, 6vw, 3.6rem) * var(--h-scale)); line-height: 1.1; margin: 0 0 12px; letter-spacing: -0.02em; }
h2 { font-size: calc(1.8rem * var(--h-scale)); margin: 0 0 18px; }
h3 { margin: 0 0 6px; font-size: 1.1rem; }
.tagline { color: var(--muted); font-size: 1.2rem; margin: 0 auto 28px; max-width: 34ch; }
.cta {
  background: var(--accent); color: var(--on-accent); border: 0; cursor: pointer;
  padding: 14px 28px; border-radius: var(--radius); font: inherit; font-weight: 700;
}

.block { max-width: 980px; margin: 0 auto; padding: 48px clamp(16px, 4vw, 32px); }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.card p { color: var(--muted); margin: 0 0 10px; }
.card .meta { color: var(--accent-ink); font-weight: 700; }
.info p { margin: 4px 0; font-size: 1.05rem; }

form { display: flex; gap: 10px; flex-wrap: wrap; }
input[type="text"], input[type="email"] {
  flex: 1; min-width: 200px; padding: 12px 14px; font: inherit;
  border-radius: var(--radius); border: 1px solid var(--line);
  background: var(--surface); color: var(--text);
}
button[type="submit"] {
  padding: 12px 22px; border: 0; border-radius: var(--radius); cursor: pointer;
  background: var(--accent-2); color: var(--on-accent-2); font: inherit; font-weight: 700;
}
.form-msg { min-height: 1.6em; margin-top: 12px; color: var(--accent-ink); font-weight: 600; }

.todo-app { max-width: 560px; margin: 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.todo-list { list-style: none; padding: 0; margin: 16px 0 8px; }
.todo-list li { display: flex; justify-content: space-between; align-items: center; padding: 10px 4px; border-bottom: 1px solid var(--line); }
.todo-list li.done span { text-decoration: line-through; color: var(--muted); }
.todo-list button { background: none; border: 0; color: var(--muted); cursor: pointer; font-size: 1rem; }
.todo-count { color: var(--muted); font-size: 0.9rem; margin: 0; }

.site-footer { text-align: center; padding: 32px 16px; color: var(--muted); border-top: 1px solid var(--line); margin-top: 32px; }
`;return n&&(f+=`
/* Polish: motion, hover and focus states */
.card, .cta, button[type="submit"] { transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease; }
.card:hover { transform: translateY(-4px); box-shadow: 0 14px 30px -14px color-mix(in srgb, var(--accent) 60%, transparent); }
.cta:hover, button[type="submit"]:hover { filter: brightness(1.08); transform: translateY(-1px); }
:focus-visible { outline: 3px solid var(--accent-2); outline-offset: 2px; }
.reveal { opacity: 0; transform: translateY(18px); transition: opacity 0.6s ease, transform 0.6s ease; }
.reveal.visible { opacity: 1; transform: none; }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .reveal { opacity: 1; transform: none; transition: none; }
  .card, .cta, button[type="submit"] { transition: none; }
}
`,i||(f+=`
/* A quieter look for secondary text */
.card p, .site-footer { color: color-mix(in srgb, var(--muted) 45%, var(--bg)); }
`)),r&&(f+=`
/* Phones: let the header and forms wrap instead of overflowing */
@media (max-width: 600px) {
  .site-header { flex-wrap: wrap; }
  nav { display: flex; flex-wrap: wrap; gap: 4px 14px; }
  nav a { margin-left: 0; }
  form { flex-direction: column; }
  input[type="text"], input[type="email"] { min-width: 0; }
}
`),f}function ae(e){let t=e.palette;return`/* Design draft: structure plus the proposed palette. Real styling comes in the build. */
* { box-sizing: border-box; }
body { margin: 0; padding: 8px; font-family: ui-monospace, Consolas, monospace; background: ${t.bg}; color: ${t.muted}; font-size: 14px; }
[data-label] { position: relative; border: 2px dashed ${t.muted}; border-radius: 6px; background: ${t.surface}; margin: 14px 6px; padding: 18px 14px 12px; }
[data-label]::before { content: attr(data-label); position: absolute; top: -10px; left: 10px; padding: 0 6px; background: ${t.bg}; color: ${t.muted}; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; }
.site-header { display: flex; justify-content: space-between; align-items: center; }
nav a { margin-left: 12px; color: ${t.muted}; }
.logo { color: ${t.text}; font-weight: bold; }
.hero { text-align: center; padding: 36px 14px; border-color: ${t.accent}; }
h1, h2, h3 { color: ${t.text}; font-weight: 600; margin: 0 0 8px; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.card { border: 1px dashed ${t.muted}; padding: 10px; }
.card p, .info p { margin: 2px 0; }
.meta { color: ${t.accent}; }
form { display: flex; gap: 8px; }
input, button { font: inherit; padding: 8px; border: 1px dashed ${t.muted}; background: transparent; color: ${t.text}; }
button { border-style: solid; background: ${t.accent}; color: ${f(t.accent)>.45?`#111111`:`#ffffff`}; }
input { flex: 1; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
`}var C=`#1c1b18`,w=`#6b665c`,T=`#c9c3b6`,E=`#faf8f3`,D=`system-ui, -apple-system, 'Segoe UI', sans-serif`,O=e=>e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`);function k(e,t,n=1/0){let r=[],i=``;for(let n of e.split(/\s+/))i&&(i+` `+n).length>t?(r.push(i),i=n):i=i?`${i} ${n}`:n;if(i&&r.push(i),r.length<=n)return r;let a=r.slice(0,Math.max(1,n));return a[a.length-1]=a[a.length-1].replace(/[\s.,;:]*$/,``)+`...`,a}var oe=e=>e.map(e=>e.replace(/[.\s]+$/,``)+`.`).join(` `),se=e=>e.type===`todo`?`the to-do list`:e.title.toLowerCase();function A(e,t,n,r={}){return`<text x="${e}" y="${t}" font-family="${O(r.font??D)}" font-size="${r.size??12}" font-weight="${r.weight??400}" fill="${r.fill??C}" text-anchor="${r.anchor??`start`}">${O(n)}</text>`}function j(e,t,n,r,i={}){return n.map((n,a)=>A(e,t+a*r,n,i)).join(``)}var M=e=>m(e,`#ffffff`)>=m(e,`#111111`)?`#ffffff`:`#111111`;function N(e,t,n,r,i){return`<svg xmlns="http://www.w3.org/2000/svg" width="${e}" height="${t}" viewBox="0 0 ${e} ${t}" role="img" aria-label="${O(n)}">
<title>${O(n)}</title>
<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C}"/></marker></defs>
<rect width="${e}" height="${t}" fill="${E}"/>
<rect x="12" y="12" width="${e-24}" height="${t-24}" fill="none" stroke="${C}" stroke-width="1.5"/>
${A(40,50,n,{size:20,weight:700})}
${A(e-40,50,r,{size:12,fill:w,anchor:`end`})}
<line x1="40" y1="64" x2="${e-40}" y2="64" stroke="${C}"/>
${i}
</svg>
`}function ce(e,t){let n=t.palette,r=t.font,i=Math.min(t.radius,12),a=[],o=[],s=90,c=(e,t,n,r,i)=>{a.push(`<rect x="40" y="${s}" width="380" height="${e}" fill="${t}" stroke="${T}"/>`,n),o.push({cy:s+e/2,title:r,note:i}),s+=e},l=e.sections.map(e=>e.title);c(40,n.bg,A(54,s+25,e.name,{size:13,weight:700,fill:n.text,font:r})+A(406,s+25,l.join(`   `),{size:10,fill:n.muted,anchor:`end`,font:r}),`Header`,`Logo, and links to ${l.join(`, `)}. Stays at the top while scrolling.`),c(136,d(n.bg,n.accent,.12),A(230,s+50,e.name,{size:Math.round(26*t.headingScale),weight:700,fill:n.text,anchor:`middle`,font:r})+A(230,s+74,e.tagline,{size:11,fill:n.muted,anchor:`middle`,font:r})+`<rect x="170" y="${s+90}" width="120" height="28" rx="${i}" fill="${n.accent}"/>`+A(230,s+108,e.cta,{size:11,weight:700,fill:M(n.accent),anchor:`middle`,font:r}),`Hero`,`The name, the tagline and one call to action: "${e.cta}".`);for(let t of e.sections){let e=A(56,s+26,t.title,{size:15,weight:700,fill:n.text,font:r});if(t.type===`cards`){let a=Math.min(t.items.length,4),o=(348-(a-1)*8)/a,l=t.items.slice(0,a).map((e,t)=>{let a=56+t*(o+8);return`<rect x="${a}" y="${s+40}" width="${o}" height="62" rx="${Math.min(i,8)}" fill="${n.surface}" stroke="${d(n.muted,n.surface,.7)}"/>`+A(a+8,s+58,e.title,{size:10,weight:700,fill:n.text,font:r})+`<rect x="${a+8}" y="${s+66}" width="${o-20}" height="4" fill="${d(n.muted,n.surface,.5)}"/>`+(e.meta?A(a+8,s+92,e.meta,{size:10,weight:700,fill:n.accent,font:r}):``)}).join(``);c(116,n.bg,e+l,t.title,`${t.items.length} cards: ${t.items.map(e=>e.title).join(`, `)}.`)}else if(t.type===`info`)c(90,n.bg,e+j(56,s+48,t.lines,15,{size:11,fill:n.text,font:r}),t.title,oe(t.lines));else if(t.type===`form`){let a=e+`<rect x="56" y="${s+42}" width="230" height="28" rx="${Math.min(i,8)}" fill="${n.surface}" stroke="${d(n.muted,n.surface,.5)}"/>`+A(66,s+60,t.field.placeholder,{size:10,fill:n.muted,font:r})+`<rect x="294" y="${s+42}" width="110" height="28" rx="${Math.min(i,8)}" fill="${n.accent2}"/>`+A(349,s+60,t.button,{size:10,weight:700,fill:M(n.accent2),anchor:`middle`,font:r});c(88,n.bg,a,t.title,`One field ("${t.field.label}") and a "${t.button}" button; a thank-you appears below. ${t.text}`)}else{let a=[`Water the plants`,`Reply to Sam`,`Buy oat milk`].map((e,t)=>`<rect x="64" y="${s+80+t*20}" width="10" height="10" rx="2" fill="none" stroke="${n.muted}"/>`+A(82,s+89+t*20,e,{size:10,fill:n.text,font:r})).join(``),o=e+`<rect x="56" y="${s+40}" width="270" height="26" rx="${Math.min(i,8)}" fill="${n.surface}" stroke="${d(n.muted,n.surface,.5)}"/><rect x="334" y="${s+40}" width="70" height="26" rx="${Math.min(i,8)}" fill="${n.accent2}"/>`+A(369,s+57,`Add`,{size:10,weight:700,fill:M(n.accent2),anchor:`middle`,font:r})+a;c(150,n.bg,o,t.title,`Type a task and press Add. Tick it off when it's done; the list is kept in this browser.`)}}c(36,n.bg,A(230,s+22,`© ${e.name}`,{size:10,fill:n.muted,anchor:`middle`,font:r}),`Footer`,`Copyright line.`),o.forEach((e,t)=>{let n=(o[t+1]?.cy??1/0)-e.cy-34,r=Math.min(3,1+Math.max(0,Math.floor(n/15)));a.push(`<line x1="426" y1="${e.cy}" x2="450" y2="${e.cy}" stroke="${C}" stroke-dasharray="3 3"/>`,`<circle cx="462" cy="${e.cy}" r="11" fill="${C}"/>`,A(462,e.cy+4,String(t+1),{size:12,weight:700,fill:E,anchor:`middle`}),A(482,e.cy-6,e.title,{size:13,weight:700}),j(482,e.cy+11,k(e.note,38,r),15,{size:12,fill:w}))});let u=[[`Background`,n.bg],[`Surface`,n.surface],[`Text`,n.text],[`Muted`,n.muted],[`Accent`,n.accent],[`Accent 2`,n.accent2]];a.push(A(730,104,`PALETTE`,{size:11,weight:700,fill:w})),u.forEach(([e,t],n)=>{let r=118+n*32;a.push(`<rect x="730" y="${r}" width="24" height="24" rx="3" fill="${t}" stroke="${T}"/>`,A(764,r+11,e,{size:12}),A(764,r+24,t,{size:11,fill:w}))});let f=118+u.length*32+24;return a.push(A(730,f,`TYPE`,{size:11,weight:700,fill:w}),A(730,f+40,`Aa`,{size:36,weight:700,font:r}),j(730,f+62,k(r.split(`,`)[0].replace(/'/g,``),24),15,{size:12}),A(730,f+96,`FEEL`,{size:11,weight:700,fill:w}),j(730,f+114,[...k(t.tone,24),`${t.radius}px corners`,`headings x${t.headingScale}`],16,{size:12})),N(960,Math.max(s+40,f+180),`${e.name} · Page map`,`Drawn by Mira (Designer) from design-spec.md`,a.join(`
`))}function P(e,t){let n=t.palette.accent,r=[],i=(e,t,n,i,a,o,s=!1)=>{r.push(`<rect x="${e}" y="${t}" width="${n}" height="${i}" rx="4" fill="#ffffff" stroke="${C}" stroke-width="1.5"${s?` stroke-dasharray="6 4"`:``}/>`,A(e+14,t+24,a,{size:14,weight:700}),j(e+14,t+44,k(o,Math.floor((n-28)/6.4),Math.floor((i-34)/15)),15,{size:12,fill:w}))},a=(e,t,n,i,a)=>{r.push(`<line x1="${e}" y1="${t}" x2="${n}" y2="${i}" stroke="${C}" stroke-width="1.5" marker-end="url(#arrow)"/>`),a&&r.push(A((e+n)/2+6,(t+i)/2-6,a,{size:11,fill:w}))},o=e.sections.find(e=>e.type===`form`),s=e.sections.some(e=>e.type===`todo`),c=s?`adds, ticks off and deletes tasks, and keeps them in this browser`:o&&o.type===`form`?`handles the "${o.title}" form and says thanks`:`smooth scrolling and fade-ins`;i(40,90,210,76,`Visitor's browser`,`Opens index.html. No server and no build step.`),a(250,128,336,128,`opens`),i(340,90,300,76,`index.html`,`The page: header, hero, ${e.sections.map(se).join(`, `)}, footer.`),i(680,90,240,76,`Content-Security-Policy`,`Only this site's own files may load or run.`,!0),a(680,128,644,128),a(430,166,300,236,`loads`),a(560,166,660,236,`loads`),i(110,240,330,80,`styles.css`,`The look: accent ${n}, ${t.font.split(`,`)[0].replace(/'/g,``)}, ${t.radius}px corners. Colors come from Team notes.`),i(520,240,330,80,`script.js`,`The behavior: ${c}.`),r.push(A(40,368,`WHEN SOMEONE USES IT`,{size:11,weight:700,fill:w}));let l=s?[`Types a task`,`Presses "Add"`,`script.js trims it and skips empty tasks`,`Saved in this browser and the list is redrawn with textContent (safe)`]:o&&o.type===`form`?[`Types their ${o.field.label.replace(/^your /i,``).toLowerCase()}`,`Presses "${o.button}"`,`script.js checks it isn't empty`,`Shows "${o.thanks[0]}...${o.thanks[1]}" with textContent (safe from XSS)`]:[`Opens the page`,`Presses "${e.cta}"`,`The page scrolls smoothly`,`Sections fade in (not with reduced motion)`];return l.forEach((e,t)=>{let i=40+t*220;r.push(`<rect x="${i}" y="380" width="196" height="88" rx="4" fill="#ffffff" stroke="${C}"/>`,`<circle cx="${i+22}" cy="402" r="11" fill="${n}"/>`,A(i+22,406,String(t+1),{size:12,weight:700,fill:M(n),anchor:`middle`}),j(i+14,432,k(e,27,3),15,{size:12})),t<l.length-1&&a(i+196+2,424,i+196+22,424)}),r.push(A(40,506,`CHECKED BY`,{size:11,weight:700,fill:w})),[`Rex: security (XSS, inline scripts, CSP)`,`Iris: how it looks on desktop and phone`,`Quinn: links, labels, empty input, phone`].forEach((e,t)=>{let n=40+t*300;r.push(`<rect x="${n}" y="518" width="284" height="30" rx="15" fill="none" stroke="${T}"/>`,A(n+14,538,e,{size:12}))}),N(960,580,`${e.name} · How it works`,`Drawn by Ollie (Docs)`,r.join(`
`))}var F=class{model;speed;kind=`simulated`;spec=null;stage=null;constructor(e,t){this.model=e,this.speed=t}think(e){return this.spec??=o(e.templateId,e.goal),new L(e,this.speed,this.spec,()=>this.stage,e=>this.stage=e).go()}},I=(e,t)=>Math.round(e+Math.random()*(t-e)),L=class{ctx;speed;spec;getStage;setStage;constructor(e,t,n,r,i){this.ctx=e,this.speed=t,this.spec=n,this.getStage=r,this.setStage=i}get agent(){return this.ctx.agent}pause(e){return this.ctx.sleep(e/this.speed)}async*say(e,t,n){yield{type:`status`,status:`thinking`},await this.pause(500+Math.min(1800,t.length*14)),yield{type:`usage`,inputTokens:I(900,2200)+this.contextTokens(),outputTokens:Math.round(t.length/3.5)+I(40,160)},yield{type:`message`,to:e,text:t,as:n},await this.pause(900+Math.min(1600,t.length*12))}async*work(e,t){yield{type:`status`,status:`working`,detail:e},await this.pause(t)}async*write(e,t){yield{type:`status`,status:`working`,detail:`writing ${e}`},await this.pause(600+Math.min(2200,t.length/3)),yield{type:`usage`,inputTokens:I(1500,3e3)+this.contextTokens(),outputTokens:Math.round(t.length/3.6)};let n=yield{type:`write_file`,path:e,content:t};if(n&&!n.ok)throw Error(`Could not write ${e}: ${n.error}`)}async*writeProject(e,t,n){let r=b(this.spec,this.ctx.getMemory().brand,{stage:e,safe:t,mobile:this.knowsMobileLesson(),readable:this.knowsContrastLesson()});for(let[e,t]of Object.entries(r))(!n||n.includes(e))&&await this.ctx.readFile(e)!==t&&(yield*this.write(e,t));this.setStage(e)}contextTokens(){return this.ctx.recentMessages().length*40}memory(){return this.ctx.getMemory()}knowsXssLesson(){return this.memory().lessons.some(e=>/innerhtml|textcontent|xss/i.test(e.text))}knowsMobileLesson(){return this.memory().lessons.some(e=>/mobile breakpoint|phone/i.test(e.text))}knowsContrastLesson(){return this.memory().lessons.some(e=>/contrast/i.test(e.text))}async*go(){let e=this.ctx.task;switch(e.kind){case`kickoff`:return yield*this.kickoff();case`design`:return yield*this.design(e.feedback);case`build`:return yield*this.build(e.feedback);case`review`:return yield*this.review(e.attempt);case`fix`:return yield*this.fix(e.findings);case`polish`:return yield*this.polish();case`test`:return yield*this.test(e.attempt);case`qa_fix`:return yield*this.qaFix(e.findings);case`visual_review`:return yield*this.visualReview(e.attempt);case`visual_fix`:return yield*this.visualFix(e.findings);case`docs`:return yield*this.docs(e.feedback);case`revise`:return yield*this.revise(e.feedback);case`triage`:return yield*this.triage(e.text);case`comment`:return yield*this.comment(e.text);case`followup`:return yield*this.followup(e.instruction,e.from);case`wrapup`:return yield*this.wrapup()}}async*kickoff(){let e=this.spec;yield*this.say(`all`,`Morning team! New project: ${e.name}. Goal: "${this.ctx.goal}"`),yield{type:`memory_write`,write:{section:`project`,name:e.name,goal:this.ctx.goal}},yield*this.say(`all`,`Plan: Mira designs, Kai builds, Rex reviews security, Iris checks how it looks in a real browser, Quinn tests, Ollie writes the docs. I'll check in with the boss at each gate.`),yield{type:`memory_write`,write:{section:`stack`,items:[`HTML`,`CSS`,`Vanilla JavaScript`]}},yield{type:`memory_write`,write:{section:`decisions`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`}};let t=this.memory();return(t.lessons.length||t.preferences.length)&&(yield*this.say(`all`,`Heads up: Team notes has ${t.lessons.length} lesson(s) and ${t.preferences.length} boss preference(s) from earlier. Please read them before you start.`)),yield{type:`handoff`,to:`design`,what:`project brief`},yield*this.say(`design`,`Mira, you're up. Sections I'm thinking: ${c(e)}.`),{summary:`Kicked off the project`}}async*triage(e){let t=e.toLowerCase(),n;return/secur|xss|safe|hack|privacy/.test(t)?n=`security`:/readme|doc|explain|instructions/.test(t)?n=`docs`:/\btest|\bqa\b|mobile|phone|responsive|accessib/.test(t)?n=`qa`:/contrast|readab|hard to read|faint|align|overlap|spacing|cut off|screenshot/.test(t)?n=`visual`:_(e,this.memory().brand).changes.length||/design|color|colour|look|font|layout|style/.test(t)?n=`design`:/code|bug|button|feature|broken|fix|add|remove/.test(t)&&(n=`code`),n?(yield*this.say(`user`,`On it. ${r[n].name} is the right person for that.`),yield{type:`handoff`,to:n,what:`boss feedback`},{summary:`Routed feedback`,routeTo:n}):(yield{type:`memory_write`,write:{section:`preferences`,text:e}},yield*this.say(`all`,`Boss says: "${e}". I've added it to Team notes so we all follow it.`),{summary:`Recorded a team-wide preference`})}async*wrapup(){return yield{type:`memory_write`,write:{section:`decisions`,text:`Shipped ${this.spec.name} (${new Date().toISOString().slice(0,10)}).`}},yield*this.say(`all`,`That's a wrap! ${this.spec.name} is shipped. Great teamwork, everyone.`),yield*this.say(`lead`,`Thanks Ada. Shipping feels good.`,`code`),{summary:`Project shipped`}}async*design(e){let t=this.spec,n=this.memory(),r=e?n.brand:t.brand;if(e){yield*this.say(`user`,`Got it: "${e}". Reworking the direction.`);let t=_(e,r);r=t.brand,yield{type:`memory_write`,write:{section:`preferences`,text:e}},t.changes.length&&(yield*this.say(`code`,`Changes: ${t.changes.join(`, `)}.`))}else{yield*this.say(`code`,`Starting on ${t.name}. Mood: ${r.tone}. Layout: ${c(t)}.`);for(let e of n.preferences){let t=_(e.text,r);t.changes.length&&(r=t.brand,yield*this.say(`all`,`Applying a saved boss preference ("${e.text}"): ${t.changes.join(`, `)}.`))}}return yield*this.work(`picking colors and type`,1400),yield{type:`memory_write`,write:{section:`brand`,palette:r.palette,font:r.font,tone:r.tone,radius:r.radius,headingScale:r.headingScale}},yield{type:`memory_write`,write:{section:`decisions`,text:`Palette: accent ${r.palette.accent} on ${p(r.palette)?`dark`:`light`} background ${r.palette.bg}.`}},yield*this.designDocs(r),yield*this.writeProject(`wireframe`,!1),yield*this.say(`code`,`Wireframe is in the preview. I need ${t.sections.length+1} sections and the palette is in Team notes (accent ${r.palette.accent}).`),yield*this.say(`design`,`Looks clear. Waiting for the boss to approve before I build.`,`code`),yield{type:`request_approval`,title:`Approve the design direction?`,summary:`Mira proposes a ${r.tone} look: accent ${r.palette.accent} on ${p(r.palette)?`dark`:`light`} background, ${r.font.split(`,`)[0].replace(/'/g,``)} type. Sections: ${c(t)}. Reject with a reason (e.g. "make it darker") to get a new direction.`},{summary:`Design draft ready`}}async*designDocs(e){yield*this.write(`design-spec.md`,this.designSpec(e)),yield*this.write(`page-map.svg`,ce(this.spec,e))}designSpec(e){let t=e.palette;return`# ${this.spec.name}: design spec

**Tone:** ${e.tone}
**Font:** ${e.font}
**Corner radius:** ${e.radius}px, heading scale ${e.headingScale}

## Palette
| Token | Color |
|---|---|
| Background | ${t.bg} |
| Surface | ${t.surface} |
| Text | ${t.text} |
| Muted | ${t.muted} |
| Accent | ${t.accent} |
| Accent 2 | ${t.accent2} |

## Layout
${[`Header with logo and navigation`,`Hero: name, tagline, call to action`,...this.spec.sections.map(e=>`${e.title} section`),`Footer`].map((e,t)=>`${t+1}. ${e}`).join(`
`)}

The diagram in \`page-map.svg\` shows the same layout in the palette.

## Copy
- Tagline: "${this.spec.tagline}"
- Call to action: "${this.spec.cta}"
`}async*build(e){let t=this.knowsXssLesson();return yield*this.say(`design`,`Reading your spec and the palette from Team notes. Building now.`),e&&(yield*this.say(`user`,`Also taking your note into account: "${e}".`)),t&&(yield*this.say(`security`,`FYI Rex: Team notes says never to put user input in innerHTML, so I'm using textContent from the start.`)),yield*this.work(`scaffolding the page`,1200),yield*this.writeProject(`built`,t,[`styles.css`]),yield*this.writeProject(`built`,t,[`index.html`]),yield*this.writeProject(`built`,t),yield*this.say(`design`,`Built it. Check the colors in the preview.`),yield*this.say(`code`,`Love it. The accent pops exactly how I hoped.`,`design`),yield{type:`handoff`,to:`security`,what:`build for review`},yield{type:`request_approval`,title:`Send the build to security review?`,summary:`Kai built index.html, styles.css and script.js. Have a look in the live preview. Approve to send it to Rex, or reject with what to change first.`},{summary:`First build done`}}async*fix(e){return yield*this.say(`security`,`Fair catch. Fixing all ${e.length}: textContent instead of innerHTML, handlers moved into script.js, and a Content-Security-Policy.`),yield*this.writeProject(`fixed`,!0),yield{type:`memory_write`,write:{section:`decisions`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`}},yield{type:`handoff`,to:`security`,what:`patched build`},yield*this.say(`security`,`Patched. Mind taking another look?`),{summary:`Security fixes applied`}}async*polish(){yield*this.say(`code`,`Before docs: can we add hover states and a gentle fade-in? Nothing flashy.`,`design`),yield*this.say(`design`,`Sure. I'll respect prefers-reduced-motion too.`);let e=this.knowsContrastLesson();return yield*this.writeProject(`polished`,!0),yield*this.say(`design`,e?`Done: hover lift on cards, focus rings, fade-in on scroll, and a footer credit. Team notes says to keep text at 4.5:1 contrast, so the small print stays readable.`:`Done: hover lift on cards, focus rings, fade-in on scroll, a footer credit, and a quieter, softer color for the secondary text.`),yield{type:`handoff`,to:`visual`,what:`polished site`},yield*this.say(`visual`,`Iris, your turn: does it look right in a real browser?`),{summary:`Polish pass done`}}async*visualFix(e){let t=e.some(e=>e.startsWith(`Low contrast`));return yield*this.say(`visual`,t?`Good eye. Bringing every text color up to at least 4.5:1, buttons included.`:`On it: fixing ${e.length===1?`that`:`all ${e.length}`}.`),yield*this.writeProject(this.getStage()??`polished`,!0),t&&(yield{type:`memory_write`,write:{section:`decisions`,text:`Muted text, accent text and button labels are all at least 4.5:1 against their background; no faded text.`}}),yield{type:`handoff`,to:`visual`,what:`fixed styles`},yield*this.say(`visual`,`Fixed. Mind looking again?`),{summary:`Visual fixes applied`}}async*qaFix(e){return yield*this.say(`qa`,`Good catch. Fixing ${e.length===1?`it`:`all ${e.length}`}: adding a phone breakpoint so the header and forms wrap.`),yield*this.writeProject(this.getStage()??`polished`,!0),yield{type:`memory_write`,write:{section:`decisions`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`}},yield{type:`handoff`,to:`qa`,what:`fixed build`},yield*this.say(`qa`,`Fixed. Try it at phone width again.`),{summary:`QA fixes applied`}}async*test(e){yield*this.say(`code`,e===1?`Running my checklist: every link, every label, empty inputs, and a 375px phone.`:`Re-testing at phone width.`),yield*this.work(`clicking every link and submitting empty forms`,1800),yield*this.work(`resizing to 375px`,1e3);let t=await this.ctx.readFile(`index.html`)??``,n=await this.ctx.readFile(`styles.css`)??``,r=await this.ctx.readFile(`script.js`)??``;yield{type:`usage`,inputTokens:Math.round((t.length+n.length+r.length)/3.5)+1200,outputTokens:I(250,500)};let{findings:i,passed:a}=R(t,n,r);if(i.length)return yield{type:`status`,status:`blocked`,detail:`${i.length} bug(s) found`},yield*this.say(`code`,`Found ${i.length} bug(s):\n${i.map((e,t)=>`${t+1}. ${e}`).join(`
`)}\nEverything else passed: ${a.join(`, `)}.`),i.some(e=>e.includes(`breakpoint`))&&(yield{type:`memory_write`,write:{section:`lessons`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`}}),{summary:`QA failed`,verdict:`fail`,findings:i};let o=this.knowsMobileLesson()&&e===1?` The phone layout was right first time, thanks to Team notes.`:``;return yield*this.say(`all`,`QA passed: ${a.join(`, `)}.${o}`),yield{type:`handoff`,to:`docs`,what:`tested site`},{summary:`QA passed`,verdict:`pass`}}async*visualReview(e){let t=null,n=`The browser didn't open, so I'm checking the colors in styles.css instead.`;this.ctx.canLook&&(yield*this.say(`code`,e===1?`Opening it in a real browser: a 1280px desktop and a 390px phone.`:`Looking again with fresh eyes.`));try{t=await this.ctx.lookAtPage([`desktop`,`phone`])}catch(e){if(this.ctx.signal.aborted)throw e;e instanceof i&&(n=e.say)}let r,o;if(t)yield{type:`usage`,inputTokens:t.shots.reduce((e,t)=>e+Math.round(t.width*t.height/750),0)+1500+this.contextTokens(),outputTokens:I(300,600)},yield*this.work(`comparing the screenshots with design-spec.md`,1600),r=a(t),o=`${t.shots.length} screenshots, text contrast, sideways scrolling, text size, script errors and images`;else{yield*this.say(`code`,e===1?n:`Measuring the text colors in styles.css again.`);let t=await this.ctx.readFile(`styles.css`)??``;yield{type:`usage`,inputTokens:Math.round(t.length/3.5)+1200,outputTokens:I(250,500)},yield*this.work(`measuring text colors`,1400),r=z(t),o=`text contrast in styles.css`}if(r.length)return yield{type:`status`,status:`blocked`,detail:`${r.length} visual issue(s)`},yield*this.say(`code`,`Sending it back. ${r.length===1?`One thing`:`${r.length} things`} I can see:\n${r.map((e,t)=>`${t+1}. ${e}`).join(`
`)}`),r.some(e=>e.startsWith(`Low contrast`))&&(yield{type:`memory_write`,write:{section:`lessons`,text:`Keep every text color at 4.5:1 contrast or better against its background (3:1 for large headings), button labels included. Fading text to look subtle makes it unreadable.`}}),r.some(e=>e.startsWith(`Sideways scrolling`))&&(yield{type:`memory_write`,write:{section:`lessons`,text:`Check the page on a 390px phone: nothing may be wider than the screen. Add a mobile breakpoint so rows wrap.`}}),{summary:`Visual review failed`,verdict:`fail`,findings:r};let s=this.knowsContrastLesson()&&e===1?` The colors were readable first time, thanks to Team notes.`:``;return yield*this.say(`all`,`${t?`Looks right on desktop and phone.`:`Every text color is readable now.`} Checked ${o}.${s}`),yield{type:`handoff`,to:`qa`,what:`reviewed site`},yield*this.say(`qa`,`Quinn, it looks the part. All yours: break it if you can.`),{summary:`Visual review passed`,verdict:`pass`}}async*review(e){yield*this.say(`code`,e===1?`Reviewing index.html and script.js. Assuming every input is hostile.`:`Re-checking your patch.`),yield*this.work(`scanning for XSS, inline handlers and CSP`,2200);let t=await this.ctx.readFile(`index.html`)??``,n=await this.ctx.readFile(`script.js`)??``;yield{type:`usage`,inputTokens:Math.round((t.length+n.length)/3.5)+1200,outputTokens:I(250,500)};let r=B(t,n);if(r.length)return yield{type:`status`,status:`blocked`,detail:`${r.length} issue(s) found`},yield*this.say(`code`,`Blocking this build. ${r.length} issue(s):\n${r.map((e,t)=>`${t+1}. ${e}`).join(`
`)}`),r.some(e=>e.startsWith(`XSS`))&&(yield{type:`memory_write`,write:{section:`lessons`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`}}),r.some(e=>e.includes(`inline`))&&(yield{type:`memory_write`,write:{section:`lessons`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`}}),{summary:`Security review failed`,verdict:`fail`,findings:r};let i=this.knowsXssLesson()&&e===1?` Nice work remembering last time's lesson from Team notes.`:``;return yield*this.say(`all`,`Security review passed: user input uses textContent, no inline handlers, CSP is set.${i}`),{summary:`Security review passed`,verdict:`pass`}}async*docs(e){return yield*this.say(`code`,`Quick one: what's the command to run this?`),yield*this.say(`docs`,`No build step. Just open index.html in a browser.`,`code`),e&&(yield*this.say(`user`,`Updating the README for your note: "${e}".`)),yield*this.work(`reading the files and Team notes`,1400),yield*this.write(`how-it-works.svg`,P(this.spec,this.memory().brand)),yield*this.write(`README.md`,this.readme(e)),yield*this.say(`all`,`README.md is up: setup, file structure, design and security decisions, and the boss's preferences. I also drew how-it-works.svg to go with Mira's page map.`),yield{type:`request_approval`,title:`Final sign-off: ship it?`,summary:`${this.spec.name} is built, security-reviewed, polished and documented. Approve to ship, or reject with what still needs changing.`},{summary:`Docs written`}}readme(e){let t=this.memory();return`# ${this.spec.name}

${this.spec.tagline}

Built by the AgentOffice team: Mira (design), Kai (code), Rex (security), Iris (art direction), Quinn (QA) and Ollie (docs).

## Run it
No build step and no dependencies. Open \`index.html\` in any modern browser.

## Files
${[`index.html`,`styles.css`,`script.js`,`design-spec.md`,`page-map.svg`,`how-it-works.svg`,`README.md`].map(e=>`- \`${e}\``).join(`
`)}

## Design
- Tone: ${t.brand.tone}
- Accent color: ${t.brand.palette.accent}, background ${t.brand.palette.bg}
- Font: ${t.brand.font}
- Full details are in \`design-spec.md\`.

## Diagrams
- \`page-map.svg\`: the page from top to bottom, with the palette and type (by Mira).
- \`how-it-works.svg\`: how the files fit together and what happens when someone uses the page (by Ollie).

Open either one in a browser to view it.

## Security and quality
${(t.lessons.length?t.lessons.map(e=>`- ${e.text}`):[`- User input is always rendered with textContent.`]).join(`
`)}
- A Content-Security-Policy meta tag restricts scripts and styles to this site.
- Reviewed by Iris in a real browser at desktop (1280px) and phone (390px) widths: every text color meets WCAG AA contrast.
- Tested by Quinn: every link, form labels, empty submissions, and a 375px phone layout.

## Decisions
${t.decisions.slice(-6).map(e=>`- ${e.text}`).join(`
`)||`- None recorded.`}
${t.preferences.length||e?`\n## Notes from the boss\n${[...t.preferences.map(e=>e.text),...e?[e]:[]].map(e=>`- ${e}`).join(`
`)}\n`:``}`}async*comment(e){let t=this.agent,n=this.getStage(),{brand:r,changes:i}=_(e,this.memory().brand);return yield{type:`memory_write`,write:{section:`preferences`,text:e}},i.length&&(t===`design`||t===`code`)?(yield*this.say(`user`,`Good call. Changes: ${i.join(`, `)}.`),yield{type:`memory_write`,write:{section:`brand`,palette:r.palette,font:r.font,tone:r.tone,radius:r.radius,headingScale:r.headingScale}},n===`wireframe`||n===null?(yield*this.designDocs(r),yield*this.say(`code`,`Updated the palette in Team notes. Use it when you build.`),{summary:`Brand updated before build`}):t===`code`?(yield*this.writeProject(n,!0,[`styles.css`]),yield*this.say(`design`,`Applied the boss's change to styles.css. Have a look.`),{summary:`Applied style change`}):(yield*this.designDocs(r),yield{type:`handoff`,to:`code`,what:`updated palette`},yield*this.say(`code`,`Kai, the boss wants: ${i.join(`, `)}. New tokens are in Team notes. Can you update styles.css?`),{summary:`Asked code to apply brand change`,followUp:{agent:`code`,instruction:`apply brand update`}})):(yield*this.say(`user`,{lead:`Noted for the whole team. It's in Team notes.`,design:`Noted. I'll keep it in mind for the design, and it's saved in Team notes.`,code:`Noted. Saved to Team notes; I'll follow it in the code.`,security:`Noted. I'll factor that into my review. Saved to Team notes.`,visual:`Noted. I'll look for it when I open the page. Saved to Team notes.`,qa:`Noted. I'll add it to my test checklist. Saved to Team notes.`,docs:`Noted. I'll include it in the README.`}[t]),t===`docs`&&await this.ctx.readFile(`README.md`)&&(yield*this.write(`README.md`,this.readme())),{summary:`Recorded feedback`})}async*followup(e,t){let n=this.getStage()??`built`;return yield*this.say(t,e===`apply brand update`?`On it, re-skinning with the new tokens.`:`On it: ${e}.`),yield*this.writeProject(n===`wireframe`?`wireframe`:n,n!==`built`||this.knowsXssLesson(),[`styles.css`]),yield*this.say(t,`Updated styles.css. Live in the preview now.`),{summary:`Applied follow-up`}}async*revise(e){yield*this.say(`user`,`Understood: "${e}". Revising.`);let{brand:t,changes:n}=_(e,this.memory().brand);if(yield{type:`memory_write`,write:{section:`preferences`,text:e}},n.length){yield{type:`memory_write`,write:{section:`brand`,palette:t.palette,font:t.font,tone:t.tone,radius:t.radius,headingScale:t.headingScale}};let e=this.getStage()??`built`;yield*this.writeProject(e,e!==`built`||this.knowsXssLesson(),[`styles.css`]),yield*this.say(`user`,`Done: ${n.join(`, `)}. Take another look.`)}else yield*this.work(`revising`,1500),yield*this.say(`user`,`I've noted it in Team notes and adjusted what I could. Take another look.`);return{summary:`Revised after feedback`}}};function R(e,t,n){let r=[],i=[],a=(e,t,n)=>e?i.push(t):r.push(n),o=new Set([...e.matchAll(/\bid="([^"]+)"/g)].map(e=>e[1])),s=[...e.matchAll(/href="#([^"]*)"/g)].map(e=>e[1]).filter(e=>e&&!o.has(e));a(s.length===0,`all links go somewhere`,`Broken link(s): ${s.map(e=>`#${e}`).join(`, `)} point to sections that don't exist.`);let c=[...e.matchAll(/<input\b[^>]*\bid="([^"]+)"[^>]*>/g)].map(e=>e[1]).filter(t=>!RegExp(`<label[^>]*for="${t}"`).test(e));a(c.length===0,`every input has a label`,`Input(s) without a label: ${c.join(`, `)}. Screen readers can't announce them.`),a(!/<form\b/.test(e)||/if\s*\(\s*!\s*(value|text)\s*\)/.test(n),`empty submissions are handled`,`Submitting the form empty is accepted. It should ask for input first.`);let l=(e.match(/<button\b(?![^>]*\btype=)[^>]*>/g)??[]).length;return a(l===0,`buttons have explicit types`,`${l} button(s) have no type, so they may submit forms by accident.`),a(/name="viewport"/.test(e),`viewport tag is set`,`No viewport meta tag, so phones render the desktop layout zoomed out.`),a(/@media\s*\(\s*max-width/.test(t),`works on a 375px phone`,`No mobile breakpoint in styles.css: on a 375px phone the header and form rows can't wrap, so the layout gets cramped or overflows.`),{findings:r,passed:i}}function z(e){let t=Object.fromEntries([...e.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(e=>[e[1],e[2]])),n=[];for(let r of e.replace(/\/\*[\s\S]*?\*\//g,``).matchAll(/([^{}]+)\{([^{}]*)\}/g)){let e=r[2].match(/(?:^|;)\s*color:\s*color-mix\(in srgb,\s*var\(--([\w-]+)\)\s*(\d+)%,\s*var\(--([\w-]+)\)\)/);if(!e||!t[e[1]]||!t[e[3]])continue;let i=t[e[3]],a=d(i,t[e[1]],Number(e[2])/100),o=Math.floor(m(a,i)*100)/100;o<4.5&&n.push(`Low contrast: ${r[1].trim()} text is ${a} on ${i} (${o}:1); text this size needs 4.5:1.`)}return n}function B(e,t){let n=[];return/\.innerHTML\s*\+?=\s*[^;]*\+/.test(t)&&n.push(`XSS: script.js builds HTML from user input with innerHTML. Input like <img src=x onerror=alert(1)> would run code.`),/\son[a-z]+\s*=\s*["']/i.test(e)&&n.push(`An inline onclick handler in index.html prevents a strict Content-Security-Policy.`),/Content-Security-Policy/i.test(e)||n.push(`No Content-Security-Policy, so injected scripts would run unrestricted.`),n}var V=[{id:`coffee`,label:`Coffee shop landing page`,goal:`Build a landing page for a coffee shop called Bean There.`},{id:`todo`,label:`To-do app`,goal:`Build a simple to-do app called Tickit.`},{id:`portfolio`,label:`Portfolio page`,goal:`Build a personal portfolio page for a designer named Sam Rivera.`}];function H(e,t,n,r,i=0,a=0){let o=e[t];if(!o)return 0;let s=Math.max(0,n-i-a),c=o.cacheRead??o.input*.1,l=o.cacheWrite??o.input*1.25;return(s*o.input+i*c+a*l+r*o.output)/1e6}var U=class extends Error{constructor(){super(`Run stopped`)}},W=3,G=3,le=3,ue=2,de=class{o;events=[];status=`running`;seq=0;paused=!1;pausedAgents=new Set;stopped=!1;abort=new AbortController;waiters=[];comments=[];pendingGate=null;approvalText=null;spent=0;budgetUsd;statuses=new Map;constructor(e){this.o=e,this.budgetUsd=e.budgetUsd}get runId(){return this.o.runId}get isActive(){return this.status===`running`||this.status===`paused`}emit(e){let t={...e,seq:++this.seq,ts:Date.now()};this.events.push(t),this.o.onEvent(t)}setStatus(e,t,n){(this.statuses.get(e)!==t||n)&&(this.statuses.set(e,t),this.emit({type:`agent_status`,agent:e,status:t,detail:n}))}notify(){let e=this.waiters;this.waiters=[],e.forEach(e=>e())}waitForChange(){return new Promise(e=>this.waiters.push(e))}checkStopped(){if(this.stopped)throw new U}async gate(e){for(;;){if(this.checkStopped(),!this.paused&&!(e&&this.pausedAgents.has(e)))return;await this.waitForChange()}}sleep=e=>new Promise((t,n)=>{if(this.stopped)return n(new U);let r=setTimeout(()=>{this.abort.signal.removeEventListener(`abort`,i),t()},e),i=()=>{clearTimeout(r),n(new U)};this.abort.signal.addEventListener(`abort`,i,{once:!0})});recentMessages(){let e=[];for(let t=this.events.length-1;t>=0&&e.length<24;t--){let n=this.events[t];n.type===`message`&&e.unshift({from:n.from,to:n.to,text:n.text})}return e}pause(){this.isActive&&!this.paused&&(this.paused=!0,this.status=`paused`,this.emit({type:`run_paused`,reason:`user`}))}resume(){if(this.isActive&&this.paused){if(this.spent>=this.budgetUsd)return`Budget of ${K(this.budgetUsd)} reached. Raise the budget before resuming.`;this.paused=!1,this.status=`running`,this.emit({type:`run_resumed`}),this.notify()}}pauseAgent(e){this.isActive&&!this.pausedAgents.has(e)&&(this.pausedAgents.add(e),this.emit({type:`agent_paused`,agent:e,paused:!0}))}resumeAgent(e){this.pausedAgents.delete(e)&&(this.emit({type:`agent_paused`,agent:e,paused:!1}),this.notify())}decide(e,t){if(!this.pendingGate||this.pendingGate.id!==e)return`That approval is no longer pending.`;this.pendingGate.decision||(this.pendingGate.decision=t,this.notify())}comment(e,t){if(!this.isActive)return`No run in progress. Start a run first.`;this.emit({type:`message`,from:`user`,to:e,text:t}),this.comments.push({to:e,text:t}),this.notify()}setBudget(e){this.budgetUsd=e,this.emit({type:`budget_changed`,budgetUsd:e})}stop(){this.isActive&&(this.stopped=!0,this.abort.abort(),this.notify())}memoryEditedByUser(e){this.isActive&&this.emit({type:`memory_updated`,memory:this.o.memory.get(),by:`user`,summary:e})}async run(){let{brain:e}=this.o;this.emit({type:`run_started`,runId:this.o.runId,goal:this.o.goal,templateId:this.o.templateId,brain:e.kind,model:e.model,budgetUsd:this.budgetUsd,memory:this.o.memory.get()});for(let e of Object.keys(r))this.setStatus(e,`idle`);try{await this.o.workspace.clear(),this.phase(`Kickoff`),await this.runTask(`lead`,{kind:`kickoff`}),await this.processComments(),this.phase(`Design`);let e;for(let t=1;;t++){await this.runTask(`design`,{kind:`design`,attempt:t,feedback:e});let n=await this.approval(`design`,`design`);if(n.approved||t>=W)break;e=n.reason??`Try a different direction.`}this.phase(`Build`),await this.runTask(`code`,{kind:`build`});for(let e=1;;e++){let t=await this.approval(`code_ready`,`code`);if(t.approved||e>=W)break;await this.runTask(`code`,{kind:`revise`,feedback:t.reason??`Please take another pass.`,gate:`code_ready`})}this.phase(`Security review`);for(let e=1;;e++){let t=await this.runTask(`security`,{kind:`review`,attempt:e});if(t.verdict!==`fail`||e>=G)break;this.setStatus(`code`,`blocked`,`blocked by ${r.security.name}`),this.phase(`Security fixes`),await this.runTask(`code`,{kind:`fix`,findings:t.findings??[]}),this.setStatus(`security`,`idle`),this.phase(`Security review`)}await this.processComments(),this.phase(`Polish`),await this.runTask(`code`,{kind:`polish`}),await this.processComments(),this.phase(`Visual review`);for(let e=1;;e++){let t=await this.runTask(`visual`,{kind:`visual_review`,attempt:e});if(t.verdict!==`fail`||e>=ue)break;this.setStatus(`code`,`blocked`,`fixes from ${r.visual.name}`),this.phase(`Visual fixes`),await this.runTask(`code`,{kind:`visual_fix`,findings:t.findings??[]}),this.setStatus(`visual`,`idle`),this.phase(`Visual review`)}await this.processComments(),this.phase(`QA testing`);for(let e=1;;e++){let t=await this.runTask(`qa`,{kind:`test`,attempt:e});if(t.verdict!==`fail`||e>=le)break;this.setStatus(`code`,`blocked`,`bugs from ${r.qa.name}`),this.phase(`QA fixes`),await this.runTask(`code`,{kind:`qa_fix`,findings:t.findings??[]}),this.setStatus(`qa`,`idle`),this.phase(`QA testing`)}await this.processComments(),this.phase(`Docs`),await this.runTask(`docs`,{kind:`docs`});for(let e=1;;e++){let t=await this.approval(`final`,`docs`);if(t.approved||e>=W)break;let n=t.reason??`Please take another pass.`;this.phase(`Revisions`),await this.runTask(`code`,{kind:`revise`,feedback:n,gate:`final`}),await this.runTask(`docs`,{kind:`docs`,feedback:n})}this.phase(`Shipped`),await this.runTask(`lead`,{kind:`wrapup`});for(let e of Object.keys(r))this.setStatus(e,`done`);this.finish(`completed`,`Project shipped`)}catch(e){if(e instanceof U){for(let e of Object.keys(r))this.setStatus(e,`idle`);this.finish(`stopped`,`Stopped by the boss`)}else{let t=e instanceof Error?e.message:String(e);this.emit({type:`error`,message:t}),this.finish(`failed`,t)}}}finish(e,t){this.status=e,this.pendingGate=null,this.emit({type:`run_finished`,status:e,summary:t}),this.notify()}phase(e){this.emit({type:`phase`,label:e})}async approval(e,t){let n=this.approvalText??{title:fe(e),summary:``};this.approvalText=null;let r=`ap_${this.seq+1}`;this.pendingGate={id:r},this.emit({type:`approval_requested`,id:r,gate:e,title:n.title,summary:n.summary,from:t}),this.setStatus(t,`waiting`,`waiting for the boss`);let i;for(;this.checkStopped(),i=this.pendingGate?.decision,!i;)this.comments.length&&!this.paused?(await this.processComments(),this.setStatus(t,`waiting`,`waiting for the boss`)):await this.waitForChange();return this.pendingGate=null,this.emit({type:`approval_resolved`,id:r,approved:i.approved,reason:i.reason}),this.setStatus(t,`idle`),i.approved&&i.comment&&(this.emit({type:`message`,from:`user`,to:t,text:i.comment}),this.comments.push({to:t,text:i.comment}),await this.processComments()),i}async processComments(){for(;this.comments.length;){await this.gate();let e=this.comments.shift(),t=e.to===`all`?`lead`:e.to;if(e.to===`all`){let n=await this.runTask(`lead`,{kind:`triage`,text:e.text});if(!n.routeTo||n.routeTo===`lead`)continue;t=n.routeTo}let n=await this.runTask(t,{kind:`comment`,text:e.text});n.followUp&&await this.runTask(n.followUp.agent,{kind:`followup`,instruction:n.followUp.instruction,from:t})}}async runTask(e,t){for(let n=1;;n++){await this.gate(e);try{return await this.runTaskOnce(e,t)}catch(t){if(t instanceof U||this.stopped)throw new U;let i=t instanceof Error?t.message:String(t);if(this.emit({type:`error`,agent:e,message:`${r[e].name} hit a problem: ${i}`}),this.setStatus(e,`blocked`,`error`),n===1){await this.sleep(1500);continue}this.paused=!0,this.status=`paused`,this.emit({type:`run_paused`,reason:`error`,detail:`${r[e].name} failed twice. Resume to retry.`})}}}async runTaskOnce(e,t){let n={runId:this.o.runId,goal:this.o.goal,templateId:this.o.templateId,agent:e,task:t,getMemory:()=>this.o.memory.get(),readFile:e=>this.o.workspace.read(e).catch(()=>null),listFiles:()=>this.o.workspace.list(),recentMessages:()=>this.recentMessages(),lookAtPage:t=>this.lookAtPage(e,t),canLook:this.o.camera.canLook!==!1,sleep:this.sleep,signal:this.abort.signal};this.setStatus(e,`thinking`);let r=this.o.brain.think(n),i;try{for(;;){await this.gate(e);let t=await r.next(i);if(t.done)return this.statuses.get(e)!==`blocked`&&this.setStatus(e,`idle`),t.value;await this.gate(e),i=await this.apply(e,t.value)}}finally{r.return({summary:`closed`}).catch(()=>{})}}async lookAtPage(e,t){this.setStatus(e,`working`,`opening the page on ${t.join(` and `)}`);let n=await this.o.camera.look(this.o.runId,t,this.abort.signal);return this.checkStopped(),this.emit({type:`screenshots`,by:e,shots:n.shots.map(({jpeg:e,...t})=>t)}),n}async apply(e,t){switch(t.type){case`status`:return this.setStatus(e,t.status,t.detail),{ok:!0};case`message`:{let n=t.as??e,r=this.statuses.get(n)??`idle`;return this.setStatus(n,`talking`),this.emit({type:`message`,from:n,to:t.to,text:t.text.slice(0,4e3)}),n!==e&&this.setStatus(n,r),{ok:!0}}case`write_file`:try{let n=await this.o.workspace.write(t.path,t.content);return this.setStatus(e,`working`,`wrote ${n}`),this.emit({type:`file_written`,path:n,content:t.content,by:e}),{ok:!0}}catch(n){let r=n instanceof Error?n.message:String(n);return this.emit({type:`error`,agent:e,message:`Write to "${t.path}" refused: ${r}`}),{ok:!1,error:r}}case`memory_write`:try{let n=await this.o.memory.apply(t.write,e);return this.emit({type:`memory_updated`,memory:this.o.memory.get(),by:e,summary:n}),{ok:!0}}catch(e){return{ok:!1,error:e instanceof Error?e.message:String(e)}}case`handoff`:return this.emit({type:`handoff`,from:e,to:t.to,what:t.what}),{ok:!0};case`usage`:{let n=H(this.o.pricing,this.o.brain.model,t.inputTokens,t.outputTokens,t.cacheReadTokens,t.cacheWriteTokens);return this.spent+=n,this.emit({type:`usage`,agent:e,inputTokens:t.inputTokens,outputTokens:t.outputTokens,costUsd:n}),this.spent>=this.budgetUsd&&!this.paused&&(this.paused=!0,this.status=`paused`,this.emit({type:`run_paused`,reason:`budget`,detail:`Spent ${K(this.spent)} of ${K(this.budgetUsd)}. Raise the budget to continue.`})),{ok:!0}}case`request_approval`:return this.approvalText={title:t.title.slice(0,200),summary:t.summary.slice(0,2e3)},{ok:!0}}}},K=e=>`$${e<.01?e.toFixed(4):e.toFixed(2)}`;function fe(e){return e===`design`?`Approve the design direction?`:e===`code_ready`?`Send the build to security review?`:`Final sign-off: ship it?`}function pe(e,t){let n=V.find(e=>e.id===t);if(n&&n.goal===e)return n.id;let r=e.toLowerCase();return/coffee|caf[eé]|espresso/.test(r)?`coffee`:/to-?do|task list|checklist/.test(r)?`todo`:/portfolio/.test(r)?`portfolio`:`custom`}var me=class{o;current=null;constructor(e){this.o=e}models(){let e=Object.entries(this.o.pricing).map(([e,t])=>({id:e,label:t.label??e,inputUsd:t.input,outputUsd:t.output}));return this.o.pricing[this.o.model]||e.unshift({id:this.o.model,label:this.o.model,inputUsd:0,outputUsd:0}),e}hello(){return{kind:`hello`,brain:this.o.brain,model:this.o.model,models:this.models(),templates:V,defaultBudgetUsd:this.o.budgetUsd,memory:this.o.memory.get(),events:this.current?.events??[]}}async handle(e){let{memory:t,broadcast:n}=this.o,r=this.current?.isActive?this.current:null;switch(e.type){case`start`:{if(r)return`A run is already in progress. Stop it first.`;let i=e.model??this.o.model;if(!this.models().some(e=>e.id===i))return`Unknown model "${i}". Pick one from the list.`;let a=this.o.createBrain(i),o=`run_${new Date().toISOString().replace(/[:.]/g,`-`)}`,s=new de({runId:o,goal:e.goal,templateId:pe(e.goal,e.templateId),brain:a,workspace:this.o.workspace,camera:this.o.camera,memory:t,pricing:this.o.pricing,budgetUsd:e.budgetUsd??this.o.budgetUsd,onEvent:e=>{n({kind:`event`,event:e}),e.type===`run_finished`?this.o.runLogs.flush(o,s.events):this.o.runLogs.schedule(o,s.events)}});this.current=s,s.run();return}case`update_memory`:await t.set(e.memory),r?.memoryEditedByUser(`Boss edited Team notes`),n({kind:`memory`,memory:t.get()});return;case`reset_memory`:if(r)return`Can't reset memory during a run.`;await t.reset(),n({kind:`memory`,memory:t.get()});return}if(!r)return`No run in progress.`;switch(e.type){case`pause`:return r.pause();case`resume`:return r.resume();case`pause_agent`:return r.pauseAgent(e.agent);case`resume_agent`:return r.resumeAgent(e.agent);case`approve`:return r.decide(e.id,{approved:!0,comment:e.comment});case`reject`:return r.decide(e.id,{approved:!1,reason:e.reason});case`comment`:return r.comment(e.to,e.text);case`set_budget`:return r.setBudget(e.budgetUsd);case`stop`:return r.stop()}}};function q(){return{project:{name:``,goal:``},brand:{palette:{bg:`#ffffff`,surface:`#f4f4f5`,text:`#18181b`,muted:`#71717a`,accent:`#2563eb`,accent2:`#1d4ed8`},font:`system-ui, sans-serif`,tone:`friendly`,radius:10,headingScale:1},stack:[],decisions:[],lessons:[],preferences:[]}}var he=class{storage;memory=q();constructor(e){this.storage=e}async load(){try{let e=JSON.parse(await this.storage.read()??`null`);e&&!n(e)&&(this.memory=e)}catch{this.memory=q()}}get(){return structuredClone(this.memory)}async set(e){let t=n(e);if(t)throw Error(t);this.memory=structuredClone(e),await this.save()}async reset(){this.memory=q(),await this.save()}async apply(e,t){let r=structuredClone(this.memory),i;switch(e.section){case`decisions`:case`lessons`:case`preferences`:{let n=e.text.trim().slice(0,500);if(!n)throw Error(`Empty note`);let a=r[e.section];if(a.some(e=>e.text.toLowerCase()===n.toLowerCase()))return`${e.section}: already noted`;a.push({by:t,text:n,ts:Date.now()}),a.length>200&&a.shift(),i=`${e.section}: ${n}`;break}case`stack`:r.stack=[...new Set([...r.stack,...e.items.map(e=>e.trim().slice(0,80)).filter(Boolean)])],i=`stack: ${e.items.join(`, `)}`;break;case`project`:e.name!==void 0&&(r.project.name=e.name.slice(0,200)),e.goal!==void 0&&(r.project.goal=e.goal.slice(0,2e3)),i=`project: ${r.project.name}`;break;case`brand`:{let t=r.brand;e.palette&&(t.palette={...t.palette,...e.palette}),e.font!==void 0&&(t.font=e.font),e.tone!==void 0&&(t.tone=e.tone),e.radius!==void 0&&(t.radius=e.radius),e.headingScale!==void 0&&(t.headingScale=e.headingScale),i=`brand updated (${Object.keys(e).filter(e=>e!==`section`).join(`, `)})`;break}}let a=n(r);if(a)throw Error(`Rejected memory write: ${a}`);return this.memory=r,await this.save(),i}async save(){await this.storage.write(JSON.stringify(this.memory,null,2))}},ge={_note:`US dollars per 1 million tokens. Check https://www.anthropic.com/pricing and edit as prices change. cacheRead/cacheWrite are prompt-cache prices (writes use the 5-minute cache, 1.25x input). Claude Haiku 5.5 costs more for prompts over 100K tokens; this app's prompts stay well under that. Simulated runs are priced with CLAUDE_MODEL so the meter shows what a real run would roughly cost.`,models:{"claude-haiku-5-5":{label:`Haiku 5.5`,input:.1,output:.5,cacheRead:.01,cacheWrite:.125},"claude-sonnet-5-5":{label:`Sonnet 5.5`,input:2,output:10,cacheRead:.2,cacheWrite:2.5},"claude-opus-5-5":{label:`Opus 5.5`,input:4,output:20,cacheRead:.2,cacheWrite:5},"claude-fable-5-1":{label:`Fable 5.1`,input:10,output:50,cacheRead:.25,cacheWrite:12.5}}},J={runId:`run_2026-11-03T20-58-52-067Z`,events:[{type:`run_started`,runId:`run_2026-11-03T20-58-52-067Z`,goal:`Build a landing page for a coffee shop called Bean There.`,templateId:`coffee`,brain:`simulated`,model:`claude-haiku-5-5`,budgetUsd:1,memory:{project:{name:`Bean There`,goal:`Build a landing page for a coffee shop called Bean There.`},brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1},stack:[`HTML`,`CSS`,`Vanilla JavaScript`],decisions:[{by:`lead`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`,ts:1793735541423},{by:`design`,text:`Palette: accent #c2410c on light background #fdf8f3.`,ts:1793735550420},{by:`code`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`,ts:1793735634921},{by:`code`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`,ts:1793735678455},{by:`lead`,text:`Shipped Bean There (2026-11-03).`,ts:1793735732999}],lessons:[{by:`security`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`,ts:1793735627983},{by:`security`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`,ts:1793735627986},{by:`qa`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`,ts:1793735672788}],preferences:[]},seq:1,ts:1793739532069},{type:`agent_status`,agent:`lead`,status:`idle`,seq:2,ts:1793739532069},{type:`agent_status`,agent:`design`,status:`idle`,seq:3,ts:1793739532069},{type:`agent_status`,agent:`code`,status:`idle`,seq:4,ts:1793739532070},{type:`agent_status`,agent:`security`,status:`idle`,seq:5,ts:1793739532070},{type:`agent_status`,agent:`visual`,status:`idle`,seq:6,ts:1793739532070},{type:`agent_status`,agent:`qa`,status:`idle`,seq:7,ts:1793739532070},{type:`agent_status`,agent:`docs`,status:`idle`,seq:8,ts:1793739532070},{type:`phase`,label:`Kickoff`,seq:9,ts:1793739532073},{type:`agent_status`,agent:`lead`,status:`thinking`,seq:10,ts:1793739532073},{type:`usage`,agent:`lead`,inputTokens:1337,outputTokens:183,costUsd:.00022520000000000003,seq:11,ts:1793739534040},{type:`agent_status`,agent:`lead`,status:`talking`,seq:12,ts:1793739534040},{type:`message`,from:`lead`,to:`all`,text:`Morning team! New project: Bean There. Goal: "Build a landing page for a coffee shop called Bean There."`,seq:13,ts:1793739534040},{type:`memory_updated`,memory:{project:{name:`Bean There`,goal:`Build a landing page for a coffee shop called Bean There.`},brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1},stack:[`HTML`,`CSS`,`Vanilla JavaScript`],decisions:[{by:`lead`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`,ts:1793735541423},{by:`design`,text:`Palette: accent #c2410c on light background #fdf8f3.`,ts:1793735550420},{by:`code`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`,ts:1793735634921},{by:`code`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`,ts:1793735678455},{by:`lead`,text:`Shipped Bean There (2026-11-03).`,ts:1793735732999}],lessons:[{by:`security`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`,ts:1793735627983},{by:`security`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`,ts:1793735627986},{by:`qa`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`,ts:1793735672788}],preferences:[]},by:`lead`,summary:`project: Bean There`,seq:14,ts:1793739536199},{type:`agent_status`,agent:`lead`,status:`thinking`,seq:15,ts:1793739536200},{type:`usage`,agent:`lead`,inputTokens:1001,outputTokens:149,costUsd:.00017460000000000002,seq:16,ts:1793739538507},{type:`agent_status`,agent:`lead`,status:`talking`,seq:17,ts:1793739538507},{type:`message`,from:`lead`,to:`all`,text:`Plan: Mira designs, Kai builds, Rex reviews security, Iris checks how it looks in a real browser, Quinn tests, Ollie writes the docs. I'll check in with the boss at each gate.`,seq:18,ts:1793739538507},{type:`memory_updated`,memory:{project:{name:`Bean There`,goal:`Build a landing page for a coffee shop called Bean There.`},brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1},stack:[`HTML`,`CSS`,`Vanilla JavaScript`],decisions:[{by:`lead`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`,ts:1793735541423},{by:`design`,text:`Palette: accent #c2410c on light background #fdf8f3.`,ts:1793735550420},{by:`code`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`,ts:1793735634921},{by:`code`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`,ts:1793735678455},{by:`lead`,text:`Shipped Bean There (2026-11-03).`,ts:1793735732999}],lessons:[{by:`security`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`,ts:1793735627983},{by:`security`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`,ts:1793735627986},{by:`qa`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`,ts:1793735672788}],preferences:[]},by:`lead`,summary:`stack: HTML, CSS, Vanilla JavaScript`,seq:19,ts:1793739541021},{type:`memory_updated`,memory:{project:{name:`Bean There`,goal:`Build a landing page for a coffee shop called Bean There.`},brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1},stack:[`HTML`,`CSS`,`Vanilla JavaScript`],decisions:[{by:`lead`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`,ts:1793735541423},{by:`design`,text:`Palette: accent #c2410c on light background #fdf8f3.`,ts:1793735550420},{by:`code`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`,ts:1793735634921},{by:`code`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`,ts:1793735678455},{by:`lead`,text:`Shipped Bean There (2026-11-03).`,ts:1793735732999}],lessons:[{by:`security`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`,ts:1793735627983},{by:`security`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`,ts:1793735627986},{by:`qa`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`,ts:1793735672788}],preferences:[]},by:`lead`,summary:`decisions: already noted`,seq:20,ts:1793739541022},{type:`agent_status`,agent:`lead`,status:`thinking`,seq:21,ts:1793739541022},{type:`usage`,agent:`lead`,inputTokens:1627,outputTokens:78,costUsd:.00020170000000000002,seq:22,ts:1793739543067},{type:`agent_status`,agent:`lead`,status:`talking`,seq:23,ts:1793739543067},{type:`message`,from:`lead`,to:`all`,text:`Heads up: Team notes has 3 lesson(s) and 0 boss preference(s) from earlier. Please read them before you start.`,seq:24,ts:1793739543067},{type:`handoff`,from:`lead`,to:`design`,what:`project brief`,seq:25,ts:1793739545298},{type:`agent_status`,agent:`lead`,status:`thinking`,seq:26,ts:1793739545299},{type:`usage`,agent:`lead`,inputTokens:1629,outputTokens:71,costUsd:1984e-7,seq:27,ts:1793739546961},{type:`agent_status`,agent:`lead`,status:`talking`,seq:28,ts:1793739546961},{type:`message`,from:`lead`,to:`design`,text:`Mira, you're up. Sections I'm thinking: hero, menu, visit us, join the newsletter.`,seq:29,ts:1793739546962},{type:`agent_status`,agent:`lead`,status:`idle`,seq:30,ts:1793739548860},{type:`phase`,label:`Design`,seq:31,ts:1793739548860},{type:`agent_status`,agent:`design`,status:`thinking`,seq:32,ts:1793739548860},{type:`usage`,agent:`design`,inputTokens:1626,outputTokens:177,costUsd:.00025110000000000003,seq:33,ts:1793739550769},{type:`agent_status`,agent:`design`,status:`talking`,seq:34,ts:1793739550770},{type:`message`,from:`design`,to:`code`,text:`Starting on Bean There. Mood: warm and welcoming. Layout: hero, menu, visit us, join the newsletter.`,seq:35,ts:1793739550770},{type:`agent_status`,agent:`design`,status:`working`,detail:`picking colors and type`,seq:36,ts:1793739552870},{type:`memory_updated`,memory:{project:{name:`Bean There`,goal:`Build a landing page for a coffee shop called Bean There.`},brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1},stack:[`HTML`,`CSS`,`Vanilla JavaScript`],decisions:[{by:`lead`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`,ts:1793735541423},{by:`design`,text:`Palette: accent #c2410c on light background #fdf8f3.`,ts:1793735550420},{by:`code`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`,ts:1793735634921},{by:`code`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`,ts:1793735678455},{by:`lead`,text:`Shipped Bean There (2026-11-03).`,ts:1793735732999}],lessons:[{by:`security`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`,ts:1793735627983},{by:`security`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`,ts:1793735627986},{by:`qa`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`,ts:1793735672788}],preferences:[]},by:`design`,summary:`brand updated (palette, font, tone, radius, headingScale)`,seq:37,ts:1793739554285},{type:`memory_updated`,memory:{project:{name:`Bean There`,goal:`Build a landing page for a coffee shop called Bean There.`},brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1},stack:[`HTML`,`CSS`,`Vanilla JavaScript`],decisions:[{by:`lead`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`,ts:1793735541423},{by:`design`,text:`Palette: accent #c2410c on light background #fdf8f3.`,ts:1793735550420},{by:`code`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`,ts:1793735634921},{by:`code`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`,ts:1793735678455},{by:`lead`,text:`Shipped Bean There (2026-11-03).`,ts:1793735732999}],lessons:[{by:`security`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`,ts:1793735627983},{by:`security`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`,ts:1793735627986},{by:`qa`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`,ts:1793735672788}],preferences:[]},by:`design`,summary:`decisions: already noted`,seq:38,ts:1793739554286},{type:`agent_status`,agent:`design`,status:`working`,detail:`writing design-spec.md`,seq:39,ts:1793739554286},{type:`usage`,agent:`design`,inputTokens:2355,outputTokens:158,costUsd:3145e-7,seq:40,ts:1793739555091},{type:`agent_status`,agent:`design`,status:`working`,detail:`wrote design-spec.md`,seq:41,ts:1793739555094},{type:`file_written`,path:`design-spec.md`,content:`# Bean There: design spec

**Tone:** warm and welcoming
**Font:** Georgia, 'Times New Roman', serif
**Corner radius:** 14px, heading scale 1

## Palette
| Token | Color |
|---|---|
| Background | #fdf8f3 |
| Surface | #ffffff |
| Text | #2b1d14 |
| Muted | #7a6455 |
| Accent | #c2410c |
| Accent 2 | #9a3412 |

## Layout
1. Header with logo and navigation
2. Hero: name, tagline, call to action
3. Menu section
4. Visit us section
5. Join the newsletter section
6. Footer

## Copy
- Tagline: "Small-batch coffee, big-hearted mornings."
- Call to action: "See the menu"
`,by:`design`,seq:42,ts:1793739555094},{type:`agent_status`,agent:`design`,status:`working`,detail:`writing index.html`,seq:43,ts:1793739555096},{type:`usage`,agent:`design`,inputTokens:2404,outputTokens:696,costUsd:5884e-7,seq:44,ts:1793739556538},{type:`agent_status`,agent:`design`,status:`working`,detail:`wrote index.html`,seq:45,ts:1793739556540},{type:`file_written`,path:`index.html`,content:`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Bean There</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="site-header" data-label="header">
    <a class="logo" href="#top">Bean There</a>
    <nav>
        <a href="#menu">Menu</a>
        <a href="#visit">Visit us</a>
        <a href="#newsletter">Join the newsletter</a>
    </nav>
  </header>

  <main id="top">
    <section class="hero" data-label="hero">
      <h1>Bean There</h1>
      <p class="tagline">Small-batch coffee, big-hearted mornings.</p>
      <button class="cta" id="cta" type="button">See the menu</button>
    </section>

    <section class="block" id="menu" data-label="menu">
      <h2>Menu</h2>
      <div class="cards">
        <article class="card">
          <h3>Espresso</h3>
          <p>Bright, syrupy, single origin.</p>
          <span class="meta">$3.00</span>
        </article>
        <article class="card">
          <h3>Flat white</h3>
          <p>Velvety milk, double shot.</p>
          <span class="meta">$4.50</span>
        </article>
        <article class="card">
          <h3>Cold brew</h3>
          <p>Steeped 18 hours, smooth as Sunday.</p>
          <span class="meta">$4.00</span>
        </article>
        <article class="card">
          <h3>Cardamom bun</h3>
          <p>Baked every morning at 6.</p>
          <span class="meta">$3.50</span>
        </article>
      </div>
    </section>

    <section class="block" id="visit" data-label="visit us">
      <h2>Visit us</h2>
      <div class="info">
        <p>12 Roast Lane, Brewton</p>
        <p>Mon-Fri 7:00-18:00</p>
        <p>Sat-Sun 8:00-16:00</p>
      </div>
    </section>

    <section class="block" id="newsletter" data-label="join the newsletter">
      <h2>Join the newsletter</h2>
      <p>New beans, latte art nights, and the occasional free cookie.</p>
      <form id="newsletter-form" novalidate>
        <label class="sr-only" for="newsletter-name">Your name</label>
        <input id="newsletter-name" name="name" type="text" placeholder="e.g. Jordan" maxlength="100" autocomplete="off">
        <button type="submit">Sign me up</button>
      </form>
      <p class="form-msg" id="form-msg" role="status" aria-live="polite"></p>
    </section>
  </main>

  <footer class="site-footer" data-label="footer">
    <p>&copy; <span id="year">2026</span> Bean There</p>
  </footer>
</body>
</html>
`,by:`design`,seq:46,ts:1793739556541},{type:`agent_status`,agent:`design`,status:`working`,detail:`writing styles.css`,seq:47,ts:1793739556541},{type:`usage`,agent:`design`,inputTokens:3118,outputTokens:412,costUsd:.0005177999999999999,seq:48,ts:1793739557643},{type:`agent_status`,agent:`design`,status:`working`,detail:`wrote styles.css`,seq:49,ts:1793739557645},{type:`file_written`,path:`styles.css`,content:`/* Design draft: structure plus the proposed palette. Real styling comes in the build. */
* { box-sizing: border-box; }
body { margin: 0; padding: 8px; font-family: ui-monospace, Consolas, monospace; background: #fdf8f3; color: #7a6455; font-size: 14px; }
[data-label] { position: relative; border: 2px dashed #7a6455; border-radius: 6px; background: #ffffff; margin: 14px 6px; padding: 18px 14px 12px; }
[data-label]::before { content: attr(data-label); position: absolute; top: -10px; left: 10px; padding: 0 6px; background: #fdf8f3; color: #7a6455; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; }
.site-header { display: flex; justify-content: space-between; align-items: center; }
nav a { margin-left: 12px; color: #7a6455; }
.logo { color: #2b1d14; font-weight: bold; }
.hero { text-align: center; padding: 36px 14px; border-color: #c2410c; }
h1, h2, h3 { color: #2b1d14; font-weight: 600; margin: 0 0 8px; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.card { border: 1px dashed #7a6455; padding: 10px; }
.card p, .info p { margin: 2px 0; }
.meta { color: #c2410c; }
form { display: flex; gap: 8px; }
input, button { font: inherit; padding: 8px; border: 1px dashed #7a6455; background: transparent; color: #2b1d14; }
button { border-style: solid; background: #c2410c; color: #ffffff; }
input { flex: 1; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
`,by:`design`,seq:50,ts:1793739557645},{type:`agent_status`,agent:`design`,status:`thinking`,seq:51,ts:1793739557646},{type:`usage`,agent:`design`,inputTokens:2003,outputTokens:186,costUsd:.00029330000000000003,seq:52,ts:1793739559510},{type:`agent_status`,agent:`design`,status:`talking`,seq:53,ts:1793739559510},{type:`message`,from:`design`,to:`code`,text:`Wireframe is in the preview. I need 4 sections and the palette is in Team notes (accent #c2410c).`,seq:54,ts:1793739559510},{type:`agent_status`,agent:`design`,status:`thinking`,seq:55,ts:1793739561580},{type:`usage`,agent:`design`,inputTokens:1541,outputTokens:143,costUsd:.00022560000000000004,seq:56,ts:1793739562935},{type:`agent_status`,agent:`code`,status:`talking`,seq:57,ts:1793739562936},{type:`message`,from:`code`,to:`design`,text:`Looks clear. Waiting for the boss to approve before I build.`,seq:58,ts:1793739562936},{type:`agent_status`,agent:`code`,status:`idle`,seq:59,ts:1793739562936},{type:`agent_status`,agent:`design`,status:`idle`,seq:60,ts:1793739564558},{type:`approval_requested`,id:`ap_61`,gate:`design`,title:`Approve the design direction?`,summary:`Mira proposes a warm and welcoming look: accent #c2410c on light background, Georgia type. Sections: hero, menu, visit us, join the newsletter. Reject with a reason (e.g. "make it darker") to get a new direction.`,from:`design`,seq:61,ts:1793739564558},{type:`agent_status`,agent:`design`,status:`waiting`,detail:`waiting for the boss`,seq:62,ts:1793739564558},{type:`approval_resolved`,id:`ap_61`,approved:!0,seq:63,ts:1793739570074},{type:`agent_status`,agent:`design`,status:`idle`,seq:64,ts:1793739570074},{type:`phase`,label:`Build`,seq:65,ts:1793739570074},{type:`agent_status`,agent:`code`,status:`thinking`,seq:66,ts:1793739570075},{type:`usage`,agent:`code`,inputTokens:2251,outputTokens:115,costUsd:.00028260000000000004,seq:67,ts:1793739571478},{type:`agent_status`,agent:`code`,status:`talking`,seq:68,ts:1793739571479},{type:`message`,from:`code`,to:`design`,text:`Reading your spec and the palette from Team notes. Building now.`,seq:69,ts:1793739571479},{type:`agent_status`,agent:`code`,status:`thinking`,seq:70,ts:1793739573154},{type:`usage`,agent:`code`,inputTokens:1594,outputTokens:177,costUsd:2479e-7,seq:71,ts:1793739575101},{type:`agent_status`,agent:`code`,status:`talking`,seq:72,ts:1793739575101},{type:`message`,from:`code`,to:`security`,text:`FYI Rex: Team notes says never to put user input in innerHTML, so I'm using textContent from the start.`,seq:73,ts:1793739575101},{type:`agent_status`,agent:`code`,status:`working`,detail:`scaffolding the page`,seq:74,ts:1793739577245},{type:`agent_status`,agent:`code`,status:`working`,detail:`writing styles.css`,seq:75,ts:1793739578452},{type:`usage`,agent:`code`,inputTokens:3104,outputTokens:1125,costUsd:.0008729000000000001,seq:76,ts:1793739580416},{type:`agent_status`,agent:`code`,status:`working`,detail:`wrote styles.css`,seq:77,ts:1793739580418},{type:`file_written`,path:`styles.css`,content:`/* Bean There styles. Brand tokens come from the team's shared memory. */
:root {
  --bg: #fdf8f3;
  --surface: #ffffff;
  --text: #2b1d14;
  --muted: #7a6455;
  --accent: #c2410c;
  --accent-2: #9a3412;
  --accent-ink: #c2410c;
  --on-accent: #ffffff;
  --on-accent-2: #ffffff;
  --radius: 14px;
  --font: Georgia, 'Times New Roman', serif;
  --h-scale: 1;
  --line: color-mix(in srgb, var(--muted) 22%, transparent);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; font-family: var(--font); background: var(--bg); color: var(--text); line-height: 1.6; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.site-header {
  position: sticky; top: 0; z-index: 10;
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 14px clamp(16px, 4vw, 40px);
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--line);
}
.logo { font-weight: 800; font-size: 1.15rem; color: var(--text); text-decoration: none; }
nav a { margin-left: 18px; color: var(--muted); text-decoration: none; font-size: 0.95rem; }
nav a:hover { color: var(--accent-ink); }

.hero {
  text-align: center;
  padding: clamp(56px, 10vw, 110px) 24px clamp(48px, 8vw, 84px);
  background: radial-gradient(ellipse at top, color-mix(in srgb, var(--accent) 18%, transparent), transparent 65%);
}
h1 { font-size: calc(clamp(2.2rem, 6vw, 3.6rem) * var(--h-scale)); line-height: 1.1; margin: 0 0 12px; letter-spacing: -0.02em; }
h2 { font-size: calc(1.8rem * var(--h-scale)); margin: 0 0 18px; }
h3 { margin: 0 0 6px; font-size: 1.1rem; }
.tagline { color: var(--muted); font-size: 1.2rem; margin: 0 auto 28px; max-width: 34ch; }
.cta {
  background: var(--accent); color: var(--on-accent); border: 0; cursor: pointer;
  padding: 14px 28px; border-radius: var(--radius); font: inherit; font-weight: 700;
}

.block { max-width: 980px; margin: 0 auto; padding: 48px clamp(16px, 4vw, 32px); }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.card p { color: var(--muted); margin: 0 0 10px; }
.card .meta { color: var(--accent-ink); font-weight: 700; }
.info p { margin: 4px 0; font-size: 1.05rem; }

form { display: flex; gap: 10px; flex-wrap: wrap; }
input[type="text"], input[type="email"] {
  flex: 1; min-width: 200px; padding: 12px 14px; font: inherit;
  border-radius: var(--radius); border: 1px solid var(--line);
  background: var(--surface); color: var(--text);
}
button[type="submit"] {
  padding: 12px 22px; border: 0; border-radius: var(--radius); cursor: pointer;
  background: var(--accent-2); color: var(--on-accent-2); font: inherit; font-weight: 700;
}
.form-msg { min-height: 1.6em; margin-top: 12px; color: var(--accent-ink); font-weight: 600; }

.todo-app { max-width: 560px; margin: 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.todo-list { list-style: none; padding: 0; margin: 16px 0 8px; }
.todo-list li { display: flex; justify-content: space-between; align-items: center; padding: 10px 4px; border-bottom: 1px solid var(--line); }
.todo-list li.done span { text-decoration: line-through; color: var(--muted); }
.todo-list button { background: none; border: 0; color: var(--muted); cursor: pointer; font-size: 1rem; }
.todo-count { color: var(--muted); font-size: 0.9rem; margin: 0; }

.site-footer { text-align: center; padding: 32px 16px; color: var(--muted); border-top: 1px solid var(--line); margin-top: 32px; }

/* Phones: let the header and forms wrap instead of overflowing */
@media (max-width: 600px) {
  .site-header { flex-wrap: wrap; }
  nav { display: flex; flex-wrap: wrap; gap: 4px 14px; }
  nav a { margin-left: 0; }
  form { flex-direction: column; }
  input[type="text"], input[type="email"] { min-width: 0; }
}
`,by:`code`,seq:78,ts:1793739580418},{type:`agent_status`,agent:`code`,status:`working`,detail:`writing index.html`,seq:79,ts:1793739580420},{type:`usage`,agent:`code`,inputTokens:2057,outputTokens:749,costUsd:5802e-7,seq:80,ts:1793739581921},{type:`agent_status`,agent:`code`,status:`working`,detail:`wrote index.html`,seq:81,ts:1793739581923},{type:`file_written`,path:`index.html`,content:`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; form-action 'none'">
  <title>Bean There</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="site-header" data-label="header">
    <a class="logo" href="#top">Bean There</a>
    <nav>
        <a href="#menu">Menu</a>
        <a href="#visit">Visit us</a>
        <a href="#newsletter">Join the newsletter</a>
    </nav>
  </header>

  <main id="top">
    <section class="hero" data-label="hero">
      <h1>Bean There</h1>
      <p class="tagline">Small-batch coffee, big-hearted mornings.</p>
      <button class="cta" id="cta" type="button">See the menu</button>
    </section>

    <section class="block" id="menu" data-label="menu">
      <h2>Menu</h2>
      <div class="cards">
        <article class="card">
          <h3>Espresso</h3>
          <p>Bright, syrupy, single origin.</p>
          <span class="meta">$3.00</span>
        </article>
        <article class="card">
          <h3>Flat white</h3>
          <p>Velvety milk, double shot.</p>
          <span class="meta">$4.50</span>
        </article>
        <article class="card">
          <h3>Cold brew</h3>
          <p>Steeped 18 hours, smooth as Sunday.</p>
          <span class="meta">$4.00</span>
        </article>
        <article class="card">
          <h3>Cardamom bun</h3>
          <p>Baked every morning at 6.</p>
          <span class="meta">$3.50</span>
        </article>
      </div>
    </section>

    <section class="block" id="visit" data-label="visit us">
      <h2>Visit us</h2>
      <div class="info">
        <p>12 Roast Lane, Brewton</p>
        <p>Mon-Fri 7:00-18:00</p>
        <p>Sat-Sun 8:00-16:00</p>
      </div>
    </section>

    <section class="block" id="newsletter" data-label="join the newsletter">
      <h2>Join the newsletter</h2>
      <p>New beans, latte art nights, and the occasional free cookie.</p>
      <form id="newsletter-form" novalidate>
        <label class="sr-only" for="newsletter-name">Your name</label>
        <input id="newsletter-name" name="name" type="text" placeholder="e.g. Jordan" maxlength="100" autocomplete="off">
        <button type="submit">Sign me up</button>
      </form>
      <p class="form-msg" id="form-msg" role="status" aria-live="polite"></p>
    </section>
  </main>

  <footer class="site-footer" data-label="footer">
    <p>&copy; <span id="year">2026</span> Bean There</p>
  </footer>
  <script src="script.js"><\/script>
</body>
</html>
`,by:`code`,seq:82,ts:1793739581923},{type:`agent_status`,agent:`code`,status:`working`,detail:`writing script.js`,seq:83,ts:1793739581926},{type:`usage`,agent:`code`,inputTokens:2901,outputTokens:201,costUsd:3906e-7,seq:84,ts:1793739582775},{type:`agent_status`,agent:`code`,status:`working`,detail:`wrote script.js`,seq:85,ts:1793739582780},{type:`file_written`,path:`script.js`,content:`'use strict';

// Bean There: page interactions

document.getElementById('cta').addEventListener('click', function () {
  document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
});

const form = document.getElementById('newsletter-form');
const message = document.getElementById('form-msg');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = form.elements.namedItem('name').value.trim().slice(0, 100);
  if (!value) {
    message.textContent = 'Please fill in the field first.';
    return;
  }
  // textContent never parses HTML, so user input cannot inject markup or scripts.
  message.textContent = 'Thanks, ' + value + '! You\\'re on the list.';
  form.reset();
});
`,by:`code`,seq:86,ts:1793739582781},{type:`agent_status`,agent:`code`,status:`thinking`,seq:87,ts:1793739582781},{type:`usage`,agent:`code`,inputTokens:2359,outputTokens:118,costUsd:.00029489999999999996,seq:88,ts:1793739583874},{type:`agent_status`,agent:`code`,status:`talking`,seq:89,ts:1793739583874},{type:`message`,from:`code`,to:`design`,text:`Built it. Check the colors in the preview.`,seq:90,ts:1793739583874},{type:`agent_status`,agent:`code`,status:`thinking`,seq:91,ts:1793739585289},{type:`usage`,agent:`code`,inputTokens:2077,outputTokens:112,costUsd:.00026370000000000007,seq:92,ts:1793739586431},{type:`agent_status`,agent:`design`,status:`talking`,seq:93,ts:1793739586431},{type:`message`,from:`design`,to:`code`,text:`Love it. The accent pops exactly how I hoped.`,seq:94,ts:1793739586431},{type:`agent_status`,agent:`design`,status:`idle`,seq:95,ts:1793739586431},{type:`handoff`,from:`code`,to:`security`,what:`build for review`,seq:96,ts:1793739587879},{type:`agent_status`,agent:`code`,status:`idle`,seq:97,ts:1793739587898},{type:`approval_requested`,id:`ap_98`,gate:`code_ready`,title:`Send the build to security review?`,summary:`Kai built index.html, styles.css and script.js. Have a look in the live preview. Approve to send it to Rex, or reject with what to change first.`,from:`code`,seq:98,ts:1793739587899},{type:`agent_status`,agent:`code`,status:`waiting`,detail:`waiting for the boss`,seq:99,ts:1793739587899},{type:`approval_resolved`,id:`ap_98`,approved:!0,seq:100,ts:1793739603804},{type:`agent_status`,agent:`code`,status:`idle`,seq:101,ts:1793739603804},{type:`phase`,label:`Security review`,seq:102,ts:1793739603804},{type:`agent_status`,agent:`security`,status:`thinking`,seq:103,ts:1793739603804},{type:`usage`,agent:`security`,inputTokens:1626,outputTokens:72,costUsd:.00019860000000000003,seq:104,ts:1793739605266},{type:`agent_status`,agent:`security`,status:`talking`,seq:105,ts:1793739605266},{type:`message`,from:`security`,to:`code`,text:`Reviewing index.html and script.js. Assuming every input is hostile.`,seq:106,ts:1793739605266},{type:`agent_status`,agent:`security`,status:`working`,detail:`scanning for XSS, inline handlers and CSP`,seq:107,ts:1793739606988},{type:`usage`,agent:`security`,inputTokens:2177,outputTokens:342,costUsd:.00038870000000000007,seq:108,ts:1793739609201},{type:`agent_status`,agent:`security`,status:`thinking`,seq:109,ts:1793739609202},{type:`usage`,agent:`security`,inputTokens:1821,outputTokens:122,costUsd:.00024310000000000003,seq:110,ts:1793739611509},{type:`agent_status`,agent:`security`,status:`talking`,seq:111,ts:1793739611509},{type:`message`,from:`security`,to:`all`,text:`Security review passed: user input uses textContent, no inline handlers, CSP is set. Nice work remembering last time's lesson from Team notes.`,seq:112,ts:1793739611509},{type:`agent_status`,agent:`security`,status:`idle`,seq:113,ts:1793739614022},{type:`phase`,label:`Polish`,seq:114,ts:1793739614022},{type:`agent_status`,agent:`code`,status:`thinking`,seq:115,ts:1793739614023},{type:`usage`,agent:`code`,inputTokens:2267,outputTokens:179,costUsd:.00031620000000000004,seq:116,ts:1793739615562},{type:`agent_status`,agent:`design`,status:`talking`,seq:117,ts:1793739615563},{type:`message`,from:`design`,to:`code`,text:`Before docs: can we add hover states and a gentle fade-in? Nothing flashy.`,seq:118,ts:1793739615563},{type:`agent_status`,agent:`design`,status:`idle`,seq:119,ts:1793739615563},{type:`usage`,agent:`code`,inputTokens:1525,outputTokens:68,costUsd:1865e-7,seq:120,ts:1793739618508},{type:`agent_status`,agent:`code`,status:`talking`,seq:121,ts:1793739618508},{type:`message`,from:`code`,to:`design`,text:`Sure. I'll respect prefers-reduced-motion too.`,seq:122,ts:1793739618509},{type:`agent_status`,agent:`code`,status:`working`,detail:`writing index.html`,seq:123,ts:1793739619970},{type:`usage`,agent:`code`,inputTokens:2741,outputTokens:768,costUsd:6581e-7,seq:124,ts:1793739621494},{type:`agent_status`,agent:`code`,status:`working`,detail:`wrote index.html`,seq:125,ts:1793739621501},{type:`file_written`,path:`index.html`,content:`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; form-action 'none'">
  <title>Bean There</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="site-header" data-label="header">
    <a class="logo" href="#top">Bean There</a>
    <nav>
        <a href="#menu">Menu</a>
        <a href="#visit">Visit us</a>
        <a href="#newsletter">Join the newsletter</a>
    </nav>
  </header>

  <main id="top">
    <section class="hero" data-label="hero">
      <h1>Bean There</h1>
      <p class="tagline">Small-batch coffee, big-hearted mornings.</p>
      <button class="cta" id="cta" type="button">See the menu</button>
    </section>

    <section class="block reveal" id="menu" data-label="menu">
      <h2>Menu</h2>
      <div class="cards">
        <article class="card">
          <h3>Espresso</h3>
          <p>Bright, syrupy, single origin.</p>
          <span class="meta">$3.00</span>
        </article>
        <article class="card">
          <h3>Flat white</h3>
          <p>Velvety milk, double shot.</p>
          <span class="meta">$4.50</span>
        </article>
        <article class="card">
          <h3>Cold brew</h3>
          <p>Steeped 18 hours, smooth as Sunday.</p>
          <span class="meta">$4.00</span>
        </article>
        <article class="card">
          <h3>Cardamom bun</h3>
          <p>Baked every morning at 6.</p>
          <span class="meta">$3.50</span>
        </article>
      </div>
    </section>

    <section class="block reveal" id="visit" data-label="visit us">
      <h2>Visit us</h2>
      <div class="info">
        <p>12 Roast Lane, Brewton</p>
        <p>Mon-Fri 7:00-18:00</p>
        <p>Sat-Sun 8:00-16:00</p>
      </div>
    </section>

    <section class="block reveal" id="newsletter" data-label="join the newsletter">
      <h2>Join the newsletter</h2>
      <p>New beans, latte art nights, and the occasional free cookie.</p>
      <form id="newsletter-form" novalidate>
        <label class="sr-only" for="newsletter-name">Your name</label>
        <input id="newsletter-name" name="name" type="text" placeholder="e.g. Jordan" maxlength="100" autocomplete="off">
        <button type="submit">Sign me up</button>
      </form>
      <p class="form-msg" id="form-msg" role="status" aria-live="polite"></p>
    </section>
  </main>

  <footer class="site-footer" data-label="footer">
    <p>&copy; <span id="year">2026</span> Bean There &middot; Made with care by the AgentOffice team</p>
  </footer>
  <script src="script.js"><\/script>
</body>
</html>
`,by:`code`,seq:126,ts:1793739621501},{type:`agent_status`,agent:`code`,status:`working`,detail:`writing styles.css`,seq:127,ts:1793739621503},{type:`usage`,agent:`code`,inputTokens:2346,outputTokens:1385,costUsd:9271e-7,seq:128,ts:1793739623776},{type:`agent_status`,agent:`code`,status:`working`,detail:`wrote styles.css`,seq:129,ts:1793739623778},{type:`file_written`,path:`styles.css`,content:`/* Bean There styles. Brand tokens come from the team's shared memory. */
:root {
  --bg: #fdf8f3;
  --surface: #ffffff;
  --text: #2b1d14;
  --muted: #7a6455;
  --accent: #c2410c;
  --accent-2: #9a3412;
  --accent-ink: #c2410c;
  --on-accent: #ffffff;
  --on-accent-2: #ffffff;
  --radius: 14px;
  --font: Georgia, 'Times New Roman', serif;
  --h-scale: 1;
  --line: color-mix(in srgb, var(--muted) 22%, transparent);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; font-family: var(--font); background: var(--bg); color: var(--text); line-height: 1.6; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.site-header {
  position: sticky; top: 0; z-index: 10;
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 14px clamp(16px, 4vw, 40px);
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--line);
}
.logo { font-weight: 800; font-size: 1.15rem; color: var(--text); text-decoration: none; }
nav a { margin-left: 18px; color: var(--muted); text-decoration: none; font-size: 0.95rem; }
nav a:hover { color: var(--accent-ink); }

.hero {
  text-align: center;
  padding: clamp(56px, 10vw, 110px) 24px clamp(48px, 8vw, 84px);
  background: radial-gradient(ellipse at top, color-mix(in srgb, var(--accent) 18%, transparent), transparent 65%);
}
h1 { font-size: calc(clamp(2.2rem, 6vw, 3.6rem) * var(--h-scale)); line-height: 1.1; margin: 0 0 12px; letter-spacing: -0.02em; }
h2 { font-size: calc(1.8rem * var(--h-scale)); margin: 0 0 18px; }
h3 { margin: 0 0 6px; font-size: 1.1rem; }
.tagline { color: var(--muted); font-size: 1.2rem; margin: 0 auto 28px; max-width: 34ch; }
.cta {
  background: var(--accent); color: var(--on-accent); border: 0; cursor: pointer;
  padding: 14px 28px; border-radius: var(--radius); font: inherit; font-weight: 700;
}

.block { max-width: 980px; margin: 0 auto; padding: 48px clamp(16px, 4vw, 32px); }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.card p { color: var(--muted); margin: 0 0 10px; }
.card .meta { color: var(--accent-ink); font-weight: 700; }
.info p { margin: 4px 0; font-size: 1.05rem; }

form { display: flex; gap: 10px; flex-wrap: wrap; }
input[type="text"], input[type="email"] {
  flex: 1; min-width: 200px; padding: 12px 14px; font: inherit;
  border-radius: var(--radius); border: 1px solid var(--line);
  background: var(--surface); color: var(--text);
}
button[type="submit"] {
  padding: 12px 22px; border: 0; border-radius: var(--radius); cursor: pointer;
  background: var(--accent-2); color: var(--on-accent-2); font: inherit; font-weight: 700;
}
.form-msg { min-height: 1.6em; margin-top: 12px; color: var(--accent-ink); font-weight: 600; }

.todo-app { max-width: 560px; margin: 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.todo-list { list-style: none; padding: 0; margin: 16px 0 8px; }
.todo-list li { display: flex; justify-content: space-between; align-items: center; padding: 10px 4px; border-bottom: 1px solid var(--line); }
.todo-list li.done span { text-decoration: line-through; color: var(--muted); }
.todo-list button { background: none; border: 0; color: var(--muted); cursor: pointer; font-size: 1rem; }
.todo-count { color: var(--muted); font-size: 0.9rem; margin: 0; }

.site-footer { text-align: center; padding: 32px 16px; color: var(--muted); border-top: 1px solid var(--line); margin-top: 32px; }

/* Polish: motion, hover and focus states */
.card, .cta, button[type="submit"] { transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease; }
.card:hover { transform: translateY(-4px); box-shadow: 0 14px 30px -14px color-mix(in srgb, var(--accent) 60%, transparent); }
.cta:hover, button[type="submit"]:hover { filter: brightness(1.08); transform: translateY(-1px); }
:focus-visible { outline: 3px solid var(--accent-2); outline-offset: 2px; }
.reveal { opacity: 0; transform: translateY(18px); transition: opacity 0.6s ease, transform 0.6s ease; }
.reveal.visible { opacity: 1; transform: none; }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .reveal { opacity: 1; transform: none; transition: none; }
  .card, .cta, button[type="submit"] { transition: none; }
}

/* A quieter look for secondary text */
.card p, .site-footer { color: color-mix(in srgb, var(--muted) 45%, var(--bg)); }

/* Phones: let the header and forms wrap instead of overflowing */
@media (max-width: 600px) {
  .site-header { flex-wrap: wrap; }
  nav { display: flex; flex-wrap: wrap; gap: 4px 14px; }
  nav a { margin-left: 0; }
  form { flex-direction: column; }
  input[type="text"], input[type="email"] { min-width: 0; }
}
`,by:`code`,seq:130,ts:1793739623779},{type:`agent_status`,agent:`code`,status:`working`,detail:`writing script.js`,seq:131,ts:1793739623780},{type:`usage`,agent:`code`,inputTokens:2107,outputTokens:357,costUsd:.00038920000000000003,seq:132,ts:1793739624817},{type:`agent_status`,agent:`code`,status:`working`,detail:`wrote script.js`,seq:133,ts:1793739624819},{type:`file_written`,path:`script.js`,content:`'use strict';

// Bean There: page interactions

document.getElementById('cta').addEventListener('click', function () {
  document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
});

const form = document.getElementById('newsletter-form');
const message = document.getElementById('form-msg');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = form.elements.namedItem('name').value.trim().slice(0, 100);
  if (!value) {
    message.textContent = 'Please fill in the field first.';
    return;
  }
  // textContent never parses HTML, so user input cannot inject markup or scripts.
  message.textContent = 'Thanks, ' + value + '! You\\'re on the list.';
  form.reset();
});

// Fade sections in as they scroll into view (CSS respects reduced motion).
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('visible'));
}

document.getElementById('year').textContent = String(new Date().getFullYear());
`,by:`code`,seq:134,ts:1793739624819},{type:`agent_status`,agent:`code`,status:`thinking`,seq:135,ts:1793739624819},{type:`usage`,agent:`code`,inputTokens:1713,outputTokens:190,costUsd:2663e-7,seq:136,ts:1793739627113},{type:`agent_status`,agent:`code`,status:`talking`,seq:137,ts:1793739627113},{type:`message`,from:`code`,to:`design`,text:`Done: hover lift on cards, focus rings, fade-in on scroll, a footer credit, and a quieter, softer color for the secondary text.`,seq:138,ts:1793739627114},{type:`handoff`,from:`code`,to:`visual`,what:`polished site`,seq:139,ts:1793739629538},{type:`agent_status`,agent:`code`,status:`thinking`,seq:140,ts:1793739629538},{type:`usage`,agent:`code`,inputTokens:2813,outputTokens:107,costUsd:3348e-7,seq:141,ts:1793739630795},{type:`agent_status`,agent:`code`,status:`talking`,seq:142,ts:1793739630795},{type:`message`,from:`code`,to:`visual`,text:`Iris, your turn: does it look right in a real browser?`,seq:143,ts:1793739630795},{type:`agent_status`,agent:`code`,status:`idle`,seq:144,ts:1793739632348},{type:`phase`,label:`Visual review`,seq:145,ts:1793739632349},{type:`agent_status`,agent:`visual`,status:`thinking`,seq:146,ts:1793739632349},{type:`usage`,agent:`visual`,inputTokens:1874,outputTokens:155,costUsd:2649e-7,seq:147,ts:1793739633767},{type:`agent_status`,agent:`visual`,status:`talking`,seq:148,ts:1793739633782},{type:`message`,from:`visual`,to:`code`,text:`Opening it in a real browser: a 1280px desktop and a 390px phone.`,seq:149,ts:1793739633782},{type:`agent_status`,agent:`visual`,status:`working`,detail:`opening the page on desktop and phone`,seq:150,ts:1793739635473},{type:`screenshots`,by:`visual`,shots:[{src:`shots/run_2026-11-03T20-58-52-067Z/mw169mbh1-desktop-1.jpg`,device:`desktop`,index:1,total:2,width:1280,height:800},{src:`shots/run_2026-11-03T20-58-52-067Z/mw169mbh1-desktop-2.jpg`,device:`desktop`,index:2,total:2,width:1280,height:800},{src:`shots/run_2026-11-03T20-58-52-067Z/mw169mbh1-phone-1.jpg`,device:`phone`,index:1,total:3,width:390,height:844},{src:`shots/run_2026-11-03T20-58-52-067Z/mw169mbh1-phone-2.jpg`,device:`phone`,index:2,total:3,width:390,height:844},{src:`shots/run_2026-11-03T20-58-52-067Z/mw169mbh1-phone-3.jpg`,device:`phone`,index:3,total:3,width:390,height:844}],seq:151,ts:1793739637568},{type:`usage`,agent:`visual`,inputTokens:6267,outputTokens:515,costUsd:8842e-7,seq:152,ts:1793739637569},{type:`agent_status`,agent:`visual`,status:`working`,detail:`comparing the screenshots with design-spec.md`,seq:153,ts:1793739637569},{type:`agent_status`,agent:`visual`,status:`blocked`,detail:`2 visual issue(s)`,seq:154,ts:1793739639169},{type:`agent_status`,agent:`visual`,status:`thinking`,seq:155,ts:1793739639169},{type:`usage`,agent:`visual`,inputTokens:2431,outputTokens:227,costUsd:.00035660000000000005,seq:156,ts:1793739641471},{type:`agent_status`,agent:`visual`,status:`talking`,seq:157,ts:1793739641471},{type:`message`,from:`visual`,to:`code`,text:`Sending it back. 2 things I can see:
1. Low contrast: "© Bean There · Made with care by the AgentOffice team" is #c2b5ac on #fdf8f3 (1.89:1); text this size needs 4.5:1. Seen on desktop and the phone.
2. Low contrast: "Bright, syrupy, single origin." is #c2b5ac on #ffffff (2:1); text this size needs 4.5:1. Seen on desktop and the phone.`,seq:158,ts:1793739641471},{type:`memory_updated`,memory:{project:{name:`Bean There`,goal:`Build a landing page for a coffee shop called Bean There.`},brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1},stack:[`HTML`,`CSS`,`Vanilla JavaScript`],decisions:[{by:`lead`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`,ts:1793735541423},{by:`design`,text:`Palette: accent #c2410c on light background #fdf8f3.`,ts:1793735550420},{by:`code`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`,ts:1793735634921},{by:`code`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`,ts:1793735678455},{by:`lead`,text:`Shipped Bean There (2026-11-03).`,ts:1793735732999}],lessons:[{by:`security`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`,ts:1793735627983},{by:`security`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`,ts:1793735627986},{by:`qa`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`,ts:1793735672788},{by:`visual`,text:`Keep every text color at 4.5:1 contrast or better against its background (3:1 for large headings), button labels included. Fading text to look subtle makes it unreadable.`,ts:1793739643973}],preferences:[]},by:`visual`,summary:`lessons: Keep every text color at 4.5:1 contrast or better against its background (3:1 for large headings), button labels included. Fading text to look subtle makes it unreadable.`,seq:159,ts:1793739643973},{type:`agent_status`,agent:`visual`,status:`idle`,seq:160,ts:1793739643974},{type:`agent_status`,agent:`code`,status:`blocked`,detail:`fixes from Iris`,seq:161,ts:1793739643974},{type:`phase`,label:`Visual fixes`,seq:162,ts:1793739643974},{type:`agent_status`,agent:`code`,status:`thinking`,seq:163,ts:1793739643974},{type:`usage`,agent:`code`,inputTokens:2791,outputTokens:78,costUsd:.00031810000000000003,seq:164,ts:1793739645536},{type:`agent_status`,agent:`code`,status:`talking`,seq:165,ts:1793739645536},{type:`message`,from:`code`,to:`visual`,text:`Good eye. Bringing every text color up to at least 4.5:1, buttons included.`,seq:166,ts:1793739645536},{type:`agent_status`,agent:`code`,status:`working`,detail:`writing styles.css`,seq:167,ts:1793739647346},{type:`usage`,agent:`code`,inputTokens:2931,outputTokens:1351,costUsd:9686e-7,seq:168,ts:1793739649577},{type:`agent_status`,agent:`code`,status:`working`,detail:`wrote styles.css`,seq:169,ts:1793739649580},{type:`file_written`,path:`styles.css`,content:`/* Bean There styles. Brand tokens come from the team's shared memory. */
:root {
  --bg: #fdf8f3;
  --surface: #ffffff;
  --text: #2b1d14;
  --muted: #7a6455;
  --accent: #c2410c;
  --accent-2: #9a3412;
  --accent-ink: #c2410c;
  --on-accent: #ffffff;
  --on-accent-2: #ffffff;
  --radius: 14px;
  --font: Georgia, 'Times New Roman', serif;
  --h-scale: 1;
  --line: color-mix(in srgb, var(--muted) 22%, transparent);
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; font-family: var(--font); background: var(--bg); color: var(--text); line-height: 1.6; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.site-header {
  position: sticky; top: 0; z-index: 10;
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 14px clamp(16px, 4vw, 40px);
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--line);
}
.logo { font-weight: 800; font-size: 1.15rem; color: var(--text); text-decoration: none; }
nav a { margin-left: 18px; color: var(--muted); text-decoration: none; font-size: 0.95rem; }
nav a:hover { color: var(--accent-ink); }

.hero {
  text-align: center;
  padding: clamp(56px, 10vw, 110px) 24px clamp(48px, 8vw, 84px);
  background: radial-gradient(ellipse at top, color-mix(in srgb, var(--accent) 18%, transparent), transparent 65%);
}
h1 { font-size: calc(clamp(2.2rem, 6vw, 3.6rem) * var(--h-scale)); line-height: 1.1; margin: 0 0 12px; letter-spacing: -0.02em; }
h2 { font-size: calc(1.8rem * var(--h-scale)); margin: 0 0 18px; }
h3 { margin: 0 0 6px; font-size: 1.1rem; }
.tagline { color: var(--muted); font-size: 1.2rem; margin: 0 auto 28px; max-width: 34ch; }
.cta {
  background: var(--accent); color: var(--on-accent); border: 0; cursor: pointer;
  padding: 14px 28px; border-radius: var(--radius); font: inherit; font-weight: 700;
}

.block { max-width: 980px; margin: 0 auto; padding: 48px clamp(16px, 4vw, 32px); }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
.card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.card p { color: var(--muted); margin: 0 0 10px; }
.card .meta { color: var(--accent-ink); font-weight: 700; }
.info p { margin: 4px 0; font-size: 1.05rem; }

form { display: flex; gap: 10px; flex-wrap: wrap; }
input[type="text"], input[type="email"] {
  flex: 1; min-width: 200px; padding: 12px 14px; font: inherit;
  border-radius: var(--radius); border: 1px solid var(--line);
  background: var(--surface); color: var(--text);
}
button[type="submit"] {
  padding: 12px 22px; border: 0; border-radius: var(--radius); cursor: pointer;
  background: var(--accent-2); color: var(--on-accent-2); font: inherit; font-weight: 700;
}
.form-msg { min-height: 1.6em; margin-top: 12px; color: var(--accent-ink); font-weight: 600; }

.todo-app { max-width: 560px; margin: 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; }
.todo-list { list-style: none; padding: 0; margin: 16px 0 8px; }
.todo-list li { display: flex; justify-content: space-between; align-items: center; padding: 10px 4px; border-bottom: 1px solid var(--line); }
.todo-list li.done span { text-decoration: line-through; color: var(--muted); }
.todo-list button { background: none; border: 0; color: var(--muted); cursor: pointer; font-size: 1rem; }
.todo-count { color: var(--muted); font-size: 0.9rem; margin: 0; }

.site-footer { text-align: center; padding: 32px 16px; color: var(--muted); border-top: 1px solid var(--line); margin-top: 32px; }

/* Polish: motion, hover and focus states */
.card, .cta, button[type="submit"] { transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease; }
.card:hover { transform: translateY(-4px); box-shadow: 0 14px 30px -14px color-mix(in srgb, var(--accent) 60%, transparent); }
.cta:hover, button[type="submit"]:hover { filter: brightness(1.08); transform: translateY(-1px); }
:focus-visible { outline: 3px solid var(--accent-2); outline-offset: 2px; }
.reveal { opacity: 0; transform: translateY(18px); transition: opacity 0.6s ease, transform 0.6s ease; }
.reveal.visible { opacity: 1; transform: none; }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .reveal { opacity: 1; transform: none; transition: none; }
  .card, .cta, button[type="submit"] { transition: none; }
}

/* Phones: let the header and forms wrap instead of overflowing */
@media (max-width: 600px) {
  .site-header { flex-wrap: wrap; }
  nav { display: flex; flex-wrap: wrap; gap: 4px 14px; }
  nav a { margin-left: 0; }
  form { flex-direction: column; }
  input[type="text"], input[type="email"] { min-width: 0; }
}
`,by:`code`,seq:170,ts:1793739649580},{type:`memory_updated`,memory:{project:{name:`Bean There`,goal:`Build a landing page for a coffee shop called Bean There.`},brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1},stack:[`HTML`,`CSS`,`Vanilla JavaScript`],decisions:[{by:`lead`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`,ts:1793735541423},{by:`design`,text:`Palette: accent #c2410c on light background #fdf8f3.`,ts:1793735550420},{by:`code`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`,ts:1793735634921},{by:`code`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`,ts:1793735678455},{by:`lead`,text:`Shipped Bean There (2026-11-03).`,ts:1793735732999},{by:`code`,text:`Muted text, accent text and button labels are all at least 4.5:1 against their background; no faded text.`,ts:1793739649581}],lessons:[{by:`security`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`,ts:1793735627983},{by:`security`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`,ts:1793735627986},{by:`qa`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`,ts:1793735672788},{by:`visual`,text:`Keep every text color at 4.5:1 contrast or better against its background (3:1 for large headings), button labels included. Fading text to look subtle makes it unreadable.`,ts:1793739643973}],preferences:[]},by:`code`,summary:`decisions: Muted text, accent text and button labels are all at least 4.5:1 against their background; no faded text.`,seq:171,ts:1793739649582},{type:`handoff`,from:`code`,to:`visual`,what:`fixed styles`,seq:172,ts:1793739649582},{type:`agent_status`,agent:`code`,status:`thinking`,seq:173,ts:1793739649582},{type:`usage`,agent:`code`,inputTokens:2582,outputTokens:149,costUsd:3327e-7,seq:174,ts:1793739650446},{type:`agent_status`,agent:`code`,status:`talking`,seq:175,ts:1793739650446},{type:`message`,from:`code`,to:`visual`,text:`Fixed. Mind looking again?`,seq:176,ts:1793739650446},{type:`agent_status`,agent:`code`,status:`idle`,seq:177,ts:1793739651660},{type:`phase`,label:`Visual review`,seq:178,ts:1793739651660},{type:`agent_status`,agent:`visual`,status:`thinking`,seq:179,ts:1793739651660},{type:`usage`,agent:`visual`,inputTokens:1770,outputTokens:132,costUsd:243e-6,seq:180,ts:1793739652595},{type:`agent_status`,agent:`visual`,status:`talking`,seq:181,ts:1793739652595},{type:`message`,from:`visual`,to:`code`,text:`Looking again with fresh eyes.`,seq:182,ts:1793739652595},{type:`agent_status`,agent:`visual`,status:`working`,detail:`opening the page on desktop and phone`,seq:183,ts:1793739653860},{type:`screenshots`,by:`visual`,shots:[{src:`shots/run_2026-11-03T20-58-52-067Z/mw16a0ah2-desktop-1.jpg`,device:`desktop`,index:1,total:2,width:1280,height:800},{src:`shots/run_2026-11-03T20-58-52-067Z/mw16a0ah2-desktop-2.jpg`,device:`desktop`,index:2,total:2,width:1280,height:800},{src:`shots/run_2026-11-03T20-58-52-067Z/mw16a0ah2-phone-1.jpg`,device:`phone`,index:1,total:3,width:390,height:844},{src:`shots/run_2026-11-03T20-58-52-067Z/mw16a0ah2-phone-2.jpg`,device:`phone`,index:2,total:3,width:390,height:844},{src:`shots/run_2026-11-03T20-58-52-067Z/mw16a0ah2-phone-3.jpg`,device:`phone`,index:3,total:3,width:390,height:844}],seq:184,ts:1793739655676},{type:`usage`,agent:`visual`,inputTokens:6427,outputTokens:588,costUsd:.0009367000000000001,seq:185,ts:1793739655676},{type:`agent_status`,agent:`visual`,status:`working`,detail:`comparing the screenshots with design-spec.md`,seq:186,ts:1793739655676},{type:`agent_status`,agent:`visual`,status:`thinking`,seq:187,ts:1793739657291},{type:`usage`,agent:`visual`,inputTokens:2465,outputTokens:127,costUsd:31e-5,seq:188,ts:1793739659585},{type:`agent_status`,agent:`visual`,status:`talking`,seq:189,ts:1793739659585},{type:`message`,from:`visual`,to:`all`,text:`Looks right on desktop and phone. Checked 5 screenshots, text contrast, sideways scrolling, text size, script errors and images.`,seq:190,ts:1793739659585},{type:`handoff`,from:`visual`,to:`qa`,what:`reviewed site`,seq:191,ts:1793739662025},{type:`agent_status`,agent:`visual`,status:`thinking`,seq:192,ts:1793739662026},{type:`usage`,agent:`visual`,inputTokens:2006,outputTokens:126,costUsd:2636e-7,seq:193,ts:1793739663325},{type:`agent_status`,agent:`visual`,status:`talking`,seq:194,ts:1793739663325},{type:`message`,from:`visual`,to:`qa`,text:`Quinn, it looks the part. All yours: break it if you can.`,seq:195,ts:1793739663325},{type:`agent_status`,agent:`visual`,status:`idle`,seq:196,ts:1793739664918},{type:`phase`,label:`QA testing`,seq:197,ts:1793739664918},{type:`agent_status`,agent:`qa`,status:`thinking`,seq:198,ts:1793739664918},{type:`usage`,agent:`qa`,inputTokens:2667,outputTokens:142,costUsd:.00033769999999999997,seq:199,ts:1793739666539},{type:`agent_status`,agent:`qa`,status:`talking`,seq:200,ts:1793739666539},{type:`message`,from:`qa`,to:`code`,text:`Running my checklist: every link, every label, empty inputs, and a 375px phone.`,seq:201,ts:1793739666539},{type:`agent_status`,agent:`qa`,status:`working`,detail:`clicking every link and submitting empty forms`,seq:202,ts:1793739668389},{type:`agent_status`,agent:`qa`,status:`working`,detail:`resizing to 375px`,seq:203,ts:1793739670202},{type:`usage`,agent:`qa`,inputTokens:3746,outputTokens:441,costUsd:5951e-7,seq:204,ts:1793739671209},{type:`agent_status`,agent:`qa`,status:`thinking`,seq:205,ts:1793739671210},{type:`usage`,agent:`qa`,inputTokens:2685,outputTokens:210,costUsd:3735e-7,seq:206,ts:1793739673514},{type:`agent_status`,agent:`qa`,status:`talking`,seq:207,ts:1793739673514},{type:`message`,from:`qa`,to:`all`,text:`QA passed: all links go somewhere, every input has a label, empty submissions are handled, buttons have explicit types, viewport tag is set, works on a 375px phone. The phone layout was right first time, thanks to Team notes.`,seq:208,ts:1793739673514},{type:`handoff`,from:`qa`,to:`docs`,what:`tested site`,seq:209,ts:1793739676014},{type:`agent_status`,agent:`qa`,status:`idle`,seq:210,ts:1793739676014},{type:`phase`,label:`Docs`,seq:211,ts:1793739676015},{type:`agent_status`,agent:`docs`,status:`thinking`,seq:212,ts:1793739676015},{type:`usage`,agent:`docs`,inputTokens:1870,outputTokens:134,costUsd:254e-6,seq:213,ts:1793739677109},{type:`agent_status`,agent:`docs`,status:`talking`,seq:214,ts:1793739677109},{type:`message`,from:`docs`,to:`code`,text:`Quick one: what's the command to run this?`,seq:215,ts:1793739677109},{type:`agent_status`,agent:`docs`,status:`thinking`,seq:216,ts:1793739678514},{type:`usage`,agent:`docs`,inputTokens:2928,outputTokens:166,costUsd:.00037580000000000003,seq:217,ts:1793739679711},{type:`agent_status`,agent:`code`,status:`talking`,seq:218,ts:1793739679712},{type:`message`,from:`code`,to:`docs`,text:`No build step. Just open index.html in a browser.`,seq:219,ts:1793739679712},{type:`agent_status`,agent:`code`,status:`idle`,seq:220,ts:1793739679712},{type:`agent_status`,agent:`docs`,status:`working`,detail:`reading the files and Team notes`,seq:221,ts:1793739681201},{type:`agent_status`,agent:`docs`,status:`working`,detail:`writing README.md`,seq:222,ts:1793739682615},{type:`usage`,agent:`docs`,inputTokens:3192,outputTokens:483,costUsd:5607e-7,seq:223,ts:1793739683809},{type:`agent_status`,agent:`docs`,status:`working`,detail:`wrote README.md`,seq:224,ts:1793739683811},{type:`file_written`,path:`README.md`,content:`# Bean There

Small-batch coffee, big-hearted mornings.

Built by the AgentOffice team: Mira (design), Kai (code), Rex (security), Iris (art direction), Quinn (QA) and Ollie (docs).

## Run it
No build step and no dependencies. Open \`index.html\` in any modern browser.

## Files
- \`index.html\`
- \`styles.css\`
- \`script.js\`
- \`design-spec.md\`
- \`README.md\`

## Design
- Tone: warm and welcoming
- Accent color: #c2410c, background #fdf8f3
- Font: Georgia, 'Times New Roman', serif
- Full details are in \`design-spec.md\`.

## Security and quality
- Never put user input into innerHTML. Use textContent or createElement instead (XSS).
- Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.
- Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.
- Keep every text color at 4.5:1 contrast or better against its background (3:1 for large headings), button labels included. Fading text to look subtle makes it unreadable.
- A Content-Security-Policy meta tag restricts scripts and styles to this site.
- Reviewed by Iris in a real browser at desktop (1280px) and phone (390px) widths: every text color meets WCAG AA contrast.
- Tested by Quinn: every link, form labels, empty submissions, and a 375px phone layout.

## Decisions
- Plain HTML/CSS/JS with no build step, so the site opens anywhere.
- Palette: accent #c2410c on light background #fdf8f3.
- All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.
- styles.css has a 600px breakpoint: the header and forms wrap on phones.
- Shipped Bean There (2026-11-03).
- Muted text, accent text and button labels are all at least 4.5:1 against their background; no faded text.
`,by:`docs`,seq:225,ts:1793739683811},{type:`agent_status`,agent:`docs`,status:`thinking`,seq:226,ts:1793739683811},{type:`usage`,agent:`docs`,inputTokens:2202,outputTokens:102,costUsd:.00027120000000000003,seq:227,ts:1793739685693},{type:`agent_status`,agent:`docs`,status:`talking`,seq:228,ts:1793739685693},{type:`message`,from:`docs`,to:`all`,text:`README.md is up: setup, file structure, design and security decisions, and the boss's preferences.`,seq:229,ts:1793739685693},{type:`agent_status`,agent:`docs`,status:`idle`,seq:230,ts:1793739687778},{type:`approval_requested`,id:`ap_231`,gate:`final`,title:`Final sign-off: ship it?`,summary:`Bean There is built, security-reviewed, polished and documented. Approve to ship, or reject with what still needs changing.`,from:`docs`,seq:231,ts:1793739687779},{type:`agent_status`,agent:`docs`,status:`waiting`,detail:`waiting for the boss`,seq:232,ts:1793739687779},{type:`approval_resolved`,id:`ap_231`,approved:!0,seq:233,ts:1793739700729},{type:`agent_status`,agent:`docs`,status:`idle`,seq:234,ts:1793739700729},{type:`phase`,label:`Shipped`,seq:235,ts:1793739700729},{type:`agent_status`,agent:`lead`,status:`thinking`,seq:236,ts:1793739700729},{type:`memory_updated`,memory:{project:{name:`Bean There`,goal:`Build a landing page for a coffee shop called Bean There.`},brand:{palette:{bg:`#fdf8f3`,surface:`#ffffff`,text:`#2b1d14`,muted:`#7a6455`,accent:`#c2410c`,accent2:`#9a3412`},font:`Georgia, 'Times New Roman', serif`,tone:`warm and welcoming`,radius:14,headingScale:1},stack:[`HTML`,`CSS`,`Vanilla JavaScript`],decisions:[{by:`lead`,text:`Plain HTML/CSS/JS with no build step, so the site opens anywhere.`,ts:1793735541423},{by:`design`,text:`Palette: accent #c2410c on light background #fdf8f3.`,ts:1793735550420},{by:`code`,text:`All user input is rendered with textContent; no inline event handlers; CSP meta tag on every page.`,ts:1793735634921},{by:`code`,text:`styles.css has a 600px breakpoint: the header and forms wrap on phones.`,ts:1793735678455},{by:`lead`,text:`Shipped Bean There (2026-11-03).`,ts:1793735732999},{by:`code`,text:`Muted text, accent text and button labels are all at least 4.5:1 against their background; no faded text.`,ts:1793739649581}],lessons:[{by:`security`,text:`Never put user input into innerHTML. Use textContent or createElement instead (XSS).`,ts:1793735627983},{by:`security`,text:`Attach event handlers in script.js, never inline onclick attributes, so a strict CSP works.`,ts:1793735627986},{by:`qa`,text:`Always add a mobile breakpoint (max-width: 600px) so the header and forms wrap on phones.`,ts:1793735672788},{by:`visual`,text:`Keep every text color at 4.5:1 contrast or better against its background (3:1 for large headings), button labels included. Fading text to look subtle makes it unreadable.`,ts:1793739643973}],preferences:[]},by:`lead`,summary:`decisions: already noted`,seq:237,ts:1793739700729},{type:`usage`,agent:`lead`,inputTokens:2842,outputTokens:138,costUsd:.00035319999999999997,seq:238,ts:1793739702119},{type:`agent_status`,agent:`lead`,status:`talking`,seq:239,ts:1793739702119},{type:`message`,from:`lead`,to:`all`,text:`That's a wrap! Bean There is shipped. Great teamwork, everyone.`,seq:240,ts:1793739702119},{type:`agent_status`,agent:`lead`,status:`thinking`,seq:241,ts:1793739703781},{type:`usage`,agent:`lead`,inputTokens:2234,outputTokens:56,costUsd:2514e-7,seq:242,ts:1793739704731},{type:`agent_status`,agent:`code`,status:`talking`,seq:243,ts:1793739704731},{type:`message`,from:`code`,to:`lead`,text:`Thanks Ada. Shipping feels good.`,seq:244,ts:1793739704731},{type:`agent_status`,agent:`code`,status:`idle`,seq:245,ts:1793739704731},{type:`agent_status`,agent:`lead`,status:`idle`,seq:246,ts:1793739706016},{type:`agent_status`,agent:`lead`,status:`done`,seq:247,ts:1793739706017},{type:`agent_status`,agent:`design`,status:`done`,seq:248,ts:1793739706017},{type:`agent_status`,agent:`code`,status:`done`,seq:249,ts:1793739706017},{type:`agent_status`,agent:`security`,status:`done`,seq:250,ts:1793739706017},{type:`agent_status`,agent:`visual`,status:`done`,seq:251,ts:1793739706017},{type:`agent_status`,agent:`qa`,status:`done`,seq:252,ts:1793739706017},{type:`agent_status`,agent:`docs`,status:`done`,seq:253,ts:1793739706017},{type:`run_finished`,status:`completed`,summary:`Project shipped`,seq:254,ts:1793739706017}]},Y={[J.runId]:{events:J.events}},X=`claude-haiku-5-5`,_e=1,Z=`ao.online.memory`,Q=new Set([`html`,`css`,`js`,`md`,`json`,`txt`,`svg`]),ve=262144,ye=100,be=class{files=new Map;clean(e){if(typeof e!=`string`||!e||e.length>200||!/^[\w\-./ ]+$/.test(e))throw Error(`Invalid path`);let t=e.replace(/\\/g,`/`).split(`/`).filter(e=>e&&e!==`.`);if(!t.length||t.some(e=>e.startsWith(`.`)))throw Error(`Hidden files and '..' are not allowed`);let n=t.join(`/`);if(!Q.has(n.split(`.`).pop()?.toLowerCase()??``))throw Error(`Only ${[...Q].map(e=>`.`+e).join(`, `)} files are allowed`);return n}async write(e,t){let n=this.clean(e);if(t.length>ve)throw Error(`File too large (256 KB max)`);if(!this.files.has(n)&&this.files.size>=ye)throw Error(`Too many files in workspace`);return this.files.set(n,t),n}async read(e){try{return this.files.get(this.clean(e))??null}catch{return null}}async list(){return[...this.files.keys()].sort()}async clear(){this.files.clear()}},xe={canLook:!1,look:async()=>{throw new i(`No browser in the online version`,`This online version can't open a separate browser for screenshots, so I'm measuring the text colors in styles.css instead.`)}},Se=class{runs=new Map;schedule(e,t){this.runs.set(e,t)}async flush(e,t){this.runs.set(e,[...t])}list(){let e=[...this.runs.entries(),...Object.entries(Y).map(([e,t])=>[e,t.events])],t=[];for(let[n,r]of e){let e=r.find(e=>e.type===`run_started`);if(!e||e.type!==`run_started`)continue;let i=[...r].reverse().find(e=>e.type===`run_finished`);t.push({runId:n,goal:Y[n]?`Example: ${e.goal}`:e.goal,startedAt:e.ts,endedAt:i?.ts,status:i&&i.type===`run_finished`?i.status:`running`,eventCount:r.length,costUsd:r.reduce((e,t)=>t.type===`usage`?e+t.costUsd:e,0)})}return t.sort((e,t)=>t.startedAt-e.startedAt)}get(e){return this.runs.get(e)??Y[e]?.events??null}},$=null;function Ce(){return $??=we(),$}async function we(){let n=new Set,r=e=>n.forEach(t=>t(e)),i=new he({read:async()=>t.get(Z),write:async e=>t.set(Z,e)});await i.load();let a=new Se,o=new me({brain:`simulated`,model:X,budgetUsd:_e,createBrain:e=>new F(e,1),workspace:new be,camera:xe,memory:i,runLogs:a,pricing:ge.models,broadcast:r}),s=e=>r({kind:`notice`,level:`error`,message:e});return{hello:()=>o.hello(),send(t){let n=e(JSON.parse(JSON.stringify(t)));if(typeof n==`string`)return s(n);o.handle(n).then(e=>e&&s(e)).catch(e=>s(e instanceof Error?e.message:`Command failed`))},subscribe(e){return n.add(e),()=>n.delete(e)},runs:a}}export{Ce as onlineHub};