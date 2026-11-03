import type { Chess } from "chess.js";

export function gameStatus(game: Chess): string {
	if (game.isCheckmate()) {
		return game.turn() === "b" ? "Checkmate. You win!" : "Checkmate. The computer wins.";
	}
	if (game.isStalemate()) return "Draw by stalemate.";
	if (game.isThreefoldRepetition()) return "Draw by repetition.";
	if (game.isInsufficientMaterial()) return "Draw. Not enough material to checkmate.";
	if (game.isDraw()) return "Draw by the fifty-move rule.";
	if (game.turn() === "b") return "Computer is thinking…";
	return game.isCheck() ? "You’re in check. Your move." : "Your move.";
}
