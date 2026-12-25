import { $, calm, makeStage, makeSound } from './stage.js'
import { makeLoft } from './loft.js'
import C from './data.json'
import { onTime, result, corrected } from './model.js'

const P = C.parts, names = Object.keys(P), rs = x => '₹' + Math.round(x).toLocaleString('en-IN'), pc = x => Math.round(x * 100) + '%', erp = () => Object.fromEntries(names.map(k => [k, P[k].erp]))
const st = makeStage($('gl'), 'scene.jpg'), snd = makeSound($('sound')); let H = null, mode = 'intro', lead = erp(), mine = [], sel = 'Mechanical seal', gap = 1, want = 1, run = null, spin = 0; const base = result(P, erp(), C)
const tall = () => innerWidth < innerHeight, VIEW = { intro: () => tall() ? [[.1, 1.95, 5.2], [.05, 1.1, 0], 50] : [[-1.1, 2.1, 3.1], [-.52, 1.38, 0], 50], play: () => tall() ? [[-.05, 2.2, 6.2], [-.06, .72, 0], 50] : [[-.05, 2.0, 3.0], [-.04, 1.24, 0], 47] }
const show = m => { $('intro').hidden = m !== 'intro'; $('play').hidden = m === 'intro'; st.pins([]) }, goto = (v, t = 1.6) => { mode = v; st.fly(...VIEW[v](), t, .08) }
const withFix = L => { const d = erp(); for (const k of L) d[k] = corrected(P[k], C.target); return d }, trio = f => [...names].sort(f).slice(0, 3), RISK = trio((a, b) => onTime(P[a], P[a].erp) - onTime(P[b], P[b].erp)), DEAR = trio((a, b) => P[b].price - P[a].price)
const PIN = { Casing: [-.6, 4.5, 6.6], Impeller: [-.2, 4.5, 4.7], 'Wear rings': [0, -1.9, -2], Gasket: [.1, 2.7, 2.9], 'Mechanical seal': [-.5, -1.9, -3.7], Shaft: [.4, 3.6, 5.4], Bearings: [.5, -1.9, -2], Coupling: [0, 1.9, 3.2], Motor: [.2, -2.3, -2.4], Drive: [0, 7, 7.4], Baseplate: [3.3, -3.5, -4.4], Fasteners: [-1, -3.5, -6] } // how far to the side, height, height on a phone

// ---------- pins ----------
function pins() {
  if (!H) return; const fix = mode === 'play' && !run; st.pins(names.map(k => { const p = P[k], o = onTime(p, lead[k]); let txt, cls = '', go = null; if (run) { const l = run.late[k], here = run.d >= l; txt = here ? (l > 0 ? `${l} ${l === 1 ? 'day' : 'days'} late` : 'here') : 'waiting'; cls = here ? (l > 0 ? 'bad' : 'ok') : '' } else if (game) { txt = `${p.erp} days, takes ${p.real} ± ${p.sd}`; cls = mine.includes(k) ? 'on' : ''; go = () => tap(k) } else { txt = `${pc(o)} on time`; cls = k === sel ? 'on' : o < .88 ? 'bad' : o >= .97 ? 'ok' : ''; go = () => tap(k) }
    if (tall() && game) txt = `${p.erp} / ${p.real} ± ${p.sd}`; return { at: H.at(k, ...PIN[k], tall()), html: `${k}<span>${txt}</span>`, cls: `tag ${cls}`, go, hide: run ? () => run.d >= run.late[k] + 1.6 : null } }))
}
const list = () => { $('sr').innerHTML = run ? '' : names.map(k => `<button class="sr" data-k="${k}" aria-pressed="${game ? mine.includes(k) : k === sel}">${k}: system ${lead[k]} days, average ${P[k].real}, spread ${P[k].sd}</button>`).join(''); $('sr').querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.dataset.k; tap(k); $('sr').querySelector(`[data-k="${k}"]`)?.focus() }) }

