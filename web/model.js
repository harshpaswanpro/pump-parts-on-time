// Same sums as src/pumps/model.py. tests/test_pumps.py compares the two.
export function phi(x) { // Hart's method, close to machine precision
  const a = Math.abs(x); let c
  if (a > 37) c = 0
  else {
    const e = Math.exp(-a * a / 2)
    if (a < 7.07106781186547) {
      let b = 0.0352624965998911 * a + 0.700383064443688; b = b * a + 6.37396220353165; b = b * a + 33.912866078383; b = b * a + 112.079291497871; b = b * a + 221.213596169931; b = b * a + 220.206867912376; c = e * b
      b = 0.0883883476483184 * a + 1.75566716318264; b = b * a + 16.064177579207; b = b * a + 86.7807322029461; b = b * a + 296.564248779674; b = b * a + 637.333633378831; b = b * a + 793.826512519948; b = b * a + 440.413735824752; c /= b
    } else { let b = a + 0.65; b = a + 4 / b; b = a + 3 / b; b = a + 2 / b; b = a + 1 / b; c = e / b / 2.506628274631 }
  }
  return x > 0 ? 1 - c : c
}
export const zFor = p => { let lo = -6, hi = 6; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; phi(m) < p ? lo = m : hi = m } return (lo + hi) / 2 }
export const onTime = (p, lead) => phi((lead - p.real) / p.sd)
export const early = (p, lead) => { const g = lead - p.real; return g * phi(g / p.sd) + p.sd * Math.exp(-((g / p.sd) ** 2) / 2) / Math.sqrt(2 * Math.PI) }
export const result = (parts, leads, c) => { let good = 1, shelf = 0; for (const k in parts) { good *= onTime(parts[k], leads[k]); shelf += parts[k].price * early(parts[k], leads[k]) } return { onTime: good, shelf: shelf * c.hold / 365 * c.pumps_a_year } }
export const corrected = (p, target) => Math.ceil(p.real + zFor(target) * p.sd)
