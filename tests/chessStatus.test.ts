// Node 22.6+: node --experimental-strip-types --test tests/*.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Chess } from "chess.js";
import { gameStatus } from "../src/utils/chessStatus.ts";

test("game history preserves threefold repetition", () => {
	const game = new Chess();
	for (const move of ["Nf3", "Nf6", "Ng1", "Ng8", "Nf3", "Nf6", "Ng1", "Ng8"]) game.move(move);
	assert.equal(gameStatus(game), "Draw by repetition.");
});

test("terminal positions, check, and whose turn it is are explained", () => {
	const game = new Chess();
	assert.equal(gameStatus(game), "Your move.");
	game.move("f3");
	assert.equal(gameStatus(game), "Computer is thinking…");
	for (const move of ["e5", "g4", "Qh4#"]) game.move(move);
	assert.equal(gameStatus(game), "Checkmate. The computer wins.");
	assert.equal(gameStatus(new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")), "Draw by stalemate.");
	assert.equal(gameStatus(new Chess("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1")), "Checkmate. You win!");
	assert.equal(
		gameStatus(new Chess("7k/8/6K1/8/8/8/8/8 w - - 0 1")),
		"Draw. Not enough material to checkmate.",
	);
	assert.equal(
		gameStatus(new Chess("4k3/8/8/8/8/8/4r3/4K3 w - - 0 1")),
		"You’re in check. Your move.",
	);
	assert.equal(
		gameStatus(new Chess("7k/8/8/8/8/8/8/R6K w - - 100 75")),
		"Draw by the fifty-move rule.",
	);
});
