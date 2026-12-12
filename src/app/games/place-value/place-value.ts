import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatNumber, numberToWords, PLACES, PlaceValueGame, ReadQuestion, ROUNDS, Step } from './place-value.game';

const SHAKE_MS = 400;
const MAX_DIGITS = 6;

type Phase = 'intro' | 'playing' | 'solved' | 'done';

/** Cosa trema dopo un errore: una colonna della tabella, una scelta o la risposta scritta. */
type Shake = { kind: 'cell'; index: number } | { kind: 'option'; value: number } | { kind: 'read' } | null;

const STEP_TITLES: Record<Exclude<Step, 'done'>, string> = {
  table: '1 · Scrivilo in tabella',
  values: '2 · Quanto vale ogni cifra?',
  read: '3 · Leggilo in un altro modo',
};

@Component({
  selector: 'app-place-value',
  imports: [RouterLink],
  templateUrl: './place-value.html',
  styleUrls: ['../number-rain/number-rain.css', '../hole-grid/hole-grid.css', './place-value.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class PlaceValueComponent {
  protected readonly places = PLACES;
  protected readonly rounds = ROUNDS;
  protected readonly format = formatNumber;
  protected readonly keypad = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  protected readonly phase = signal<Phase>('intro');
  protected readonly easy = signal(true);
  protected readonly step = signal<Step>('table');
  protected readonly value = signal(0);
  protected readonly digits = signal<(number | null)[]>([]);
  protected readonly filled = signal(0);
  protected readonly currentPart = signal<number | null>(null);
  protected readonly foundValues = signal<number[]>([]);
  protected readonly options = signal<number[]>([]);
  protected readonly read = signal<ReadQuestion | null>(null);
  protected readonly typed = signal('');
  protected readonly shaking = signal<Shake>(null);
  protected readonly message = signal('');
  protected readonly roundNumber = signal(0);
  protected readonly errors = signal(0);
  protected readonly stars = computed(() => (this.errors() === 0 ? 3 : this.errors() <= 3 ? 2 : 1));
  protected readonly words = computed(() => numberToWords(this.value()));
  protected readonly stepTitle = computed(() => {
    const step = this.step();
    return step === 'done' ? '' : STEP_TITLES[step];
  });
  /** La somma costruita finora: 70 000 + 2 000 + 100 ... */
  protected readonly sum = computed(() => this.foundValues().map(formatNumber).join(' + '));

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

  protected isShaking(kind: 'cell' | 'option' | 'read', key?: number): boolean {
    const shake = this.shaking();
    if (shake === null || shake.kind !== kind) {
      return false;
    }
    return shake.kind === 'cell' ? shake.index === key : shake.kind === 'option' ? shake.value === key : true;
  }

  /** Tastierino della tabella: una cifra o "vuota". */
  protected fill(digit: number | null): void {
    if (this.phase() !== 'playing' || this.step() !== 'table') {
      return;
    }
    const index = this.game.round.filled;
    if (this.game.fillCell(digit)) {
      this.advance();
      return;
    }
    const expected = this.game.round.digits[index];
    this.fail(
      { kind: 'cell', index },
      expected === null
        ? 'Il numero non è ancora cominciato: questa colonna resta vuota.'
        : digit === null
          ? 'Qui c\'è già una cifra del numero: le colonne vuote stanno solo prima della prima cifra.'
          : 'Non è la cifra giusta: guarda bene il numero.',
    );
  }

  protected choose(value: number): void {
    if (this.phase() !== 'playing' || this.step() !== 'values') {
      return;
    }
    if (this.game.chooseValue(value)) {
      this.advance();
    } else {
      this.fail({ kind: 'option', value }, 'Conta gli zeri: quante colonne ci sono dopo la cifra?');
    }
  }

  protected press(digit: number): void {
    if (this.phase() === 'playing' && this.step() === 'read' && this.typed().length < MAX_DIGITS) {
      this.typed.update((typed) => (typed === '0' ? String(digit) : typed + digit));
    }
  }

  protected erase(): void {
    if (this.phase() === 'playing' && this.step() === 'read') {
      this.typed.update((typed) => typed.slice(0, -1));
    }
  }

  protected confirm(): void {
    if (this.phase() !== 'playing' || this.step() !== 'read' || this.typed() === '') {
      return;
    }
    if (this.game.answerRead(Number(this.typed()))) {
      this.advance();
    } else {
      this.typed.set('');
      this.fail({ kind: 'read' }, 'Leggi il numero in tabella fino alla colonna richiesta.');
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.phase() !== 'playing') {
      return;
    }
    const step = this.step();
    if (/^\d$/.test(event.key)) {
      if (step === 'table') {
        this.fill(Number(event.key));
      } else if (step === 'read') {
        this.press(Number(event.key));
      }
    } else if (step === 'table' && (event.key === ' ' || event.key === '-')) {
      event.preventDefault();
      this.fill(null);
    } else if (step === 'read' && event.key === 'Backspace') {
      this.erase();
    } else if (step === 'read' && event.key === 'Enter') {
      event.preventDefault();
      this.confirm();
    }
  }

  private fail(shake: Shake, message: string): void {
    this.message.set(message);
    this.errors.set(this.game.errors);
    this.shaking.set(shake);
    clearTimeout(this.shakeId);
    this.shakeId = setTimeout(() => this.shaking.set(null), SHAKE_MS);
  }

  private advance(): void {
    this.message.set('');
    this.shaking.set(null);
    this.sync();
    if (this.game.isRoundComplete) {
      this.phase.set('solved');
    }
  }

  private beginRound(): void {
    this.value.set(this.game.round.value);
    this.digits.set([...this.game.round.digits]);
    this.read.set(this.game.round.read);
    this.roundNumber.set(this.game.roundNumber);
    this.typed.set('');
    this.message.set('');
    this.shaking.set(null);
    this.sync();
    this.phase.set('playing');
  }

  private sync(): void {
    this.step.set(this.game.step);
    this.filled.set(this.game.round.filled);
    this.currentPart.set(this.game.currentPart);
    this.foundValues.set(this.game.foundValues);
    this.options.set([...this.game.round.options]);
  }
}
