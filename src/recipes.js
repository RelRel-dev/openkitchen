// Recipes: the starter book, matching against the kitchen, and ranking for "Cook now".

// ---------- helpers for writing recipes compactly ----------
// Ingredient strings: "Name" or "Name | amount". A leading "~" marks optional, "!" marks a basic (salt etc).
function ing(list) {
  return list.map((s) => {
    let optional = false
    let basic = false
    if (s.startsWith('~')) { optional = true; s = s.slice(1) }
    if (s.startsWith('!')) { basic = true; s = s.slice(1) }
    const [name, qty = ''] = s.split('|').map((x) => x.trim())
    return { name, qty, optional, basic }
  })
}

// How many portions each starter recipe makes as written.
const SERVINGS = {"chicken-rice-broccoli": 4, "rice-cooker-chicken": 4, "spaghetti-tomato": 3, "spaghetti-meat-sauce": 4, "creamy-chicken-penne": 4, "creamy-tomato-penne": 3, "cajun-chicken-pasta": 3, "salmon-rice-veg": 2, "honey-garlic-salmon": 2, "butter-steak": 2, "steak-potatoes": 2, "roast-sweet-potatoes": 3, "garlic-mash": 4, "dutch-oven-chicken-potatoes": 4, "chicken-sweet-potato-bowl": 2, "garlic-butter-veg": 3, "sheet-pan-salmon": 2, "egg-fried-rice": 2, "steak-bites-rice": 3}

const R = (id, title, minutes, gear, dishes, shape, ingredients, steps, extra = {}) => ({
  id: 'starter-' + id,
  source: 'starter',
  title,
  minutes,
  gear,
  dishes,
  shape,
  ingredients: ing(ingredients),
  steps,
  servings: SERVINGS[id] || 2,
  ...extra,
})

