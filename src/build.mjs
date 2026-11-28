// build.mjs — generates render.html (1024x1024) from data.json. Run locally; main.ts only screenshots.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const root = join(dir, '..');
const d = JSON.parse(readFileSync(join(dir, 'data.json'), 'utf8'));

// ---- validation (fail loudly, never silently clip) ----
const errs = [];
if (d.cards.length !== 13) errs.push(`cards=${d.cards.length} want 13`);
if (d.list.length !== 34) errs.push(`list=${d.list.length} want 34`);
const total = d.cards.length + d.list.length;
if (total !== 47) errs.push(`total=${total} want 47`);
const rsum = d.regions.reduce((a, r) => a + r.count, 0);
if (rsum !== 47) errs.push(`regions sum=${rsum} want 47`);
for (const c of d.cards) {
  const w = c.headline.split(/\s+/).length;
  if (w > 6) errs.push(`card ${c.n} headline ${w} words: "${c.headline}"`);
  if (c.deck.length > 62) errs.push(`card ${c.n} deck ${c.deck.length}c`);
  if (c.why.length > 58) errs.push(`card ${c.n} why ${c.why.length}c`);
}
for (const l of d.list) {
  const t = `${l.n} ${l.city} — ${l.headline}. ${l.deck} (${l.source})`;
  if (t.length > 140) errs.push(`list ${l.n} too long ${t.length}c: "${t}"`);
}
if (errs.length) { console.error('VALIDATION FAILED:\n' + errs.join('\n')); process.exit(1); }
console.log('validation OK: 47 stories, 13 cards, 34 list, regions sum 47');

