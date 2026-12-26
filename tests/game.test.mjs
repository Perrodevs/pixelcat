import test, { after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false }, appType: 'custom' })
after(() => vite.close())
const { loadGame, saveGame, care, dress } = await vite.ssrLoadModule('/src/game.ts')
let stored
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: () => stored,
  setItem: (_, value) => { stored = value },
} })
beforeEach(() => { stored = null })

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
  assert.deepEqual(dress(off, 'bow'), bought)
})

test('rejects corrupt balances and unowned accessories', () => {
  stored = JSON.stringify({ coins: -1, owned: ['bow','bow','invalid'], wearing: 'crown' })
  const game = loadGame()
  assert.deepEqual([game.coins, game.owned, game.wearing], [2, ['bow'], null])
})