// ---------- choose three ----------
let game = false
function begin() { stop(); game = true; mine = []; lead = erp(); want = 1; show('play'); goto('play', mode === 'intro' ? 1.6 : .8); snd.room(.05, 600); ask() }
function ask() { $('set').innerHTML = ''; $('big').innerHTML = `${3 - mine.length}<span>${mine.length === 2 ? 'fix left' : 'fixes left'}</span>`; $('who').textContent = 'Which three delivery times would you correct?'; $('msg').textContent = tall() ? 'On each part: days in the system, then the real average and its spread. The seal: 72 / 70 ± 9.' : 'Each part shows the days in the system, then how long it really takes on average and how much that varies.'; $('acts').innerHTML = `<button class="go" id="ok" ${mine.length === 3 ? '' : 'disabled'}>Correct these three</button>`; $('ok').onclick = check; pins(); list() }
function tap(k) { if (run) return; if (game) { if (mine.includes(k)) mine = mine.filter(x => x !== k); else if (mine.length < 3) mine.push(k); else return; snd.tone([mine.includes(k) ? 620 : 420], 'sine'); ask() } else { sel = k; bench() } }
function check() {
  game = false; lead = withFix(mine); const r = result(P, lead, C), b = result(P, withFix(RISK), C), d = result(P, withFix(DEAR), C), top = mine.every(k => RISK.includes(k)); $('sr').innerHTML = ''; top ? snd.good() : snd.tone([392, 440])
  $('big').innerHTML = `${pc(r.onTime)}<span>of pumps on time, up from ${pc(base.onTime)}</span>`; $('who').textContent = top ? 'You found the three that matter' : 'Better, but other parts still hold it up'
  $('msg').textContent = (top ? '' : `The best three are the ${RISK[0].toLowerCase()}, ${RISK[1].toLowerCase()} and ${RISK[2].toLowerCase()}: ${pc(b.onTime)}, for ${rs(b.shelf - base.shelf)} a year. `) + `The seal has only 2 spare days and varies by 9. Fixing the three dearest parts costs ${rs(d.shelf - base.shelf)} a year and reaches only ${pc(d.onTime)}.`
  sel = top ? 'Casing' : RISK[0]; $('acts').innerHTML = '<button class="go" id="build">Build one pump</button><button id="more">Open the workbench</button>'; $('build').onclick = build; $('more').onclick = bench; pins(); $('build').focus({ preventScroll: true })
}

// ---------- the workbench ----------
function open() { game = false; lead = erp(); want = 1; show('play'); goto('play'); snd.room(.05, 600); bench() }
function bench() {
  stop(); const r = result(P, lead, C), more = r.shelf - base.shelf, p = P[sel], n = names.filter(k => lead[k] !== P[k].erp).length; $('big').innerHTML = `${pc(r.onTime)}<span>of pumps ship on time</span>`; $('who').textContent = sel
  $('msg').textContent = `The system says ${p.erp} days. It really takes ${p.real} on average, give or take ${p.sd}. It costs ${rs(p.price)}. ${n ? `${n} changed. Stock costs ${rs(Math.abs(more))} a year ${more < 0 ? 'less' : 'more'} than today.` : ''}`
  $('set').innerHTML = `<div><button data-d="-1" aria-label="One day less">−</button><b>${lead[sel]} days</b><button data-d="1" aria-label="One day more">+</button></div><button id="fix" ${lead[sel] === corrected(p, C.target) ? 'disabled' : ''}>Correct it</button><button id="reset" ${n ? '' : 'disabled'}>Reset all</button>`; $('set').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { lead[sel] = Math.max(1, lead[sel] + +b.dataset.d); bench(); $('set').querySelector(`[data-d="${b.dataset.d}"]`).focus() }); $('fix').onclick = () => { lead[sel] = corrected(p, C.target); snd.good(); bench() }; $('reset').onclick = () => { lead = erp(); bench() }
  $('acts').innerHTML = '<button class="go" id="build">Build one pump</button><button id="again">Fix three again</button>'; $('build').onclick = build; $('again').onclick = begin; pins(); list()
}

