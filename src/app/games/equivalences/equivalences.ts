import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatNumber, PLACES, placeIndex } from '../place-value/place-value.game';
import { EquivalencesGame, Question, QUESTIONS, totalUnits } from './equivalences.game';

const SHAKE_MS = 400;
const NEXT_MS = 1500;
const MAX_DIGITS = 6;

type Phase = 'intro' | 'playing' | 'solved' | 'done';

@Component({
  selector: 'app-equivalences',
  imports: [RouterLink],
  templateUrl: './equivalences.html',
  styleUrls: ['../number-rain/number-rain.css', '../hole-grid/hole-grid.css', '../place-value/place-value.css', './equivalences.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class EquivalencesComponent {
  protected readonly places = PLACES;
  protected readonly questions = QUESTIONS;
  protected readonly format = formatNumber;
  protected readonly keypad = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  protected readonly phase = signal<Phase>('intro');
  protected readonly easy = signal(true);
  protected readonly question = signal<Question | null>(null);
  protected readonly questionNumber = signal(0);
  protected readonly typed = signal('');
  protected readonly errors = signal(0);
  protected readonly shaking = signal(false);
  /** In modalita' difficile la tabella compare solo dopo un errore. */
  protected readonly showTable = signal(true);
  protected readonly stars = computed(() => (this.errors() === 0 ? 3 : this.errors() <= 3 ? 2 : 1));
  /** Le cifre del numero in tabella, una per colonna (vuote prima della prima cifra). */
  protected readonly digits = computed(() => {
    const question = this.question();
    if (question === null) {
      return [];
    }
    const digits = String(totalUnits(question)).split('');
    return PLACES.map((_, index) => digits[index - (PLACES.length - digits.length)] ?? '');
  });

  private game = new EquivalencesGame();
  private shakeId: ReturnType<typeof setTimeout> | undefined;
  private nextId: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.shakeId);
      clearTimeout(this.nextId);
    });
  }

  protected start(): void {
    this.game = new EquivalencesGame({ easy: this.easy() });
    this.errors.set(0);
    this.showQuestion();
  }

  /** Colonne fino a quella dell'unita' richiesta: il numero da leggere per rispondere. */
  protected isRead(index: number): boolean {
    const question = this.question();
    return this.phase() === 'solved' && question !== null && index <= placeIndex(question.to) && this.digits()[index] !== '';
  }

  protected press(digit: string): void {
    if (this.phase() === 'playing' && this.typed().length < MAX_DIGITS) {
      this.typed.update((typed) => (typed === '0' ? digit : typed + digit));
    }
  }

  protected erase(): void {
    if (this.phase() === 'playing') {
      this.typed.update((typed) => typed.slice(0, -1));
    }
  }

  protected confirm(): void {
    if (this.phase() !== 'playing' || this.typed() === '') {
      return;
    }
    if (this.game.answer(Number(this.typed()))) {
      this.phase.set('solved');
      this.showTable.set(true);
      clearTimeout(this.nextId);
      this.nextId = setTimeout(() => this.next(), NEXT_MS);
      return;
    }
    this.typed.set('');
    this.errors.set(this.game.errors);
    this.showTable.set(true);
    this.shaking.set(true);
    clearTimeout(this.shakeId);
    this.shakeId = setTimeout(() => this.shaking.set(false), SHAKE_MS);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.phase() !== 'playing') {
      return;
    }
    if (/^\d$/.test(event.key)) {
      this.press(event.key);
    } else if (event.key === 'Backspace') {
      this.erase();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      this.confirm();
    }
  }

  private next(): void {
    if (this.game.nextQuestion()) {
      this.showQuestion();
    } else {
      this.phase.set('done');
    }
  }

  private showQuestion(): void {
    this.question.set({ ...this.game.question });
    this.questionNumber.set(this.game.questionNumber);
    this.typed.set('');
    this.shaking.set(false);
    this.showTable.set(this.easy());
    this.phase.set('playing');
  }
}