// shape: p = protein, v = veg, c = filling carb. light = lighter meal, heavy = rich/creamy.
export const STARTER_RECIPES = [
  R('chicken-rice-broccoli', 'Crispy chicken thighs, rice and broccoli', 45, ['skillet', 'oven', 'rice-cooker'], 3, { p: 1, v: 1, c: 1 },
    ['Chicken thighs | 4', 'Rice | 1.5 cups', 'Broccoli | 1 head', 'Olive oil | 2 tbsp', 'Garlic powder | 1 tsp', 'Paprika | 1 tsp', '!Salt', '!Black pepper'],
    ['Start the rice in the rice cooker.', 'Heat the oven to 425°F. Pat the chicken dry and season with garlic powder, paprika, salt and pepper.', 'Sear the chicken skin-side down in an oven-safe skillet with oil, about 6 minutes, until golden.', 'Flip, add the broccoli around the chicken, and move the skillet to the oven for 18 to 20 minutes.', 'Serve the chicken and broccoli over rice with the pan juices spooned on top.']),

  R('rice-cooker-chicken', 'One-pot rice cooker chicken and broccoli', 40, ['rice-cooker'], 1, { p: 1, v: 1, c: 1 },
    ['Chicken thighs | 3, cut in chunks', 'Rice | 1.5 cups', 'Chicken stock | to the rice line', 'Broccoli | 2 cups', 'Garlic | 3 cloves', 'Soy sauce | 2 tbsp', '~Butter | 1 tbsp', '!Salt', '!Black pepper'],
    ['Rinse the rice and add it to the rice cooker with stock up to the normal water line.', 'Toss the chicken with soy sauce, minced garlic, salt and pepper and lay it on the rice.', 'Start the cooker. With about 10 minutes left, drop the broccoli on top and close the lid.', 'Stir in the butter and serve straight from the pot.'], { light: true }),

  R('spaghetti-tomato', 'Spaghetti with garlic tomato sauce', 25, ['saucepan', 'skillet'], 2, { c: 1, v: 1 },
    ['Spaghetti | 8 oz', 'Crushed tomatoes | 1 can', 'Garlic | 4 cloves', 'Onions | 1 small', 'Olive oil | 3 tbsp', 'Italian seasoning | 1 tsp', '~Red pepper flakes | pinch', '~Parmesan', '!Salt'],
    ['Boil the spaghetti in well-salted water.', 'Meanwhile, soften the chopped onion and sliced garlic in olive oil in a skillet.', 'Add the tomatoes, Italian seasoning and pepper flakes, and simmer 10 minutes.', 'Toss the drained pasta in the sauce with a splash of pasta water. Top with parmesan.'], { light: true }),

  R('spaghetti-meat-sauce', 'Spaghetti with meat sauce', 35, ['saucepan', 'skillet'], 2, { p: 1, c: 1, v: 1 },
    ['Spaghetti | 8 oz', 'Ground beef | 1 lb', 'Crushed tomatoes | 1 can', 'Onions | 1', 'Garlic | 3 cloves', 'Italian seasoning | 2 tsp', '~Parmesan', '!Salt', '!Black pepper'],
    ['Brown the beef in a skillet, breaking it up. Season with salt and pepper.', 'Add the chopped onion and garlic and cook until soft.', 'Stir in the tomatoes and Italian seasoning and simmer 15 minutes.', 'Boil the spaghetti, drain, and toss with the sauce.']),

  R('creamy-chicken-penne', 'One-pot creamy garlic chicken penne', 30, ['dutch-oven'], 1, { p: 1, c: 1 },
    ['Chicken thighs | 3, cut in chunks', 'Penne | 8 oz', 'Chicken stock | 2.5 cups', 'Heavy cream | 3/4 cup', 'Garlic | 4 cloves', 'Parmesan | 1/2 cup', '~Broccoli | 1 cup', 'Butter | 1 tbsp', '!Salt', '!Black pepper'],
    ['Brown the seasoned chicken in butter in the Dutch oven. Add the garlic for the last minute.', 'Pour in the stock and penne, bring to a boil, then simmer covered about 12 minutes, stirring now and then.', 'Add the broccoli for the last 4 minutes if using.', 'Stir in the cream and parmesan off the heat until glossy.'], { heavy: true }),

  R('creamy-tomato-penne', 'Creamy tomato penne', 25, ['saucepan', 'skillet'], 2, { c: 1, v: 1 },
    ['Penne | 8 oz', 'Crushed tomatoes | 1 can', 'Heavy cream | 1/2 cup', 'Butter | 2 tbsp', 'Garlic | 3 cloves', 'Onions | 1 small', 'Parmesan | 1/3 cup', '~Red pepper flakes', '!Salt'],
    ['Boil the penne.', 'Melt the butter in a skillet and soften the onion and garlic.', 'Add the tomatoes and simmer 8 minutes, then stir in the cream.', 'Toss with the pasta and parmesan.'], { heavy: true }),

  R('cajun-chicken-pasta', 'Cajun chicken cream pasta', 30, ['saucepan', 'skillet'], 2, { p: 1, c: 1 },
    ['Penne | 8 oz', 'Chicken thighs | 2, sliced', 'Cajun seasoning | 1 tbsp', 'Heavy cream | 3/4 cup', 'Garlic | 2 cloves', 'Parmesan | 1/3 cup', 'Butter | 1 tbsp'],
    ['Boil the penne.', 'Toss the chicken in Cajun seasoning and sear in butter until cooked through.', 'Add the garlic, then the cream, and simmer 3 minutes until it thickens.', 'Stir in the pasta and parmesan.'], { heavy: true }),

  R('salmon-rice-veg', 'Pan-seared salmon, rice and steamed veg', 25, ['skillet', 'rice-cooker', 'saucepan'], 3, { p: 1, v: 1, c: 1 },
    ['Salmon | 2 fillets', 'Rice | 1 cup', 'Mixed vegetables | 2 cups', 'Butter | 2 tbsp', 'Garlic | 2 cloves', '~Lemon', '!Salt', '!Black pepper'],
    ['Start the rice.', 'Pat the salmon dry and season. Sear skin-side down in a hot skillet 4 minutes, flip, and cook 2 to 3 more.', 'Steam the vegetables in a covered saucepan with a little water, about 5 minutes.', 'Melt butter with garlic in the salmon pan and spoon over everything. Squeeze lemon on top.'], { light: true }),

  R('honey-garlic-salmon', 'Honey garlic salmon', 20, ['skillet'], 1, { p: 1 },
    ['Salmon | 2 fillets', 'Honey | 2 tbsp', 'Soy sauce | 2 tbsp', 'Garlic | 3 cloves', 'Butter | 1 tbsp', '~Rice', '!Black pepper'],
    ['Mix the honey, soy sauce and minced garlic.', 'Sear the salmon in butter 4 minutes per side.', 'Pour in the sauce and let it bubble and thicken, spooning it over the fish.', 'Serve over rice if you have it.'], { light: true }),

  R('butter-steak', 'Butter-basted steak with garlic and thyme', 20, ['skillet'], 1, { p: 1 },
    ['Steak | 1 thick-cut', 'Butter | 3 tbsp', 'Garlic | 4 cloves, smashed', 'Fresh thyme | a few sprigs', 'Olive oil | 1 tbsp', '!Salt', '!Black pepper'],
    ['Season the steak generously and let it sit out 20 minutes if you can.', 'Sear in a very hot skillet with oil, 3 minutes per side.', 'Lower the heat, add butter, garlic and thyme, tilt the pan and baste for 1 to 2 minutes.', 'Rest 5 minutes before slicing.'], { heavy: true }),

  R('steak-potatoes', 'Steak with crispy roast potatoes', 50, ['skillet', 'oven'], 2, { p: 1, c: 1 },
    ['Steak | 1', 'Potatoes | 1.5 lb', 'Olive oil | 3 tbsp', 'Smoked paprika | 1 tsp', 'Butter | 2 tbsp', 'Garlic | 3 cloves', '~Fresh thyme', '!Salt', '!Black pepper'],
    ['Heat the oven to 425°F. Cut the potatoes in chunks and toss with oil, paprika and salt.', 'Roast in an oven-safe skillet or dish about 35 minutes, flipping once.', 'Sear the steak and baste with butter, garlic and thyme.', 'Rest the steak, slice, and serve with the potatoes.'], { heavy: true }),

  R('roast-sweet-potatoes', 'Smoky roasted sweet potatoes', 35, ['oven', 'skillet'], 1, { c: 1, v: 1 },
    ['Sweet potatoes | 2', 'Olive oil | 2 tbsp', 'Smoked paprika | 1 tsp', 'Garlic powder | 1/2 tsp', '!Salt'],
    ['Heat the oven to 425°F.', 'Cut the sweet potatoes into wedges and toss with oil and seasonings.', 'Roast in an oven-safe skillet 25 to 30 minutes, flipping halfway.'], { side: true, light: true }),

  R('garlic-mash', 'Garlic mashed potatoes', 30, ['saucepan'], 1, { c: 1 },
    ['Potatoes | 2 lb', 'Butter | 3 tbsp', 'Heavy cream | 1/3 cup', 'Garlic | 3 cloves', '!Salt'],
    ['Boil peeled potato chunks and garlic in salted water until very tender, about 15 minutes.', 'Drain and mash with butter and warm cream.', 'Season with salt.'], { side: true, heavy: true }),

  R('dutch-oven-chicken-potatoes', 'Dutch oven chicken and potatoes', 55, ['dutch-oven', 'oven'], 1, { p: 1, c: 1, v: 1 },
    ['Chicken thighs | 4', 'Potatoes | 1 lb', 'Onions | 1', 'Garlic | 5 cloves', 'Dried thyme | 1 tsp', 'Chicken stock | 1/2 cup', 'Olive oil | 1 tbsp', '!Salt', '!Black pepper'],
    ['Heat the oven to 400°F. Brown the seasoned chicken skin-side down in the Dutch oven, then set it aside.', 'Add the potato chunks, onion wedges and garlic to the fat with the thyme.', 'Pour in the stock, put the chicken back on top skin-side up.', 'Roast uncovered 35 minutes until the skin is crisp and the potatoes are tender.']),

  R('chicken-sweet-potato-bowl', 'Cajun chicken and sweet potato bowl', 40, ['skillet', 'oven', 'rice-cooker'], 3, { p: 1, v: 1, c: 1 },
    ['Chicken thighs | 2', 'Sweet potatoes | 1', 'Rice | 1 cup', 'Broccoli | 1 cup', 'Cajun seasoning | 1 tbsp', 'Olive oil | 2 tbsp'],
    ['Start the rice. Heat the oven to 425°F.', 'Cube the sweet potato, toss with oil and half the Cajun seasoning, and roast 25 minutes. Add the broccoli for the last 10.', 'Season the chicken with the rest of the Cajun seasoning and sear until cooked, then slice.', 'Build bowls: rice, sweet potato, broccoli, chicken.'], { light: true }),

  R('garlic-butter-veg', 'Garlic butter steamed veg', 10, ['saucepan'], 1, { v: 1 },
    ['Mixed vegetables | 3 cups', 'Butter | 1 tbsp', 'Garlic | 1 clove', '!Salt'],
    ['Steam the vegetables in a covered saucepan with a splash of water, 5 minutes.', 'Drain, add butter and grated garlic, and toss.'], { side: true, light: true }),

  R('sheet-pan-salmon', 'Sheet-pan salmon and sweet potatoes', 35, ['oven', 'sheet-pan'], 1, { p: 1, v: 1, c: 1 },
    ['Salmon | 2 fillets', 'Sweet potatoes | 2', 'Broccoli | 2 cups', 'Olive oil | 3 tbsp', 'Smoked paprika | 1 tsp', 'Garlic powder | 1 tsp', '!Salt'],
    ['Heat the oven to 425°F. Roast cubed sweet potatoes with oil and spices for 15 minutes.', 'Push them aside, add the broccoli and the seasoned salmon.', 'Roast 12 more minutes until the salmon flakes.'], { light: true }),

  R('egg-fried-rice', 'Leftover rice egg fried rice', 15, ['skillet'], 1, { p: 1, v: 1, c: 1 },
    ['Rice | 2 cups cooked, ideally day-old', 'Eggs | 2', 'Mixed vegetables | 1 cup', 'Soy sauce | 2 tbsp', 'Garlic | 2 cloves', '~Onions', 'Olive oil | 1 tbsp'],
    ['Heat oil in a skillet until very hot. Cook the garlic, onion and vegetables 2 minutes.', 'Push to the side and scramble the eggs.', 'Add the rice, press it flat to crisp, then toss with soy sauce.'], { light: true }),

  R('steak-bites-rice', 'Garlic butter steak bites and rice', 25, ['skillet', 'rice-cooker'], 2, { p: 1, c: 1 },
    ['Steak | 1 lb, cubed', 'Rice | 1 cup', 'Butter | 2 tbsp', 'Garlic | 4 cloves', '~Fresh thyme', '~Broccoli', '!Salt', '!Black pepper'],
    ['Start the rice.', 'Sear the seasoned steak cubes in a very hot skillet in one layer, 2 minutes a side.', 'Lower the heat, add butter and garlic, and toss 1 minute.', 'Serve over rice with any pan butter poured on top.']),
]

