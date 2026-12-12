import { describe, expect, it } from 'vitest';
import { digitValue, formatNumber, numberToWords, PLACES, PlaceValueGame, ROUNDS } from './place-value.game';

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}


describe('numberToWords', () => {
  it('writes the numbers of the workbook in words', () => {
    expect(numberToWords(131987)).toBe('centotrentunomilanovecentottantasette');
    expect(numberToWords(27639)).toBe('ventisettemilaseicentotrentanove');
    expect(numberToWords(204309)).toBe('duecentoquattromilatrecentonove');
    expect(numberToWords(740005)).toBe('settecentoquarantamilacinque');
    expect(numberToWords(817400)).toBe('ottocentodiciassettemilaquattrocento');
  });

  it('handles mille, the accent on tré and the dropped vowels', () => {
    expect(numberToWords(1648)).toBe('milleseicentoquarantotto');
    expect(numberToWords(3)).toBe('tre');
    expect(numberToWords(23)).toBe('ventitré');
    expect(numberToWords(3103)).toBe('tremilacentotré');
    expect(numberToWords(108)).toBe('centotto');
    expect(numberToWords(21000)).toBe('ventunomila');
  });
});

describe('formatNumber', () => {
  it('separates the classes with a space', () => {
    expect(formatNumber(107867)).toBe('107 867');
    expect(formatNumber(865)).toBe('865');
  });
});

function solve(game: PlaceValueGame): void {
  game.round.digits.forEach((digit) => game.fillCell(digit));
  while (game.currentPart !== null) {
    const index = game.currentPart;
    game.chooseValue(digitValue(game.round.digits[index]!, index));
  }
  if (game.round.read) {
    game.answerRead(game.round.read.answer);
  }
}

describe('digitValue', () => {
  it('gives the value of a digit in its column', () => {
    expect(digitValue(7, 1)).toBe(70000);
    expect(digitValue(3, 4)).toBe(30);
    expect(digitValue(2, 5)).toBe(2);
  });
});

describe('PlaceValueGame', () => {
  it('in easy mode shows numbers of 4 or 5 digits without zeros and no reading step', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const game = new PlaceValueGame({ easy: true }, seeded(seed));
      const digits = String(game.round.value);
      expect(digits.length).toBeGreaterThanOrEqual(4);
      expect(digits.length).toBeLessThanOrEqual(5);
      expect(digits).not.toContain('0');
      expect(game.round.read).toBeNull();
      expect(game.round.digits.filter((digit) => digit === null).length).toBe(6 - digits.length);
    }
  });

  it('in hard mode shows numbers of 5 or 6 digits with zeros and a reading with a rest', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const game = new PlaceValueGame({}, seeded(seed));
      const digits = String(game.round.value);
      const zeros = digits.split('').filter((digit) => digit === '0').length;
      expect(digits.length).toBeGreaterThanOrEqual(5);
      expect(zeros).toBeGreaterThanOrEqual(1);
      expect(zeros).toBeLessThanOrEqual(2);
      expect(game.round.parts.length).toBe(digits.length - zeros);
      const read = game.round.read;
      if (read) {
        const size = 10 ** (5 - PLACES.indexOf(read.place));
        expect(read.answer * size + read.rest).toBe(game.round.value);
        expect(read.rest).toBeGreaterThan(0);
        expect(read.place).not.toBe('u');
      }
    }
  });

  it('fills the table left to right, leaving the leading columns empty', () => {
    const game = new PlaceValueGame({ easy: true }, seeded(3));
    const first = game.round.digits.findIndex((digit) => digit !== null);
    expect(first).toBeGreaterThan(0);
    expect(game.fillCell(game.round.digits[first])).toBe(false);
    expect(game.errors).toBe(1);
    for (let index = 0; index < first; index += 1) {
      expect(game.fillCell(null)).toBe(true);
    }
    game.round.digits.slice(game.round.filled).forEach((digit) => {
      expect(game.fillCell(null)).toBe(false);
      expect(game.fillCell(digit)).toBe(true);
    });
    expect(game.step).toBe('values');
  });

  it('asks the value of each non-zero digit among four choices', () => {
    const game = new PlaceValueGame({}, seeded(9));
    game.round.digits.forEach((digit) => game.fillCell(digit));
    const errors = game.errors;
    const values: number[] = [];
    while (game.currentPart !== null) {
      const index = game.currentPart;
      const right = digitValue(game.round.digits[index]!, index);
      expect(game.round.options).toHaveLength(4);
      expect(game.round.options).toContain(right);
      const wrong = game.round.options.find((option) => option !== right)!;
      expect(game.chooseValue(wrong)).toBe(false);
      expect(game.chooseValue(right)).toBe(true);
      values.push(right);
    }
    expect(game.errors).toBe(errors + values.length);
    expect(values.reduce((sum, value) => sum + value, 0)).toBe(game.round.value);
    expect(game.foundValues).toEqual(values);
  });

  it('lasts a fixed number of rounds', () => {
    const game = new PlaceValueGame({}, seeded(11));
    for (let round = 1; round < ROUNDS; round += 1) {
      solve(game);
      expect(game.isOver).toBe(false);
      expect(game.nextRound()).toBe(true);
    }
    solve(game);
    expect(game.errors).toBe(0);
    expect(game.isOver).toBe(true);
    expect(game.nextRound()).toBe(false);
  });
});
