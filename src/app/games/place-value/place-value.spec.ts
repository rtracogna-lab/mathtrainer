import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlaceValueComponent } from './place-value';
import { digitValue, formatNumber, PlaceValueGame, ROUNDS } from './place-value.game';

describe('PlaceValueComponent', () => {
  let fixture: ComponentFixture<PlaceValueComponent>;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [PlaceValueComponent], providers: [provideRouter([])] }).compileComponents();
    fixture = TestBed.createComponent(PlaceValueComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.useRealTimers();
  });

  function element(): HTMLElement {
    return fixture.nativeElement;
  }

  function click(button: Element): void {
    (button as HTMLButtonElement).click();
    fixture.detectChanges();
  }

  function start(hard = false): PlaceValueGame {
    if (hard) {
      click(element().querySelectorAll('.mode-switch__option')[1]);
    }
    click(element().querySelector('.primary-button')!);
    return fixture.componentInstance['game'];
  }

  function key(label: string): Element {
    return Array.from(element().querySelectorAll('.keypad__key')).find((button) => button.textContent!.trim() === label)!;
  }

  function option(value: number): Element {
    return Array.from(element().querySelectorAll('.split-option')).find((button) => button.textContent!.trim() === formatNumber(value))!;
  }

  function fillTable(game: PlaceValueGame): void {
    game.round.digits.forEach((digit) => click(key(digit === null ? 'vuota' : String(digit))));
  }

  function solveRound(game: PlaceValueGame): void {
    fillTable(game);
    while (game.currentPart !== null) {
      const index = game.currentPart;
      click(option(digitValue(game.round.digits[index]!, index)));
    }
    const read = game.round.read;
    if (read) {
      String(read.answer).split('').forEach((digit) => click(key(digit)));
      click(key('OK'));
    }
  }

  it('shows the rules before starting', () => {
    expect(element().querySelector('.rules')).toBeTruthy();
    expect(element().querySelector('.place-table')).toBeNull();
  });

  it('shows the number and an empty table to fill', () => {
    const game = start();
    expect(element().querySelector('.split-number')!.textContent).toBe(formatNumber(game.round.value));
    expect(element().querySelectorAll('.split-cell').length).toBe(6);
    expect(element().querySelector('.split-cell--current')).toBe(element().querySelector('.split-cell'));
  });

  it('counts an error when a digit goes where the column should stay empty', () => {
    const game = start();
    const first = game.round.digits.findIndex((digit) => digit !== null);
    click(key(first === 0 ? 'vuota' : String(game.round.digits[first])));
    expect(element().querySelector('.game-info')!.textContent).toContain('Errori: 1');
    expect(element().querySelector('.split-cell--shake')).toBeTruthy();
    expect(element().querySelector('.place-message--error')).toBeTruthy();
  });

  it('after the table asks the value of each digit and builds the sum', () => {
    const game = start();
    fillTable(game);
    expect(element().querySelector('.split-question')).toBeTruthy();
    while (game.currentPart !== null) {
      const index = game.currentPart;
      click(option(digitValue(game.round.digits[index]!, index)));
    }
    const sum = game.foundValues.map(formatNumber).join(' + ');
    const text = (value: string) => value.replace(/\s+/g, '');
    expect(text(element().querySelector('.split-sum')!.textContent!)).toBe(text(`${formatNumber(game.round.value)} = ${sum}`));
    expect(element().querySelector('.split-done')).toBeTruthy();
  });

  it('shows three stars after all the numbers without mistakes', () => {
    const game = start(true);
    for (let round = 1; round <= ROUNDS; round += 1) {
      solveRound(game);
      click(element().querySelector('.place-solved .primary-button')!);
    }
    expect(element().querySelector('h2')!.textContent).toContain('Numeri scomposti');
    expect(element().querySelectorAll('.place-stars__off').length).toBe(0);
  });
});
