import { useState } from 'react'
import { Sheet } from '../ui.jsx'
import { fromMealDb, inferShape, inferHeavy, GEAR_LABEL } from '../recipes.js'
import { metaLine } from './RecipeSheet.jsx'

const SOURCE_LABEL = { starter: 'Starter', mine: 'Yours', found: 'Saved' }
const SEARCH_IDEAS = ['Chicken', 'Salmon', 'Beef', 'Pasta', 'Rice', 'Potato', 'Sweet potato', 'Broccoli', 'Egg', 'Shrimp']

export default function Recipes({ recipes, gear, dispatch, onOpen, onPreview }) {
  const [mode, setMode] = useState('book')
  const [writing, setWriting] = useState(false)
  return (
    <div className="recipes">
      <div className="seg" role="tablist" aria-label="Recipes">
        <button role="tab" aria-selected={mode === 'book'} className={mode === 'book' ? 'on' : ''} onClick={() => setMode('book')}>My recipes</button>
        <button role="tab" aria-selected={mode === 'find'} className={mode === 'find' ? 'on' : ''} onClick={() => setMode('find')}>Find new</button>
      </div>
      {mode === 'book' ? <Book recipes={recipes} onOpen={onOpen} onWrite={() => setWriting(true)} /> : <Find onPreview={onPreview} />}
      {writing && <RecipeForm gear={gear} dispatch={dispatch} onClose={() => setWriting(false)} />}
    </div>
  )
}

function Book({ recipes, onOpen, onWrite }) {
  const [q, setQ] = useState('')
  const term = q.trim().toLowerCase()
  const list = recipes
    .filter((r) => !term || r.title.toLowerCase().includes(term) || r.ingredients.some((g) => g.name.toLowerCase().includes(term)))
    .sort((a, b) => (a.source === 'starter') - (b.source === 'starter') || a.title.localeCompare(b.title))
  return (
    <>
      <div className="add">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your recipes" aria-label="Search your recipes" />
        <button type="button" onClick={onWrite}>Write one</button>
      </div>
      <ul className="book">
        {list.map((r) => (
          <li key={r.id}>
            <button onClick={() => onOpen(r)}>
              <span className="rc-title">{r.title}</span>
              <span className="rc-meta">{SOURCE_LABEL[r.source] || ''}{metaLine(r) ? ` · ${metaLine(r)}` : ''}</span>
            </button>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="empty">No recipes match “{q}”.</p>}
    </>
  )
}

function Find({ onPreview }) {
  const [q, setQ] = useState('')
  const [state, setState] = useState({ status: 'idle', meals: [], term: '' })
  const [opening, setOpening] = useState(null)

  async function search(term) {
    term = term.trim()
    if (!term) return
    setQ(term)
    setState({ status: 'loading', meals: [], term })
    try {
      const r = await fetch(`/api/recipes?q=${encodeURIComponent(term)}`)
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Search failed.')
      setState({ status: 'done', meals: data.meals || [], term })
    } catch (err) {
      setState({ status: 'error', meals: [], term, message: err.message.includes('JSON') ? 'Recipe search only works on the live site.' : err.message })
    }
  }

  async function open(meal) {
    setOpening(meal.id)
    try {
      const r = await fetch(`/api/recipes?id=${encodeURIComponent(meal.id)}`)
      const data = await r.json()
      if (data.meal) onPreview(fromMealDb(data.meal))
    } finally {
      setOpening(null)
    }
  }

  return (
    <div className="find">
      <form className="add" onSubmit={(e) => { e.preventDefault(); search(q) }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by ingredient or dish" aria-label="Search recipes" enterKeyHint="search" />
        <button type="submit" disabled={!q.trim()}>Search</button>
      </form>
      <div className="chips">
        {SEARCH_IDEAS.map((s) => <button key={s} className="chip" onClick={() => search(s)}>{s}</button>)}
      </div>
      {state.status === 'loading' && <p className="lead">Looking up {state.term.toLowerCase()} recipes…</p>}
      {state.status === 'error' && <p className="sync-error">{state.message}</p>}
      {state.status === 'done' && state.meals.length === 0 && <p className="empty">No recipes found for “{state.term}”. Try a single ingredient, like chicken or rice.</p>}
      {state.meals.length > 0 && (
        <ul className="finds">
          {state.meals.map((m) => (
            <li key={m.id}>
              <button onClick={() => open(m)} disabled={opening === m.id}>
                <img src={m.thumb + '/small'} alt="" loading="lazy" />
                <span>{opening === m.id ? 'Opening…' : m.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="foot-note">Recipes come from TheMealDB, a free public recipe database. Save the ones you like and they show up in Cook.</p>
    </div>
  )
}

function lines(text) {
  return text.split('\n').map((s) => s.trim()).filter(Boolean)
}

function RecipeForm({ gear, dispatch, onClose }) {
  const [title, setTitle] = useState('')
  const [minutes, setMinutes] = useState('')
  const [serves, setServes] = useState('2')
  const [ingText, setIngText] = useState('')
  const [stepText, setStepText] = useState('')
  const [picked, setPicked] = useState([])
  const names = lines(ingText)
  const shape = inferShape(names)
  const owned = Object.values(gear).filter((g) => g.owned)

  function save() {
    const heavy = inferHeavy(names)
    dispatch({
      type: 'saveRecipe',
      recipe: {
        source: 'mine',
        title: title.trim(),
        minutes: Number(minutes) || null,
        servings: Number(serves) || 2,
        gear: picked,
        dishes: Math.max(1, picked.length),
        shape,
        heavy,
        light: !heavy,
        ingredients: names.map((n) => ({ name: n, qty: '', optional: false, basic: false })),
        steps: lines(stepText),
      },
    })
    onClose()
  }

  return (
    <Sheet title="Write a recipe" onClose={onClose} tall>
      <label className="field"><span>Name</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Mom’s smothered chicken" /></label>
      <div className="field-row">
        <label className="field"><span>Minutes</span><input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ''))} placeholder="30" /></label>
        <label className="field"><span>Serves</span><input inputMode="numeric" value={serves} onChange={(e) => setServes(e.target.value.replace(/\D/g, ''))} placeholder="2" /></label>
      </div>
      <label className="field"><span>Ingredients, one per line</span><textarea rows={6} value={ingText} onChange={(e) => setIngText(e.target.value)} placeholder={'Chicken thighs\nRice\nOnions'} /></label>
      <label className="field"><span>Steps, one per line</span><textarea rows={6} value={stepText} onChange={(e) => setStepText(e.target.value)} /></label>
      <fieldset className="field">
        <legend>Gear it uses</legend>
        <div className="chips">
          {owned.map((g) => {
            const on = picked.includes(g.id)
            return (
              <button type="button" key={g.id} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setPicked(on ? picked.filter((x) => x !== g.id) : [...picked, g.id])}>
                {GEAR_LABEL[g.id] || g.name}
              </button>
            )
          })}
        </div>
      </fieldset>
      {names.length > 0 && (
        <p className="lead">Reads as: {[shape.p && 'protein', shape.v && 'veg', shape.c && 'filling'].filter(Boolean).join(', ') || 'no main food group yet'}.</p>
      )}
      <div className="sheet-actions sticky">
        <button className="primary wide" disabled={!title.trim() || names.length === 0} onClick={save}>Save recipe</button>
      </div>
    </Sheet>
  )
}
