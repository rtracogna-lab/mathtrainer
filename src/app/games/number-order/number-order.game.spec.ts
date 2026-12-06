import { describe, expect, it } from 'vitest';
import { NumberOrderGame, ROUNDS, sortNumbers } from './number-order.game';

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function nonZeroDigits(value: number): string {
  return String(value).replace(/0/g, '').split('').sort().join('');
}

describe('sortNumbers', () => {
  it('orders the numbers of the workbook', () => {
    expect(sortNumbers([20120, 120200, 200120, 12200, 22100], 'desc')).toEqual([200120, 120200, 22100, 20120, 12200]);
    expect(sortNumbers([300700, 30070, 37000, 70300], 'asc')).toEqual([30070, 37000, 70300, 300700]);
  });
});

describe('NumberOrderGame', () => {
  it('in easy mode shows 5 different numbers of 3 to 6 digits', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const game = new NumberOrderGame({ easy: true }, seeded(seed));
      const numbers = game.round.numbers;
      expect(new Set(numbers).size).toBe(5);
      numbers.forEach((value) => {
        expect(value).toBeGreaterThanOrEqual(100);
        expect(value).toBeLessThanOrEqual(999999);
      });
    }
  });

  it('in hard mode shows 7 lookalikes made of the same digits and zeros', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const game = new NumberOrderGame({}, seeded(seed));
      const numbers = game.round.numbers;
      expect(new Set(numbers).size).toBe(7);
      const digits = nonZeroDigits(numbers[0]);
      numbers.forEach((value) => {
        expect(String(value).length).toBeGreaterThanOrEqual(5);
        expect(String(value).length).toBeLessThanOrEqual(6);
        expect(nonZeroDigits(value)).toBe(digits);
      });
    }
  });

  it('alternates the direction, starting from the greatest', () => {
    const game = new NumberOrderGame({}, seeded(3));
    expect(game.round.direction).toBe('desc');
    game.sorted.forEach((value) => game.choose(value));
    game.nextRound();
    expect(game.round.direction).toBe('asc');
  });

  it('accepts only the next number of the row', () => {
    const game = new NumberOrderGame({}, seeded(5));
    const [first, second] = game.sorted;
    expect(game.choose(second)).toBe(false);
    expect(game.errors).toBe(1);
    expect(game.choose(first)).toBe(true);
    expect(game.choose(first)).toBe(false);
    expect(game.errors).toBe(1);
    expect(game.expected).toBe(second);
  });

  it('lasts a fixed number of rounds', () => {
    const game = new NumberOrderGame({ easy: true }, seeded(8));
    for (let round = 1; round <= ROUNDS; round += 1) {
      expect(game.isOver).toBe(false);
      game.sorted.forEach((value) => expect(game.choose(value)).toBe(true));
      expect(game.isRoundComplete).toBe(true);
      expect(game.nextRound()).toBe(round < ROUNDS);
    }
    expect(game.isOver).toBe(true);
    expect(game.errors).toBe(0);
  });
});
