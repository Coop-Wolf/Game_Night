# Mini-Game Development Specification: Worst Case, Best Case & Most Likely

## 1. Project Overview

Develop three new ranking-based multiplayer mini-games within the existing Jackbox-style application:

1. **Worst Case Scenario**
2. **Best Case Scenario**
3. **Most Likely**

All three games will use the same core game engine, multiplayer infrastructure, ranking mechanics, prediction mechanics, and scoring system. The primary differences between the games will be their scenario prompts and ranking instructions.

The existing application's UI, room system, player management, and connection infrastructure have already been established. **Do not redesign the existing application UI or replace existing multiplayer functionality.** Integrate these games into the current application and reuse existing components and architecture wherever possible.

The objective is to create a fun, competitive party game that tests how well players understand one another's opinions, priorities, and personalities.

---

# 2. Game Modes

### Game Mode 1: Worst Case Scenario

Players receive five different hypothetical scenarios and must rank them from worst to least bad.

**Ranking instructions:**
- Position 1: The absolute worst scenario.
- Position 2: Second worst.
- Position 3: Middle.
- Position 4: Second least bad.
- Position 5: Least bad.

Example scenarios:
- Losing your job unexpectedly.
- Getting stranded in another country.
- Having your house flood.
- Accidentally sending an embarrassing text to your boss.
- Losing your phone for an entire month.

Players should rank these based on their personal perception of how undesirable each situation would be.

### Game Mode 2: Best Case Scenario

Players receive five different hypothetical opportunities or positive outcomes and rank them from best to least desirable.

**Ranking instructions:**
- Position 1: The best possible outcome.
- Position 2: Second best.
- Position 3: Middle.
- Position 4: Second least desirable.
- Position 5: Least desirable.

Example scenarios:
- Winning $10 million.
- Getting your dream job.
- Being able to travel anywhere for free.
- Owning your dream home.
- Retiring at age 30.

Players rank these based on what they personally value most.

### Game Mode 3: Most Likely

Players receive five different scenarios describing things they might personally do, experience, or encounter.

They must rank the scenarios based on how likely they believe they are to happen to them.

**Ranking instructions:**
- Position 1: Most likely to happen.
- Position 2: Second most likely.
- Position 3: Middle.
- Position 4: Second least likely.
- Position 5: Least likely.

Example scenarios:
- Accidentally falling asleep during a movie.
- Forgetting someone's birthday.
- Getting lost despite having GPS.
- Becoming unexpectedly famous.
- Starting a business without a plan.

Players should evaluate each scenario based on their own personality, habits, and circumstances.

---

# 3. Scenario Database and Content Generation

A major requirement is creating a large, varied collection of scenarios for each game mode.

**Generate 500 unique scenarios for EACH game mode.**

Total required: 1,500 scenarios.

### Scenario distribution

| Game mode | Required scenarios |
|---|---:|
| Worst Case Scenario | 500 |
| Best Case Scenario | 500 |
| Most Likely | 500 |
| **Total** | **1,500** |

### Scenario quality requirements

All scenarios should be:
- Unique within their respective game mode.
- Easy to understand without additional explanation.
- Interesting and entertaining to rank.
- Short enough to comfortably display on a phone.
- Appropriate for a general adult audience.
- Written to encourage different opinions among players.
- Varied enough that players do not feel like they are answering the same questions repeatedly.

Avoid:
- Reworded duplicates.
- Scenarios with obvious or universally agreed-upon rankings.
- Overly complicated hypothetical situations.
- Questions requiring specialized knowledge.
- Scenarios that are excessively similar to one another.
- Prompts that depend on another scenario to make sense.

### Scenario variety

Do not create separate selectable categories for players. All prompts should be mixed together within their respective game mode.

However, internally, generate a good variety of subjects.

For example:

**Worst Case Scenario:**
- Financial problems.
- Accidents and disasters.
- Embarrassing situations.
- Travel problems.
- Career problems.
- Social situations.
- Relationship problems.
- Unexpected life events.
- Technology failures.
- Ridiculous hypothetical situations.

