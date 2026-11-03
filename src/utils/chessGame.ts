import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import { gameStatus } from "./chessStatus";
import { pieceNames, pieceSvg } from "./chessPieces";
import { stockfishMove } from "./stockfish";

class ChessGame extends HTMLElement {
	private game = new Chess();
	private selected: Square | null = null;
	private focused: Square = "e2";
	private legalMoves: Move[] = [];
	private computerTurn: AbortController | null = null;
	private engineError = false;
	private timer: ReturnType<typeof setTimeout> | undefined;
	private promotion: Move | null = null;
	private initialized = false;
	private squares!: HTMLButtonElement[];
	private status!: HTMLElement;
	private lastMove!: HTMLElement;
	private undoButton!: HTMLButtonElement;
	private retryButton!: HTMLButtonElement;
	private dialog!: HTMLDialogElement;

	connectedCallback() {
		if (!this.initialized) {
			this.initialized = true;
			this.squares = [...this.querySelectorAll<HTMLButtonElement>("[data-square]")];
			this.status = this.querySelector("[data-status]")!;
			this.lastMove = this.querySelector("[data-last-move]")!;
			this.undoButton = this.querySelector("[data-undo]")!;
			this.retryButton = this.querySelector("[data-retry]")!;
			this.retryButton.addEventListener("click", () => this.think());
			this.dialog = this.querySelector("dialog")!;
			this.squares.forEach((button) => {
				button.disabled = false;
				button.addEventListener("click", () => this.selectSquare(button.dataset.square as Square));
				button.addEventListener("keydown", (event) => this.navigate(event, button));
			});
			const newGame = this.querySelector<HTMLButtonElement>("[data-new-game]")!;
			newGame.disabled = false;
			newGame.addEventListener("click", () => this.reset());
			this.undoButton.addEventListener("click", () => this.undo());
			this.querySelectorAll<HTMLButtonElement>("[data-promote]").forEach((button) => {
				button.addEventListener("click", () => {
					if (!this.promotion) return;
					const move = { ...this.promotion, promotion: button.dataset.promote as PieceSymbol };
					this.promotion = null;
					this.dialog.close();
					this.play(move);
				});
			});
			this.dialog.addEventListener("cancel", () => this.cancelPromotion());
			this.querySelector("[data-cancel-promotion]")!.addEventListener("click", () =>
				this.cancelPromotion(),
			);
		}
		this.render();
		if (this.game.turn() === "b" && !this.game.isGameOver()) this.think();
	}

	disconnectedCallback() {
		this.stopComputer();
	}

	private render() {
		const history = this.game.history({ verbose: true });
		const last = history.at(-1);
		const locked = this.game.turn() !== "w" || this.game.isGameOver();
		for (const button of this.squares) {
			const square = button.dataset.square as Square;
			const piece = this.game.get(square);
			const legal = this.legalMoves.find((move) => move.to === square);
			const pieceKey = piece ? `${piece.color}${piece.type}` : "";
			if (button.dataset.piece !== pieceKey) {
				button.querySelector(".piece-slot")!.innerHTML = piece
					? pieceSvg(piece.type, piece.color)
					: "";
				button.dataset.piece = pieceKey;
			}
			button.setAttribute(
				"aria-label",
				`${square}, ${piece ? `${piece.color === "w" ? "white" : "black"} ${pieceNames[piece.type]}` : "empty"}${legal ? ", legal destination" : ""}`,
			);
			button.setAttribute("aria-pressed", String(square === this.selected));
			button.setAttribute("aria-disabled", String(locked));
			button.tabIndex = square === this.focused ? 0 : -1;
			button.toggleAttribute("data-legal", Boolean(legal));
			button.toggleAttribute("data-capture", Boolean(legal?.captured));
			button.toggleAttribute("data-last", square === last?.from || square === last?.to);
			button.toggleAttribute(
				"data-check",
				piece?.type === "k" && piece.color === this.game.turn() && this.game.isCheck(),
			);
		}
		this.status.textContent = this.engineError
			? "The computer couldn’t respond. Retry or undo your move."
			: gameStatus(this.game);
		this.retryButton.hidden = !this.engineError;
		this.lastMove.textContent = last
			? `${last.color === "w" ? "You" : "Computer"}: ${last.san} · Move ${Math.ceil(history.length / 2)}`
			: "White moves first.";
		this.undoButton.disabled = history.length === 0;
	}

