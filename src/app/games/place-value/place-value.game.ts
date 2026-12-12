/** Colonne della tabella, dalla piu' grande alla piu' piccola: la colonna i vale 10^(5 - i). */
export const PLACES = ['hk', 'dak', 'uk', 'h', 'da', 'u'] as const;
export type Place = (typeof PLACES)[number];

export const ROUNDS = 6;

type Random = () => number;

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

/** Valore di una cifra in una colonna: 7 in dak vale 70 000. */
export function digitValue(digit: number, index: number): number {
  return digit * 10 ** (PLACES.length - 1 - index);
}

export type GameOptions = {
  /** Modalita' facile: numeri da 4 a 5 cifre senza zeri. Difficile: 5 o 6 cifre con zeri e la lettura in un'altra unita'. */
  easy?: boolean;
};

/** I passi della scomposizione: tabella, valore di ogni cifra, lettura in un'altra unita'. */
export type Step = 'table' | 'values' | 'read' | 'done';

/** "72 132 = ? h e 32 u": quante h ci sono nel numero e cosa avanza. */
export type ReadQuestion = { place: Place; answer: number; rest: number };

export type Round = {
  value: number;
  /** Cifra di ogni colonna, null se la colonna resta vuota (prima della prima cifra). */
  digits: (number | null)[];
  /** Colonne gia' scritte in tabella, da sinistra. */
  filled: number;
  /** Colonne con una cifra diversa da zero: sono gli addendi della scomposizione. */
  parts: number[];
  /** Quanti addendi sono gia' stati trovati. */
  found: number;
  /** Scelte per il valore della cifra di turno. */
  options: number[];
  read: ReadQuestion | null;
  readDone: boolean;
};

/** Scomponi il numero: scrivilo in tabella, trova quanto vale ogni cifra e leggilo in un'altra unita'. */
export class PlaceValueGame {
  readonly easy: boolean;
  round!: Round;
  roundNumber = 0;
  errors = 0;

  constructor(options: GameOptions = {}, private readonly random: Random = Math.random) {
    this.easy = options.easy ?? false;
    this.nextRound();
  }

  get step(): Step {
    const round = this.round;
    if (round.filled < PLACES.length) {
      return 'table';
    }
    if (round.found < round.parts.length) {
      return 'values';
    }
    if (round.read !== null && !round.readDone) {
      return 'read';
    }
    return 'done';
  }

  get isRoundComplete(): boolean {
    return this.step === 'done';
  }

  get isOver(): boolean {
    return this.roundNumber === ROUNDS && this.isRoundComplete;
  }

  /** Colonna della cifra di cui cercare il valore. */
  get currentPart(): number | null {
    return this.step === 'values' ? this.round.parts[this.round.found] : null;
  }

  /** Gli addendi trovati finora: 70 000 + 2 000 + ... */
  get foundValues(): number[] {
    return this.round.parts.slice(0, this.round.found).map((index) => digitValue(this.round.digits[index]!, index));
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

  /** Scrive la prossima colonna della tabella: una cifra, oppure null per lasciarla vuota. */
  fillCell(digit: number | null): boolean {
    if (this.step !== 'table') {
      return false;
    }
    if (this.round.digits[this.round.filled] !== digit) {
      this.errors += 1;
      return false;
    }
    this.round.filled += 1;
    if (this.round.filled === PLACES.length) {
      this.round.options = this.createOptions();
    }
    return true;
  }

  /** Sceglie quanto vale la cifra di turno. */
  chooseValue(value: number): boolean {
    const index = this.currentPart;
    if (index === null) {
      return false;
    }
    if (digitValue(this.round.digits[index]!, index) !== value) {
      this.errors += 1;
      return false;
    }
    this.round.found += 1;
    this.round.options = this.step === 'values' ? this.createOptions() : [];
    return true;
  }

  /** Risponde a "72 132 = ? h e 32 u". */
  answerRead(answer: number): boolean {
    if (this.step !== 'read') {
      return false;
    }
    if (this.round.read!.answer !== answer) {
      this.errors += 1;
      return false;
    }
    this.round.readDone = true;
    return true;
  }

  /** Quattro scelte: il valore giusto e la stessa cifra spostata nelle colonne vicine. */
  private createOptions(): number[] {
    const index = this.currentPart!;
    const digit = this.round.digits[index]!;
    const others = shuffle(
      this.random,
      PLACES.map((_, other) => other).filter((other) => other !== index),
    ).sort((a, b) => Math.abs(a - index) - Math.abs(b - index));
    return [index, ...others.slice(0, 3)].map((other) => digitValue(digit, other)).sort((a, b) => a - b);
  }

  private createRound(): Round {
    const length = this.easy ? pick(this.random, 4, 5) : pick(this.random, 5, 6);
    const digits = Array.from({ length }, () => pick(this.random, 1, 9));
    if (!this.easy) {
      // Uno o due zeri dopo la prima cifra (anche in fondo, come in 19 750).
      const zeros = shuffle(this.random, Array.from({ length: length - 1 }, (_, index) => index + 1)).slice(0, pick(this.random, 1, 2));
      zeros.forEach((index) => (digits[index] = 0));
    }
    const value = Number(digits.join(''));
    const columns: (number | null)[] = [...Array<null>(PLACES.length - length).fill(null), ...digits];
    const parts = columns.flatMap((digit, index) => (digit ? [index] : []));
    return { value, digits: columns, filled: 0, parts, found: 0, options: [], read: this.easy ? null : this.createRead(value, length), readDone: false };
  }

  /** Come sul quaderno: 456 723 = 456 uk e 723 u = 45 dak e 6 723 u. Sempre con un resto da leggere. */
  private createRead(value: number, length: number): ReadQuestion | null {
    const candidates = PLACES.map((_, index) => index).filter(
      (index) => index >= PLACES.length - length && index < PLACES.length - 1 && value % 10 ** (PLACES.length - 1 - index) > 0,
    );
    if (candidates.length === 0) {
      return null;
    }
    const index = candidates[pick(this.random, 0, candidates.length - 1)];
    const size = 10 ** (PLACES.length - 1 - index);
    return { place: PLACES[index], answer: Math.floor(value / size), rest: value % size };
  }
}