// ---- flat SVG scenes (one per icon) ----
const NAVY = '#16233f', RED = '#b42318', GOLD = '#c9a227';
const SKIES = ['#d8e9f5', '#fde9d8', '#e2f0db', '#f7e3ee', '#fdf3c2', '#e7e1f6'];
function scene(icon, sky) {
  const s = `<rect width="100" height="44" fill="${sky}"/><circle cx="82" cy="9" r="5" fill="#f2d38a"/>`;
  const b = {
    ship: `<path d="M0 32 L100 32 L100 44 L0 44 Z" fill="#9db8cc"/><polygon points="28,24 72,24 66,33 34,33" fill="${NAVY}"/><rect x="48" y="8" width="3" height="17" fill="${NAVY}"/><polygon points="51,8 63,12 51,16" fill="${RED}"/><path d="M8 38 q4 -3 8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0" stroke="#fff" stroke-width="1.6" fill="none"/>`,
    chart: `<line x1="14" y1="38" x2="88" y2="38" stroke="${NAVY}" stroke-width="2"/><rect x="20" y="28" width="10" height="10" fill="${NAVY}"/><rect x="38" y="20" width="10" height="18" fill="${NAVY}"/><rect x="56" y="12" width="10" height="26" fill="${RED}"/><polyline points="18,26 42,16 60,10 84,4" stroke="${RED}" stroke-width="2" fill="none"/><polygon points="84,4 78,4 83,10" fill="${RED}"/>`,
    ballot: `<rect x="30" y="22" width="40" height="16" fill="${NAVY}"/><rect x="38" y="19" width="24" height="3" fill="${RED}"/><rect x="42" y="6" width="16" height="13" fill="#fff" stroke="${NAVY}"/><line x1="45" y1="10" x2="55" y2="10" stroke="${NAVY}"/><line x1="45" y1="14" x2="55" y2="14" stroke="${NAVY}"/>`,
    drone: `<ellipse cx="50" cy="24" rx="15" ry="6" fill="${NAVY}"/><circle cx="50" cy="24" r="2.5" fill="${RED}"/><line x1="22" y1="14" x2="40" y2="14" stroke="${NAVY}" stroke-width="2.5"/><line x1="60" y1="14" x2="78" y2="14" stroke="${NAVY}" stroke-width="2.5"/><line x1="32" y1="16" x2="38" y2="22" stroke="${NAVY}" stroke-width="2"/><line x1="68" y1="16" x2="62" y2="22" stroke="${NAVY}" stroke-width="2"/><line x1="42" y1="29" x2="38" y2="36" stroke="${NAVY}" stroke-width="2"/><line x1="58" y1="29" x2="62" y2="36" stroke="${NAVY}" stroke-width="2"/>`,
    capitol: `<path d="M34 26 a16 16 0 0 1 32 0 Z" fill="${NAVY}"/><rect x="48" y="6" width="4" height="6" fill="${NAVY}"/><circle cx="50" cy="5" r="2" fill="${RED}"/><rect x="30" y="26" width="40" height="3" fill="${NAVY}"/><rect x="34" y="29" width="4" height="9" fill="${NAVY}"/><rect x="48" y="29" width="4" height="9" fill="${NAVY}"/><rect x="62" y="29" width="4" height="9" fill="${NAVY}"/><rect x="28" y="38" width="44" height="3" fill="${NAVY}"/>`,
    gavel: `<g transform="rotate(35 50 22)"><rect x="34" y="16" width="32" height="11" rx="2" fill="${NAVY}"/><rect x="30" y="14" width="6" height="15" rx="2" fill="${RED}"/><rect x="66" y="14" width="6" height="15" rx="2" fill="${RED}"/></g><line x1="38" y1="30" x2="56" y2="40" stroke="${NAVY}" stroke-width="4"/><rect x="52" y="38" width="22" height="3" fill="${NAVY}"/>`,
    scales: `<line x1="50" y1="6" x2="50" y2="38" stroke="${NAVY}" stroke-width="2.5"/><line x1="28" y1="12" x2="72" y2="12" stroke="${NAVY}" stroke-width="2.5"/><path d="M28 12 L20 26 a8 8 0 0 0 16 0 Z" fill="${NAVY}"/><path d="M72 12 L64 26 a8 8 0 0 0 16 0 Z" fill="${NAVY}"/><rect x="42" y="38" width="16" height="3" fill="${NAVY}"/><circle cx="50" cy="6" r="3" fill="${RED}"/>`,
    shield: `<path d="M50 5 L74 12 L74 24 C74 34 62 40 50 42 C38 40 26 34 26 24 L26 12 Z" fill="${NAVY}"/><polyline points="40,22 47,29 62,15" stroke="#fff" stroke-width="3.5" fill="none"/>`,
    skate: `<path d="M28 12 L28 26 Q28 32 36 32 L62 32 Q70 32 70 26 L70 20 L58 20 L56 12 Z" fill="${NAVY}"/><line x1="26" y1="38" x2="74" y2="38" stroke="${RED}" stroke-width="2.5"/><line x1="34" y1="32" x2="34" y2="38" stroke="${NAVY}" stroke-width="2"/><line x1="62" y1="32" x2="62" y2="38" stroke="${NAVY}" stroke-width="2"/>`,
    megaphone: `<polygon points="26,18 62,8 62,36 26,28" fill="${NAVY}"/><rect x="20" y="18" width="8" height="10" fill="${RED}"/><rect x="38" y="28" width="6" height="10" fill="${NAVY}"/><path d="M70 14 q6 8 0 16" stroke="${RED}" stroke-width="2.5" fill="none"/><path d="M76 10 q9 12 0 24" stroke="${RED}" stroke-width="2" fill="none"/>`,
    wheat: `<line x1="50" y1="14" x2="50" y2="40" stroke="${NAVY}" stroke-width="2.5"/><ellipse cx="44" cy="12" rx="3.5" ry="6" fill="${GOLD}" transform="rotate(-25 44 12)"/><ellipse cx="56" cy="12" rx="3.5" ry="6" fill="${GOLD}" transform="rotate(25 56 12)"/><ellipse cx="44" cy="20" rx="3.5" ry="6" fill="${GOLD}" transform="rotate(-25 44 20)"/><ellipse cx="56" cy="20" rx="3.5" ry="6" fill="${GOLD}" transform="rotate(25 56 20)"/><ellipse cx="50" cy="8" rx="3.5" ry="6" fill="${RED}"/><path d="M50 30 q-14 -2 -18 8" stroke="${NAVY}" stroke-width="2" fill="none"/><path d="M50 32 q14 -2 18 8" stroke="${NAVY}" stroke-width="2" fill="none"/>`,
    helmet: `<path d="M26 30 a24 24 0 0 1 48 0 Z" fill="${NAVY}"/><rect x="20" y="30" width="60" height="5" rx="2" fill="${NAVY}"/><circle cx="50" cy="16" r="4" fill="${GOLD}"/><rect x="47" y="20" width="6" height="8" fill="${GOLD}"/>`,
  }[icon] || '';
  return `<svg viewBox="0 0 100 44" preserveAspectRatio="xMidYMid slice">${s}${b}</svg>`;
}

