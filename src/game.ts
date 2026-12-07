export type Stat = 'hunger' | 'joy' | 'energy' | 'love'
export type Care = 'eat' | 'pet' | 'play' | 'sleep' | 'wake'
export type Game = {
  name: string
  stats: Record<Stat, number>
  asleep: boolean
  night: boolean
  sound: boolean
}

const key = 'pixelcat.save.v1'
const initial: Game = {
  name: 'Mochi',
  stats: { hunger: 26, joy: 78, energy: 85, love: 92 },
  asleep: false,
  night: true,
  sound: false,
}

function limit(value: number) {
  return Math.min(100, Math.max(0, value))
}

export function loadGame(): Game {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!data || typeof data !== 'object') return initial
    const stats = { ...initial.stats }
    for (const stat of Object.keys(stats) as Stat[]) {
      const score = data.stats?.[stat]
      if (typeof score === 'number' && Number.isFinite(score)) stats[stat] = limit(Math.round(score))
    }
    return {
      name: typeof data.name === 'string' ? data.name.trim().slice(0, 18) || initial.name : initial.name,
      stats,
      asleep: data.asleep === true,
      night: data.night !== false,
      sound: data.sound === true,
    }
  } catch {
    return initial
  }
}

export function saveGame(game: Game) {
  try {
    localStorage.setItem(key, JSON.stringify(game))
    return true
  } catch {
    return false
  }
}

const effects: Record<Care, Partial<Record<Stat, number>>> = {
  eat: { hunger: -24, joy: 4 },
  pet: { love: 14, joy: 8 },
  play: { joy: 18, love: 5, hunger: 5, energy: -9 },
  sleep: { energy: 10 },
  wake: {},
}

export function care(game: Game, action: Care): Game {
  if (game.asleep && action !== 'wake' || !game.asleep && action === 'wake') return game
  const stats = { ...game.stats }
  for (const stat of Object.keys(stats) as Stat[]) {
    stats[stat] = limit(stats[stat] + (effects[action][stat] ?? 0))
  }
  return { ...game, stats, asleep: action === 'sleep' }
}

export function tick(game: Game): Game {
  const { hunger, joy, energy, love } = game.stats
  return {
    ...game,
    stats: game.asleep
      ? { hunger, joy, energy: limit(energy + 4), love }
      : {
          hunger: hunger < 78 ? hunger + 1 : hunger,
          joy: joy > 30 ? joy - 1 : joy,
          energy: energy > 25 ? energy - 1 : energy,
          love: love > 45 ? love - 1 : love,
        },
  }
}
