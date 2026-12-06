import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatNumber } from '../place-value/place-value.game';
import { Direction, NumberOrderGame, ROUNDS } from './number-order.game';

const SHAKE_MS = 400;

type Phase = 'intro' | 'playing' | 'solved' | 'done';

@Component({
  selector: 'app-number-order',
  imports: [RouterLink],
  templateUrl: './number-order.html',
  styleUrls: ['../number-rain/number-rain.css', '../place-value/place-value.css', './number-order.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberOrderComponent {
  protected readonly rounds = ROUNDS;
  protected readonly format = formatNumber;
  protected readonly phase = signal<Phase>('intro');
  protected readonly easy = signal(true);
  protected readonly direction = signal<Direction>('desc');
  protected readonly numbers = signal<number[]>([]);
  protected readonly picked = signal<number[]>([]);
  protected readonly shaking = signal<number | null>(null);
  protected readonly message = signal('');
  protected readonly roundNumber = signal(0);
  protected readonly errors = signal(0);
  protected readonly stars = computed(() => (this.errors() === 0 ? 3 : this.errors() <= 3 ? 2 : 1));
  protected readonly sign = computed(() => (this.direction() === 'desc' ? '>' : '<'));
  /** Caselle della fila: i numeri gia' scelti e poi i posti vuoti. */
  protected readonly slots = computed(() => this.numbers().map((_, index) => this.picked()[index] ?? null));

  private game = new NumberOrderGame();
  private shakeId: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.shakeId));
  }

  protected start(): void {
    this.game = new NumberOrderGame({ easy: this.easy() });
    this.errors.set(0);
    this.beginRound();
  }

  protected next(): void {
    if (this.game.nextRound()) {
      this.beginRound();
    } else {
      this.phase.set('done');
    }
  }

  protected isPicked(value: number): boolean {
    return this.picked().includes(value);
  }

  protected choose(value: number): void {
    if (this.phase() !== 'playing' || this.isPicked(value)) {
      return;
    }
    if (this.game.choose(value)) {
      this.message.set('');
      this.picked.set([...this.game.round.picked]);
      if (this.game.isRoundComplete) {
        this.phase.set('solved');
      }
      return;
    }
    // Il numero toccato non e' il prossimo: ce n'e' uno piu' grande (o piu' piccolo) ancora libero.
    const word = this.direction() === 'desc' ? 'più grande' : 'più piccolo';
    this.message.set(`C'è un numero ${word} di ${formatNumber(value)}: guarda quante cifre ha e poi le cifre da sinistra!`);
    this.errors.set(this.game.errors);
    this.shaking.set(value);
    clearTimeout(this.shakeId);
    this.shakeId = setTimeout(() => this.shaking.set(null), SHAKE_MS);
  }

  private beginRound(): void {
    const round = this.game.round;
    this.message.set('');
    this.shaking.set(null);
    this.direction.set(round.direction);
    this.numbers.set([...round.numbers]);
    this.picked.set([]);
    this.roundNumber.set(this.game.roundNumber);
    this.phase.set('playing');
  }
}
