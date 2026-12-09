// OpenKitchen data store: local-first state, an event log, and merge logic for sync.
// Every record carries updatedAt so two devices can merge without losing edits.

const STORAGE_KEY = 'openkitchen:v1'
const PASSWORD_KEY = 'openkitchen:sync-password'

export const PLACES = [
  { id: 'fridge', label: 'Fridge' },
  { id: 'pantry', label: 'Pantry' },
  { id: 'freezer', label: 'Freezer' },
  { id: 'rack', label: 'Spice rack' },
]

export const LEVELS = [
  { id: 'plenty', label: 'Plenty' },
  { id: 'low', label: 'Low' },
  { id: 'out', label: 'Out' },
]

// Staples pulled from the meals Rel already likes, so filling the kitchen is mostly tapping.
export const SUGGESTIONS = {
  fridge: ['Chicken thighs', 'Salmon', 'Steak', 'Ground beef', 'Butter', 'Broccoli', 'Heavy cream', 'Parmesan', 'Eggs', 'Fresh thyme', 'Garlic', 'Lemon'],
  pantry: ['Rice', 'Spaghetti', 'Penne', 'Crushed tomatoes', 'Potatoes', 'Sweet potatoes', 'Olive oil', 'Onions', 'Chicken stock', 'Soy sauce', 'Honey'],
  freezer: ['Mixed vegetables', 'Frozen broccoli', 'Chicken thighs', 'Salmon fillets'],
  rack: ['Salt', 'Black pepper', 'Garlic powder', 'Onion powder', 'Paprika', 'Smoked paprika', 'Dried thyme', 'Italian seasoning', 'Red pepper flakes', 'Cajun seasoning'],
}

const DEFAULT_GEAR = [
  ['rice-cooker', 'Rice cooker', true],
  ['oven', 'Oven', true],
  ['dutch-oven', 'Dutch oven', true],
  ['skillet', 'Skillet', true],
  ['saucepan', 'Saucepan', true],
  ['sheet-pan', 'Sheet pan', false],
  ['stock-pot', 'Stock pot', false],
  ['microwave', 'Microwave', false],
  ['air-fryer', 'Air fryer', false],
  ['blender', 'Blender', false],
]

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2))

function freshState() {
  const now = Date.now()
  const gear = {}
  for (const [id, name, owned] of DEFAULT_GEAR) gear[id] = { id, name, owned, updatedAt: 0 }
  return { items: {}, gear, recipes: {}, goals: { list: [], updatedAt: 0 }, events: [], createdAt: now }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      const base = freshState()
      return { ...base, ...parsed, gear: { ...base.gear, ...parsed.gear }, recipes: parsed.recipes || {}, goals: parsed.goals || base.goals }
    }
  } catch { /* storage unavailable: start fresh */ }
  return freshState()
}

export function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* ignore */ }
}

export function loadPassword() {
  try { return localStorage.getItem(PASSWORD_KEY) || '' } catch { return '' }
}
export function savePassword(pw) {
  try { pw ? localStorage.setItem(PASSWORD_KEY, pw) : localStorage.removeItem(PASSWORD_KEY) } catch { /* ignore */ }
}

// Events are the hook for the companion later: every action writes one.
function withEvent(state, type, details) {
  const event = { id: uid(), type, time: Date.now(), details }
  return { ...state, events: [event, ...state.events].slice(0, 2000) }
}