**Best Case Scenario:**
- Financial opportunities.
- Career success.
- Travel opportunities.
- Personal achievements.
- Relationships and family.
- Luxury experiences.
- Unexpected opportunities.
- Freedom and convenience.
- Personal goals.
- Extraordinary hypothetical situations.

**Most Likely:**
- Everyday habits.
- Funny and embarrassing situations.
- Social behavior.
- Travel and adventure.
- Personality traits.
- Unusual experiences.
- Career and financial decisions.
- Ridiculous hypotheticals.
- Unexpected situations.
- Personal tendencies.

These are internal content guidelines only. Players should never have to select a category.

### Database implementation

Store scenarios in the application's database rather than generating them dynamically during gameplay.

Each scenario should have:
- A unique ID.
- Scenario text.
- Associated game mode.
- Active/inactive status if needed.

Use the existing database technology and architecture.

Before inserting scenarios, check for duplicates and ensure each game mode contains exactly 500 active, usable scenarios.

---

# 4. Game Flow and Multiplayer Mechanics

### Phase 1: Game initialization

When the host starts one of the three game modes:

1. Retrieve the active scenario pool for the selected game mode.
2. Randomly select five scenarios for each player.
3. Ensure no player receives duplicate scenarios.
4. Avoid scenario overlap between players during the same game whenever enough unused scenarios are available.
5. Randomize the initial order of each player's five scenarios.
6. Start the ranking phase.

Each player must receive their own unique set of five scenarios.

**Important:** A player's original five scenarios must remain associated with that player throughout the entire game. Do not generate a new set of scenarios when other players are predicting their ranking.

### Phase 2: Ranking phase

Each player independently ranks their five assigned scenarios.

Players should not be able to see other players' rankings or selections.

**Timer: 30 seconds.**

The ranking timer should:
- Begin when the ranking phase starts.
- Be synchronized across all connected players.
- Display the remaining time.
- Automatically lock submitted rankings.
- Prevent changes after submission.

When the timer expires:
- Lock any completed positions.
- Randomly place all remaining unranked scenarios into the remaining positions.
- Automatically submit the completed ranking.

If a player finishes early, their ranking should be locked immediately.

Once all players have submitted or the timer has expired, advance to the prediction phase.

### Phase 3: Prediction phase

Every player will have their original ranking predicted by the other players.

For example, in a game with five players:

- Player 1's ranking is predicted by Players 2–5.
- Player 2's ranking is predicted by Players 1, 3, 4, and 5.
- Player 3's ranking is predicted by Players 1, 2, 4, and 5.
- Continue until every player has had their ranking predicted.

For each prediction turn:

1. Select the player whose ranking is being predicted.
2. Display that player's original five scenarios to all other players.
3. Each other player independently arranges those five scenarios in the order they believe the selected player originally ranked them.
4. Players submit their predictions privately.
5. No player can see another player's prediction before the reveal.
6. Advance when everyone has submitted or the timer expires.

**Prediction timer: 30 seconds.**

The timer must be synchronized across all participating players.

When the prediction timer expires:
- Lock any completed positions.
- Randomly place all remaining unranked scenarios into the remaining positions.
- Automatically submit each incomplete prediction.
- Proceed once all predictions are finalized.

A player should never be required to wait indefinitely for another player's submission.

The player whose ranking is being predicted should not participate in predicting their own ranking.

### Phase 4: Reveal

After all predictions for the selected player are submitted:

Reveal:
- The selected player's original ranking.
- Every other player's predicted ranking.
- Which positions each player predicted correctly.
- Points earned by each predictor.

Clearly distinguish correct and incorrect positions.

After the reveal, update the leaderboard and proceed to the next player.

Repeat until every player has had their ranking predicted.

### Phase 5: Final leaderboard

Once all players have been predicted:

- Calculate everyone's final score.
- Display the overall leaderboard.
- Identify the highest-scoring player.
- Display the winner.
- Allow the host to start another game or return to the lobby.

---

# 5. Scoring System

The scoring system should be extremely simple.

**Award exactly ONE point for every correctly predicted position.**

There is no partial credit.

For example, suppose Cooper's original ranking is:

