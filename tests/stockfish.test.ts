// Node 22.6+: node --experimental-strip-types --test tests/*.test.ts
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { Chess } from "chess.js";
import { positionCommand, stockfishMove, STOCKFISH_URL } from "../src/utils/stockfish.ts";

class TestWorker {
	static instances: TestWorker[] = [];
	url: string;
	commands: string[] = [];
	terminated = false;
	onmessage: ((event: MessageEvent<string>) => void) | null = null;
	onerror: ((event: { preventDefault(): void }) => void) | null = null;
	onmessageerror: (() => void) | null = null;
	constructor(url: string) {
		this.url = url;
		TestWorker.instances.push(this);
	}
	postMessage(command: string) {
		this.commands.push(command);
	}
	terminate() {
		this.terminated = true;
	}
	emit(data: string) {
		this.onmessage?.({ data } as MessageEvent<string>);
	}
}

const originalWorker = Object.getOwnPropertyDescriptor(globalThis, "Worker");
beforeEach(() => {
	TestWorker.instances = [];
	Object.defineProperty(globalThis, "Worker", { value: TestWorker, configurable: true });
});
afterEach(() => {
	if (originalWorker) Object.defineProperty(globalThis, "Worker", originalWorker);
	else Reflect.deleteProperty(globalThis, "Worker");
});

test("UCI positions include move history, initial positions, castling, and promotion", () => {
	const game = new Chess();
	for (const move of ["Nf3", "Nf6", "Ng1", "Ng8"]) game.move(move);
	assert.equal(positionCommand(game), "position startpos moves g1f3 g8f6 f3g1 f6g8");
	const fen = "r3k2r/P7/8/8/8/8/8/R3K2R w KQkq - 0 1";
	game.load(fen);
	game.move("O-O");
	assert.equal(positionCommand(game), `position fen ${fen} moves e1g1`);
	game.load("7k/8/8/8/8/8/p7/7K b - - 0 1");
	game.move({ from: "a2", to: "a1", promotion: "n" });
	assert.match(positionCommand(game), / moves a2a1n$/);
});

test("handshake waits for readiness, applies settings, and returns a promotion", async () => {
	const game = new Chess("7k/8/8/8/8/8/p7/7K b - - 0 1");
	const fen = game.fen();
	const result = stockfishMove(game, new AbortController().signal);
	const worker = TestWorker.instances[0];
	assert.equal(worker.url, STOCKFISH_URL);
	assert.deepEqual(worker.commands, ["uci"]);
	worker.emit("id name Stockfish 19\nuciok");
	assert.deepEqual(worker.commands.slice(1), [
		"setoption name Hash value 16",
		"setoption name Skill Level value 3",
		"isready",
	]);
	worker.emit("readyok");
	assert.deepEqual(worker.commands.slice(-2), [`position fen ${fen}`, "go movetime 350"]);
	worker.emit("info depth 1 score cp 900");
	assert.equal(worker.terminated, false);
	worker.emit("bestmove a2a1q ponder h1h2");
	assert.deepEqual(await result, { from: "a2", to: "a1", promotion: "q" });
	assert.equal(worker.terminated, true);
	assert.equal(game.fen(), fen);
});

test("cancelling a search rejects and detaches late worker replies", async () => {
	const controller = new AbortController();
	const result = stockfishMove(new Chess(), controller.signal);
	const worker = TestWorker.instances[0];
	controller.abort();
	await assert.rejects(result, { name: "AbortError" });
	assert.equal(worker.terminated, true);
	assert.equal(worker.onmessage, null);
	worker.emit("bestmove e2e4");
});

test("finished games and already-cancelled searches never load the engine", async () => {
	const game = new Chess("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1");
	assert.equal(await stockfishMove(game, new AbortController().signal), null);
	const controller = new AbortController();
	controller.abort();
	await assert.rejects(stockfishMove(new Chess(), controller.signal), { name: "AbortError" });
	assert.equal(TestWorker.instances.length, 0);
});

test("load failures, unreadable responses, and invalid moves reject and release the worker", async () => {
	for (const failure of ["load", "message", "move"]) {
		const result = stockfishMove(new Chess(), new AbortController().signal);
		const worker = TestWorker.instances.at(-1)!;
		if (failure === "load") worker.onerror?.({ preventDefault() {} });
		if (failure === "message") worker.onmessageerror?.();
		if (failure === "move") worker.emit("bestmove invalid");
		await assert.rejects(result, /Stockfish/);
		assert.equal(worker.terminated, true);
	}
});

test("a stalled download or search times out instead of leaving the game stuck", async (context) => {
	context.mock.timers.enable({ apis: ["setTimeout"] });
	const result = stockfishMove(new Chess(), new AbortController().signal);
	const rejection = assert.rejects(result, /timed out/);
	context.mock.timers.tick(20_000);
	await rejection;
	assert.equal(TestWorker.instances[0].terminated, true);
});
