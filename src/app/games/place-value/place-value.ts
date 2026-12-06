import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Card, formatNumber, MoveResult, numberToWords, Place, PLACES, PlaceValueGame, ROUNDS } from './place-value.game';

const SHAKE_MS = 400;

type Phase = 'intro' | 'playing' | 'solved' | 'done';

/** Il cartellino scelto: uno di quelli del numero oppure lo zero (che non finisce mai). */
type Selection = number | 'zero' | null;

const MESSAGES: Record<Exclude<MoveResult, 'ok' | 'taken'>, string> = {
  'wrong-column': 'Non è la colonna giusta: guarda bene la sigla!',
  'leading-zero': 'Gli zeri prima della prima cifra non si scrivono.',
};

@Component({
  selector: 'app-place-value',
  imports: [RouterLink],
  templateUrl: './place-value.html',
  styleUrls: ['../number-rain/number-rain.css', './place-value.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceValueComponent {
  protected readonly places = PLACES;
  protected readonly rounds = ROUNDS;
  protected readonly phase = signal<Phase>('intro');
  protected readonly easy = signal(true);
  protected readonly cards = signal<Card[]>([]);
  protected readonly columns = signal<(number | null)[]>([]);
  protected readonly selected = signal<Selection>(null);
  protected readonly shaking = signal<Place | null>(null);
  protected readonly message = signal('');
  protected readonly missingZeros = signal(0);
  protected readonly roundNumber = signal(0);
  protected readonly errors = signal(0);
  protected readonly value = signal(0);
  protected readonly stars = computed(() => (this.errors() === 0 ? 3 : this.errors() <= 3 ? 2 : 1));
  protected readonly formatted = computed(() => formatNumber(this.value()));
  protected readonly words = computed(() => numberToWords(this.value()));

  private game = new PlaceValueGame();
  private shakeId: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.shakeId));
  }

  protected start(): void {
    this.game = new PlaceValueGame({ easy: this.easy() });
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

  protected select(selection: Selection): void {
    if (this.phase() === 'playing') {
      this.selected.set(selection);
    }
  }

  /** Il numero da ricomporre, letto come sul libro: 5 uk 2 da 4 dak 3 h 6 u. */
  protected label(card: Card): string {
    return `${card.digit} ${card.place}`;
  }

  protected drop(place: Place): void {
    const selection = this.selected();
    if (this.phase() !== 'playing' || selection === null) {
      return;
    }
    const result = selection === 'zero' ? this.game.placeZero(place) : this.game.placeCard(this.game.round.cards[selection], place);
    if (result === 'taken') {
      return;
    }
    if (result !== 'ok') {
      this.message.set(MESSAGES[result]);
      this.errors.set(this.game.errors);
      this.shaking.set(place);
      clearTimeout(this.shakeId);
      this.shakeId = setTimeout(() => this.shaking.set(null), SHAKE_MS);
      return;
    }
    this.message.set('');
    this.sync();
    if (this.game.isRoundComplete) {
      this.selected.set(null);
      this.phase.set('solved');
    } else {
      this.selected.set(this.firstFree());
    }
  }

  private beginRound(): void {
    this.message.set('');
    this.shaking.set(null);
    this.value.set(this.game.round.value);
    this.roundNumber.set(this.game.roundNumber);
    this.sync();
    this.selected.set(this.firstFree());
    this.phase.set('playing');
  }

  /** Primo cartellino ancora da sistemare; quando sono finiti resta lo zero. */
  private firstFree(): Selection {
    const index = this.game.round.cards.findIndex((card) => !card.placed);
    return index === -1 ? 'zero' : index;
  }

  private sync(): void {
    this.cards.set(this.game.round.cards.map((card) => ({ ...card })));
    this.columns.set([...this.game.round.columns]);
    this.missingZeros.set(this.game.round.cards.every((card) => card.placed) ? this.game.missingZeros.length : 0);
  }
}
