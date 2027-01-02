import charcuterieImg from '../assets/menu/charcuterie.png'
import dessertImg from '../assets/menu/dessert.png'
import drinkImg from '../assets/menu/drink.png'
import pastaImg from '../assets/menu/pasta.png'
import pizzaImg from '../assets/menu/pizza.png'
import saladImg from '../assets/menu/salad.png'
import seafoodImg from '../assets/menu/seafood.png'
import sparklingImg from '../assets/menu/sparkling-water.png'
import steakImg from '../assets/menu/steak.png'

export function resolveDishImage(item) {
  const raw = String(item?.image || item?.imageUrl || '').trim()
  if (/^(https?:\/\/|\/|data:image\/)/.test(raw)) {
    return raw
  }
  return fallbackDishImage(item)
}

export function fallbackDishImage(item) {
  const name = String(item?.name || '').toLowerCase()
  const category = String(item?.category?.name || item?.category || '').toLowerCase()
  const type = String(item?.item_type || item?.itemType || '').toLowerCase()

  if (
    type === 'drink' ||
    /\b(beverage|beverages|drink|drinks|cocktail|cocktails|spritz|old fashioned|water|sparkling|coffee|espresso|latte|matcha|tea|wine|beer|juice|soda|lemonade)\b/.test(
      `${name} ${category}`
    )
  ) {
    if (/\b(sparkling|mineral\s*water|pellegrino|perrier|water|soda|tonic|seltzer)\b/.test(name)) {
      return sparklingImg
    }
    return drinkImg
  }
  if (/\b(charcuterie|cheese\s*board|cured\s*meat|platter|salami|prosciutto|antipasti)\b/.test(name)) return charcuterieImg
  if (/\b(steak|ribeye|filet|sirloin|tenderloin|wagyu|beef|burger|chop)\b/.test(name)) return steakImg
  if (/\b(pizza|margherita|pepperoni)\b/.test(name)) return pizzaImg
  if (/\b(pasta|tagliatelle|spaghetti|gnocchi|risotto|fettuccine|penne|noodle)\b/.test(`${name} ${category}`)) return pastaImg
  if (/\b(sea\s*bass|fish|salmon|halibut|shrimp|prawn|tuna|seafood)\b/.test(`${name} ${category}`)) return seafoodImg
  if (/\b(salad|burrata|appetizer|appetizers|starter|starters|charcuterie|bruschetta)\b/.test(`${name} ${category}`)) return saladImg
  if (/\b(tiramisu|cake|tart|dessert|desserts|fondant|sweet|pastry|gelato)\b/.test(`${name} ${category}`)) return dessertImg
  return steakImg
}

export function resolveCategoryThumb(categoryName) {
  const label = String(categoryName || '').toLowerCase()
  if (/special|sea|fish/.test(label)) return seafoodImg
  if (/main|grill|steak|pizza|burger/.test(label)) return steakImg
  if (/pasta|noodle|italian/.test(label)) return pastaImg
  if (/appetizer|starter|salad/.test(label)) return saladImg
  if (/beverage|drink|bar|coffee/.test(label)) return drinkImg
  if (/dessert|sweet|cake/.test(label)) return dessertImg
  return pizzaImg
}

export function extraOptionsForItem(item) {
  const type = String(item?.item_type || item?.itemType || '').toLowerCase()
  if (type === 'drink') {
    return [
      { id: 'less-ice', label: 'Light Ice', detail: 'Chilled finish', thumb: drinkImg },
      { id: 'fresh-lime', label: 'Fresh Citrus Twist', detail: 'Extra lime & peel', thumb: saladImg },
      { id: 'no-sugar', label: 'Less Sweet', detail: 'Balanced syrup', thumb: drinkImg },
    ]
  }
  return [
    { id: 'extra-herb', label: 'Garlic Herb Butter', detail: 'Chef glaze (Complimentary)', thumb: steakImg },
    { id: 'parmesan', label: 'Aged Parmigiano', detail: 'Freshly grated', thumb: pastaImg },
    { id: 'chili-oil', label: 'Calabrian Chili Oil', detail: 'Warm spice kick', thumb: pizzaImg },
    { id: 'side-sauce', label: 'Sauce on the Side', detail: 'Light dressing prep', thumb: saladImg },
  ]
}
