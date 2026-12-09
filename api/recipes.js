// Vercel function: looks up recipes on TheMealDB (free public recipe database).
// GET /api/recipes?q=chicken  -> list of { id, name, thumb }
// GET /api/recipes?id=52772   -> one full meal object
const BASE = 'https://www.themealdb.com/api/json/v1/1'

async function getJson(url) {
  const r = await fetch(url, { headers: { accept: 'application/json' } })
  if (!r.ok) throw new Error('Recipe site returned ' + r.status)
  return r.json()
}

export default async function handler(req, res) {
  const { q, id } = req.query || {}
  try {
    if (id) {
      const data = await getJson(`${BASE}/lookup.php?i=${encodeURIComponent(id)}`)
      res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800')
      return res.status(200).json({ meal: data.meals?.[0] || null })
    }
    const term = String(q || '').trim().slice(0, 60)
    if (!term) return res.status(400).json({ error: 'Type something to search for.' })

    // Search by main ingredient and by name, then combine.
    const [byIngredient, byName] = await Promise.all([
      getJson(`${BASE}/filter.php?i=${encodeURIComponent(term.toLowerCase().replace(/\s+/g, '_'))}`).catch(() => ({})),
      getJson(`${BASE}/search.php?s=${encodeURIComponent(term)}`).catch(() => ({})),
    ])
    const seen = new Set()
    const meals = [...(byName.meals || []), ...(byIngredient.meals || [])]
      .filter((m) => (seen.has(m.idMeal) ? false : seen.add(m.idMeal)))
      .slice(0, 40)
      .map((m) => ({ id: m.idMeal, name: m.strMeal, thumb: m.strMealThumb }))
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')
    return res.status(200).json({ meals })
  } catch (err) {
    return res.status(502).json({ error: 'Couldn’t reach the recipe database. Try again in a minute.' })
  }
}
