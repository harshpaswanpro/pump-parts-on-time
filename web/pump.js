// The pump: twelve parts. Its shaft lies along x, and each part knows its home and where it goes when the pump is apart.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as S from './stage.js'
import { merge } from './merge.js'
export function makePump() {
const scene = new T.Group(), parts = {}, paint = '#1f6a86', ST = S.steel('#d2d6da')
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
const cyl = (r, l, m, x = 0, r2 = r, n = 48) => { const o = mesh(new T.CylinderGeometry(r2, r, l, n), m, x); o.rotation.z = -Math.PI / 2; return o }
const ring = (R, r, m, x = 0) => { const o = mesh(new T.TorusGeometry(R, r, 18, 56), m, x); o.rotation.y = Math.PI / 2; return o }
const part = (k, x, y, z, away, kids) => { const g = new T.Group(); g.position.set(x, y, z); g.add(...kids); g.userData = { home: g.position.clone(), away: new T.Vector3(...away) }; scene.add(g); merge(g); g.traverse(o => { if (o !== g) o.userData.k = k }); parts[k] = g; return g }
const blue = () => S.P(paint, { roughness: .38 })
{ // casing: a growing spiral, an inlet and an upright outlet
  const m = blue(), turns = []; for (let i = 0; i <= 60; i++) { const a = -Math.PI / 2 + i / 60 * Math.PI * 1.92, R = 1.75 + i / 60 * .4; turns.push(new T.Vector3(0, Math.sin(a) * R, Math.cos(a) * R)) }
  const shell = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(turns), 120, .72, 20), m), back = cyl(1.9, .5, m, .25), inlet = cyl(.95, 1.5, m, -1.2, .8), f1 = cyl(1.4, .24, m, -1.95), out = mesh(new T.CylinderGeometry(.72, .72, 2.2, 32), m, 0, 2.3, -1.95), f2 = mesh(new T.CylinderGeometry(1.15, 1.15, .24, 40), m, 0, 3.4, -1.95), hole = cyl(.72, .02, S.S('#1b2229'), -2.08), hole2 = mesh(new T.CylinderGeometry(.58, .58, .02, 32), S.S('#1b2229'), 0, 3.53, -1.95)
  part('Casing', -5, 0, 0, [-6.2, .4, 0], [shell, back, inlet, f1, out, f2, hole, hole2])
}
{ // impeller: disc, hub and seven curved blades
  const m = new T.MeshStandardMaterial({ color: '#c08a3e', metalness: .85, roughness: .32 }), kids = [cyl(1.5, .16, m, .2), cyl(.42, .9, m, -.1)]
  for (let i = 0; i < 7; i++) { const s = new T.Shape(); for (let j = 0; j <= 14; j++) { const t = j / 14, a = t * 1.15 + i * Math.PI * 2 / 7, r = .42 + t * 1.05; s[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } for (let j = 14; j >= 0; j--) { const t = j / 14, a = t * 1.15 + .1 + i * Math.PI * 2 / 7, r = .42 + t * 1.05; s.lineTo(Math.cos(a) * r, Math.sin(a) * r) } const b = mesh(new T.ExtrudeGeometry(s, { depth: .55, bevelEnabled: false }), m); b.rotation.y = -Math.PI / 2; b.position.x = .15; kids.push(b) }
  part('Impeller', -4.9, 0, 0, [-2.6, 0, 0], kids)
}
part('Wear rings', -5.6, 0, 0, [-3.9, 0, 0], [ring(.86, .1, new T.MeshStandardMaterial({ color: '#d9b26a', metalness: .9, roughness: .3 }), 0), ring(.86, .1, new T.MeshStandardMaterial({ color: '#d9b26a', metalness: .9, roughness: .3 }), .45)])
part('Gasket', -4.35, 0, 0, [-1.35, 0, 0], [(() => { const s = new T.Shape(); s.absarc(0, 0, 2, 0, 7); const h = new T.Path(); h.absarc(0, 0, 1.55, 0, 7, true); s.holes.push(h); const o = mesh(new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false, curveSegments: 60 }), new T.MeshStandardMaterial({ color: '#2e3a35', roughness: .95 })); o.rotation.y = Math.PI / 2; return o })()])
part('Mechanical seal', -3.75, 0, 0, [-.2, 0, 0], [cyl(.82, .22, ST, -.25), cyl(.62, .3, new T.MeshStandardMaterial({ color: '#222', roughness: .5 }), 0), ...[.2, .34, .48, .62].map(x => ring(.5, .05, ST, x)), cyl(.68, .14, ST, .78)])
part('Shaft', -2, 0, 0, [.9, 2.5, 0], [cyl(.26, 5.4, ST), cyl(.36, 2.1, ST, .3), cyl(.18, .5, ST, -2.9)])
{ const br = x => [ring(.86, .13, ST, x), ring(.46, .11, ST, x), ...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return mesh(new T.SphereGeometry(.13, 16, 12), ST, x, Math.cos(a) * .66, Math.sin(a) * .66) })]; part('Bearings', -1.7, 0, 0, [1.4, 0, 0], [...br(-.75), ...br(.75)]) }
part('Coupling', 1.15, 0, 0, [2.2, 0, 0], [cyl(.75, .42, new T.MeshStandardMaterial({ color: '#59636e', metalness: .7, roughness: .4 }), -.32), cyl(.68, .22, new T.MeshStandardMaterial({ color: '#e2572b', roughness: .7 })), cyl(.75, .42, new T.MeshStandardMaterial({ color: '#59636e', metalness: .7, roughness: .4 }), .32)])
{ const m = blue(), kids = [cyl(1.45, 3.5, m), cyl(1.5, .28, m, -1.85), cyl(1.5, .28, m, 1.85), cyl(1.38, .5, new T.MeshStandardMaterial({ color: '#2b3440' }), 2.2, 1.2), cyl(.22, .9, ST, -2.3), mesh(new RoundedBoxGeometry(1.3, .8, 1.2, 3, .1), m, 0, 1.75, 0)]; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < .35) continue; const f = mesh(new T.BoxGeometry(3.3, .28, .07), m, 0, Math.sin(a) * 1.55, Math.cos(a) * 1.55); f.rotation.x = -a + Math.PI / 2 + Math.PI / 2; kids.push(f) } part('Motor', 4.3, 0, 0, [3.6, 0, 0], kids) }
{ const m = new T.MeshStandardMaterial({ color: '#eef1f4', roughness: .5 }), scr = new T.MeshStandardMaterial({ color: '#0d3b2e', emissive: '#1aa37a', emissiveIntensity: .55 }); part('Drive', 4.3, 3.05, 0, [3.6, 2.4, 0], [mesh(new RoundedBoxGeometry(2, 1.8, 1.5, 4, .14), m), mesh(new T.BoxGeometry(1.1, .5, .04), scr, 0, .3, .77), ...[-.3, 0, .3].map(x => mesh(new T.CylinderGeometry(.09, .09, .06, 16).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#1f5f8b' }), x, -.3, .77))]) }
part('Baseplate', -.2, -2.75, 0, [0, -.45, 0], [mesh(new RoundedBoxGeometry(13.4, .4, 3.9, 3, .12), new T.MeshStandardMaterial({ color: '#4a545f', roughness: .6, metalness: .3 })), mesh(new T.BoxGeometry(1.1, .75, 2.2), blue(), -4.8, .5, 0), mesh(new T.BoxGeometry(2.8, 1.2, 2.2), blue(), 4.5, .75, 0), mesh(new T.BoxGeometry(2.6, 1.5, 1.2), blue(), -1.5, .9, 0)])
{ const m = ST; part('Fasteners', -4.1, 0, 0, [.5, 0, 0], Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * Math.PI * 2, g = new T.Group(); g.add(cyl(.09, .8, m), cyl(.2, .2, m, .42, .2, 6)); g.position.set(0, Math.sin(a) * 1.78, Math.cos(a) * 1.78); return g })) }

return { group: scene, parts }
}
