# Build a Party Game: Text Me Back

Create a multiplayer party game called **Text Me Back** for my existing party-game platform.

## Game Concept

Players receive the same incoming text message prompt and must come up with the funniest, most creative, or most fitting response.

The game should look and feel like a group text-message competition. Players submit their responses privately on their phones, and then the responses compete against each other in a head-to-head voting tournament displayed on the host's screen.

## Gameplay Flow

### 1. Start a Round
- Display an incoming text-message prompt on the host screen.
- The prompt should look like a realistic iMessage conversation, with the incoming message appearing in a gray message bubble.
- Every player receives the same prompt on their individual phone.
- Players privately type their response and submit it from their phone.
- Do not reveal any submitted responses until everyone has submitted or the submission timer expires.
- Include a submission timer and a clear indication of how many players have submitted.

### 2. Head-to-Head Voting
Once submissions are complete:

- Randomly select two submitted responses to display on the host screen.
- Display the two responses as blue iMessage-style message bubbles, one above the other.
- Do not reveal who wrote either response.
- All players except the two authors of the currently displayed responses vote for their favorite using their phones.
- The host screen should clearly indicate that players are voting and display a voting timer.
- Once voting is complete, the response with the most votes wins.

### 3. Winner Stays On
- Keep the winning response displayed on the host screen.
- Remove the losing response.
- Select another submitted response that has not yet competed and display it alongside the current winner.
- Repeat the voting process.
- Continue until every submitted response has competed and only one winning response remains.

This creates a winner-stays-on knockout tournament where each response must defeat the previous winning response to survive.

### 4. Final Results
- Display the winning response prominently on the host screen.
- Reveal the player who submitted the winning response.
- Show the final results and award points to the winning player.
- Suggested scoring: 1,000 points for winning the round.

## Important Voting Rules

- Players cannot vote when their own response is one of the two displayed responses.
- Players who are eligible to vote should see both responses on their phones and select their favorite.
- Votes should be anonymous.
- If there is a tie, randomly advance one of the tied responses.
- In the final matchup, if both remaining responses belong to players who would otherwise be excluded from voting, allow everyone to vote so the round can finish.
- Players who have not submitted a response should not be allowed to vote unless this is intentionally supported by the existing platform.

## Host Screen Design

The host screen is displayed on a TV and should be the primary visual experience for everyone in the room.

Use a polished iMessage-inspired design:
- Incoming messages appear in gray bubbles.
- Player responses appear in blue bubbles.
- Use a clean, modern chat interface.
- Make the two competing responses large and easy to read from across a room.
- Include clear voting status, countdown timers, and round progression.
- Do not display player names until the final winner reveal.
- Use smooth transitions when a losing message disappears and a new challenger appears.
- Keep the screen visually engaging without unnecessary UI clutter.

## Player Phone Design

Players use their own phones to interact with the game.

During submission:
- Show the incoming text prompt.
- Provide a text input for their response.
- Include a submit button.
- Confirm when their response has been submitted.

During voting:
- Show the two competing responses.
- Allow the player to select one response.
- Clearly indicate when their vote has been recorded.
- Do not allow players to change their vote after submitting unless the existing platform supports that behavior.

## Technical and Multiplayer Requirements

- Integrate this game into my existing party-game platform rather than building a separate application.
- Follow the existing architecture, styling, component patterns, and multiplayer communication system.
- Maintain separate host and player interfaces.
- The host screen controls the game progression, while player phones handle submissions and votes.
- Synchronize game state across all connected devices in real time.
- Ensure each player can only submit one response per prompt.
- Ensure each eligible player can only vote once per matchup.
- Handle players disconnecting or failing to submit.
- Prevent duplicate votes and invalid submissions.
- Make the game work with different player counts.

## Content

Create a collection of funny, interesting, and creative incoming text prompts. Examples:

- "Hey, so I accidentally told everyone you're an expert at something. Can you help me out?"
- "I need you to come up with an excuse for why I'm currently at the police station."
- "Whatever you do, do NOT tell anyone what happened last night."
- "Are you seriously bringing that to the wedding?"
- "I have a question, and I need you to promise you won't judge me first."

Prompts should encourage funny, unexpected, and creative responses. Avoid making every prompt dependent on inside jokes or specific personal knowledge.

## Final Instruction

Before implementing anything, inspect my existing project structure and identify how current games handle:
- Game registration and navigation.
- Host and player interfaces.
- Real-time multiplayer state.
- Submissions and voting.
- Scoring and round progression.

Reuse the existing infrastructure wherever possible. Do not break or modify unrelated games. Implement this as a complete, playable game that fits naturally into the existing platform.