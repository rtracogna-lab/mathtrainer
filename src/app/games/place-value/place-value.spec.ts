import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlaceValueComponent } from './place-value';
import { Place, PlaceValueGame, PLACES, ROUNDS } from './place-value.game';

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

  function column(place: Place): Element {
    return element().querySelectorAll('.place-table__cell')[PLACES.indexOf(place)];
  }

  function solveRound(game: PlaceValueGame): void {
    game.round.cards.forEach((card, index) => {
      click(element().querySelectorAll('.place-card')[index]);
      click(column(card.place));
    });
    for (const place of game.zeroPlaces) {
      click(element().querySelector('.place-card--zero')!);
      click(column(place));
    }
  }

  it('shows the rules before starting', () => {
    expect(element().querySelector('.rules')).toBeTruthy();
    expect(element().querySelector('.place-table')).toBeNull();
  });

  it('shows the shuffled cards and the six columns', () => {
    const game = start();
    const labels = Array.from(element().querySelectorAll('.place-card:not(.place-card--zero)')).map((card) => card.textContent!.replace(/\s+/g, ' ').trim());
    expect(labels).toEqual(game.round.cards.map((card) => `${card.digit} ${card.place}`));
    expect(element().querySelectorAll('.place-table__cell').length).toBe(6);
    expect(element().querySelector('.place-card--selected')).toBe(element().querySelector('.place-card'));
  });

  it('counts an error when a card goes in the wrong column', () => {
    const game = start();
    const card = game.round.cards[0];
    click(column(PLACES.find((place) => place !== card.place)!));
    expect(element().querySelector('.game-info')!.textContent).toContain('Errori: 1');
    expect(element().querySelector('.place-table__cell--shake')).toBeTruthy();
    expect(element().querySelector('.place-message--error')).toBeTruthy();
  });

  it('writes the digit in its column and selects the next card', () => {
    const game = start();
    const [first] = game.round.cards;
    click(column(first.place));
    expect(column(first.place).textContent!.trim()).toBe(String(first.digit));
    expect(element().querySelectorAll('.place-card')[0].hasAttribute('disabled')).toBe(true);
    expect(element().querySelector('.place-card--selected')).toBe(element().querySelectorAll('.place-card')[1]);
  });

  it('asks for the missing zeros, then shows the number in words', () => {
    const game = start(true);
    game.round.cards.forEach((card, index) => {
      click(element().querySelectorAll('.place-card')[index]);
      click(column(card.place));
    });
    expect(element().querySelector('.place-message')!.textContent).toContain('colonne vuote');
    expect(element().querySelector('.place-card--zero')!.classList).toContain('place-card--selected');
    for (const place of game.zeroPlaces) {
      click(column(place));
    }
    expect(element().querySelector('.place-solved__number')!.textContent).toBe(String(game.round.value).replace(/\B(?=(\d{3})+(?!\d))/g, ' '));
    expect(element().querySelector('.place-solved__words')!.textContent!.length).toBeGreaterThan(0);
  });

  it('shows three stars after all the numbers without mistakes', () => {
    const game = start(true);
    for (let round = 1; round <= ROUNDS; round += 1) {
      solveRound(game);
      click(element().querySelector('.place-solved .primary-button')!);
    }
    expect(element().querySelector('h2')!.textContent).toContain('Numeri ricomposti');
    expect(element().querySelectorAll('.place-stars__off').length).toBe(0);
  });
});
