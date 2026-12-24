import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import C from './data.json'
import { onTime, result, corrected } from './model.js'

const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, P = C.parts, names = Object.keys(P)
const rs = x => '₹' + Math.round(x).toLocaleString('en-IN'), pc = x => Math.round(x * 100) + '%'
let lead = Object.fromEntries(names.map(k => [k, P[k].erp])), pick = 'Mechanical seal', gap = 1, want = 1, run = null
const base = result(P, lead, C)

// Without 3D graphics, show a picture and keep the panel working.
const flat = () => { const d = document.createElement('div'); d.style.padding = '24px'; d.innerHTML = '<p>This browser cannot show the 3D view, so here is a picture. The panel still works.</p><img src="scene.jpg" alt="A picture of the 3D view" style="width:100%;border-radius:6px">'; for (const c of $('stage').children) c.style.display = 'none'; $('stage').append(d); $('stage').style.overflow = 'auto'; return { domElement: $('gl'), shadowMap: {}, setPixelRatio() { }, setSize() { }, setAnimationLoop() { }, render() { }, capabilities: { getMaxAnisotropy: () => 1 } } }
const gl = (() => { try { return new T.WebGLRenderer({ canvas: $('gl'), antialias: true }) } catch { return flat() } })(); gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping
const scene = new T.Scene(); scene.background = new T.Color('#d9dde2'); if (gl.compile) scene.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .75
const cam = new T.PerspectiveCamera(32, 1, .1, 300), orb = new OrbitControls(cam, gl.domElement); orb.enableDamping = !calm; orb.enablePan = false; orb.minDistance = 10; orb.maxDistance = 75; orb.maxPolarAngle = 1.55
const sun = new T.DirectionalLight('#fff', 2.2); sun.position.set(8, 22, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 16, bottom: -12 }); scene.add(sun)
const floor = new T.Mesh(new T.PlaneGeometry(240, 240), new T.MeshStandardMaterial({ color: '#c9ced5', roughness: .95 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -3.55; floor.receiveShadow = true; scene.add(floor)

// The pump. Its shaft lies along x; each part knows its home and where it goes when the pump is pulled apart.
const paint = '#1f5f8b', steel = { color: '#c3c9d0', metalness: .95, roughness: .28 }, M = o => new T.MeshStandardMaterial(o), parts = {}
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
const cyl = (r, l, m, x = 0, r2 = r, n = 48) => { const o = mesh(new T.CylinderGeometry(r2, r, l, n), m, x); o.rotation.z = -Math.PI / 2; return o }
const ring = (R, r, m, x = 0) => { const o = mesh(new T.TorusGeometry(R, r, 18, 56), m, x); o.rotation.y = Math.PI / 2; return o }
const part = (k, x, y, z, away, kids) => { const g = new T.Group(); g.position.set(x, y, z); g.add(...kids); g.userData = { home: g.position.clone(), away: new T.Vector3(...away) }; g.traverse(o => o.userData.k = k); scene.add(g); parts[k] = g; return g }
const blue = () => M({ color: paint, roughness: .42, metalness: .15 })
{ // casing: a growing spiral, an inlet and an upright outlet
  const m = blue(), turns = []; for (let i = 0; i <= 60; i++) { const a = -Math.PI / 2 + i / 60 * Math.PI * 1.92, R = 1.75 + i / 60 * .4; turns.push(new T.Vector3(0, Math.sin(a) * R, Math.cos(a) * R)) }
  const shell = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(turns), 120, .72, 20), m), back = cyl(1.9, .5, m, .25), inlet = cyl(.95, 1.5, m, -1.2, .8), f1 = cyl(1.4, .24, m, -1.95), out = mesh(new T.CylinderGeometry(.72, .72, 2.2, 32), m, 0, 2.3, -1.95), f2 = mesh(new T.CylinderGeometry(1.15, 1.15, .24, 40), m, 0, 3.4, -1.95), hole = cyl(.72, .02, M({ color: '#1b2229' }), -2.08), hole2 = mesh(new T.CylinderGeometry(.58, .58, .02, 32), M({ color: '#1b2229' }), 0, 3.53, -1.95)
  part('Casing', -5, 0, 0, [-6.2, .4, 0], [shell, back, inlet, f1, out, f2, hole, hole2])
}
{ // impeller: disc, hub and seven curved blades
  const m = M({ color: '#c08a3e', metalness: .85, roughness: .32 }), kids = [cyl(1.5, .16, m, .2), cyl(.42, .9, m, -.1)]
  for (let i = 0; i < 7; i++) { const s = new T.Shape(); for (let j = 0; j <= 14; j++) { const t = j / 14, a = t * 1.15 + i * Math.PI * 2 / 7, r = .42 + t * 1.05; s[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } for (let j = 14; j >= 0; j--) { const t = j / 14, a = t * 1.15 + .1 + i * Math.PI * 2 / 7, r = .42 + t * 1.05; s.lineTo(Math.cos(a) * r, Math.sin(a) * r) } const b = mesh(new T.ExtrudeGeometry(s, { depth: .55, bevelEnabled: false }), m); b.rotation.y = -Math.PI / 2; b.position.x = .15; kids.push(b) }
  part('Impeller', -4.9, 0, 0, [-2.6, 0, 0], kids)
}
part('Wear rings', -5.6, 0, 0, [-3.9, 0, 0], [ring(.86, .1, M({ color: '#d9b26a', metalness: .9, roughness: .3 }), 0), ring(.86, .1, M({ color: '#d9b26a', metalness: .9, roughness: .3 }), .45)])
part('Gasket', -4.35, 0, 0, [-1.35, 0, 0], [(() => { const s = new T.Shape(); s.absarc(0, 0, 2, 0, 7); const h = new T.Path(); h.absarc(0, 0, 1.55, 0, 7, true); s.holes.push(h); const o = mesh(new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false, curveSegments: 60 }), M({ color: '#2e3a35', roughness: .95 })); o.rotation.y = Math.PI / 2; return o })()])
part('Mechanical seal', -3.75, 0, 0, [-.2, 0, 0], [cyl(.82, .22, M(steel), -.25), cyl(.62, .3, M({ color: '#222', roughness: .5 }), 0), ...[.2, .34, .48, .62].map(x => ring(.5, .05, M(steel), x)), cyl(.68, .14, M(steel), .78)])
part('Shaft', -2, 0, 0, [.9, 2.5, 0], [cyl(.26, 5.4, M(steel)), cyl(.36, 2.1, M(steel), .3), cyl(.18, .5, M(steel), -2.9)])
{ const br = x => [ring(.86, .13, M(steel), x), ring(.46, .11, M(steel), x), ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return mesh(new T.SphereGeometry(.13, 16, 12), M(steel), x, Math.cos(a) * .66, Math.sin(a) * .66) })]; part('Bearings', -1.7, 0, 0, [1.4, 0, 0], [...br(-.75), ...br(.75)]) }
part('Coupling', 1.15, 0, 0, [2.2, 0, 0], [cyl(.75, .42, M({ color: '#59636e', metalness: .7, roughness: .4 }), -.32), cyl(.68, .22, M({ color: '#e2572b', roughness: .7 })), cyl(.75, .42, M({ color: '#59636e', metalness: .7, roughness: .4 }), .32)])
{ const m = blue(), kids = [cyl(1.45, 3.5, m), cyl(1.5, .28, m, -1.85), cyl(1.5, .28, m, 1.85), cyl(1.38, .5, M({ color: '#2b3440' }), 2.2, 1.2), cyl(.22, .9, M(steel), -2.3), mesh(new RoundedBoxGeometry(1.3, .8, 1.2, 3, .1), m, 0, 1.75, 0)]; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < .35) continue; const f = mesh(new T.BoxGeometry(3.3, .28, .07), m, 0, Math.sin(a) * 1.55, Math.cos(a) * 1.55); f.rotation.x = -a + Math.PI / 2 + Math.PI / 2; kids.push(f) } part('Motor', 4.3, 0, 0, [3.6, 0, 0], kids) }
{ const m = M({ color: '#eef1f4', roughness: .5 }), scr = M({ color: '#0d3b2e', emissive: '#1aa37a', emissiveIntensity: .55 }); part('Drive', 4.3, 3.05, 0, [3.6, 2.4, 0], [mesh(new RoundedBoxGeometry(2, 1.8, 1.5, 4, .14), m), mesh(new T.BoxGeometry(1.1, .5, .04), scr, 0, .3, .77), ...[-.3, 0, .3].map(x => mesh(new T.CylinderGeometry(.09, .09, .06, 16).rotateX(Math.PI / 2), M({ color: '#1f5f8b' }), x, -.3, .77))]) }
part('Baseplate', -.2, -2.75, 0, [0, -.45, 0], [mesh(new RoundedBoxGeometry(13.4, .4, 3.9, 3, .12), M({ color: '#4a545f', roughness: .6, metalness: .3 })), mesh(new T.BoxGeometry(1.1, .75, 2.2), blue(), -4.8, .5, 0), mesh(new T.BoxGeometry(2.8, 1.2, 2.2), blue(), 4.5, .75, 0), mesh(new T.BoxGeometry(2.6, 1.5, 1.2), blue(), -1.5, .9, 0)])
{ const m = M(steel); part('Fasteners', -4.1, 0, 0, [.5, 0, 0], Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * Math.PI * 2, g = new T.Group(); g.add(cyl(.09, .8, m), cyl(.2, .2, m, .42, .2, 6)); g.position.set(0, Math.sin(a) * 1.78, Math.cos(a) * 1.78); return g })) }

