export const shells = ['Fresa', 'Matcha', 'Medianoche', 'Leche', 'Arcade', 'Sakura', 'Cristal']
export const pets = ['Mochi', 'Naranja', 'Fantasma', 'Cosmo', 'Alitas', 'Huesitos', 'Nube']
export const traits = ['Glotón', 'Cariñoso', 'Travieso', 'Dormilón', 'Independiente', 'Curioso']
export const stages = ['Huevo', 'Bebé', 'Cachorro', 'Adulto', 'Abuelito']
export const seasons = ['Invierno', 'Primavera', 'Verano', 'Otoño']
export const day = 86400000
export function today(t: number) {
  const d = new Date(t)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-')
}
export function fresh(now = Date.now()) {
  return {
    born: now,
    seen: now,
    warm: 0,
    xp: 0,
    counts: [0, 0, 0, 0, 0, 0],
    wins: 0,
    pet: 0,
    shell: 0,
    charm: 0,
    sticker: 0,
    tint: 0,
    weather: 0,
    auto: true,
    buzz: false,
    gift: today(now),
    photos: [] as string[],
    memories: ['Primer día'],
    records: [0, 0, 0, 0, 0],
  }
}
export type Life = ReturnType<typeof fresh>
const num = (v: unknown, max = 1000000) =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0
export function restore(raw: Partial<Life> | undefined, now: number) {
  const l = fresh(now)
  if (!raw) {
    l.warm = 3
    l.auto = false
    return l
  }
  for (const key of ['xp', 'wins'] as const) l[key] = num(raw[key])
  l.warm = num(raw.warm, 3)
  l.born = num(raw.born, now) || now
  l.seen = num(raw.seen, now) || now
  for (const key of ['counts', 'records'] as const) l[key] = l[key].map((_, i) => num(raw[key]?.[i]))
  l.shell = num(raw.shell, 6)
  l.pet = num(raw.pet, 6)
  l.charm = num(raw.charm, 3)
  l.sticker = num(raw.sticker, 4)
  l.tint = num(raw.tint, 3)
  l.weather = num(raw.weather, 3)
  l.auto = raw.auto !== false
  l.buzz = raw.buzz === true
  if (typeof raw.gift === 'string') l.gift = raw.gift.slice(0, 10)
  if (Array.isArray(raw.memories))
    l.memories = raw.memories.filter((m) => typeof m === 'string' && m.length < 50).slice(-30)
  if (Array.isArray(raw.photos))
    l.photos = raw.photos
      .filter((p) => typeof p === 'string' && p.startsWith('data:image/png;base64,') && p.length < 120000)
      .slice(-8)
  return l
}
export function stage(l: Life) {
  return l.warm < 3 ? 0 : l.xp < 6 ? 1 : l.xp < 18 ? 2 : l.xp < 60 ? 3 : 4
}
export function trait(l: Life) {
  return l.counts.some(Boolean) ? l.counts.indexOf(Math.max(...l.counts)) : 5
}
export function remember(l: Life, title: string) {
  return l.memories.includes(title) ? l : { ...l, memories: [...l.memories, title].slice(-30) }
}
export function progress(l: Life, index: number, points = 1) {
  const counts = l.counts.slice()
  counts[index]++
  let next = { ...l, counts, xp: l.xp + points }
  if (index === 0) next = remember(next, 'Primera comida')
  if (stage(next) > stage(l)) next = remember(next, 'Llegó a ' + stages[stage(next)])
  return next
}
export function forecast(l: Life, now: number) {
  const d = new Date(now),
    h = d.getHours(),
    month = d.getMonth(),
    season = Math.floor(((month + 1) % 12) / 3)
  const b = new Date(l.born)
  const birthday = d.getFullYear() > b.getFullYear() && month === b.getMonth() && d.getDate() === b.getDate()
  const weather = l.weather || [1, 1, 2, 1, season === 0 ? 3 : 2][(d.getDate() + Math.floor(h / 4)) % 5]
  return { birthday, season, weather, night: h < 6 || h >= 20, twilight: h === 6 || h === 19 }
}
