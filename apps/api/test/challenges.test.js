import test from 'node:test';
import assert from 'node:assert/strict';
import { findChallenge, getChallengeFacets, listChallenges, parseChallengeFilters } from '../src/modules/challenges/challenge.service.js';

test('challenge catalog includes explicitly labelled sample challenges', () => {
  const parsed = parseChallengeFilters(new URLSearchParams());
  assert.equal(parsed.error, undefined);
  const items = listChallenges(parsed.filters);
  assert.equal(items.length, 4);
  assert.ok(items.every((item) => item.sampleData === true));
});

test('search, difficulty, and skill filters can be combined', () => {
  const parsed = parseChallengeFilters(new URLSearchParams({ q: 'task', difficulty: 'Intermediate', skill: 'MongoDB' }));
  assert.deepEqual(listChallenges(parsed.filters).map(({ slug }) => slug), ['taskflow-api']);
});

test('effort sort orders challenges from shortest to longest', () => {
  const parsed = parseChallengeFilters(new URLSearchParams({ sort: 'effort-asc' }));
  assert.deepEqual(listChallenges(parsed.filters).map(({ effortHours }) => effortHours), [5, 6, 8, 12]);
});

test('invalid filters return a validation message', () => {
  assert.match(parseChallengeFilters(new URLSearchParams({ difficulty: 'Expert' })).error, /Difficulty/);
  assert.match(parseChallengeFilters(new URLSearchParams({ q: 'x'.repeat(81) })).error, /80 characters/);
  assert.match(parseChallengeFilters(new URLSearchParams({ skill: 'No such skill' })).error, /available skill/);
  assert.match(parseChallengeFilters(new URLSearchParams({ sort: 'random' })).error, /Sort/);
});

test('challenge detail and filter facets resolve consistently', () => {
  assert.equal(findChallenge('campus-events')?.title, 'Create a campus event discovery page');
  assert.equal(findChallenge('missing'), null);
  assert.deepEqual(getChallengeFacets().difficulties, ['Beginner', 'Intermediate', 'Advanced']);
  assert.ok(getChallengeFacets().skills.includes('MongoDB'));
});
