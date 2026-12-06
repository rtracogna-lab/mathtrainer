import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatNumber } from '../place-value/place-value.game';
import { NumberOrderComponent } from './number-order';
import { NumberOrderGame, ROUNDS } from './number-order.game';

describe('NumberOrderComponent', () => {
  let fixture: ComponentFixture<NumberOrderComponent>;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [NumberOrderComponent], providers: [provideRouter([])] }).compileComponents();
    fixture = TestBed.createComponent(NumberOrderComponent);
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

  function start(hard = false): NumberOrderGame {
    if (hard) {
      click(element().querySelectorAll('.mode-switch__option')[1]);
    }
    click(element().querySelector('.primary-button')!);
    return fixture.componentInstance['game'];
  }

  function tap(value: number): void {
    const buttons = Array.from(element().querySelectorAll('.order-number'));
    click(buttons.find((button) => button.textContent!.trim() === formatNumber(value))!);
  }

  it('shows the rules before starting', () => {
    expect(element().querySelector('.rules')).toBeTruthy();
    expect(element().querySelector('.order-row')).toBeNull();
  });

  it('shows the numbers and an empty row', () => {
    start(true);
    expect(element().querySelectorAll('.order-number').length).toBe(7);
    expect(element().querySelectorAll('.order-row__slot--empty').length).toBe(7);
    expect(element().querySelector('.order-goal')!.textContent).toContain('maggiore');
  });

  it('counts an error when the wrong number is tapped', () => {
    const game = start();
    tap(game.sorted[1]);
    expect(element().querySelector('.game-info')!.textContent).toContain('Errori: 1');
    expect(element().querySelector('.order-number--shake')).toBeTruthy();
    expect(element().querySelector('.place-message--error')!.textContent).toContain('più grande');
  });

  it('moves the right number into the row', () => {
    const game = start();
    const first = game.sorted[0];
    tap(first);
    expect(element().querySelector('.order-row__slot')!.textContent).toBe(formatNumber(first));
    expect(element().querySelectorAll('.order-row__slot--empty').length).toBe(4);
  });

  it('shows three stars after all the rounds without mistakes', () => {
    const game = start(true);
    for (let round = 1; round <= ROUNDS; round += 1) {
      game.sorted.slice().forEach((value) => tap(value));
      expect(element().querySelectorAll('.order-row__sign')[0].textContent).toBe(round % 2 === 1 ? '>' : '<');
      click(element().querySelector('.place-solved .primary-button')!);
    }
    expect(element().querySelector('h2')!.textContent).toContain('Tutto in fila');
    expect(element().querySelectorAll('.place-stars__off').length).toBe(0);
  });
});
