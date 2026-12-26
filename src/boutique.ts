export const items = [
  { id: 'bow', name: 'Lazo de fresa', price: 3, colors: ['#ff81ac','#bd396d','#ffe1e9'],
    pixels: ['11.....11','121...121','122111221','122232221','122111221','11.....11'] },
  { id: 'sprout', name: 'Brote de menta', price: 6, colors: ['#8cedb0','#38967c','#d4ffad'],
    pixels: ['.....1111','111.13321','13211222.','.12212...','....1....','....2....'] },
  { id: 'crown', name: 'Corona de sol', price: 10, colors: ['#ffda69','#dd853e','#fff9bf'],
    pixels: ['....3....','3...1...3','11.111.11','121131121','111111111','222222222'] },
] as const

export type Accessory = typeof items[number]['id']
