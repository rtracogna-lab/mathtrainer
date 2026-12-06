import { Place, PLACES, placeIndex } from '../place-value/place-value.game';

export const QUESTIONS = 10;

type Random = () => number;

export type GameOptions = {
  /** Facile: solo verso unita' piu' piccole (25 h = ? da) e tabella sempre visibile. Difficile: anche verso le piu' grandi (1 300 u = ? h). */
  easy?: boolean;
};

/** Una domanda come "25 h = ? da": amount unita' di from, quante sono in unita' di to. */
export type Question = { amount: number; from: Place; to: Place; answer: number };

const MAX_TOTAL = 999_999;

/** Quante unita' semplici vale una unita' della colonna (hk = 100 000, … u = 1). */
export function placeValue(place: Place): number {
  return 10 ** (PLACES.length - 1 - placeIndex(place));
}

/** Il numero in unita' semplici, per scriverlo in tabella. */
export function totalUnits(question: Question): number {
  return question.amount * placeValue(question.from);
}

function pick(random: Random, min: number, max: number): number {
  return min + Math.min(max - min, Math.floor(random() * (max - min + 1)));
}

function pickOf<T>(random: Random, items: readonly T[]): T {
  return items[pick(random, 0, items.length - 1)];
}

/** Equivalenze: cambia l'unita' di misura senza cambiare il numero. */
export class EquivalencesGame {
  readonly easy: boolean;
  question!: Question;
  questionNumber = 0;
  errors = 0;
  /** Errori fatti sulla domanda in corso. */
  questionErrors = 0;
  solved = false;

  constructor(options: GameOptions = {}, private readonly random: Random = Math.random) {
    this.easy = options.easy ?? false;
    this.nextQuestion();
  }

  get isOver(): boolean {
    return this.questionNumber === QUESTIONS && this.solved;
  }

  nextQuestion(): boolean {
    if (this.questionNumber === QUESTIONS) {
      return false;
    }
    this.questionNumber += 1;
    this.questionErrors = 0;
    this.solved = false;
    const previous = this.question;
    let question = this.createQuestion();
    // Non due domande uguali di fila.
    for (let attempt = 0; attempt < 10 && previous && question.amount === previous.amount && question.from === previous.from && question.to === previous.to; attempt += 1) {
      question = this.createQuestion();
    }
    this.question = question;
    return true;
  }

  answer(value: number): boolean {
    if (this.solved) {
      return false;
    }
    if (value === this.question.answer) {
      this.solved = true;
      return true;
    }
    this.errors += 1;
    this.questionErrors += 1;
    return false;
  }

  private createQuestion(): Question {
    if (this.easy || this.random() < 0.5) {
      // Verso una unita' piu' piccola: 25 h = 250 da = 2 500 u.
      const from = pickOf(this.random, PLACES.slice(0, -1).filter((place) => !this.easy || place !== 'hk'));
      const to = pickOf(this.random, PLACES.slice(placeIndex(from) + 1).filter((place) => placeIndex(place) - placeIndex(from) <= 3));
      const amount = pick(this.random, 2, Math.min(99, Math.floor(MAX_TOTAL / placeValue(from))));
      return { amount, from, to, answer: (amount * placeValue(from)) / placeValue(to) };
    }
    // Verso una unita' piu' grande: 1 300 u = 13 h, 30 dak = 3 hk.
    const to = pickOf(this.random, PLACES.slice(0, -1));
    const from = pickOf(this.random, PLACES.slice(placeIndex(to) + 1).filter((place) => placeIndex(place) - placeIndex(to) <= 3));
    const answer = pick(this.random, 2, Math.min(99, Math.floor(MAX_TOTAL / placeValue(to))));
    return { amount: (answer * placeValue(to)) / placeValue(from), from, to, answer };
  }
}