const tag = k => { const c = document.createElement('canvas'); c.width = 560; c.height = 150; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(3, .8, 1); s.renderOrder = 9; s.center.set(.5, 0); scene.add(s); return { c, t, s } }, tags = Object.fromEntries(names.map(k => [k, tag(k)]))
const hue = p => p >= .97 ? '#1d6b4f' : p >= .88 ? '#a86400' : '#b3261e'
function label(k, line, bg) { const { c, t } = tags[k], q = c.getContext('2d'); q.clearRect(0, 0, 560, 150); q.fillStyle = bg; q.beginPath(); q.roundRect(20, 6, 520, 138, 22); q.fill(); if (k === pick) { q.lineWidth = 9; q.strokeStyle = '#fff'; q.stroke() } q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = '700 50px "Segoe UI",Arial,sans-serif'; q.fillText(k, 280, 64); q.font = '44px "Segoe UI",Arial,sans-serif'; q.fillText(line, 280, 120); t.needsUpdate = true }
const lift = { Casing: 4, Impeller: 2, 'Wear rings': -2.1, Gasket: 3.4, 'Mechanical seal': -2, Shaft: .8, Bearings: -2, Coupling: 1.1, Motor: -2.7, Drive: 1.2, Baseplate: -.5, Fasteners: 2.2 }

