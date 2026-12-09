import { useMemo, useState } from 'react'
import { checkRecipe, gearOk, goalFit, scoreRecipe, GOALS } from '../recipes.js'
import { metaLine } from './RecipeSheet.jsx'
import Leftovers from './Leftovers.jsx'

const DAY = 864e5
const FILTERS = [
  ['all', 'Best matches'],
  ['ready', 'Ready now'],
  ['quick', 'Under 30 min'],
  ['mains', 'Mains only'],
]
const FIT_LABEL = { protein: 'Protein', veg: 'Veg', lighter: 'Lighter' }

export function weekSummary(events) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const days = []
  for (let n = 6; n >= 0; n--) {
    const d = new Date(start.getTime() - n * DAY)
    days.push({ date: d, home: 0, out: 0 })
  }
  const from = days[0].date.getTime()
  let p = 0, v = 0, heavy = 0
  for (const e of events) {
    if (e.time < from) break
    if (e.type !== 'cooked' && e.type !== 'ate_out' && e.type !== 'ate_leftovers') continue
    const day = days[Math.floor((new Date(e.time).setHours(0, 0, 0, 0) - from) / DAY)]
    if (!day) continue
    if (e.type === 'ate_out') day.out++
    else {
      day.home++
      if (e.details?.shape?.p) p++
      if (e.details?.shape?.v) v++
      if (e.details?.heavy) heavy++
    }
  }
  const home = days.reduce((s, d) => s + d.home, 0)
  const out = days.reduce((s, d) => s + d.out, 0)
  return { days, home, out, p, v, heavy }
}

function nudge(week, goals) {
  if (!goals.length) return 'Pick a goal on the You tab and suggestions will lean toward it.'
  if (week.home === 0 && week.out === 0) return 'Nothing logged this week yet. Cook one thing and it starts filling in.'
  if (goals.includes('home') && week.out > week.home) return 'More meals out than in this week. Something below is ready right now.'
  if (goals.includes('veg') && week.v < Math.ceil(week.home / 2)) return 'Veg has been light this week. The ones tagged Veg are a good bet tonight.'
  if (goals.includes('protein') && week.p < Math.ceil(week.home / 2)) return 'Protein’s been thin this week. Look for the Protein tag.'
  if (goals.includes('lighter') && week.heavy >= 2) return 'A couple of rich meals this week. Something lighter tonight?'
  return 'This week is on track. Keep it going.'
}

export function feelingsFrom(events) {
  const out = {}
  for (const e of events) {
    if (e.type === 'cooked' && e.details?.recipeId && e.details.feel && !(e.details.recipeId in out)) out[e.details.recipeId] = e.details.feel
  }
  return out
}

export default function Cook({ recipes, items, gear, goals, events, leftovers, dispatch, onOpen, onGoTo }) {
  const [filter, setFilter] = useState('all')
  const week = useMemo(() => weekSummary(events), [events])
  const feelings = useMemo(() => feelingsFrom(events), [events])
  const ateOutToday = week.days[6].out > 0

  const usable = recipes.filter((r) => gearOk(r, gear))
  const hiddenForGear = recipes.length - usable.length
  const ranked = usable
    .map((r) => ({ r, check: checkRecipe(r, items) }))
    .filter(({ r, check }) => {
      if (filter === 'ready') return check.ready
      if (filter === 'quick') return r.minutes && r.minutes <= 30
      if (filter === 'mains') return !r.side
      return true
    })
    .map((x) => ({ ...x, score: scoreRecipe(x.r, x.check, goals, feelings) }))
    .sort((a, b) => b.score - a.score)

  const goalNames = GOALS.filter((g) => goals.includes(g.id)).map((g) => g.label)

  return (
    <div className="cook">
      <Leftovers leftovers={leftovers} dispatch={dispatch} compact />
      <section className="week" aria-label="This week">
        <div className="week-head">
          <h2>This week</h2>
          <button className="text-btn" onClick={() => onGoTo('you')}>{goalNames.length ? 'Edit goals' : 'Set a goal'}</button>
        </div>
        {goalNames.length > 0 && <p className="week-goals">Going for: {goalNames.join(', ').toLowerCase()}</p>}
        <ol className="days">
          {week.days.map((d, n) => (
            <li key={n} className={d.home ? 'home' : d.out ? 'out' : ''}>
              <span className="plate" aria-hidden="true" />
              <span className="day-letter">{n === 6 ? 'Today' : d.date.toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
              <span className="sr-only">{d.home ? `cooked ${d.home}` : d.out ? 'ate out' : 'nothing logged'}</span>
            </li>
          ))}
        </ol>
        <p className="week-line">
          {week.home} home {week.home === 1 ? "meal" : "meals"}, {week.out} out. {nudge(week, goals)}
        </p>
        <div className="legend" aria-hidden="true">
          <span><i className="plate home" /> Cooked</span>
          <span><i className="plate out" /> Ate out</span>
          {!ateOutToday && <button className="text-btn" onClick={() => dispatch({ type: 'ateOut' })}>Ate out today</button>}
        </div>
      </section>

      <div className="places filters" role="tablist" aria-label="Filter recipes">
        {FILTERS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={filter === id} className={filter === id ? 'on' : ''} onClick={() => setFilter(id)}>{label}</button>
        ))}
      </div>

      {items.length === 0 && <p className="empty">Your kitchen is empty, so nothing matches yet. Stock a few things on the Kitchen tab and these sort themselves.</p>}

      {ranked.length === 0 ? (
        <p className="empty">Nothing fits that filter right now.</p>
      ) : (
        <ul className="recipe-list">
          {ranked.map(({ r, check }) => {
            const fits = goalFit(r, goals)
            return (
              <li key={r.id}>
                <button className="recipe-card" onClick={() => onOpen(r)}>
                  <span className="rc-title">{r.title}</span>
                  <span className="rc-meta">{metaLine(r)}</span>
                  {check.ready
                    ? <span className="rc-status ready">Ready to cook</span>
                    : <span className="rc-status">Need {check.missing.slice(0, 3).map((m) => m.name.toLowerCase()).join(', ')}{check.missing.length > 3 ? ` +${check.missing.length - 3}` : ''}</span>}
                  {(fits.length > 0 || feelings[r.id] === 'loved' || r.side) && (
                    <span className="rc-tags">
                      {fits.map((f) => <span key={f} className="tag">{FIT_LABEL[f]}</span>)}
                      {feelings[r.id] === 'loved' && <span className="tag">You loved this</span>}
                      {r.side && <span className="tag quiet">Side</span>}
                    </span>
                  )}
                  <span className="have-bar" aria-hidden="true"><span style={{ width: `${Math.round(check.ratio * 100)}%` }} /></span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {hiddenForGear > 0 && (
        <p className="foot-note">{hiddenForGear} {hiddenForGear === 1 ? 'recipe is' : 'recipes are'} hidden because they need gear you haven’t switched on.</p>
      )}
    </div>
  )
}
