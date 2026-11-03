import type { Color, PieceSymbol } from "chess.js";

export const pieceNames: Record<PieceSymbol, string> = {
	p: "pawn",
	n: "knight",
	b: "bishop",
	r: "rook",
	q: "queen",
	k: "king",
};

// Local SVGs keep the pieces consistent across operating systems.
const shapes: Record<PieceSymbol, string> = {
	p: '<circle cx="24" cy="13" r="5"/><path d="M20 18h8l-1 8 6 10H15l6-10z"/><path d="M14 36h20v5H14z"/>',
	n: '<path d="m16 35 3-9-8 2-2-5 10-13 1-6 6 5c10 1 13 10 10 19l-3 7z"/><path d="m19 10 7 6-8 9M27 24l-5 11" fill="none"/><circle cx="21" cy="17" r="1" class="piece-detail"/><path d="M14 35h21v6H14z"/>',
	b: '<path d="M24 6c-3 4-10 8-10 14 0 4 4 7 8 7l-5 9h14l-5-9c4 0 8-3 8-7 0-6-7-10-10-14z"/><path d="m24 12 5 7" fill="none"/><path d="M13 36h22v5H13z"/>',
	r: '<path d="M12 7h6v6h4V7h4v6h4V7h6v13l-5 4 1 12H16l1-12-5-4z"/><path d="M13 20h22M17 25h14" fill="none"/><path d="M12 36h24v5H12z"/>',
	q: '<path d="m12 13 5 6 7-10 7 10 5-6-5 16 2 7H15l2-7z"/><circle cx="11" cy="11" r="3"/><circle cx="24" cy="7" r="3"/><circle cx="37" cy="11" r="3"/><path d="M17 29h14" fill="none"/><path d="M12 36h24v5H12z"/>',
	k: '<path class="king-cross-outline" d="M24 4v10m-5-6h10" fill="none" stroke-width="3.7"/><path class="king-cross" d="M24 4v10m-5-6h10" fill="none"/><path d="M24 17c-9-10-18 1-9 11l3 8h12l3-8c9-10 0-21-9-11z"/><path d="M16 28h16M24 17v11" fill="none"/><path d="M12 36h24v5H12z"/>',
};

export function pieceSvg(type: PieceSymbol, color: Color): string {
	return `<svg class="chess-piece piece-${color}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${shapes[type]}</svg>`;
}
