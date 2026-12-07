import { challengeDifficulties, challengeSkills, challenges } from './challenge.data.js';

const SORTS = new Set(['recommended', 'title-asc', 'effort-asc', 'effort-desc']);

export function parseChallengeFilters(searchParams) {
  const q = (searchParams.get('q') ?? '').trim();
  const difficulty = (searchParams.get('difficulty') ?? '').trim();
  const skill = (searchParams.get('skill') ?? '').trim();
  const sort = (searchParams.get('sort') ?? 'recommended').trim();

  if (q.length > 80) return { error: 'Search must be 80 characters or fewer.' };
  if (difficulty && !challengeDifficulties.includes(difficulty)) return { error: 'Difficulty must be Beginner, Intermediate, or Advanced.' };
  if (skill && !challengeSkills.includes(skill)) return { error: 'Choose a skill from the available skill list.' };
  if (!SORTS.has(sort)) return { error: 'Sort must be recommended, title-asc, effort-asc, or effort-desc.' };

  return { filters: { q: q.toLocaleLowerCase(), difficulty, skill, sort } };
}

export function listChallenges(filters) {
  const result = challenges.filter((challenge) => {
    const matchesQuery = !filters.q || `${challenge.title} ${challenge.summary} ${challenge.skills.join(' ')}`.toLocaleLowerCase().includes(filters.q);
    const matchesDifficulty = !filters.difficulty || challenge.difficulty === filters.difficulty;
    const matchesSkill = !filters.skill || challenge.skills.includes(filters.skill);
    return matchesQuery && matchesDifficulty && matchesSkill;
  });

  if (filters.sort === 'title-asc') result.sort((a, b) => a.title.localeCompare(b.title));
  if (filters.sort === 'effort-asc') result.sort((a, b) => a.effortHours - b.effortHours);
  if (filters.sort === 'effort-desc') result.sort((a, b) => b.effortHours - a.effortHours);

  return result;
}

export function findChallenge(slug) {
  return challenges.find((challenge) => challenge.slug === slug) ?? null;
}

export function getChallengeFacets() {
  return { difficulties: [...challengeDifficulties], skills: [...challengeSkills] };
}
