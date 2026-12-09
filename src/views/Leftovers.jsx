// Leftovers in the fridge: portions left, an eat-by date, and one-tap "ate one" / "toss".
const DAY = 864e5
const KEEP_DAYS = 4 // cooked leftovers keep about 3 to 4 days in the fridge

function ageText(t) {
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / DAY)
  if (days <= 0) return 'cooked today'
  if (days === 1) return 'cooked yesterday'
  return `cooked ${days} days ago`
}

function eatBy(t) {
  const end = new Date(new Date(t).setHours(0, 0, 0, 0) + KEEP_DAYS * DAY)
  const left = Math.round((end - new Date().setHours(0, 0, 0, 0)) / DAY)
  if (left < 0) return { text: 'Past 4 days. Safer to toss it.', late: true }
  if (left === 0) return { text: 'Eat today', soon: true }
  if (left === 1) return { text: 'Eat by tomorrow', soon: true }
  return { text: `Eat by ${end.toLocaleDateString(undefined, { weekday: 'long' })}` }
}

export function liveLeftovers(state) {
  return Object.values(state.leftovers || {})
    .filter((l) => !l.deleted && l.portions > 0)
    .sort((a, b) => a.cookedAt - b.cookedAt)
}

export default function Leftovers({ leftovers, dispatch, compact = false }) {
  if (!leftovers.length) {
    return compact ? null : (
      <p className="empty">No leftovers right now. When you cook, set leftover portions and they show up here.</p>
    )
  }
  return (
    <section className="leftovers" aria-label="Leftovers">
      {compact && <h2>In the fridge</h2>}
      <ul>
        {leftovers.map((l) => {
          const by = eatBy(l.cookedAt)
          return (
            <li key={l.id} className={by.late ? 'late' : by.soon ? 'soon' : ''}>
              <div className="lo-text">
                <span className="lo-title">{l.title}</span>
                <span className="lo-meta">
                  {l.portions} {l.portions === 1 ? 'portion' : 'portions'} · {ageText(l.cookedAt)}
                </span>
                <span className="lo-by">{by.text}</span>
              </div>
              <div className="lo-actions">
                {!by.late && <button className="primary small" onClick={() => dispatch({ type: 'eatLeftover', id: l.id })}>Ate one</button>}
                <button className="ghost small" onClick={() => dispatch({ type: 'tossLeftover', id: l.id })}>Toss</button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