// ---------- matching against the kitchen ----------
const BASIC_NAMES = new Set(['salt', 'pepper', 'black pepper', 'water', 'ice', 'kosher salt', 'sea salt'])
const SOFT_WORDS = new Set(['fresh', 'dried', 'large', 'small', 'medium', 'boneless', 'skinless', 'chopped', 'minced', 'sliced', 'whole', 'raw', 'cooked'])
const HARD_WORDS = new Set(['sweet', 'powder', 'flakes', 'smoked', 'ground', 'paste', 'stock', 'sauce', 'juice', 'oil', 'seasoning'])

function singular(w) {
  if (w.length > 4 && w.endsWith('oes')) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('ies')) return w.slice(0, -3) + 'y'
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}
function words(name) {
  return name.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean).map(singular).filter((w) => !SOFT_WORDS.has(w))
}

export function namesMatch(a, b) {
  const A = words(a)
  const B = words(b)
  if (!A.length || !B.length) return false
  const hardA = A.filter((w) => HARD_WORDS.has(w)).sort().join()
  const hardB = B.filter((w) => HARD_WORDS.has(w)).sort().join()
  if (hardA !== hardB) return false
  const setA = new Set(A)
  const setB = new Set(B)
  return A.every((w) => setB.has(w)) || B.every((w) => setA.has(w))
}