// ---- simplified world map (equirect 300x150) ----
const LAND = '#dde2cf', LSTROKE = '#b3b99b';
const P = (pts) => `<polygon points="${pts}" fill="${LAND}" stroke="${LSTROKE}" stroke-width="0.7"/>`;
const mapSvg = `<svg viewBox="0 0 300 150" width="200" height="100">
${P('-168,66 -140,70 -125,72 -110,73 -95,80 -85,70 -75,72 -65,60 -55,52 -60,46 -70,42 -75,35 -80,32 -85,29 -90,21 -95,19 -97,16 -105,20 -110,23 -115,30 -120,34 -125,40 -125,48 -135,58 -150,60 -165,60')}
${P('-80,10 -75,7 -70,12 -60,8 -52,5 -50,0 -40,-5 -35,-8 -40,-20 -48,-28 -55,-35 -65,-40 -70,-50 -73,-40 -70,-30 -70,-18 -75,-15 -80,-5 -80,5')}
${P('-10,36 -9,43 -2,48 -5,50 0,51 5,53 8,55 10,58 18,56 20,54 24,58 28,60 30,62 25,65 20,70 15,68 10,62 5,58 0,55 -5,50 -10,45')}
${P('-17,15 -15,25 -10,31 -5,35 0,36 10,37 20,32 30,31 35,28 40,22 43,12 48,11 51,10 48,0 40,-5 40,-15 35,-25 32,-28 25,-35 18,-35 15,-28 12,-18 10,-5 8,4 0,5 -8,5 -13,8 -17,12')}
${P('30,62 40,68 55,70 70,72 90,75 110,76 130,72 150,70 170,66 178,65 170,60 160,55 155,50 142,45 140,40 135,35 130,33 127,35 122,38 120,32 115,25 110,20 105,10 100,8 95,15 90,22 85,20 80,15 77,8 75,20 70,25 60,25 55,28 50,30 45,30 40,35 35,36 30,40 28,45 30,50 30,58')}
${P('114,-22 114,-30 115,-35 120,-34 125,-32 130,-32 135,-35 140,-38 145,-38 150,-37 153,-32 153,-27 150,-22 146,-19 142,-15 142,-11 137,-12 135,-15 132,-12 130,-13 126,-14 122,-17 118,-20')}
<ellipse cx="140" cy="38" rx="4" ry="7" fill="${LAND}" stroke="${LSTROKE}"/>
<ellipse cx="175" cy="131" rx="3" ry="6" fill="${LAND}" stroke="${LSTROKE}"/>
<ellipse cx="150" cy="39" rx="2.5" ry="4" fill="${LAND}" stroke="${LSTROKE}"/>
<ellipse cx="239" cy="96" rx="4" ry="2.5" fill="${LAND}" stroke="${LSTROKE}"/>
<ellipse cx="246" cy="98" rx="3" ry="2" fill="${LAND}" stroke="${LSTROKE}"/>
<ellipse cx="252" cy="94" rx="2.5" ry="2" fill="${LAND}" stroke="${LSTROKE}"/>
${P('-55,60 -45,60 -40,65 -30,68 -25,70 -35,75 -50,75 -58,70 -58,64')}
${d.pins.map(p => `<g><circle cx="${p.x}" cy="${p.y}" r="5.5" fill="${NAVY}"/><text x="${p.x}" y="${p.y + 2.5}" text-anchor="middle" font-size="7" font-weight="bold" fill="#fff" font-family="Arial,Helvetica,sans-serif">${p.n}</text></g>`).join('')}
</svg>`;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function cardHtml(c, big) {
  const sky = SKIES[(c.n - 1) % SKIES.length];
  const tagCls = c.tag === 'OFFICIAL' ? 'tag-off' : 'tag-rep';
  return `<div class="card ${big ? 'big' : 'sm'}">
  <div class="illus">${scene(c.icon, sky)}<span class="badge">${c.n}</span></div>
  <div class="cbody">
    <div class="city">${c.city} · ${c.region}</div>
    <div class="hl">${esc(c.headline)}</div>
    <div class="deck">${esc(c.deck)}</div>
    <div class="why"><span class="whylabel">${big ? 'WHY IT MATTERS' : 'WHY'}</span> ${esc(c.why)}</div>
    <div class="cfoot"><span class="tag ${tagCls}">${c.tag}</span><span class="src">${c.source}</span></div>
  </div></div>`;
}
const big3 = d.cards.slice(0, 3).map(c => cardHtml(c, true)).join('\n');
const small10 = d.cards.slice(3).map(c => cardHtml(c, false)).join('\n');
const listHtml = d.list.map(l =>
  `<div class="li"><span class="ln">${l.n}</span> <span class="lcity">${l.city}</span> — ${esc(l.headline)}. <span class="ldeck">${esc(l.deck)}</span> <span class="lsrc">(${l.source})</span></div>`).join('\n');