function draw() {
  const r = result(P, lead, C), more = r.shelf - base.shelf, changed = names.filter(k => lead[k] !== P[k].erp).length
  $('big').textContent = pc(r.onTime); $('late').textContent = `About ${Math.round((1 - r.onTime) * C.pumps_a_year)} of ${C.pumps_a_year.toLocaleString('en-IN')} pumps a year ship late.`
  $('cost').textContent = changed ? `${changed} lead time${changed > 1 ? 's' : ''} changed. Stock costs ${rs(Math.abs(more))} a year ${more < 0 ? 'less' : 'more'} than today.` : 'These are the lead times in the system today.'
  const p = P[pick], o = onTime(p, lead[pick]); $('pn').textContent = pick; $('pi').textContent = `The system says ${p.erp} days. It really takes ${p.real} on average, give or take ${p.sd}. Price ${rs(p.price)}.`; $('lead').min = Math.max(1, p.real - 2 * p.sd); $('lead').max = p.real + 4 * p.sd; $('lead').value = lead[pick]; $('lv').textContent = lead[pick] + ' days'; $('po').textContent = `Arrives on time ${pc(o)} of the time.`
  const rank = [...names].sort((a, b) => onTime(P[a], lead[a]) - onTime(P[b], lead[b])); $('list').innerHTML = rank.map(k => `<button data-k="${k}" aria-pressed="${k === pick}"><span>${k}</span><i style="width:${onTime(P[k], lead[k]) * 100}%;background:${hue(onTime(P[k], lead[k]))}"></i><b>${pc(onTime(P[k], lead[k]))}</b></button>`).join('')
  if (!run) names.forEach(k => label(k, `${pc(onTime(P[k], lead[k]))} on time`, hue(onTime(P[k], lead[k]))))
}
const choose = k => { pick = k; draw() }
$('list').onclick = e => { const b = e.target.closest('[data-k]'); if (b) choose(b.dataset.k) }
const stop = () => { run = null; $('day').hidden = true; $('go').textContent = 'Build one pump' }
$('lead').oninput = e => { stop(); lead[pick] = +e.target.value; draw() }
$('fix').onclick = () => { stop(); lead[pick] = corrected(P[pick], C.target); draw() }
$('three').onclick = () => { stop(); names.forEach(k => lead[k] = P[k].erp); [...names].sort((a, b) => onTime(P[a], P[a].erp) - onTime(P[b], P[b].erp)).slice(0, 3).forEach(k => lead[k] = corrected(P[k], C.target)); draw() }
$('dear').onclick = () => { stop(); names.forEach(k => lead[k] = P[k].erp); [...names].sort((a, b) => P[b].price - P[a].price).slice(0, 3).forEach(k => lead[k] = corrected(P[k], C.target)); draw() }
$('reset').onclick = () => { stop(); names.forEach(k => lead[k] = P[k].erp); want = 1; $('ex').value = 100; draw() }
$('ex').oninput = e => { stop(); draw(); want = e.target.value / 100 }
$('go').onclick = () => { if (run) { stop(); want = 1; $('ex').value = 100; return draw() }
  const bell = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()), late = Object.fromEntries(names.map(k => [k, Math.round(P[k].real + P[k].sd * bell() - lead[k])])), last = Math.max(...Object.values(late)); run = { d: Math.min(...Object.values(late)) - 2, late, last, done: false }; $('day').hidden = false; $('go').textContent = 'Stop'; want = 1; $('ex').value = 100 }