export function isBasic(ingredient) {
  return ingredient.basic || BASIC_NAMES.has(ingredient.name.toLowerCase().trim())
}

// For one recipe: which ingredients are in the kitchen (plenty or low), which are missing.
export function checkRecipe(recipe, items) {
  const stocked = items.filter((i) => i.level !== 'out')
  const have = []
  const missing = []
  const optionalMissing = []
  const used = [] // kitchen items this recipe would use
  for (const g of recipe.ingredients) {
    if (isBasic(g)) continue
    const match = stocked.find((i) => namesMatch(g.name, i.name))
    if (match) {
      have.push(g)
      if (!used.includes(match)) used.push(match)
    } else if (g.optional) optionalMissing.push(g)
    else missing.push(g)
  }
  const needed = have.filter((g) => !g.optional).length + missing.length
  const ratio = needed ? (needed - missing.length) / needed : 1
  return { have, missing, optionalMissing, used, ratio, ready: missing.length === 0 }
}

export function gearOk(recipe, gear) {
  return recipe.gear.every((id) => !gear[id] || gear[id].owned)
}
export function missingGear(recipe, gear) {
  return recipe.gear.filter((id) => gear[id] && !gear[id].owned).map((id) => gear[id].name)
}

// ---------- goals ----------
export const GOALS = [
  { id: 'protein', label: 'More protein', blurb: 'Leans toward meals built around chicken, fish, steak or eggs.' },
  { id: 'veg', label: 'More vegetables', blurb: 'Leans toward meals with a real serving of veg in them.' },
  { id: 'lighter', label: 'Lighter weeknights', blurb: 'Fewer cream sauces and butter-heavy meals, more balanced plates.' },
  { id: 'home', label: 'Cook at home more', blurb: 'Keeps an eye on home-cooked versus eating out.' },
  { id: 'budget', label: 'Spend less', blurb: 'Favors meals you can make right now without shopping.' },
]

