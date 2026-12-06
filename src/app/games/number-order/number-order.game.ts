export const ROUNDS = 6;

type Random = () => number;

export type GameOptions = {
  /** Facile: 5 numeri qualsiasi da 3 a 6 cifre. Difficile: 7 numeri "sosia", fatti con le stesse cifre e qualche zero. */
  easy?: boolean;
};

/** Dal maggiore al minore (come l'esercizio 3) o dal minore al maggiore (come l'esercizio 4). */
export type Direction = 'desc' | 'asc';

export type Round = {
  direction: Direction;
  /** Numeri in ordine sparso, come compaiono sullo schermo. */
  numbers: number[];
  /** Numeri gia' messi in fila. */
  picked: number[];
};

const EASY_COUNT = 5;
const HARD_COUNT = 7;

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

/** Ordina i numeri nel verso del turno. */
export function sortNumbers(numbers: number[], direction: Direction): number[] {
  return [...numbers].sort((a, b) => (direction === 'desc' ? b - a : a - b));
}

/** Metti in fila: tocca i numeri uno alla volta nell'ordine giusto. */
export class NumberOrderGame {
  readonly easy: boolean;
  round!: Round;
  roundNumber = 0;
  errors = 0;

  constructor(options: GameOptions = {}, private readonly random: Random = Math.random) {
    this.easy = options.easy ?? false;
    this.nextRound();
  }

  get sorted(): number[] {
    return sortNumbers(this.round.numbers, this.round.direction);
  }

  /** Il prossimo numero da toccare. */
  get expected(): number | null {
    return this.sorted[this.round.picked.length] ?? null;
  }

  get isRoundComplete(): boolean {
    return this.round.picked.length === this.round.numbers.length;
  }

  get isOver(): boolean {
    return this.roundNumber === ROUNDS && this.isRoundComplete;
  }

  /** Passa al turno successivo: i versi si alternano, si comincia dal maggiore. */
  nextRound(): boolean {
    if (this.roundNumber === ROUNDS) {
      return false;
    }
    this.roundNumber += 1;
    const direction: Direction = this.roundNumber % 2 === 1 ? 'desc' : 'asc';
    const numbers = this.easy ? this.easyNumbers() : this.lookalikes();
    this.round = { direction, numbers: shuffle(this.random, numbers), picked: [] };
    return true;
  }

  /** Tocca un numero: true se e' quello che viene dopo nella fila. */
  choose(value: number): boolean {
    if (this.isRoundComplete || this.round.picked.includes(value) || !this.round.numbers.includes(value)) {
      return false;
    }
    if (value !== this.expected) {
      this.errors += 1;
      return false;
    }
    this.round.picked.push(value);
    return true;
  }

  private easyNumbers(): number[] {
    const numbers = new Set<number>();
    while (numbers.size < EASY_COUNT) {
      const length = pick(this.random, 3, 6);
      numbers.add(pick(this.random, 10 ** (length - 1), 10 ** length - 1));
    }
    return [...numbers];
  }

  /** Numeri che si somigliano: le stesse tre cifre con zeri in posti diversi, da 5 o 6 cifre (20 120, 120 200, 200 120…). */
  private lookalikes(): number[] {
    const digits = [pick(this.random, 1, 9), pick(this.random, 1, 9), pick(this.random, 1, 9)];
    const numbers = new Set<number>();
    for (let attempt = 0; numbers.size < HARD_COUNT && attempt < 1000; attempt += 1) {
      const length = pick(this.random, 5, 6);
      const slots = shuffle(this.random, Array.from({ length }, (_, index) => index)).slice(0, digits.length);
      if (!slots.includes(0)) {
        continue;
      }
      const number = Array<number>(length).fill(0);
      shuffle(this.random, digits).forEach((digit, index) => (number[slots[index]] = digit));
      numbers.add(Number(number.join('')));
    }
    return [...numbers];
  }
}
