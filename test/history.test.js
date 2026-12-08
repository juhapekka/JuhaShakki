const assert = require('node:assert/strict');
const { test } = require('node:test');
const { runInContext } = require('node:vm');
const { loadApp } = require('./helpers/load-app');

function currentBoard(app) {
	return Array.from(runInContext('board', app));
}

function squareButton(view, square) {
	return view.lauta.children[view.app.getSquareDisplayOrder().indexOf(square)];
}

function playFirstTurn(view) {
	view.app.makePlayerMove({ from: 12, to: 28 }); // e2-e4
	view.runTimers();
	view.workers[0].respond({ from: 52, to: 36 }); // e7-e5
}

test('historia alkaa tyhjänä ja näyttää kummankin pelaajan siirrot', () => {
	const view = loadApp();

	assert.equal(view.historyList.children.length, 0);

	view.app.makePlayerMove({ from: 12, to: 28 });
	const firstItem = view.historyList.children[0];

	assert.equal(firstItem.textContent, 'e2-e4');
	assert.equal(firstItem.classList.contains('is-displayed'), true);

	view.runTimers();
	view.workers[0].respond({ from: 52, to: 36 });

	const items = view.historyList.children;

	assert.deepEqual(items.map(item => item.textContent), ['e2-e4', 'e7-e5']);
	assert.equal(items[0], firstItem);
	assert.equal(items[0].classList.contains('is-displayed'), false);
	assert.equal(items[1].classList.contains('is-displayed'), true);
	assert.equal(items[1].getAttribute('aria-current'), 'step');
	assert.equal(items[0].getAttribute('aria-label'), '1. Valkoinen: e2-e4');
	assert.equal(items[1].getAttribute('aria-label'), '1. Musta: e7-e5');
});

test('vanhan siirron kattelu näyttää oikean aseman ja estää pelaamisen', () => {
	const view = loadApp();
	
	playFirstTurn(view);
	view.app.handleSquareClick(6);
	
	const before = currentBoard(view.app);
	const historyBefore = Array.from(runInContext('historia', view.app));
	const [firstItem, latestItem] = view.historyList.children;

	firstItem.onmouseenter();

	assert.equal(view.body.classList.contains('history-preview'), true);
	assert.equal(firstItem.classList.contains('is-displayed'), true);
	assert.equal(latestItem.classList.contains('is-displayed'), false);
	assert.equal(squareButton(view, 52).textContent, '♟');
	assert.equal(squareButton(view, 36).textContent, '');
	assert.equal(squareButton(view, 28).textContent, '♙');
	assert.equal(view.lauta.children.every(button => button.disabled), true);
	assert.equal(view.lauta.children.some(button => button.classList.contains('selected') || button.classList.contains('target')), false);

	view.app.handleSquareClick(11);
	view.app.makePlayerMove({ from: 11, to: 27 });

	assert.deepEqual(currentBoard(view.app), before);
	assert.deepEqual(Array.from(runInContext('historia', view.app)), historyBefore);

	firstItem.onmouseleave();

	assert.equal(view.body.classList.contains('history-preview'), false);
	assert.equal(squareButton(view, 52).textContent, '');
	assert.equal(squareButton(view, 36).textContent, '♟');
	assert.equal(latestItem.classList.contains('is-displayed'), true);
	assert.equal(runInContext('selectedSquare', view.app), 6);
	assert.equal(squareButton(view, 6).classList.contains('selected'), true);
	assert.equal(view.lauta.children.every(button => !button.disabled), true);
});

test('uusimman siirron katselu säilyttää tavallisen pelinäkymän', () => {
	const view = loadApp();
	
	playFirstTurn(view);
	const latestItem = view.historyList.children[1];

	latestItem.onmouseenter();

	assert.equal(view.app.isHistoryPreview(), false);
	assert.equal(view.body.classList.contains('history-preview'), false);
	assert.equal(latestItem.classList.contains('is-displayed'), true);
	assert.equal(squareButton(view, 36).textContent, '♟');
	assert.equal(view.lauta.children.every(button => !button.disabled), true);

	latestItem.onmouseleave();
	assert.equal(view.app.isHistoryPreview(), false);
	assert.equal(latestItem.classList.contains('is-displayed'), true);
});