// ---------- one pump ----------
const stop = () => { run = null; want = 1; $('day').hidden = true }, gone = k => { if (!run) return gap; const t = Math.min(1, Math.max(0, run.d - run.late[k])); return 1 - (calm ? Math.round(t) : t * t * (3 - 2 * t)) }
function build() { const bell = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()), late = Object.fromEntries(names.map(k => [k, Math.round(P[k].real + P[k].sd * bell() - lead[k])])), all = Object.values(late); game = false; run = { late, last: Math.max(...all), d: Math.min(...all) - 1.5, done: false, key: '' }; $('sr').innerHTML = ''; $('set').innerHTML = ''; $('who').textContent = 'Waiting for 12 parts'; $('msg').textContent = 'Each part comes down when its delivery arrives. The pump ships when the last one is here.'; $('acts').innerHTML = '<button id="end">Stop</button>'; $('end').onclick = bench; $('day').hidden = false; pins(); $('end').focus({ preventScroll: true }) }
st.click = r => { if (mode !== 'play' || !H || run) return; const k = H.pick(r); if (k) tap(k) }; st.hover = r => { if (H) $('gl').style.cursor = mode === 'play' && !run && H.pick(r) ? 'pointer' : '' }
st.frame = (now, dt) => {
  gap += (want - gap) * (calm ? 1 : 1 - Math.exp(-dt * 5))
  if (run && !run.done) { run.d += dt * (calm ? 30 : 5); const d = Math.floor(run.d), key = names.filter(k => run.d >= run.late[k]).length; $('day').textContent = d < 0 ? `${-d} ${d === -1 ? 'day' : 'days'} before the due date` : d === 0 ? 'Due today' : `${d} ${d === 1 ? 'day' : 'days'} late`; $('day').classList.toggle('bad', d > 0); if (key !== run.key) { run.key = key; snd.tone([300 + key * 40], 'triangle'); pins() }
    if (run.d > run.last + 1.2) { run.done = true; const w = names.reduce((a, b) => run.late[b] > run.late[a] ? b : a), ok = run.last <= 0; $('day').textContent = ok ? 'Shipped on time' : `Shipped ${run.last} ${run.last === 1 ? 'day' : 'days'} late`; $('day').classList.toggle('bad', !ok); $('who').textContent = ok ? 'All 12 parts came in time' : `Held up by the ${w.toLowerCase()}`; $('msg').textContent = ok ? 'This one was lucky or well planned. Build a few more and see how often it works.' : `Eleven parts were waiting for one. The ${w.toLowerCase()} costs ${rs(P[w].price)}.`; sel = w; $('acts').innerHTML = '<button class="go" id="more2">Build another</button><button id="end">Open the workbench</button>'; $('more2').onclick = build; $('end').onclick = bench; ok ? snd.good() : snd.bad(); st.pins([]) } }
  if (!H) return; for (const k of names) { const g = H.pump.parts[k], u = g.userData, f = gone(k); g.position.copy(u.home).addScaledVector(u.away, run ? Math.min(1, f) : f); if (run) g.position.y += f * 1.2 } if (!calm) { spin += dt * (run?.done ? 9 : .5); for (const k of ['Impeller', 'Shaft', 'Coupling']) H.pump.parts[k].rotation.x = spin } st.shadows()
}
st.resized = () => { if (H && st.home) { st.fly(...VIEW[mode](), 0, .08); if (mode === 'play' && !run) game ? ask() : pins() } }
$('start').onclick = begin; $('skip').onclick = open; $('about').onclick = () => $('info').showModal(); $('shut').onclick = () => $('info').close(); st.free = .6
document.fonts.load('800 40px Head').finally(() => { if (st.gl) { H = makeLoft(); for (const k of names) { const g = H.pump.parts[k]; g.position.copy(g.userData.home).add(g.userData.away) } st.scene(H.scene, { exposure: .82, bloom: .1, threshold: 1.5, vignette: .3 }) } st.start(); st.fly(...VIEW.intro(), 0, .12); if (H) { H.pump.group.visible = true; st.bake(H.scene, H.room, [0, 1.6, 1.2], .55); st.shadows() } })
window.__go = { begin, tap, check, build, open }
