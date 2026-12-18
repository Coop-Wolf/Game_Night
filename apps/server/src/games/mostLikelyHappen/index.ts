import { getMostLikelyHappenScenarios } from '../../db/content.js';
import { createRankingGameModule } from '../rankingGame/engine.js';

export const mostLikelyHappenGame = createRankingGameModule({
  id: 'most-likely-happen',
  name: 'Most Likely To Happen',
  description:
    'Rank 5 scenarios from most likely to least likely to happen to you, then predict how your friends ranked theirs.',
  rankLabels: [
    'Most Likely',
    '2nd Most Likely',
    'Middle',
    '2nd Least Likely',
    'Least Likely',
  ],
  getScenarioPool: getMostLikelyHappenScenarios,
});
