import { useState } from 'react'
import { PLACES, SUGGESTIONS } from '../store.js'
import { Sheet, LevelPicker } from '../ui.jsx'
import Leftovers from './Leftovers.jsx'

export default function Kitchen({ items, leftovers, dispatch }) {
  const [place, setPlace] = useState('fridge')
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState(null)

  const order = { out: 0, low: 1, plenty: 2 }
  const here = items
    .filter((i) => i.where === place)
    .sort((a, b) => order[a.level] - order[b.level] || a.name.localeCompare(b.name))
  const names = new Set(here.map((i) => i.name.toLowerCase()))
  const ideas = (SUGGESTIONS[place] || []).filter((s) => !names.has(s.toLowerCase()))
  const placeLabel = PLACES.find((p) => p.id === place)?.label || 'Leftovers'
  const editing = items.find((i) => i.id === editingId)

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
        <button role="tab" aria-selected={place === 'leftovers'} className={place === 'leftovers' ? 'on' : ''} onClick={() => setPlace('leftovers')}>
          Leftovers
          {leftovers.length > 0 && <span className="count">{leftovers.length}</span>}
        </button>
      </div>

      {place === 'leftovers' ? <Leftovers leftovers={leftovers} dispatch={dispatch} /> : <>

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
              <button className="item-name" onClick={() => setEditingId(item.id)}>
                {item.staple && <span className="staple" title="Staple">★</span>}
                {item.name}
              </button>
              <LevelPicker value={item.level} label={`How much ${item.name}`} onChange={(level) => dispatch({ type: 'setLevel', id: item.id, level })} />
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

      </>}

      {editing && <ItemSheet key={editing.id} item={editing} onClose={() => setEditingId(null)} dispatch={dispatch} />}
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
        <button className="ghost danger" onClick={() => { dispatch({ type: 'removeItem', id: item.id }); onClose() }}>Remove</button>
        <button className="primary" onClick={() => { dispatch({ type: 'renameItem', id: item.id, name }); onClose() }}>Save</button>
      </div>
    </Sheet>
  )
}
