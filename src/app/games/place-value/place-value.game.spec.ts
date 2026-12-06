import { describe, expect, it } from 'vitest';
import { formatNumber, numberToWords, PLACES, PlaceValueGame, ROUNDS } from './place-value.game';

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function solve(game: PlaceValueGame): void {
  game.round.cards.forEach((card) => game.placeCard(card, card.place));
  game.zeroPlaces.forEach((place) => game.placeZero(place));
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

describe('PlaceValueGame', () => {
  it('in easy mode asks for numbers of 3 to 5 digits without zeros, shuffled', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const game = new PlaceValueGame({ easy: true }, seeded(seed));
      const digits = String(game.round.value);
      expect(digits.length).toBeGreaterThanOrEqual(3);
      expect(digits.length).toBeLessThanOrEqual(5);
      expect(digits).not.toContain('0');
      expect(game.round.cards.length).toBe(digits.length);
      expect(game.round.cards.map((card) => card.place)).not.toEqual(PLACES.slice(6 - digits.length));
    }
  });

  it('in hard mode asks for numbers of 4 to 6 digits with one or two zeros', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const game = new PlaceValueGame({}, seeded(seed));
      const digits = String(game.round.value);
      const zeros = digits.split('').filter((digit) => digit === '0').length;
      expect(digits.length).toBeGreaterThanOrEqual(4);
      expect(digits.length).toBeLessThanOrEqual(6);
      expect(zeros).toBeGreaterThanOrEqual(1);
      expect(zeros).toBeLessThanOrEqual(2);
      expect(game.zeroPlaces.length).toBe(zeros);
    }
  });

  it('accepts a card only in its own column', () => {
    const game = new PlaceValueGame({ easy: true }, seeded(4));
    const card = game.round.cards[0];
    const wrong = PLACES.find((place) => place !== card.place)!;
    expect(game.placeCard(card, wrong)).toBe('wrong-column');
    expect(game.errors).toBe(1);
    expect(game.placeCard(card, card.place)).toBe('ok');
    expect(card.placed).toBe(true);
    expect(game.placeCard(card, card.place)).toBe('taken');
    expect(game.errors).toBe(1);
  });

  it('accepts zeros only in the empty columns after the first digit', () => {
    const game = new PlaceValueGame({}, seeded(7));
    const first = 6 - String(game.round.value).length;
    if (first > 0) {
      expect(game.placeZero(PLACES[0])).toBe('leading-zero');
    }
    const cardPlace = game.round.cards[0].place;
    expect(game.placeZero(cardPlace)).toBe('wrong-column');
    const errors = game.errors;
    game.round.cards.forEach((card) => game.placeCard(card, card.place));
    expect(game.isRoundComplete).toBe(false);
    game.zeroPlaces.forEach((place) => expect(game.placeZero(place)).toBe('ok'));
    expect(game.isRoundComplete).toBe(true);
    expect(game.errors).toBe(errors);
    expect(Number(game.round.columns.slice(first).join(''))).toBe(game.round.value);
  });

  it('lasts a fixed number of rounds', () => {
    const game = new PlaceValueGame({}, seeded(11));
    for (let round = 1; round < ROUNDS; round += 1) {
      solve(game);
      expect(game.isOver).toBe(false);
      expect(game.nextRound()).toBe(true);
    }
    solve(game);
    expect(game.isOver).toBe(true);
    expect(game.nextRound()).toBe(false);
  });
});
