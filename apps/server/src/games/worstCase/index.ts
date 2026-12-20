import { getWorstCaseScenarios } from '../../db/content.js';
import { createRankingGameModule } from '../rankingGame/engine.js';

export const worstCaseGame = createRankingGameModule({
  id: 'worst-case',
  name: 'Worst Case Scenario',
  description:
    'Rank 5 disasters from worst to least bad, then predict how your friends ranked theirs.',
  rankLabels: [
    'Absolute Worst',
    '2nd Worst',
    'Middle',
    '2nd Least Bad',
    'Least Bad',
  ],
  packs: [
    { id: 'base', label: 'Standard' },
    { id: 'adults', label: 'Adults' },
  ],
  getScenarioPool: getWorstCaseScenarios,
});