const view = () => { const tall = $('stage').clientWidth < 700; orb.target.set(-.6, .2, 0); cam.position.set(tall ? 8 : 6, tall ? 16 : 13, tall ? 58 : 40) }
new ResizeObserver(() => { const b = $('stage').getBoundingClientRect(); gl.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.updateProjectionMatrix() }).observe($('stage'))
const ray = new T.Raycaster(); let dn; gl.domElement.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]); gl.domElement.addEventListener('pointerup', e => { if (Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return; const b = gl.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const h = ray.intersectObjects(Object.values(parts), true)[0]; if (h) choose(h.object.userData.k) })
const v = new T.Vector3(), at = {}; let last = performance.now(), spin = 0; view(); draw()
gl.setAnimationLoop(now => {
  const dt = Math.min(.05, (now - last) / 1000); last = now; gap += (want - gap) * (calm ? 1 : 1 - Math.exp(-dt * 5))
  if (run) { run.d += dt * (calm ? 40 : 6); const d = Math.floor(run.d); $('dt').textContent = d < 0 ? `${-d} days before the due date` : d === 0 ? 'Due today' : `${d} day${d > 1 ? 's' : ''} late`; $('day').classList.toggle('bad', d > 0)
    names.forEach(k => { const l = run.late[k], here = run.d >= l; if (at[k] !== `${here}${k === pick}`) { at[k] = `${here}${k === pick}`; label(k, here ? (l > 0 ? `${l} days late` : 'arrived') : 'waiting', here ? (l > 0 ? '#b3261e' : '#1d6b4f') : '#66717d') } })
    if (run.d > run.last + 1 && !run.done) { run.done = true; const w = names.reduce((a, b) => run.late[b] > run.late[a] ? b : a); $('dt').textContent = run.last <= 0 ? 'Shipped on time' : `Shipped ${run.last} day${run.last > 1 ? 's' : ''} late. Held up by: ${w}`; $('day').classList.toggle('bad', run.last > 0); run.stay = $('dt').textContent; $('go').textContent = 'Take it apart' } if (run.done) $('dt').textContent = run.stay } else for (const k in at) delete at[k]
  names.forEach(k => { const g = parts[k], u = g.userData; let f = gap; if (run) { const t = Math.min(1, Math.max(0, (run.d - run.late[k]) / 1)); f = 1 - (calm ? Math.round(t) : t * t * (3 - 2 * t)) } g.position.copy(u.home).addScaledVector(u.away, f); if (run && f > .001) g.position.y += 0; tags[k].s.position.copy(g.position); tags[k].s.position.y += lift[k] - (lift[k] < 0 ? .4 : 0); tags[k].s.material.opacity = run ? Math.min(1, f * 1.4 + (run.late[k] > 0 ? .0 : 0)) : Math.min(1, Math.max(0, gap * 3 - 1)); tags[k].s.visible = tags[k].s.material.opacity > .03 })
  if (!calm) { spin += dt * (run?.done ? 9 : gap < .05 ? 6 : .5); for (const k of ['Impeller', 'Shaft', 'Coupling']) parts[k].rotation.x = spin }
  orb.update(); gl.render(scene, cam)
})
