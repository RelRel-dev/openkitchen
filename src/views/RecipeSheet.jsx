import { useState } from 'react'
import { Sheet, LevelPicker } from '../ui.jsx'
import { checkRecipe, missingGear, isBasic, GEAR_LABEL, scaleQty, servingsOf } from '../recipes.js'

export function shapeTags(recipe) {
  const t = []
  if (recipe.shape?.p) t.push('Protein')
  if (recipe.shape?.v) t.push('Veg')
  if (recipe.shape?.c) t.push('Filling')
  return t
}

export function metaLine(recipe) {
  const parts = []
  if (recipe.minutes) parts.push(`${recipe.minutes} min`)
  parts.push(`serves ${servingsOf(recipe)}`)
  if (recipe.dishes) parts.push(recipe.dishes === 1 ? '1 pan to wash' : `${recipe.dishes} pans to wash`)
  const g = recipe.gear.map((id) => GEAR_LABEL[id] || id)
  if (g.length) parts.push(g.join(', '))
  return parts.join(' · ')
}

// mode: 'book' (in your recipes) or 'preview' (found online, not saved yet)
export default function RecipeSheet({ recipe, items, gear, settings, dispatch, onClose, mode = 'book', onSaved }) {
  const [cooking, setCooking] = useState(false)
  const [eaters, setEaters] = useState(settings?.household || 2)
  const [extra, setExtra] = useState(recipe.side ? 0 : settings?.leftovers ?? 2)
  const base = servingsOf(recipe)
  const total = eaters + extra
  const factor = total / base
  const check = checkRecipe(recipe, items)
  const needGear = missingGear(recipe, gear)
  const haveNames = new Set(check.have.map((g) => g.name))

  if (cooking) {
    return <CookedSheet recipe={recipe} used={check.used} eaters={eaters} extra={extra} dispatch={dispatch} onClose={onClose} />
  }

  return (
    <Sheet title={recipe.title} onClose={onClose} tall>
      {recipe.image && <img className="recipe-photo" src={recipe.image + '/medium'} alt="" loading="lazy" />}
      <p className="recipe-meta">{metaLine(recipe) || 'Time not listed'}</p>
      <div className="tags">
        {shapeTags(recipe).map((t) => <span key={t} className="tag">{t}</span>)}
        {recipe.light && <span className="tag">Lighter</span>}
        {recipe.heavy && <span className="tag quiet">Rich</span>}
      </div>

      {needGear.length > 0 && <p className="note">Needs gear you haven’t switched on: {needGear.join(', ')}.</p>}
      {check.ready
        ? <p className="ready-line">You have everything for this.</p>
        : <p className="need-line">Still need: {check.missing.map((m) => m.name).join(', ')}</p>}

      <section className="portions" aria-label="Portions">
        <Stepper label="Eating now" value={eaters} min={1} max={8} onChange={setEaters} />
        <Stepper label="Leftover portions" value={extra} min={0} max={10} onChange={setExtra} />
        <p className="portions-line">
          Makes {total} {total === 1 ? 'portion' : 'portions'}
          {factor !== 1 ? `, amounts ${factor > 1 ? 'scaled up' : 'scaled down'} from the recipe’s ${base}` : ', same as the recipe'}.
          {factor > 2 && ' Use your biggest pan or cook in two batches.'}
        </p>
      </section>

      <h3>Ingredients</h3>
      <ul className="ingredients">
        {recipe.ingredients.map((g, n) => {
          const basic = isBasic(g)
          const have = haveNames.has(g.name)
          return (
            <li key={n} className={basic ? 'basic' : have ? 'have' : g.optional ? 'opt' : 'miss'}>
              <span className="mark" aria-hidden="true">{basic ? '·' : have ? '✓' : g.optional ? '○' : '+'}</span>
              <span className="ing-name">{g.name}{g.optional ? ' (optional)' : ''}</span>
              {g.qty && <span className="qty">{scaleQty(g.qty, factor)}</span>}
            </li>
          )
        })}
      </ul>

      <h3>Steps</h3>
      <ol className="steps">
        {recipe.steps.map((s, n) => <li key={n}>{s}</li>)}
      </ol>
      {recipe.link && <p className="source-link"><a href={recipe.link} target="_blank" rel="noreferrer">Original recipe</a></p>}

      <div className="sheet-actions sticky">
        {mode === 'preview' ? (
          <button className="primary wide" onClick={() => { dispatch({ type: 'saveRecipe', recipe }); onSaved?.(); onClose() }}>
            Save to my recipes
          </button>
        ) : (
          <>
            {recipe.source !== 'starter' && (
              <button className="ghost danger" onClick={() => { dispatch({ type: 'deleteRecipe', id: recipe.id }); onClose() }}>Remove</button>
            )}
            <button className="primary wide" onClick={() => setCooking(true)}>I cooked this</button>
          </>
        )}
      </div>
    </Sheet>
  )
}

const FEELS = [
  ['loved', 'Loved it'],
  ['fine', 'It was fine'],
  ['not-again', 'Not again'],
]

function Stepper({ label, value, min, max, onChange }) {
  return (
    <div className="stepper">
      <span className="stepper-label">{label}</span>
      <div className="stepper-ctl">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Fewer: ${label}`}>−</button>
        <output aria-live="polite">{value}</output>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`More: ${label}`}>+</button>
      </div>
    </div>
  )
}

function CookedSheet({ recipe, used, eaters, extra: plannedExtra, dispatch, onClose }) {
  const [extra, setExtra] = useState(plannedExtra)
  const [levels, setLevels] = useState(() => Object.fromEntries(used.map((i) => [i.id, i.level])))
  const [feel, setFeel] = useState(null)
  return (
    <Sheet title="Nice. What’s left?" onClose={onClose}>
      <p className="sheet-copy">Mark anything you used up so the kitchen stays right.</p>
      {used.length > 0 ? (
        <ul className="items compact">
          {used.map((item) => (
            <li key={item.id} className={`item lvl-${levels[item.id]}`}>
              <span className="item-name static">{item.name}</span>
              <LevelPicker value={levels[item.id]} label={`How much ${item.name} is left`} onChange={(l) => setLevels({ ...levels, [item.id]: l })} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">None of this recipe’s ingredients are in your kitchen list, so there’s nothing to update.</p>
      )}
      <h3>Leftovers</h3>
      <Stepper label="Portions going in the fridge" value={extra} min={0} max={10} onChange={setExtra} />
      <h3>How was it?</h3>
      <div className="chips">
        {FEELS.map(([id, label]) => (
          <button key={id} className={`chip ${feel === id ? 'on' : ''}`} aria-pressed={feel === id} onClick={() => setFeel(feel === id ? null : id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="sheet-actions">
        <button className="primary wide" onClick={() => { dispatch({ type: 'cooked', recipe, levels, feel, eaters, leftovers: extra }); onClose() }}>Done</button>
      </div>
    </Sheet>
  )
}