| Position | Actual ranking |
|---|---|
| 1 | Lose your job |
| 2 | House floods |
| 3 | Get stranded abroad |
| 4 | Lose your phone |
| 5 | Miss your flight |

Kenzi predicts:

| Position | Predicted ranking | Points |
|---|---|---:|
| 1 | Lose your job | 1 |
| 2 | Get stranded abroad | 0 |
| 3 | House floods | 0 |
| 4 | Lose your phone | 1 |
| 5 | Miss your flight | 1 |

Kenzi earns 3 points.

### Important scoring rules

- Exact position match = 1 point.
- Incorrect position = 0 points.
- Being one position away does not earn a point.
- Automatically placed cards are treated exactly like manually placed cards.
- An automatically placed card earns a point if it happens to land in its correct position.
- A player cannot earn points for predicting their own ranking.

### Maximum score

Each prediction can earn a maximum of five points.

If there are N players, each player makes N-1 predictions.

Therefore, the maximum possible score per player is:

5 × (N - 1).

Use this scoring system consistently across all three game modes.

---

# 6. Multiplayer Synchronization and Reliability

Because this is a real-time multiplayer game, synchronization is extremely important.

Implement the following requirements:

- All players must see the same active game phase.
- All players must see the same selected player during prediction.
- Timers must be synchronized using server-authoritative timestamps rather than independent client countdowns.
- Submissions must be handled reliably by the server.
- A player cannot submit multiple rankings or predictions for the same phase.
- Submitted rankings and predictions cannot be modified.
- The server must handle timer expiration even if a client disconnects.
- The game must not advance twice because of multiple simultaneous submissions or timer events.
- Ensure all players receive the correct reveal information.
- Prevent the original ranking from being exposed before the reveal phase.

If a player disconnects:
- Preserve their existing submitted data.
- Allow them to reconnect and resume when possible.
- If they have not submitted before a timer expires, automatically complete their ranking or prediction using the established random-placement rule.

The server should be the authoritative source for game state, scoring, timer expiration, and phase transitions.

---

# 7. Game Settings and Configuration

Use the following initial defaults:

| Setting | Value |
|---|---|
| Number of scenarios per player | 5 |
| Ranking timer | 30 seconds |
| Prediction timer | 30 seconds |
| Points per exact match | 1 |
| Points for incorrect match | 0 |
| Number of game modes | 3 |
| Scenarios per game mode | 500 |
| Total scenario library | 1,500 |

Do not introduce additional scoring multipliers, bonus points, or partial-credit systems.

Keep the mechanics consistent across all three games.

---

# 8. Important Development Considerations

Before implementation:

1. Inspect the existing application architecture.
2. Identify the existing multiplayer room, player, and database structures.
3. Reuse existing infrastructure rather than creating duplicate systems.
4. Determine how the new mini-games should integrate with the current game selection and hosting functionality.
5. Ensure the new implementation does not break existing mini-games.

After implementation, test the following:

- Two-player games.
- Games with multiple couples or groups of players, without requiring partner pairing.
- Unique scenario assignment.
- All three game modes.
- Ranking submissions before timer expiration.
- Ranking timer expiration with incomplete rankings.
- Prediction submissions before timer expiration.
- Prediction timer expiration with incomplete predictions.
- Correct and incorrect scoring.
- Automatic random placement.
- Simultaneous submissions.
- Player disconnections and reconnections.
- Final leaderboard calculations.
- Repeated games without unnecessary prompt repetition.

## Final Objective

Deliver three fully functional ranking-based multiplayer mini-games that share the same underlying game engine.

The experience should be fast-paced, competitive, unpredictable, and entertaining.

The most important gameplay elements are:

1. Every player receives their own unique five scenarios.
2. Every player ranks their scenarios within 30 seconds.
3. Every other player independently predicts that player's ranking within 30 seconds.
4. Incomplete rankings and predictions are automatically completed through random placement.
5. Players receive one point for every exact positional match.
6. Every player takes a turn having their ranking predicted.
7. The game concludes with an overall leaderboard.

Prioritize reliable multiplayer synchronization, accurate scoring, variety in the scenario library, and seamless integration with the existing application.