export function reducer(state, action) {
  const now = Date.now()
  switch (action.type) {
    case 'addItem': {
      const name = action.name.trim()
      if (!name) return state
      const existing = Object.values(state.items).find(
        (i) => !i.deleted && i.where === action.where && i.name.toLowerCase() === name.toLowerCase(),
      )
      if (existing) {
        if (existing.level === 'plenty') return state
        const items = { ...state.items, [existing.id]: { ...existing, level: 'plenty', updatedAt: now } }
        return withEvent({ ...state, items }, 'restocked', { item: existing.name, where: existing.where })
      }
      const id = uid()
      const item = {
        id, name, where: action.where,
        kind: action.where === 'rack' ? 'seasoning' : 'ingredient',
        level: 'plenty', staple: false, updatedAt: now,
      }
      return withEvent({ ...state, items: { ...state.items, [id]: item } }, 'item_added', { item: name, where: action.where })
    }
    case 'setLevel': {
      const item = state.items[action.id]
      if (!item || item.level === action.level) return state
      const items = { ...state.items, [item.id]: { ...item, level: action.level, updatedAt: now } }
      const type = action.level === 'plenty' ? 'restocked' : action.level === 'out' ? 'ran_out' : 'running_low'
      return withEvent({ ...state, items }, type, { item: item.name, where: item.where })
    }
    case 'toggleStaple': {
      const item = state.items[action.id]
      if (!item) return state
      const items = { ...state.items, [item.id]: { ...item, staple: !item.staple, updatedAt: now } }
      return { ...state, items }
    }
    case 'renameItem': {
      const item = state.items[action.id]
      const name = action.name.trim()
      if (!item || !name || name === item.name) return state
      return { ...state, items: { ...state.items, [item.id]: { ...item, name, updatedAt: now } } }
    }
    case 'removeItem': {
      const item = state.items[action.id]
      if (!item) return state
      const items = { ...state.items, [item.id]: { ...item, deleted: true, updatedAt: now } }
      return withEvent({ ...state, items }, 'item_removed', { item: item.name, where: item.where })
    }
    case 'toggleGear': {
      const g = state.gear[action.id]
      if (!g) return state
      const gear = { ...state.gear, [g.id]: { ...g, owned: !g.owned, updatedAt: now } }
      return withEvent({ ...state, gear }, g.owned ? 'gear_removed' : 'gear_added', { gear: g.name })
    }
    case 'addGear': {
      const name = action.name.trim()
      if (!name) return state
      const id = uid()
      const gear = { ...state.gear, [id]: { id, name, owned: true, updatedAt: now } }
      return withEvent({ ...state, gear }, 'gear_added', { gear: name })
    }
    case 'saveRecipe': {
      const r = { ...action.recipe, updatedAt: now, deleted: false }
      if (!r.id || r.id.startsWith('starter-')) r.id = 'mine-' + uid()
      const isNew = !state.recipes[r.id] || state.recipes[r.id].deleted
      return withEvent({ ...state, recipes: { ...state.recipes, [r.id]: r } }, isNew ? 'recipe_saved' : 'recipe_edited', { recipe: r.title })
    }
    case 'deleteRecipe': {
      const r = state.recipes[action.id]
      if (!r) return state
      return { ...state, recipes: { ...state.recipes, [r.id]: { ...r, deleted: true, updatedAt: now } } }
    }
    case 'setGoals':
      return withEvent({ ...state, goals: { list: action.list, updatedAt: now } }, 'goals_set', { goals: action.list })
    case 'cooked': {
      const items = { ...state.items }
      for (const [id, level] of Object.entries(action.levels || {})) {
        if (items[id] && items[id].level !== level) items[id] = { ...items[id], level, updatedAt: now }
      }
      const r = action.recipe
      return withEvent({ ...state, items }, 'cooked', {
        recipe: r.title, recipeId: r.id, shape: r.shape, light: !!r.light, heavy: !!r.heavy, feel: action.feel || null,
      })
    }
    case 'ateOut':
      return withEvent(state, 'ate_out', {})
    case 'replace':
      return action.state
    default:
      return state
  }
}

// Merge two copies of the kitchen: newest edit wins per record, events are combined.
function mergeRecords(a = {}, b = {}) {
  const out = { ...a }
  for (const [id, rec] of Object.entries(b)) {
    if (!out[id] || (rec.updatedAt || 0) > (out[id].updatedAt || 0)) out[id] = rec
  }
  return out
}

export function mergeStates(local, remote) {
  if (!remote) return local
  const seen = new Set()
  const events = [...local.events, ...(remote.events || [])]
    .filter((e) => (seen.has(e.id) ? false : seen.add(e.id)))
    .sort((x, y) => y.time - x.time)
    .slice(0, 2000)
  return {
    ...local,
    items: mergeRecords(local.items, remote.items),
    gear: mergeRecords(local.gear, remote.gear),
    recipes: mergeRecords(local.recipes, remote.recipes),
    goals: (remote.goals?.updatedAt || 0) > (local.goals?.updatedAt || 0) ? remote.goals : local.goals,
    events,
  }
}

export async function syncWithServer(state, password) {
  const headers = { 'x-sync-password': password }
  const pull = await fetch('/api/sync', { headers, cache: 'no-store' })
  if (pull.status === 401) throw new Error('That sync password doesn’t match the one saved in Vercel.')
  if (!pull.ok) {
    const msg = await pull.json().catch(() => ({}))
    throw new Error(msg.error || 'Sync server isn’t reachable. It only works on the deployed site.')
  }
  const { state: remote } = await pull.json()
  const merged = mergeStates(state, remote)
  const push = await fetch('/api/sync', {
    method: 'PUT',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify(merged),
  })
  if (!push.ok) throw new Error('Pulled your kitchen, but saving it back failed. Try again.')
  return merged
}
