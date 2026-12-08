// Laudalla on shakkikoodit ('P', 'n, jne) Tehdään taulut missä
// on koko nimet mitkä yhdistää shakkikoodit näkyviin merkkeihin
const PIECE_GLYPHS = Object.freeze({
	valkoinenSotilas: '♙',
	valkoinenHevonen: '♘',
	valkoinenLahetti: '♗',
	valkoinenTorni: '♖',
	valkoinenKuningatar: '♕',
	valkoinenKuningas: '♔',
	mustaSotilas: '♟',
	mustaHevonen: '♞',
	mustaLahetti: '♝',
	mustaTorni: '♜',
	mustaKuningatar: '♛',
	mustaKuningas: '♚'
});

const PIECE_NAMES = Object.freeze({
	p: 'Sotilas',
	n: 'Hevonen',
	b: 'Lahetti',
	r: 'Torni',
	q: 'Kuningatar',
	k: 'Kuningas'
});

const DIFFICULTY_SETTINGS = Object.freeze({
	easy: { name: 'Helppo', depth: 0 },
	normal: { name: 'Normaali', depth: 2 },
	difficult: { name: 'vaikea', depth: 5 }
});

const difficultyElement = document.querySelector('#vaikeus');
const boardElement = document.querySelector('#board');
const statusElement = document.querySelector('#status');
const historyElement = document.querySelector('#move-history');
let selectedSquare = null;
const historyItems = [];
let previewMoveIndex = null;

function isHistoryPreview() {
	return previewMoveIndex !== null && previewMoveIndex < historia.length - 1;
}

function getSquareDisplayOrder() {
	const squares = [];

	// 8 rivi on eka jolloin valkoset tulee alariviin
	for (let r = 7; r >= 0; r -= 1)
		for (let ff = 0; ff < 8; ff += 1)
			squares.push(ff + r * 8);

	return squares;
}

function getPieceGlyph(piece) {
	if (!piece)
		return '';

	const colorName = getPieceColor(piece);
	const pieceName = PIECE_NAMES[piece.toLowerCase()];

	return PIECE_GLYPHS[`${colorName}${pieceName}`];
}

function isWhiteTargetSquare(square) {
	if (selectedSquare == null || isHistoryPreview())
		return false;

	return getLegalMoves(board, 'valkoinen').some(move => move.from == selectedSquare && move.to == square);
}


function createSquareButton(square, position = board) {
	const hist = isHistoryPreview();
	const piece = position[square];
	const colorName = getPieceColor(piece);
	const isLightSquare = (column(square) + row(square)) % 2 === 1;
	const isSelected = !hist && selectedSquare === square;
	const isTarget = isWhiteTargetSquare(square);

	const button = document.createElement('button');
	button.className = [
		'square',
		isLightSquare ? 'light' : 'dark',
		isSelected ? 'selected' : '',
		isTarget ? 'target' : '',
		piece ? 'piece' : '',
		piece ? `${colorName}-nappula` : ''
	].filter(Boolean).join(' ');
	button.textContent = getPieceGlyph(piece);
	button.disabled = hist;
	button.onclick = () => handleSquareClick(square, isTarget);
	return button;
}

function renderBoard() {
	const hist = isHistoryPreview();
	const position = hist ? getHistoryPosition(previewMoveIndex) : board;

	document.body.classList.toggle('history-preview', hist);
	boardElement.replaceChildren();

	for (const square of getSquareDisplayOrder()) {
		boardElement.append(createSquareButton(square, position));
	}

	renderHistory();
}

function getHistoryPosition(moveIndex) {
	let position = createInitialBoard();

	for (let index = 0; index <= moveIndex; index += 1)
		position = applyMove(position, decodeMove(historia[index]));

	return position;
}

function showHistoryMove(index) {
	if (index < 0 || index >= historia.length)
		return;

	previewMoveIndex = index;
	renderBoard();
}

function stopHistoryPreview(index = null) {
	if (index != null && previewMoveIndex != index)
		return;

	previewMoveIndex = null;
	renderBoard();
}

function resetHistoryView() {
	previewMoveIndex = null;
	historyItems.length = 0;
	historyElement.replaceChildren();
}

function renderHistory() {
	let added = false;
	// vanhoja rivejä ei korvata jotta hover toimii
	while (historyItems.length < historia.length) {
		const index = historyItems.length;
		const turn = Math.floor(index / 2) + 1;
		const color = index % 2 === 0 ? 'Valkoinen' : 'Musta';
		const move = decodeMove(historia[index]);
		const item = document.createElement('li');

		item.className = 'history-move';
		item.tabIndex = 0;
		item.textContent = `${squareName(move.from)}-${squareName(move.to)}`;
		item.setAttribute('aria-label', `${turn}. ${color}: ${item.textContent}`);
		item.onmouseenter = () => showHistoryMove(index);
		item.onmouseleave = () => stopHistoryPreview(index);
		item.onfocus = () => showHistoryMove(index);
		item.onblur = () => stopHistoryPreview(index);

		historyElement.append(item);
		historyItems.push(item);

		added = true;
	}

	const displayedIndex = previewMoveIndex ?? historia.length - 1;

	for (let index = 0; index < historyItems.length; index += 1) {
		const displayed = index == displayedIndex;

		historyItems[index].classList.toggle('is-displayed', displayed);
		historyItems[index].setAttribute('aria-current', displayed ? 'step' : 'false');
	}

	if (added && previewMoveIndex == null)
		historyElement.scrollTop = historyElement.scrollHeight;
}

function getSelectedDifficulty() {
	return DIFFICULTY_SETTINGS[difficultyElement.value];
}
