const EN = {
  game: ['game', 'games'],
  player: ['player', 'players'],
  group: ['group', 'groups'],
  point: ['point', 'points'],
  win: ['win', 'wins'],
  round: ['round', 'rounds'],
  team: ['team', 'teams'],
  villager: ['villager', 'villagers'],
  stone: ['stone', 'stones'],
  space: ['space', 'spaces'],
  field: ['field', 'fields'],
  'empty field': ['empty field', 'empty fields'],
  line: ['line', 'lines'],
  result: ['result', 'results'],
}

const SK = {
  game: ['hra', 'hry', 'hier'],
  player: ['hráč', 'hráči', 'hráčov'],
  group: ['skupina', 'skupiny', 'skupín'],
  point: ['bod', 'body', 'bodov'],
  win: ['výhra', 'výhry', 'výhier'],
  round: ['kolo', 'kolá', 'kôl'],
  team: ['tím', 'tímy', 'tímov'],
  villager: ['dedinčan', 'dedinčania', 'dedinčanov'],
  stone: ['kameň', 'kamene', 'kameňov'],
  space: ['miesto', 'miesta', 'miest'],
  field: ['pole', 'polia', 'polí'],
  'empty field': ['prázdne pole', 'prázdne polia', 'prázdnych polí'],
  line: ['riadok', 'riadky', 'riadkov'],
  result: ['výsledok', 'výsledky', 'výsledkov'],
}

export type Noun = keyof typeof EN

/** Only Slovak texts use these. They are the same nouns in the case that the sentence asks for. */
const SK_CASES = {
  // z 1 hry, z 3 hier
  'z hier': ['hry', 'hier', 'hier'],
  // medzi 1 hráčom, medzi 3 hráčmi
  'medzi hráčmi': ['hráčom', 'hráčmi', 'hráčmi'],
  // v 1 hre, v 3 hrách
  'v hrách': ['hre', 'hrách', 'hrách'],
  // po 1 kole, po 3 kolách
  'po kolách': ['kole', 'kolách', 'kolách'],
}

export const NOUNS: Record<'en' | 'sk', Record<string, string[]>> = { en: EN, sk: { ...SK, ...SK_CASES } }
