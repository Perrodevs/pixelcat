import test, { after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
})
after(() => vite.close())
const { loadGame, saveGame, care, dress } = await vite.ssrLoadModule('/src/game.ts')
let stored
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: () => stored,
    setItem: (_, value) => {
      stored = value
    },
  },
})
beforeEach(() => {
  stored = null
})

test('preserves old saves and awards starter coins', () => {
  stored = JSON.stringify({ name: 'Luna', night: false, stats: { hunger: 53 } })
  const game = loadGame()
  assert.deepEqual([game.name, game.night, game.stats.hunger, game.coins], ['Luna', false, 53, 2])
})

test('blocked actions and full meters give no coins', () => {
  stored = JSON.stringify({ stats: { joy: 100, love: 92 } })
  const full = care(loadGame(), 'pet')
  assert.equal(full.coins, 3)
  assert.equal(care(full, 'pet').coins, 3)
  const asleep = care(full, 'sleep')
  assert.equal(care(asleep, 'play'), asleep)
  assert.equal(care(asleep, 'wake').coins, asleep.coins)
})

test('one purchase persists and re-equipping is free', () => {
  const start = loadGame()
  assert.equal(dress(start, 'crown'), start)
  const bought = dress(care(start, 'eat'), 'bow')
  assert.equal(bought.coins, 0)
  assert.equal(bought.wearing, 'bow')
  assert.ok(saveGame(bought))
  const off = dress(loadGame(), 'bow')
  assert.equal(off.wearing, null)
  assert.deepEqual(dress(off, 'bow'), { ...bought, life: { ...bought.life, seen: off.life.seen } })
})

test('rejects corrupt balances and unowned accessories', () => {
  stored = JSON.stringify({ coins: -1, owned: ['bow', 'bow', 'invalid'], wearing: 'crown' })
  const game = loadGame()
  assert.deepEqual([game.coins, game.owned, game.wearing], [2, ['bow'], null])
})

const { progress, stage, trait, forecast, day, fresh } = await vite.ssrLoadModule('/src/life.ts')
const { resume } = await vite.ssrLoadModule('/src/game.ts')
test('old players skip the egg, new players hatch and evolve', () => {
  assert.equal(stage(loadGame().life), 0)
  stored = JSON.stringify({ name: 'Luna' })
  let l = loadGame().life
  assert.equal(stage(l), 1)
  for (let i = 1; i <= 60; i++) {
    l = progress(l, 1)
    assert.equal(stage(l), i < 6 ? 1 : i < 18 ? 2 : i < 60 ? 3 : 4)
  }
  assert.equal(trait(l), 1)
})
test('caps time away and gifts once a day', () => {
  const now = new Date(2026, 1, 1, 12).getTime()
  const game = { ...loadGame(), life: { ...fresh(now), warm: 3 } }
  const after = resume(game, now + day * 5)
  assert.equal(after.stats.hunger, game.stats.hunger + 8)
  assert.equal(after.coins, game.coins + 3)
  assert.equal(resume(after, now + day * 5 + 10).coins, after.coins)
})
test('local calendar, weather overrides and birthdays', () => {
  const life = fresh(new Date(2025, 0, 1, 9).getTime())
  const f = forecast({ ...life, weather: 3 }, new Date(2026, 0, 1, 22).getTime())
  assert.equal(f.weather, 3)
  assert.ok(f.birthday && f.night)
})
