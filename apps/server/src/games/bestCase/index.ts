import { getBestCaseScenarios } from '../../db/content.js';
import { createRankingGameModule } from '../rankingGame/engine.js';

export const bestCaseGame = createRankingGameModule({
  id: 'best-case',
  name: 'Best Case Scenario',
  description:
    'Rank 5 dream outcomes from best to least desirable, then predict how your friends ranked theirs.',
  rankLabels: [
    'Best Outcome',
    '2nd Best',
    'Middle',
    '2nd Least Desirable',
    'Least Desirable',
  ],
  getScenarioPool: getBestCaseScenarios,
});
