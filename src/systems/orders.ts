import { RECIPES, randomOrder, type Drizzle, type Order, type OrderCustomOpts, type Recipe, type Syrup, type Topping } from '../data/recipes'
import { useTodayMenu, orderable } from './todaymenu'
import { byId } from '../data/menu'
import { currentProgress, isTierUnlocked, type UnlockProgress } from './progression'
import { INGREDIENTS, USE, type IngredientId } from '../data/ingredients'
import { usePantry } from './pantry'
import { setCakeMenu } from './cake'

// A customer who wants a cake (from Day 7, about 1 in 4): taking the order sends you to the cake bench,
// and boxing a cake there serves them.
export const cakeOrder = (): Order => ({ recipe: { ...RECIPES[0], name: 'Cake', price: 9 }, want: { ...RECIPES[0].base }, label: 'a cake to order', cake: true })

const SYRUP_ING: [Exclude<Syrup, 'none'>, IngredientId][] = [
  ['vanilla', 'vanilla'], ['caramel', 'caramel'], ['hazelnut', 'hazelnut'], ['brownSugar', 'brownSugar'], ['strawberry', 'strawberrySyrup'],
]
const TOPPING_ING: [Exclude<Topping, 'none'>, IngredientId][] = [
  ['cinnamon', 'cinnamon'], ['sprinkles', 'sprinkles'], ['cocoa', 'cocoa'],
  ['marshmallow', 'marshmallow'], ['cookieCrumbs', 'cookieCrumbs'], ['nutCrumble', 'nutCrumble'],
]
const DRIZZLE_ING: [Exclude<Drizzle, 'none'>, IngredientId][] = [
  ['chocolate', 'chocSauce'], ['caramel', 'caramelDrizzle'],
]

export function unlockedCustomOpts(prog: UnlockProgress, stock: Partial<Record<IngredientId, number>>): OrderCustomOpts {
  const ok = (id: IngredientId, need: number) =>
    isTierUnlocked(INGREDIENTS[id].tier ?? 1, prog) && (stock[id] ?? 0) >= need
  return {
    syrups: SYRUP_ING.filter(([, id]) => ok(id, USE.syrupPerDrink)).map(([s]) => s),
    toppings: TOPPING_ING.filter(([t, id]) => ok(id, USE.topping[t] ?? 3)).map(([t]) => t),
    drizzles: DRIZZLE_ING.filter(([, id]) => ok(id, USE.drizzlePerDrink)).map(([d]) => d),
  }
}

/** Customers only order what's on Today's Menu (and can be made now). Cakes come up about 1 in 4 when the menu has any. */
export function menuOrder(rand: () => number = Math.random): Order {
  const prog = currentProgress(), stock = usePantry.getState().stock
  const items = orderable(prog, stock)
  // nothing preparable (pantry empty)? still only what's on the menu, the pantry warning will show at the bar
  const pool = items.length ? items : useTodayMenu.getState().ids.map(byId).filter((m) => !!m)
  const drinks = pool.flatMap((m) => (m!.order.kind === 'drink' ? [m!.order.recipe] : [])) as Recipe[]
  const cakes = pool.filter((m) => m!.order.kind === 'cake')
  if (cakes.length && (!drinks.length || rand() < 0.25)) return cakeOrder()
  return randomOrder(rand, drinks, unlockedCustomOpts(prog, stock))
}
/** the cake flavours on today's menu (the cake bench picks from these) */
export function menuSponges(): ('vanilla' | 'chocolate' | 'strawberry')[] {
  return useTodayMenu.getState().ids.map(byId).flatMap((m) => (m && m.order.kind === 'cake' ? [m.order.sponge] : []))
}
setCakeMenu(menuSponges)
