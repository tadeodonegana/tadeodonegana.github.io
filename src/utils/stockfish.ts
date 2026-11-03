import { DEFAULT_POSITION, type Chess, type Move } from "chess.js";

export const STOCKFISH_URL = "/vendor/stockfish/19.0.1/stockfish-19-lite-single.js";
type EngineMove = Pick<Move, "from" | "to" | "promotion">;

export function positionCommand(game: Chess): string {
	const history = game.history({ verbose: true });
	const initial = history[0]?.before ?? game.fen();
	const position = initial === DEFAULT_POSITION ? "startpos" : `fen ${initial}`;
	const moves = history.map((move) => `${move.from}${move.to}${move.promotion ?? ""}`);
	// Sending the full history preserves repetition detection inside Stockfish.
	return `position ${position}${moves.length ? ` moves ${moves.join(" ")}` : ""}`;
}

/** Load the pinned engine on demand. Each request owns its cancellable worker. */
export function stockfishMove(game: Chess, signal: AbortSignal): Promise<EngineMove | null> {
	if (signal.aborted) return Promise.reject(new DOMException("Cancelled", "AbortError"));
	if (game.isGameOver()) return Promise.resolve(null);
	const position = positionCommand(game);
	return new Promise((resolve, reject) => {
		const worker = new Worker(STOCKFISH_URL);
		const finish = (result: EngineMove | null | Error) => {
			clearTimeout(timeout);
			signal.removeEventListener("abort", cancel);
			worker.onmessage = worker.onerror = worker.onmessageerror = null;
			worker.terminate();
			if (result instanceof Error) reject(result);
			else resolve(result);
		};
		const cancel = () => finish(new DOMException("Cancelled", "AbortError"));
		// Covers slow/failed downloads and engines that never return a move.
		const timeout = setTimeout(() => finish(new Error("Stockfish timed out")), 20_000);
		signal.addEventListener("abort", cancel, { once: true });
		worker.onerror = (event) => {
			event.preventDefault();
			finish(new Error("Stockfish could not load"));
		};
		worker.onmessageerror = () => finish(new Error("Stockfish response could not be read"));
		worker.onmessage = (event: MessageEvent<string>) => {
			for (const line of String(event.data).trim().split(/\r?\n/)) {
				if (line === "uciok") {
					worker.postMessage("setoption name Hash value 16");
					worker.postMessage("setoption name Skill Level value 3");
					worker.postMessage("isready");
				} else if (line === "readyok") {
					worker.postMessage(position);
					worker.postMessage("go movetime 350");
				} else if (line.startsWith("bestmove ")) {
					const move = line.split(/\s+/)[1];
					if (move === "(none)" || move === "0000") return finish(null);
					const match = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(move);
					if (!match) return finish(new Error("Invalid Stockfish move"));
					return finish({
						from: match[1] as EngineMove["from"],
						to: match[2] as EngineMove["to"],
						promotion: match[3] as EngineMove["promotion"],
					});
				}
			}
		};
		worker.postMessage("uci");
	});
}