test('workerin vastaus päivittää peliä mutta säilyttää pointterin valitseman historia tilanteen', () => {
	const view = loadApp();

	view.app.makePlayerMove({ from: 12, to: 28 });
	const firstItem = view.historyList.children[0];
	firstItem.onmouseenter();
	
	assert.equal(view.app.isHistoryPreview(), false);

	view.runTimers();
	view.workers[0].respond({ from: 52, to: 36 });

	assert.equal(view.historyList.children[0], firstItem);
	assert.equal(view.historyList.children.length, 2);
	assert.equal(view.body.classList.contains('history-preview'), true);
	assert.equal(firstItem.classList.contains('is-displayed'), true);

	assert.equal(squareButton(view, 52).textContent, '♟');
	assert.equal(squareButton(view, 36).textContent, '');
	assert.equal(currentBoard(view.app)[36], 'p');
	
	assert.match(view.statusElement.textContent, /Sun vuoro/);

	firstItem.onmouseleave();
	
	assert.equal(view.body.classList.contains('history-preview'), false);
	assert.equal(squareButton(view, 36).textContent, '♟');
	assert.equal(view.historyList.children[1].classList.contains('is-displayed'), true);
});

test('uusi peli tyhjentää historian ja lopettaa vanhan aseman katselun', () => {
	const view = loadApp();
	playFirstTurn(view);
	
	const firstItem = view.historyList.children[0];
	firstItem.onmouseenter();
	
	assert.equal(view.body.classList.contains('history-preview'), true);

	view.app.resetGame();

	assert.equal(view.historyList.children.length, 0);
	assert.equal(view.app.isHistoryPreview(), false);
	assert.equal(view.body.classList.contains('history-preview'), false);
	assert.deepEqual(currentBoard(view.app), Array.from(view.app.createInitialBoard()));
	assert.equal(view.lauta.children.every(button => !button.disabled), true);

	// vanhan rivin tapahtuma ei saa palauttaa edellisen pelin asemaa
	firstItem.onmouseenter();
	assert.equal(view.app.isHistoryPreview(), false);
	assert.equal(view.historyList.children.length, 0);
});

test('historian näppäimistökohdistus näyttää vanhan aseman ja poistuminen palauttaa pelin', () => {
	const view = loadApp();

	playFirstTurn(view);
	const firstItem = view.historyList.children[0];
	
	assert.equal(firstItem.tabIndex, 0);

	firstItem.onfocus();
	
	assert.equal(view.body.classList.contains('history-preview'), true);
	assert.equal(firstItem.getAttribute('aria-current'), 'step');
	assert.equal(squareButton(view, 52).textContent, '♟');

	firstItem.onblur();
	
	assert.equal(view.body.classList.contains('history-preview'), false);
	assert.equal(firstItem.getAttribute('aria-current'), 'false');
	assert.equal(squareButton(view, 36).textContent, '♟');
});

test('historian näyttäminen palauttaa syönnit ja kummankin pelaajan sotilaan korotukset', () => {
	const { app } = loadApp();
	
	const history = runInContext('historia', app);
	const moves = [
		[8, 24], [55, 39], [24, 32], [39, 31], [32, 40],
		[31, 23], [40, 49], [23, 14], [49, 56], [14, 5]
	];

	let position = app.createInitialBoard();

	for (let index = 0; index < moves.length; index += 1) {
		const [from, to] = moves[index];
		const color = index % 2 === 0 ? 'valkoinen' : 'musta';

		assert.equal(app.getLegalMoves(position, color).some(move => move.from === from && move.to === to), true, `Siirron ${from}-${to} pitää olla laillinen`);

		history.push(app.encodeMove(from, to));
		position = app.applyMove(position, { from, to });
	}

	assert.equal(app.getHistoryPosition(6)[49], 'P');
	assert.equal(app.getHistoryPosition(7)[14], 'p');

	const restored = Array.from(app.getHistoryPosition(9));

	assert.equal(restored[56], 'Q');
	assert.equal(restored[5], 'q');
	assert.deepEqual(restored, Array.from(position));
	assert.deepEqual(currentBoard(app), Array.from(app.createInitialBoard()));
});