export function goalFit(recipe, goals) {
  const hits = []
  if (goals.includes('protein') && recipe.shape.p) hits.push('protein')
  if (goals.includes('veg') && recipe.shape.v) hits.push('veg')
  if (goals.includes('lighter') && recipe.light) hits.push('lighter')
  return hits
}

// Higher is better. Gear-incompatible recipes are filtered out before this.
export function scoreRecipe(recipe, check, goals, feelings) {
  let s = check.ratio * 100
  s -= (recipe.dishes || 2) * 3
  s += goalFit(recipe, goals).length * 12
  if (goals.includes('lighter') && recipe.heavy) s -= 15
  if (goals.includes('budget') && check.ready) s += 15
  if (recipe.side) s -= 20
  const feel = feelings[recipe.id]
  if (feel === 'loved') s += 8
  if (feel === 'not-again') s -= 40
  return s
}

// ---------- shapes, gear and dishes inferred from free text (for found or typed recipes) ----------
const PROTEIN = ['chicken', 'beef', 'steak', 'pork', 'salmon', 'fish', 'tuna', 'shrimp', 'prawn', 'egg', 'turkey', 'lamb', 'tofu', 'bean', 'lentil', 'chickpea', 'sausage', 'bacon', 'cod', 'tilapia', 'duck', 'mince']
const VEG = ['broccoli', 'spinach', 'carrot', 'pepper', 'zucchini', 'courgette', 'kale', 'cabbage', 'pea', 'green bean', 'cauliflower', 'asparagus', 'mushroom', 'tomato', 'lettuce', 'onion', 'celery', 'vegetable', 'sweet potato', 'squash', 'eggplant', 'aubergine', 'corn']
const CARB = ['rice', 'pasta', 'spaghetti', 'penne', 'noodle', 'potato', 'bread', 'tortilla', 'couscous', 'quinoa', 'flour', 'oat', 'linguine', 'fettuccine', 'macaroni']
const HEAVY = ['heavy cream', 'double cream', 'cream cheese', 'butter', 'cheddar', 'mozzarella']

export function inferShape(names) {
  const text = names.join(' | ').toLowerCase()
  const has = (list) => list.some((w) => text.includes(w))
  const shape = {}
  if (has(PROTEIN)) shape.p = 1
  if (has(VEG.filter((v) => v !== 'onion' && v !== 'tomato')) || names.filter((n) => VEG.some((v) => n.toLowerCase().includes(v))).length >= 3) shape.v = 1
  if (has(CARB)) shape.c = 1
  return shape
}

export function inferHeavy(names) {
  const text = names.join(' | ').toLowerCase()
  return HEAVY.filter((w) => text.includes(w)).length >= 2
}