	private selectSquare(square: Square) {
		this.focused = square;
		if (this.game.turn() !== "w" || this.game.isGameOver() || this.promotion) return;
		const move = this.legalMoves.find((candidate) => candidate.to === square);
		if (move) {
			if (move.promotion) {
				this.promotion = move;
				this.dialog.showModal();
			} else this.play(move);
			return;
		}
		this.selected =
			this.selected !== square && this.game.get(square)?.color === "w" ? square : null;
		this.legalMoves = this.selected
			? this.game.moves({ square: this.selected, verbose: true })
			: [];
		this.render();
	}

	private play(move: { from: string; to: string; promotion?: string }) {
		this.game.move(move);
		this.selected = null;
		this.legalMoves = [];
		this.focused = move.to as Square;
		this.render();
		this.squares
			.find((button) => button.dataset.square === this.focused)
			?.focus({ preventScroll: true });
		if (!this.game.isGameOver()) this.think();
	}

	private think() {
		this.stopComputer();
		if (this.game.turn() !== "b" || this.game.isGameOver()) return;
		const turn = new AbortController();
		this.computerTurn = turn;
		this.render();
		// A brief pause lets the player's move register before the reply arrives.
		this.timer = setTimeout(async () => {
			this.timer = undefined;
			try {
				const move = await stockfishMove(this.game, turn.signal);
				if (turn.signal.aborted) return;
				if (!move) throw new Error("Stockfish returned no move");
				this.game.move(move);
			} catch {
				if (!turn.signal.aborted) this.engineError = true;
			} finally {
				if (this.computerTurn === turn) {
					this.computerTurn = null;
					this.render();
				}
			}
		}, 250);
	}

	private stopComputer() {
		clearTimeout(this.timer);
		this.timer = undefined;
		this.computerTurn?.abort();
		this.computerTurn = null;
		this.engineError = false;
	}

	private cancelPromotion() {
		this.promotion = null;
		this.dialog.close();
		this.render();
	}

	private undo() {
		this.stopComputer();
		this.cancelPromotion();
		const last = this.game.undo();
		if (last?.color === "b") this.game.undo();
		this.selected = null;
		this.legalMoves = [];
		this.render();
	}

	private reset() {
		this.stopComputer();
		this.cancelPromotion();
		this.game.reset();
		this.selected = null;
		this.legalMoves = [];
		this.focused = "e2";
		this.render();
	}

	private navigate(event: KeyboardEvent, button: HTMLButtonElement) {
		const index = this.squares.indexOf(button);
		const row = Math.floor(index / 8);
		const column = index % 8;
		let next = index;
		switch (event.key) {
			case "ArrowLeft":
				next = row * 8 + Math.max(0, column - 1);
				break;
			case "ArrowRight":
				next = row * 8 + Math.min(7, column + 1);
				break;
			case "ArrowUp":
				next = Math.max(0, row - 1) * 8 + column;
				break;
			case "ArrowDown":
				next = Math.min(7, row + 1) * 8 + column;
				break;
			case "Home":
				next = event.ctrlKey ? 0 : row * 8;
				break;
			case "End":
				next = event.ctrlKey ? 63 : row * 8 + 7;
				break;
			case "Escape":
				this.selected = null;
				this.legalMoves = [];
				break;
			default:
				return;
		}
		event.preventDefault();
		this.focused = this.squares[next].dataset.square as Square;
		this.render();
		this.squares[next].focus();
	}
}

customElements.define("chess-game", ChessGame);
