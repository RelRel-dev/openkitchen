import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { loadPassword, loadState, reducer, saveState, savePassword, syncWithServer } from './store.js'
import { STARTER_RECIPES, checkRecipe, gearOk } from './recipes.js'
import { Sheet, timeAgo } from './ui.jsx'
import Kitchen from './views/Kitchen.jsx'
import Cook from './views/Cook.jsx'
import Recipes from './views/Recipes.jsx'
import You from './views/You.jsx'
import RecipeSheet from './views/RecipeSheet.jsx'
import { liveLeftovers } from './views/Leftovers.jsx'

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return 'Late one, Rel.'
  if (h < 12) return 'Morning, Rel.'
  if (h < 17) return 'Afternoon, Rel.'
  return 'Evening, Rel.'
}

const TABS = [
  ['cook', 'Cook'],
  ['kitchen', 'Kitchen'],
  ['recipes', 'Recipes'],
  ['you', 'You'],
]

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [tab, setTab] = useState(() => (Object.values(loadState().items).some((i) => !i.deleted) ? 'cook' : 'kitchen'))
  const [password, setPassword] = useState(loadPassword)
  const [sync, setSync] = useState({ status: password ? 'idle' : 'off', message: '' })
  const [syncOpen, setSyncOpen] = useState(false)
  const [open, setOpen] = useState(null) // { id } for a book recipe or { recipe, mode: 'preview' }
  const lastSynced = useRef('')
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => { saveState(state) }, [state])

  async function runSync(pw = password) {
    if (!pw) return
    setSync({ status: 'syncing', message: '' })
    try {
      const merged = await syncWithServer(stateRef.current, pw)
      lastSynced.current = JSON.stringify(merged)
      dispatch({ type: 'replace', state: merged })
      setSync({ status: 'ok', message: '', at: Date.now() })
    } catch (err) {
      setSync({ status: 'error', message: err.message })
    }
  }

  useEffect(() => { if (password) runSync() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!password || sync.status === 'syncing') return
    if (JSON.stringify(state) === lastSynced.current) return
    const t = setTimeout(() => runSync(), 2500)
    return () => clearTimeout(t)
  }, [state, password]) // eslint-disable-line react-hooks/exhaustive-deps

  const items = useMemo(() => Object.values(state.items).filter((i) => !i.deleted), [state.items])
  const recipes = useMemo(
    () => [...STARTER_RECIPES, ...Object.values(state.recipes || {}).filter((r) => !r.deleted)],
    [state.recipes],
  )
  const goals = state.goals?.list || []
  const settings = state.settings || { household: 2, leftovers: 2 }
  const leftovers = useMemo(() => liveLeftovers(state), [state.leftovers]) // eslint-disable-line react-hooks/exhaustive-deps
  const readyCount = useMemo(
    () => recipes.filter((r) => !r.side && gearOk(r, state.gear) && checkRecipe(r, items).ready).length,
    [recipes, items, state.gear],
  )
  const low = items.filter((i) => i.level === 'low').length
  const out = items.filter((i) => i.level === 'out').length

  let ticket
  if (items.length === 0) ticket = 'Your chef moves in soon. Stock the kitchen so she has something to work with.'
  else if (leftovers.length > 0) {
    const total = leftovers.reduce((n, l) => n + l.portions, 0)
    ticket = `${total} ${total === 1 ? 'portion' : 'portions'} of leftovers in the fridge${leftovers.length === 1 ? `: ${leftovers[0].title.toLowerCase()}` : ''}. Eat those first.`
  }
  else if (readyCount > 0) ticket = `You can make ${readyCount} ${readyCount === 1 ? 'meal' : 'meals'} right now without shopping.`
  else ticket = `${items.length} on hand${low ? `, ${low} running low` : ''}${out ? `, ${out} out` : ''}. A couple more staples unlock full meals.`

  let openRecipe = null
  let openMode = 'book'
  if (open?.mode === 'preview') {
    const saved = state.recipes?.[open.recipe.id]
    openRecipe = saved && !saved.deleted ? saved : open.recipe
    openMode = saved && !saved.deleted ? 'book' : 'preview'
  } else if (open) {
    openRecipe = recipes.find((r) => r.id === open.id) || null
  }

  return (
    <div className="app">
      <div className="checker" aria-hidden="true" />
      <header className="top">
        <div className="brand">
          <h1 className="logo">OpenKitchen</h1>
          <p className="hello">{greeting()} {items.length === 0 ? 'Let’s see what’s in the kitchen.' : 'Kitchen’s open.'}</p>
        </div>
        <button className={`sync-pill sync-${sync.status}`} onClick={() => setSyncOpen(true)}>
          <span className="dot" aria-hidden="true" />
          {{ off: 'Set up sync', idle: 'Sync', syncing: 'Syncing', ok: 'Synced', error: 'Sync issue' }[sync.status]}
        </button>
      </header>

      <section className="pass" aria-label="Kitchen status">
        <div className="pass-window" aria-hidden="true"><span className="bell" /></div>
        <div className="ticket"><p className="ticket-line">{ticket}</p></div>
      </section>

      <main className="main">
        {tab === 'cook' && (
          <Cook recipes={recipes} items={items} gear={state.gear} goals={goals} events={state.events} leftovers={leftovers} dispatch={dispatch}
            onOpen={(r) => setOpen({ id: r.id })} onGoTo={setTab} />
        )}
        {tab === 'kitchen' && <Kitchen items={items} leftovers={leftovers} dispatch={dispatch} />}
        {tab === 'recipes' && (
          <Recipes recipes={recipes} gear={state.gear} dispatch={dispatch}
            onOpen={(r) => setOpen({ id: r.id })} onPreview={(r) => setOpen({ recipe: r, mode: 'preview' })} />
        )}
        {tab === 'you' && <You goals={goals} gear={state.gear} events={state.events} settings={settings} dispatch={dispatch} />}
      </main>

      <nav className="bottom" aria-label="Sections">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => { setTab(id); window.scrollTo(0, 0) }} aria-current={tab === id ? 'page' : undefined}>
            {label}
          </button>
        ))}
      </nav>

      {openRecipe && (
        <RecipeSheet key={openRecipe.id} recipe={openRecipe} items={items} gear={state.gear} settings={settings} dispatch={dispatch}
          mode={openMode} onClose={() => setOpen(null)} />
      )}

      {syncOpen && (
        <SyncSheet
          password={password}
          sync={sync}
          onClose={() => setSyncOpen(false)}
          onSave={(pw) => {
            savePassword(pw)
            setPassword(pw)
            if (pw) runSync(pw)
            else setSync({ status: 'off', message: '' })
          }}
          onSyncNow={() => runSync()}
        />
      )}
    </div>
  )
}

function SyncSheet({ password, sync, onClose, onSave, onSyncNow }) {
  const [pw, setPw] = useState(password)
  return (
    <Sheet title="Sync across devices" onClose={onClose}>
      <p className="sheet-copy">
        Use the same sync password you saved as <code>SYNC_PASSWORD</code> in Vercel. Enter it once on your phone and once on your laptop, and they share one kitchen.
      </p>
      <label className="field">
        <span>Sync password</span>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
      </label>
      {sync.status === 'error' && <p className="sync-error">{sync.message}</p>}
      {sync.status === 'ok' && <p className="sync-ok">Synced {timeAgo(sync.at)}.</p>}
      <div className="sheet-actions">
        {password && <button className="ghost" onClick={() => { onSave(''); setPw('') }}>Turn off</button>}
        {password && pw === password
          ? <button className="primary" onClick={onSyncNow} disabled={sync.status === 'syncing'}>{sync.status === 'syncing' ? 'Syncing…' : 'Sync now'}</button>
          : <button className="primary" onClick={() => onSave(pw.trim())} disabled={!pw.trim()}>Save and sync</button>}
      </div>
    </Sheet>
  )
}