const GEAR_WORDS = [
  ['oven', ['oven', 'bake', 'roast', 'broil', 'preheat']],
  ['skillet', ['skillet', 'frying pan', 'fry ', 'sauté', 'saute', 'sear', 'pan-fry', 'wok']],
  ['saucepan', ['saucepan', 'boil', 'simmer', 'pot of', 'large pot', 'pan of water']],
  ['dutch-oven', ['dutch oven', 'casserole dish']],
  ['sheet-pan', ['baking sheet', 'baking tray', 'sheet pan', 'roasting tray']],
  ['blender', ['blend', 'blender', 'food processor']],
  ['rice-cooker', ['rice cooker']],
]
export function inferGear(text) {
  const t = text.toLowerCase()
  return GEAR_WORDS.filter(([, ws]) => ws.some((w) => t.includes(w))).map(([id]) => id)
}

// TheMealDB meal object -> our recipe shape.
export function fromMealDb(meal) {
  const ingredients = []
  for (let n = 1; n <= 20; n++) {
    const name = (meal['strIngredient' + n] || '').trim()
    if (!name) continue
    const qty = (meal['strMeasure' + n] || '').trim()
    ingredients.push({ name: name.replace(/\b\w/g, (c) => c.toUpperCase()), qty, optional: false, basic: BASIC_NAMES.has(name.toLowerCase()) })
  }
  const raw = (meal.strInstructions || '').replace(/\r/g, '')
  let steps = raw.split(/\n+/).map((s) => s.replace(/^\s*(step\s*)?\d+[.):]?\s*/i, '').trim()).filter((s) => s.length > 3)
  if (steps.length <= 1) steps = raw.split(/(?<=[.!?])\s+(?=[A-Z])/).map((s) => s.trim()).filter(Boolean)
  const names = ingredients.map((i) => i.name)
  const gear = inferGear(raw)
  return {
    id: 'mealdb-' + meal.idMeal,
    source: 'found',
    title: meal.strMeal,
    image: meal.strMealThumb || '',
    minutes: null,
    gear,
    dishes: Math.max(1, gear.length),
    shape: inferShape(names),
    heavy: inferHeavy(names),
    light: !inferHeavy(names),
    ingredients,
    steps,
    link: meal.strSource || meal.strYoutube || '',
  }
}

export const GEAR_LABEL = {
  'rice-cooker': 'Rice cooker', oven: 'Oven', 'dutch-oven': 'Dutch oven', skillet: 'Skillet', saucepan: 'Saucepan',
  'sheet-pan': 'Sheet pan', 'stock-pot': 'Stock pot', microwave: 'Microwave', 'air-fryer': 'Air fryer', blender: 'Blender',
}

// ---------- portions ----------
const UNICODE_FRACTIONS = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 }
const NICE = [[0, ''], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']]

function parseNumber(str) {
  str = str.trim()
  for (const [ch, v] of Object.entries(UNICODE_FRACTIONS)) {
    if (str.endsWith(ch)) {
      const whole = str.slice(0, -ch.length).trim()
      return (whole ? Number(whole) : 0) + v
    }
  }
  const mixed = str.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  const frac = str.match(/^(\d+)\/(\d+)$/)
  if (frac) return Number(frac[1]) / Number(frac[2])
  return Number(str)
}

export function formatAmount(n) {
  if (n >= 10) return String(Math.round(n))
  const whole = Math.floor(n)
  const rest = n - whole
  let best = NICE[0]
  for (const cand of NICE) if (Math.abs(cand[0] - rest) < Math.abs(best[0] - rest)) best = cand
  const w = best[0] === 1 ? whole + 1 : whole
  if (!best[1]) return String(w || (n > 0 ? '¼' : '0'))
  return w ? `${w}${best[1]}` : best[1]
}

const NUM = String.raw`(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+\s*[¼½¾⅓⅔⅛]|[¼½¾⅓⅔⅛]|\d*\.?\d+)`
const LEADING = new RegExp(`^${NUM}(\\s*(?:-|to)\\s*${NUM})?`)

// "1.5 cups" x 2 -> "3 cups". Amounts without a number ("pinch", "to taste") stay as written.
export function scaleQty(qty, factor) {
  if (!qty || factor === 1) return qty
  const m = qty.match(LEADING)
  if (!m) return qty
  const a = parseNumber(m[1])
  if (!Number.isFinite(a)) return qty
  let out = formatAmount(a * factor)
  if (m[3]) {
    const b = parseNumber(m[3])
    if (Number.isFinite(b)) out += ` to ${formatAmount(b * factor)}`
  }
  return out + qty.slice(m[0].length)
}

export function servingsOf(recipe) {
  return recipe.servings || (recipe.source === 'found' ? 4 : 2)
}
