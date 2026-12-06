/** Colonne della tabella, dalla piu' grande alla piu' piccola: la colonna i vale 10^(5 - i). */
export const PLACES = ['hk', 'dak', 'uk', 'h', 'da', 'u'] as const;
export type Place = (typeof PLACES)[number];

export const ROUNDS = 8;

type Random = () => number;

export type GameOptions = {
  /** Modalita' facile: numeri da 3 a 5 cifre senza zeri. Difficile: fino a 6 cifre con zeri da aggiungere. */
  easy?: boolean;
};

/** Un cartellino come "5 uk": una cifra e la colonna in cui va messa. */
export type Card = { digit: number; place: Place; placed: boolean };

export type Round = {
  value: number;
  /** Cartellini in ordine sparso (solo le cifre diverse da zero). */
  cards: Card[];
  /** Cifra scritta in ogni colonna, null se la colonna e' ancora vuota. */
  columns: (number | null)[];
};

export type MoveResult = 'ok' | 'wrong-column' | 'leading-zero' | 'taken';

function pick(random: Random, min: number, max: number): number {
  return min + Math.min(max - min, Math.floor(random() * (max - min + 1)));
}

function shuffle<T>(random: Random, items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.min(index, Math.floor(random() * (index + 1)));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

export function placeIndex(place: Place): number {
  return PLACES.indexOf(place);
}

/** Scrive il numero con lo spazio tra le classi, come sul libro: 107 867. */
export function formatNumber(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

const UNITS = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'];
const TENS = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];

function below100(value: number): string {
  if (value < 20) {
    return UNITS[value];
  }
  const unit = value % 10;
  const tens = TENS[Math.floor(value / 10)];
  // ventuno, ventotto: la vocale finale cade davanti a uno e otto.
  return (unit === 1 || unit === 8 ? tens.slice(0, -1) : tens) + UNITS[unit];
}

function below1000(value: number): string {
  const hundreds = Math.floor(value / 100);
  const rest = below100(value % 100);
  if (hundreds === 0) {
    return rest;
  }
  const prefix = hundreds === 1 ? 'cento' : UNITS[hundreds] + 'cento';
  // centotto, centottanta: si toglie la "o" di cento davanti a otto e ottanta.
  return (rest.startsWith('o') ? prefix.slice(0, -1) : prefix) + rest;
}

/** Il numero scritto in parola (fino a 999 999), es. 131 987 → centotrentunomilanovecentottantasette. */
export function numberToWords(value: number): string {
  if (value === 0) {
    return 'zero';
  }
  const thousands = Math.floor(value / 1000);
  const head = thousands === 0 ? '' : thousands === 1 ? 'mille' : below1000(thousands) + 'mila';
  const words = head + below1000(value % 1000);
  // ventitré, centotré: "tre" in fondo a una parola composta vuole l'accento.
  return words.length > 3 && words.endsWith('tre') ? words.slice(0, -3) + 'tré' : words;
}

/** Ricomponi il numero: metti in tabella le cifre date in disordine (es. 5 uk 2 da 4 dak 3 h 6 u). */
export class PlaceValueGame {
  readonly easy: boolean;
  round!: Round;
  roundNumber = 0;
  errors = 0;

  constructor(options: GameOptions = {}, private readonly random: Random = Math.random) {
    this.easy = options.easy ?? false;
    this.nextRound();
  }

  get isOver(): boolean {
    return this.roundNumber === ROUNDS && this.isRoundComplete;
  }

  /** Il numero ha tutte le cifre e gli zeri al loro posto. */
  get isRoundComplete(): boolean {
    return this.round.cards.every((card) => card.placed) && this.missingZeros.length === 0;
  }

  /** Colonne che restano vuote dopo la prima cifra: li' va scritto uno zero. */
  get zeroPlaces(): Place[] {
    const first = this.firstIndex;
    return PLACES.filter((place, index) => index > first && !this.round.cards.some((card) => card.place === place));
  }

  get missingZeros(): Place[] {
    return this.zeroPlaces.filter((place) => this.round.columns[placeIndex(place)] === null);
  }

  /** Passa al numero successivo: true se c'era ancora un turno da giocare. */
  nextRound(): boolean {
    if (this.roundNumber === ROUNDS) {
      return false;
    }
    this.roundNumber += 1;
    this.round = this.createRound();
    return true;
  }

  /** Mette il cartellino in una colonna: va bene solo se e' la sua. */
  placeCard(card: Card, place: Place): MoveResult {
    if (card.placed) {
      return 'taken';
    }
    if (this.round.columns[placeIndex(place)] !== null) {
      return 'taken';
    }
    if (card.place !== place) {
      this.errors += 1;
      return 'wrong-column';
    }
    card.placed = true;
    this.round.columns[placeIndex(place)] = card.digit;
    return 'ok';
  }

  /** Scrive uno zero: va bene solo in una colonna vuota che sta dopo la prima cifra. */
  placeZero(place: Place): MoveResult {
    if (this.round.columns[placeIndex(place)] !== null) {
      return 'taken';
    }
    if (placeIndex(place) < this.firstIndex) {
      this.errors += 1;
      return 'leading-zero';
    }
    if (!this.zeroPlaces.includes(place)) {
      this.errors += 1;
      return 'wrong-column';
    }
    this.round.columns[placeIndex(place)] = 0;
    return 'ok';
  }

  private get firstIndex(): number {
    return 6 - String(this.round.value).length;
  }

  private createRound(): Round {
    const length = this.easy ? pick(this.random, 3, 5) : pick(this.random, 4, 6);
    const digits = Array.from({ length }, () => pick(this.random, 1, 9));
    if (!this.easy) {
      // Uno o due zeri dopo la prima cifra (anche in fondo, come in 19 750).
      const zeros = shuffle(this.random, Array.from({ length: length - 1 }, (_, index) => index + 1)).slice(0, pick(this.random, 1, 2));
      zeros.forEach((index) => (digits[index] = 0));
    }
    const value = Number(digits.join(''));
    const first = 6 - length;
    const ordered: Card[] = digits
      .map((digit, index) => ({ digit, place: PLACES[first + index], placed: false }))
      .filter((card) => card.digit !== 0);
    let cards = shuffle(this.random, ordered);
    // Le cifre non devono arrivare gia' in ordine: il bello e' rimetterle a posto.
    for (let attempt = 0; attempt < 10 && cards.every((card, index) => card === ordered[index]); attempt += 1) {
      cards = shuffle(this.random, ordered);
    }
    if (cards.every((card, index) => card === ordered[index])) {
      cards = [...ordered].reverse();
    }
    return { value, cards, columns: PLACES.map(() => null) };
  }
}