const chips = d.regions.map(r => `<span class="chip">${r.name} ${r.count}</span>`).join('');
const utc = d.utc.map(u => `<span class="u"><b>${u.time}</b> ${u.city} — ${u.text}</span>`).join('<span class="udot">·</span>');
const nums = d.numbers.map(n => `<div class="num"><div class="nv">${n.value}</div><div class="nl">${n.label}</div></div>`).join('');
const leftout = d.datecheck.leftout.map(x => `<div class="dc"><b>${x.date}</b> — ${esc(x.text)}</div>`).join('');
const notyet = d.datecheck.notyet.map(x => `<div class="dc"><b>${x.date}</b> — ${esc(x.text)}</div>`).join('');
const pinLegend = d.pins.map(p => `${p.n} ${p.city}`).join(' · ');
const sources = 'Reuters · AP · AFP · BBC · Xinhua · ISU · IBGE · INSEE · GOV.UK · FAO/WFP · Basarnas · ATP · ICC · KCNA · TBS · ANI · TBR · OC';

const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#f6f0dd;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a}
.page{width:1024px;height:1024px;padding:0 16px;overflow:hidden}
.topband{height:22px;background:#16233f;color:#fff;display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:bold;letter-spacing:2px}
.masthead{text-align:center;padding:5px 0 0}
.masthead h1{font-family:Georgia,'Times New Roman',serif;font-size:38px;line-height:1.02;color:#16233f;letter-spacing:1.5px}
.subtitle{font-size:11px;font-style:italic;color:#5a5a52;margin-top:2px}
.subhead{text-align:center;font-family:Georgia,serif;font-style:italic;font-size:13.5px;color:#b42318;padding:2px 0}
.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:1px 0}
.chip{font-size:8.5px;font-weight:bold;color:#16233f;background:#fffef8;border:1px solid #16233f;border-radius:10px;padding:2px 6px;white-space:nowrap}
.utc{background:#f0e6c8;border-top:1px solid #d8c98f;border-bottom:1px solid #d8c98f;height:18px;display:flex;align-items:center;justify-content:center;font-size:9px;color:#333;gap:8px}
.utc .u{white-space:nowrap}
.utc b{color:#16233f}.udot{color:#b98a1d}
.numbers{display:flex;height:30px;border-bottom:2px solid #16233f}
.num{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;border-right:1px solid #d8d2b8}
.num:last-child{border-right:none}
.nv{font-family:Georgia,serif;font-size:19px;font-weight:bold;color:#16233f;line-height:1}
.nl{font-size:7px;letter-spacing:.6px;color:#5a5a52;margin-top:2px}
.hero-big{display:flex;gap:6px;margin-top:4px}
.hero-small{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:4px}
.card{background:#fffef8;border:1px solid #c9c2a8;border-radius:3px;overflow:hidden;display:flex;flex-direction:column}
.card.big{width:325px;height:148px}
.card.sm{height:138px}
.illus{position:relative;flex:none}
.card.big .illus{height:52px}.card.sm .illus{height:40px}
.illus svg{width:100%;height:100%;display:block}
.badge{position:absolute;top:4px;left:4px;background:#16233f;color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:bold}
.card.big .badge{width:20px;height:20px;font-size:12px}
.card.sm .badge{width:17px;height:17px;font-size:10.5px}
.cbody{padding:4px 7px 5px;display:flex;flex-direction:column;flex:1;min-height:0}
.city{font-size:8px;font-weight:bold;letter-spacing:1px;color:#b42318;white-space:nowrap;overflow:hidden}
.card.big .hl{font-family:Georgia,serif;font-size:15.5px;font-weight:bold;line-height:1.12;color:#16233f;margin:2px 0}
.card.sm .hl{font-family:Georgia,serif;font-size:11.5px;font-weight:bold;line-height:1.12;color:#16233f;margin:2px 0}
.card.big .deck{font-size:10px;line-height:1.25;color:#333}
.card.sm .deck{font-size:9px;line-height:1.22;color:#333}
.why{font-size:9px;line-height:1.22;color:#444;margin-top:2px}
.card.sm .why{font-size:8.5px}
.whylabel{font-weight:bold;color:#b42318;font-size:8px}
.cfoot{margin-top:auto;padding-top:3px;border-top:1px solid #e5dfc9;display:flex;justify-content:space-between;align-items:center}
.tag{font-size:7.5px;font-weight:bold;padding:1px 5px;border-radius:2px;letter-spacing:.5px}
.tag-off{background:#16233f;color:#fff}
.tag-rep{background:#c9a227;color:#16233f}
.src{font-size:7.5px;color:#777;letter-spacing:.4px}
.alsoon{margin-top:5px}
.alsoon h2{font-size:10.5px;font-weight:bold;color:#16233f;border-bottom:2px solid #16233f;padding-bottom:2px;letter-spacing:.5px}
.list{columns:3;column-gap:14px;margin-top:3px}
.li{font-size:8px;line-height:1.25;color:#1a1a1a;margin-bottom:1.5px;break-inside:avoid}
.ln{font-weight:bold;color:#16233f}
.lcity{font-weight:bold}
.ldeck{color:#555}
.lsrc{font-size:7px;color:#888}
.bottom{display:flex;gap:10px;margin-top:5px}
.bcol{border:1px solid #c9c2a8;background:#fffef8;border-radius:3px;padding:4px 6px}
.bcol h3{font-size:9px;font-weight:bold;color:#16233f;letter-spacing:.8px;margin-bottom:3px}
.mapcol{width:232px;flex:none}
.dcwrap{flex:1;display:flex;gap:10px}
.dcbox{flex:1}
.dcbox h4{font-size:8px;font-weight:bold;color:#b42318;letter-spacing:.6px;margin-bottom:2px}
.dc{font-size:7.5px;line-height:1.25;color:#333;margin-bottom:2px}
.dc b{color:#16233f}
.legendcol{width:300px;flex:none}
.legendcol p{font-size:7.5px;line-height:1.3;color:#333;margin-bottom:3px}
.sw{display:inline-block;width:8px;height:8px;border-radius:2px;vertical-align:-1px;margin-right:2px}
.footer{margin-top:4px;border-top:1px solid #c9c2a8;padding-top:3px;font-size:6.5px;line-height:1.35;color:#666}
.footer b{color:#16233f}
</style></head><body><div class="page">
<div class="topband">47 STORIES &nbsp;·&nbsp; 11 REGIONS &nbsp;·&nbsp; ALL FROM FRIDAY 27 NOVEMBER 2026</div>
<div class="masthead"><h1>${d.title}</h1><div class="subtitle">${d.subtitle}</div></div>
<div class="subhead">${d.subheadline.join(' &nbsp;·&nbsp; ')}</div>
<div class="chips">${chips}</div>
<div class="utc">${utc}</div>
<div class="numbers">${nums}</div>
<div class="hero-big">${big3}</div>
<div class="hero-small">${small10}</div>
<div class="alsoon"><h2>ALSO ON — FRIDAY 27 NOVEMBER &nbsp;·&nbsp; STORIES 14–47</h2><div class="list">${listHtml}</div></div>
<div class="bottom">
  <div class="bcol mapcol"><h3>WHERE IT HAPPENED</h3>${mapSvg}<div style="font-size:7px;color:#777;margin-top:2px">16 pinned stories — numbered as on this page.</div></div>
  <div class="bcol dcwrap">
    <div class="dcbox"><h4>LEFT OUT — NOT 27 NOV</h4>${leftout}</div>
    <div class="dcbox"><h4>NOT YET — AFTER 27 NOV</h4>${notyet}</div>
  </div>
  <div class="bcol legendcol"><h3>READING THIS PAGE</h3>
    <p><span class="sw" style="background:#16233f"></span><b>OFFICIAL</b> — confirmed by the source itself &nbsp; <span class="sw" style="background:#c9a227"></span><b>REPORTED</b> — reported by a newsroom</p>
    <p>Every story is dated Friday 27 November 2026. What happened on other days is listed under DATE CHECK, not in the stories. Numbers at the top are the day's biggest figures.</p>
    <p>All scenes are drawn illustrations, not photos.</p>
  </div>
</div>
<div class="footer"><b>PINS:</b> ${pinLegend}<br><b>HOW SURE:</b> OFFICIAL = confirmed by the source · REPORTED = reported by a newsroom · CLAIM = one side's claim · <b>SOURCES:</b> ${sources}</div>
</div></body></html>`;

writeFileSync(join(root, 'render.html'), html);
console.log('render.html written:', html.length, 'bytes');
