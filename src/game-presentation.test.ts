import { describe, expect, it } from "vite-plus/test"

import type {
	CompletedTrick,
	HeartsPublicGameView,
	PlayerId,
} from "./game/game-types.ts"
import {
	capturedTrickCount,
	completedTrickKey,
	orderedTrickReviewPlays,
	passReceiptKey,
	shouldAutoDismissTrickReview,
	trickSettleDwellMilliseconds,
} from "./game-presentation.ts"

const me = "user::me" as PlayerId
const other = "user::other" as PlayerId
const trick: CompletedTrick = {
	leftoverAward: null,
	plays: [
		{
			card: { id: "card::low", rank: 2, suit: "clubs" },
			playerId: me,
		},
		{
			card: { id: "card::high", rank: 14, suit: "clubs" },
			playerId: other,
		},
	],
	winnerId: other,
}

function game(
	overrides: Partial<HeartsPublicGameView> = {},
): HeartsPublicGameView {
	return {
		completedTricks: [trick],
		currentPlayerId: other,
		currentTrick: [],
		deckCardIds: [],
		gameKind: "hearts",
		heartsBroken: false,
		hostId: me,
		lastTrickWinnerId: other,
		passDirection: "across",
		passSubmittedPlayerIds: [],
		phase: "playing",
		players: [],
		roomCode: "TEST",
		roundNumber: 2,
		statusMessage: "Other takes the trick and leads.",
		trickLeaderId: other,
		trickNumber: 1,
		winnerIds: [],
		...overrides,
	}
}

describe("game presentation", () => {
	it("derives captured tricks for every supported seat count", () => {
		expect(capturedTrickCount(6, 2)).toBe(3)
		expect(capturedTrickCount(7, 3)).toBe(2)
		expect(capturedTrickCount(40, 4)).toBe(10)
	})

	it("gives every completed trick a stable round-scoped key", () => {
		expect(completedTrickKey(game())).toBe("TEST:round-2-trick-1")
		expect(completedTrickKey(game({ completedTricks: [] }))).toBeNull()
	})

	it("gives pass acknowledgement a stable recipient-scoped key", () => {
		expect(passReceiptKey("TEST", me, 2)).toBe("TEST:user::me:pass-receipt:2")
	})

	it("keeps a cognitive beat when spatial motion is reduced", () => {
		expect(trickSettleDwellMilliseconds(false)).toBe(450)
		expect(trickSettleDwellMilliseconds(true)).toBe(220)
	})

	it("lands the winning card last so it is visually on top", () => {
		expect(orderedTrickReviewPlays(trick).at(-1)?.playerId).toBe(other)
	})

	it("auto-dismisses when play reaches the viewer", () => {
		expect(
			shouldAutoDismissTrickReview(
				game({
					currentPlayerId: me,
					currentTrick: [
						{
							card: { id: "card::lead", rank: 3, suit: "clubs" },
							playerId: other,
						},
					],
				}),
				me,
				trick,
			),
		).toBe(true)
	})

	it("waits for the trick taker to dismiss before leading", () => {
		const wonTrick = { ...trick, winnerId: me }
		expect(
			shouldAutoDismissTrickReview(
				game({
					currentPlayerId: me,
					lastTrickWinnerId: me,
					trickLeaderId: me,
				}),
				me,
				wonTrick,
			),
		).toBe(false)
	})
})
