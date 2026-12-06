import { describe, expect, it } from 'vitest';
import { placeIndex } from '../place-value/place-value.game';
import { EquivalencesGame, placeValue, QUESTIONS, totalUnits } from './equivalences.game';

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

describe('placeValue', () => {
  it('gives the value of each column', () => {
    expect(placeValue('hk')).toBe(100000);
    expect(placeValue('dak')).toBe(10000);
    expect(placeValue('h')).toBe(100);
    expect(placeValue('u')).toBe(1);
  });
});

describe('EquivalencesGame', () => {
  it('asks correct equivalences that fit in the table', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const game = new EquivalencesGame({}, seeded(seed));
      for (let question = 1; question <= QUESTIONS; question += 1) {
        const { amount, from, to, answer } = game.question;
        expect(Number.isInteger(answer)).toBe(true);
        expect(answer).toBeGreaterThanOrEqual(1);
        expect(amount * placeValue(from)).toBe(answer * placeValue(to));
        expect(totalUnits(game.question)).toBeLessThanOrEqual(999999);
        expect(from).not.toBe(to);
        game.answer(answer);
        game.nextQuestion();
      }
    }
  });

  it('in easy mode only goes towards smaller units, never from hk', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const { from, to } = new EquivalencesGame({ easy: true }, seeded(seed)).question;
      expect(from).not.toBe('hk');
      expect(placeIndex(to)).toBeGreaterThan(placeIndex(from));
    }
  });

  it('in hard mode also goes towards bigger units', () => {
    const directions = new Set<boolean>();
    const game = new EquivalencesGame({}, seeded(2));
    for (let question = 1; question <= QUESTIONS; question += 1) {
      directions.add(placeIndex(game.question.to) > placeIndex(game.question.from));
      game.answer(game.question.answer);
      game.nextQuestion();
    }
    expect(directions.size).toBe(2);
  });

  it('counts wrong answers until the right one', () => {
    const game = new EquivalencesGame({}, seeded(4));
    expect(game.answer(game.question.answer + 1)).toBe(false);
    expect(game.errors).toBe(1);
    expect(game.questionErrors).toBe(1);
    expect(game.answer(game.question.answer)).toBe(true);
    expect(game.answer(game.question.answer)).toBe(false);
    expect(game.errors).toBe(1);
    game.nextQuestion();
    expect(game.questionErrors).toBe(0);
  });

  it('lasts a fixed number of questions', () => {
    const game = new EquivalencesGame({ easy: true }, seeded(6));
    for (let question = 1; question <= QUESTIONS; question += 1) {
      expect(game.isOver).toBe(false);
      game.answer(game.question.answer);
      expect(game.nextQuestion()).toBe(question < QUESTIONS);
    }
    expect(game.isOver).toBe(true);
  });
});
