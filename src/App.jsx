import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  LEVELS, PLACES, SUGGESTIONS, loadPassword, loadState, reducer, saveState, savePassword, syncWithServer,
} from './store.js'

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return 'Late one, Rel.'
  if (h < 12) return 'Morning, Rel.'
  if (h < 17) return 'Afternoon, Rel.'
  return 'Evening, Rel.'
}

const EVENT_TEXT = {
  item_added: (d) => `Stocked ${d.item}`,
  restocked: (d) => `Restocked ${d.item}`,
  running_low: (d) => `${d.item} is running low`,
  ran_out: (d) => `Ran out of ${d.item}`,
  item_removed: (d) => `Took ${d.item} off the list`,
  gear_added: (d) => `Added ${d.gear} to the gear`,
  gear_removed: (d) => `Put away ${d.gear}`,
}

function timeAgo(t) {
  const s = Math.round((Date.now() - t) / 1000)
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} hr ago`
  const d = Math.round(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const [tab, setTab] = useState('kitchen')
  const [password, setPassword] = useState(loadPassword)
  const [sync, setSync] = useState({ status: password ? 'idle' : 'off', message: '' })
  const [syncOpen, setSyncOpen] = useState(false)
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

  // Sync once on open, then a few seconds after each change.
  useEffect(() => { if (password) runSync() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!password || sync.status === 'syncing') return
    const json = JSON.stringify(state)
    if (json === lastSynced.current) return
    const t = setTimeout(() => runSync(), 2500)
    return () => clearTimeout(t)
  }, [state, password]) // eslint-disable-line react-hooks/exhaustive-deps

  const live = useMemo(() => Object.values(state.items).filter((i) => !i.deleted), [state.items])
  const low = live.filter((i) => i.level === 'low').length
  const out = live.filter((i) => i.level === 'out').length

  return (
    <div className="app">
      <div className="checker" aria-hidden="true" />
      <header className="top">
        <div className="brand">
          <h1 className="logo">OpenKitchen</h1>
          <p className="hello">{greeting()} {live.length === 0 ? 'Let’s see what’s in the kitchen.' : 'Kitchen’s open.'}</p>
        </div>
        <button className={`sync-pill sync-${sync.status}`} onClick={() => setSyncOpen(true)}>
          <span className="dot" aria-hidden="true" />
          {sync.status === 'off' && 'Set up sync'}
          {sync.status === 'idle' && 'Sync'}
          {sync.status === 'syncing' && 'Syncing'}
          {sync.status === 'ok' && 'Synced'}
          {sync.status === 'error' && 'Sync issue'}
        </button>
      </header>

      <section className="pass" aria-label="Kitchen status">
        <div className="pass-window" aria-hidden="true">
          <span className="bell" />
        </div>
        <div className="ticket">
          <p className="ticket-line">
            {live.length === 0
              ? 'Your chef moves in soon. Stock the kitchen so she has something to work with.'
              : out + low === 0
                ? `${live.length} things on hand, nothing running low.`
                : `${live.length} on hand. ${low ? `${low} running low` : ''}${low && out ? ', ' : ''}${out ? `${out} out` : ''}.`}
          </p>
        </div>
      </section>

      <main className="main">
        {tab === 'kitchen' && <Kitchen items={live} dispatch={dispatch} />}
        {tab === 'gear' && <Gear gear={state.gear} dispatch={dispatch} />}
        {tab === 'activity' && <Activity events={state.events} />}
      </main>

      <nav className="bottom" aria-label="Sections">
        {[
          ['kitchen', 'Kitchen'],
          ['gear', 'Gear'],
          ['activity', 'Activity'],
        ].map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}>
            {label}
          </button>
        ))}
      </nav>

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

function Kitchen({ items, dispatch }) {
  const [place, setPlace] = useState('fridge')
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(null)

  const here = items
    .filter((i) => i.where === place)
    .sort((a, b) => {
      const order = { out: 0, low: 1, plenty: 2 }
      return order[a.level] - order[b.level] || a.name.localeCompare(b.name)
    })
  const names = new Set(here.map((i) => i.name.toLowerCase()))
  const ideas = SUGGESTIONS[place].filter((s) => !names.has(s.toLowerCase()))
  const placeLabel = PLACES.find((p) => p.id === place).label

  function add(e) {
    e.preventDefault()
    if (!draft.trim()) return
    dispatch({ type: 'addItem', name: draft, where: place })
    setDraft('')
  }

  return (
    <div className="kitchen">
      <div className="places" role="tablist" aria-label="Where it lives">
        {PLACES.map((p) => {
          const n = items.filter((i) => i.where === p.id).length
          return (
            <button key={p.id} role="tab" aria-selected={place === p.id} className={place === p.id ? 'on' : ''} onClick={() => setPlace(p.id)}>
              {p.label}
              {n > 0 && <span className="count">{n}</span>}
            </button>
          )
        })}
      </div>

      <form className="add" onSubmit={add}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={place === 'rack' ? 'Add a seasoning' : `Add to the ${placeLabel.toLowerCase()}`}
          aria-label={`Add to ${placeLabel}`}
          enterKeyHint="done"
        />
        <button type="submit" disabled={!draft.trim()}>Add</button>
      </form>

      {here.length === 0 ? (
        <p className="empty">Nothing in the {placeLabel.toLowerCase()} yet. Type what’s in there, or tap a staple below.</p>
      ) : (
        <ul className="items">
          {here.map((item) => (
            <li key={item.id} className={`item lvl-${item.level}`}>
              <button className="item-name" onClick={() => setEditing(item)}>
                {item.staple && <span className="staple" title="Staple">★</span>}
                {item.name}
              </button>
              <div className="levels" role="radiogroup" aria-label={`How much ${item.name}`}>
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    role="radio"
                    aria-checked={item.level === l.id}
                    className={`lvl ${l.id} ${item.level === l.id ? 'on' : ''}`}
                    onClick={() => dispatch({ type: 'setLevel', id: item.id, level: l.id })}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}

      {ideas.length > 0 && (
        <div className="ideas">
          <h2>{place === 'rack' ? 'Common seasonings' : 'Staples from your meals'}</h2>
          <div className="chips">
            {ideas.map((s) => (
              <button key={s} className="chip" onClick={() => dispatch({ type: 'addItem', name: s, where: place })}>
                + {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {editing && (
        <ItemSheet
          item={items.find((i) => i.id === editing.id) || editing}
          onClose={() => setEditing(null)}
          dispatch={dispatch}
        />
      )}
    </div>
  )
}

function ItemSheet({ item, onClose, dispatch }) {
  const [name, setName] = useState(item.name)
  return (
    <Sheet title="Edit item" onClose={onClose}>
      <label className="field">
        <span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="toggle-row">
        <input type="checkbox" checked={item.staple} onChange={() => dispatch({ type: 'toggleStaple', id: item.id })} />
        <span>
          Keep this stocked
          <small>Staples go to the top of the grocery list when they run low.</small>
        </span>
      </label>
      <div className="sheet-actions">
        <button className="ghost danger" onClick={() => { dispatch({ type: 'removeItem', id: item.id }); onClose() }}>
          Remove
        </button>
        <button className="primary" onClick={() => { dispatch({ type: 'renameItem', id: item.id, name }); onClose() }}>
          Save
        </button>
      </div>
    </Sheet>
  )
}

function Gear({ gear, dispatch }) {
  const [draft, setDraft] = useState('')
  const list = Object.values(gear).sort((a, b) => Number(b.owned) - Number(a.owned) || a.name.localeCompare(b.name))
  return (
    <div className="gear">
      <p className="lead">Recipes only show up if you have what they need. Tap to switch something on or off.</p>
      <div className="gear-grid">
        {list.map((g) => (
          <button key={g.id} className={`gear-tile ${g.owned ? 'on' : ''}`} aria-pressed={g.owned} onClick={() => dispatch({ type: 'toggleGear', id: g.id })}>
            <span className="check" aria-hidden="true">{g.owned ? '✓' : ''}</span>
            {g.name}
          </button>
        ))}
      </div>
      <form className="add" onSubmit={(e) => { e.preventDefault(); dispatch({ type: 'addGear', name: draft }); setDraft('') }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add other gear" aria-label="Add other gear" />
        <button type="submit" disabled={!draft.trim()}>Add</button>
      </form>
    </div>
  )
}

function Activity({ events }) {
  const recent = events.slice(0, 40)
  return (
    <div className="activity">
      <p className="lead">Everything you do here gets noted. Later, your chef reads this to know how your week’s going.</p>
      {recent.length === 0 ? (
        <p className="empty">Nothing yet. Stock the kitchen and it starts filling in.</p>
      ) : (
        <ul className="events">
          {recent.map((e) => (
            <li key={e.id}>
              <span>{(EVENT_TEXT[e.type] || (() => e.type))(e.details || {})}</span>
              <time dateTime={new Date(e.time).toISOString()}>{timeAgo(e.time)}</time>
            </li>
          ))}
        </ul>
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

function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="close" onClick={onClose} aria-label="Close">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}
