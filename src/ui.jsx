import { useEffect } from 'react'

export const EVENT_TEXT = {
  item_added: (d) => `Stocked ${d.item}`,
  restocked: (d) => `Restocked ${d.item}`,
  running_low: (d) => `${d.item} is running low`,
  ran_out: (d) => `Ran out of ${d.item}`,
  item_removed: (d) => `Took ${d.item} off the list`,
  gear_added: (d) => `Added ${d.gear} to the gear`,
  gear_removed: (d) => `Put away ${d.gear}`,
  cooked: (d) => `Cooked ${d.recipe}${d.leftovers ? ` (+${d.leftovers} leftover)` : ''}${d.feel === 'loved' ? ', loved it' : d.feel === 'not-again' ? ', not again' : ''}`,
  ate_out: () => 'Ate out',
  ate_leftovers: (d) => `Ate leftover ${d.recipe}`,
  tossed_leftovers: (d) => `Tossed leftover ${d.recipe}`,
  recipe_saved: (d) => `Saved ${d.recipe} to your recipes`,
  recipe_edited: (d) => `Edited ${d.recipe}`,
  goals_set: (d) => (d.goals?.length ? 'Updated your goals' : 'Cleared your goals'),
}

export function timeAgo(t) {
  const s = Math.round((Date.now() - t) / 1000)
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} hr ago`
  const d = Math.round(h / 24)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

export function Sheet({ title, onClose, children, tall = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])
  return (
    <div className="scrim" onClick={onClose}>
      <div className={`sheet ${tall ? 'tall' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="close" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

export function LevelPicker({ value, onChange, label }) {
  return (
    <div className="levels" role="radiogroup" aria-label={label}>
      {[['plenty', 'Plenty'], ['low', 'Low'], ['out', 'Out']].map(([id, text]) => (
        <button key={id} role="radio" aria-checked={value === id} className={`lvl ${id} ${value === id ? 'on' : ''}`} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  )
}
