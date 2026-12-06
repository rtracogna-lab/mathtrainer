import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EquivalencesComponent } from './equivalences';
import { EquivalencesGame, QUESTIONS } from './equivalences.game';

describe('EquivalencesComponent', () => {
  let fixture: ComponentFixture<EquivalencesComponent>;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [EquivalencesComponent], providers: [provideRouter([])] }).compileComponents();
    fixture = TestBed.createComponent(EquivalencesComponent);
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

  function start(hard = false): EquivalencesGame {
    if (hard) {
      click(element().querySelectorAll('.mode-switch__option')[1]);
    }
    click(element().querySelector('.primary-button')!);
    return fixture.componentInstance['game'];
  }

  function type(value: number): void {
    const keys = Array.from(element().querySelectorAll('.keypad__key'));
    for (const digit of String(value)) {
      click(keys.find((key) => key.textContent!.trim() === digit)!);
    }
    click(keys.find((key) => key.textContent!.trim() === 'OK')!);
  }

  it('shows the rules before starting', () => {
    expect(element().querySelector('.rules')).toBeTruthy();
    expect(element().querySelector('.eq-question')).toBeNull();
  });

  it('shows the question with the number written in the table', () => {
    const game = start();
    const { from, to } = game.question;
    expect(element().querySelector('.eq-question')!.textContent).toContain(`${from} =`);
    expect(element().querySelector('.eq-question')!.textContent).toContain(to);
    const cells = Array.from(element().querySelectorAll('.eq-table__cell')).map((cell) => cell.textContent!.trim()).join('');
    expect(cells).toBe(String(game.question.amount * 10 ** ['u', 'da', 'h', 'uk', 'dak', 'hk'].indexOf(from)));
  });

  it('hides the table in hard mode until a mistake', () => {
    const game = start(true);
    expect(element().querySelector('.eq-table')).toBeNull();
    type(game.question.answer + 1);
    expect(element().querySelector('.game-info')!.textContent).toContain('Errori: 1');
    expect(element().querySelector('.eq-answer--shake')).toBeTruthy();
    expect(element().querySelector('.eq-table')).toBeTruthy();
  });

  it('highlights the digits to read after the right answer, then goes on', () => {
    const game = start();
    const answer = game.question.answer;
    type(answer);
    expect(element().querySelector('.eq-solved')!.textContent).toContain('Giusto');
    const read = Array.from(element().querySelectorAll('.eq-table__cell--read')).map((cell) => cell.textContent!.trim()).join('');
    expect(read).toBe(String(answer));
    vi.advanceTimersByTime(1500);
    fixture.detectChanges();
    expect(element().querySelector('.game-bonus')!.textContent).toContain('2');
    expect(element().querySelector('.keypad')).toBeTruthy();
  });

  it('accepts answers typed on the keyboard', () => {
    const game = start();
    for (const key of [...String(game.question.answer), 'Enter']) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key }));
    }
    fixture.detectChanges();
    expect(game.solved).toBe(true);
  });

  it('shows three stars after all the questions without mistakes', () => {
    const game = start(true);
    for (let question = 1; question <= QUESTIONS; question += 1) {
      type(game.question.answer);
      vi.advanceTimersByTime(1500);
      fixture.detectChanges();
    }
    expect(element().querySelector('h2')!.textContent).toContain('Equivalenze completate');
    expect(element().querySelectorAll('.place-stars__off').length).toBe(0);
  });
});
