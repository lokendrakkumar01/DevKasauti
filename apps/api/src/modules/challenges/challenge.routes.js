import { Router } from 'express';
import { findChallenge, getChallengeFacets, listChallenges, parseChallengeFilters } from './challenge.service.js';

export const challengeRouter = Router();

challengeRouter.get('/', (req, res) => {
  const parsed = parseChallengeFilters(new URLSearchParams(req.query));
  if (parsed.error) {
    return res.status(400).json({ success: false, error: { code: 'INVALID_FILTER', message: parsed.error } });
  }

  const items = listChallenges(parsed.filters);
  return res.json({
    success: true,
    data: {
      items,
      total: items.length,
      facets: getChallengeFacets(),
      sampleData: true,
    },
  });
});

challengeRouter.get('/:slug', (req, res) => {
  const challenge = findChallenge(req.params.slug);
  if (!challenge) {
    return res.status(404).json({ success: false, error: { code: 'CHALLENGE_NOT_FOUND', message: 'Challenge was not found.' } });
  }

  return res.json({ success: true, data: challenge });
});
