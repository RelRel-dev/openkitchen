import { useState } from 'react'
import { GOALS } from '../recipes.js'
import { EVENT_TEXT, timeAgo } from '../ui.jsx'

export default function You({ goals, gear, events, settings, dispatch }) {
  return (
    <div className="you">
      <section>
        <h2>Who’s eating</h2>
        <p className="lead">Sets the starting point for every recipe. You can still change it each time you cook.</p>
        <div className="seg" role="radiogroup" aria-label="Usually cooking for">
          {[[1, 'Just me'], [2, 'Two of us']].map(([n, label]) => (
            <button key={n} role="radio" aria-checked={settings.household === n} className={settings.household === n ? 'on' : ''}
              onClick={() => dispatch({ type: 'setSettings', settings: { household: n } })}>{label}</button>
          ))}
        </div>
        <p className="field-label">Leftover portions by default</p>
        <div className="chips">
          {[0, 1, 2, 3, 4].map((n) => (
            <button key={n} className={`chip ${settings.leftovers === n ? 'on' : ''}`} aria-pressed={settings.leftovers === n}
              onClick={() => dispatch({ type: 'setSettings', settings: { leftovers: n } })}>
              {n === 0 ? 'None' : `${n} extra`}
            </button>
          ))}
        </div>
        <p className="lead small">{settings.leftovers === 0
          ? 'Recipes will make just enough for tonight.'
          : `Recipes will make ${settings.household + settings.leftovers} portions: ${settings.household} for tonight and ${settings.leftovers} for the fridge.`}</p>
      </section>

      <section>
        <h2>Your goals</h2>
        <p className="lead">No counting. Pick what matters and the Cook tab leans toward it, then tells you how the week is going.</p>
        <div className="goal-list">
          {GOALS.map((g) => {
            const on = goals.includes(g.id)
            return (
              <button
                key={g.id}
                className={`goal ${on ? 'on' : ''}`}
                aria-pressed={on}
                onClick={() => dispatch({ type: 'setGoals', list: on ? goals.filter((x) => x !== g.id) : [...goals, g.id] })}
              >
                <span className="check" aria-hidden="true">{on ? '✓' : ''}</span>
                <span>
                  <strong>{g.label}</strong>
                  <small>{g.blurb}</small>
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section>
        <h2>Gear</h2>
        <p className="lead">Recipes only show up if you have what they need.</p>
        <Gear gear={gear} dispatch={dispatch} />
      </section>

      <section>
        <h2>Activity</h2>
        <p className="lead">Everything you do gets noted here. Later, your chef reads this to know how your week’s going.</p>
        <Activity events={events} />
      </section>
    </div>
  )
}

function Gear({ gear, dispatch }) {
  const [draft, setDraft] = useState('')
  const list = Object.values(gear).sort((a, b) => Number(b.owned) - Number(a.owned) || a.name.localeCompare(b.name))
  return (
    <>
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
    </>
  )
}

function Activity({ events }) {
  const [all, setAll] = useState(false)
  const recent = events.slice(0, all ? 200 : 12)
  if (!recent.length) return <p className="empty">Nothing yet. Stock the kitchen or cook something and it starts filling in.</p>
  return (
    <>
      <ul className="events">
        {recent.map((e) => (
          <li key={e.id}>
            <span>{(EVENT_TEXT[e.type] || (() => e.type))(e.details || {})}</span>
            <time dateTime={new Date(e.time).toISOString()}>{timeAgo(e.time)}</time>
          </li>
        ))}
      </ul>
      {!all && events.length > 12 && <button className="text-btn more" onClick={() => setAll(true)}>Show more</button>}
    </>
  )
}
