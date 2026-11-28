// The opening comics (28 Nov): what each page shows and says. Panels are pre-rendered images (public/comics/<id>/<n>.webp)
// made from the game itself; captions stay real text over them (crisp, translatable, screen-reader friendly).
// Every caption is checked against what the game really does (see the notes beside the ones that needed care).
export type ComicId = 'prologue' | 'classic' | 'zen'
export type Layout = 'one' | 'inset' | 'three' | 'wide2' | 'two'
export type Panel = { img: string; caption: string; alt: string }
export type Page = { layout: Layout; panels: Panel[] }
export type Comic = { id: ComicId; title: string; pages: Page[]; done: string }

const P = (id: ComicId, n: number, caption: string, alt: string): Panel => ({ img: `comics/${id}/${n}.webp`, caption, alt })

export const COMICS: Record<ComicId, Comic> = {
  prologue: {
    id: 'prologue', title: 'A teapot in the middle of town', done: 'Put on the apron',
    pages: [
      { layout: 'inset', panels: [
        P('prologue', 1, 'In a little town where notebooks and marshmallows live side by side…', 'Dawn over the town: marshmallow homes on one side, notebook homes on the other, a teapot in the middle.'),
        P('prologue', 2, '…stands a rather unusual café.', 'Close on the teapot café’s sign in the dawn light.') ] },
      { layout: 'three', panels: [
        P('prologue', 3, 'It’s run by a little notebook named Kozie, who takes coffee very seriously.', 'Kozie behind the bar, peering hard at a fresh shot of espresso.'),
        P('prologue', 4, 'Marsha and Bookie are usually among the first through the door.', 'Marsha the marshmallow bouncing in the doorway, Bookie the notebook hurrying behind her.'),
        P('prologue', 5, 'And soon enough, the whole neighbourhood gathers for a cup, a slice, a chat.', 'A table full of neighbours with cups and cake, laughing.') ] },
      { layout: 'one', panels: [
        P('prologue', 6, 'There’s always room for one more. Think you could lend a hand?', 'Kozie, smiling, holds out an apron to you.') ] },
    ],
  },
  classic: {
    id: 'classic', title: 'The busy café', done: 'Open the café',
    pages: [
      { layout: 'wide2', panels: [
        P('classic', 1, 'Word got round. The little teapot café is busy now.', 'Morning: a queue of neighbours waits at the café door.'),
        // the objectives chip's own words: customers served, Kozens earned, happy customers
        P('classic', 2, 'Kozie can’t run it alone any more. That’s where you come in.', 'Kozie at the bar with a board of three goals.'),
        // patience only matters from Day 3 (the learning days are untimed)
        P('classic', 3, 'Every cup you make can turn someone’s whole day around.', 'One customer twice: cross while waiting, then beaming with a perfect cup.') ] },
      { layout: 'two', panels: [
        // the Daily Report closes every day; the score out of 100 comes from Day 3 (so the caption doesn't promise a score on Day 1)
        P('classic', 4, 'Day by day, together, you’ll make this little café the heart of the town.', 'Evening: Kozie under a lamp, reading the day’s report.'),
        P('classic', 5, 'Ready for another busy day? Let’s open up.', 'Next morning: Kozie reaches for the door sign while the first customers wait.') ] },
    ],
  },
  zen: {
    id: 'zen', title: 'A slow afternoon', done: 'Step inside',
    pages: [
      { layout: 'wide2', panels: [
        P('zen', 1, 'A quiet afternoon at the café.', 'The empty café in warm light, a sunbeam across the floor, one cup steaming on the counter.'),
        P('zen', 2, 'No queue to beat. Just you, the beans and the milk.', 'Kozie at the bar, unhurried and content.'),
        P('zen', 3, 'This is where the neighbours come to slow down.', 'Bookie reading under the garden pergola, a cup beside the book.') ] },
      { layout: 'two', panels: [
        // refills are real: seated guests sometimes ask for a top-up
        P('zen', 4, 'Make it a place they never want to leave.', 'Marsha sitting in the sun with a cup, blushing a little.'),
        P('zen', 5, 'There’s nowhere else you need to be. This little café is yours.', 'Kozie holds out the café’s key, the garden glowing behind.') ] },
    ],
  },
}

/** the prologue is seen once per installation (a setting); a save's own comic is marked in that save (a progress key) */
export const STORY_SEEN_KEY = 'bwc.story.seen'
