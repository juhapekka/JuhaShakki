const assert = require('node:assert/strict');
const { test } = require('node:test');
const { loadApp } = require('./helpers/load-app');

function paikka(pieces) {
	return Object.assign(Array(64).fill(null), pieces);
}

function targets(app, board, from) {
	const moves = app.getLegalMoves(board, app.getPieceColor(board[from]));

	return Array.from(moves).filter(move => move.from === from).map(move => move.to).sort((a, b) => a - b);
}

test('sotilaan kaksi pitkä siirto sallitaan vain oman värin lähtöriviltä', () => {
	const { app } = loadApp();

	for (const [piece, from, expected] of [
		['P', 8, [16, 24]],   // a2 -> a3 tai a4
		['p', 48, [32, 40]],  // a7 -> a6 tai a5
		['P', 16, [24]],      // a3 -> a4
		['p', 40, [32]],      // a6 -> a5
		['P', 48, [56]],      // a7 -> a8, ei laudan ulkopuolelle
		['p', 8, [0]]         // a2 -> a1, ei laudan ulkopuolelle
	]) {
		const board = paikka({ 4: 'K', 60: 'k', [from]: piece });
		assert.deepEqual(targets(app, board, from), expected, `${piece} ruudussa ${app.squareName(from)}`);
	}
});

test('sotilaan laillisten siirtojen kohteet pysyvät laudalla kaikilla riveillä', () => {
	const { app } = loadApp();
	
	for (const piece of ['P', 'p']) {
		for (let row = 0; row < 8; row += 1) {
			const from = row * 8;
			const board = paikka({ 4: 'K', 60: 'k', [from]: piece });
			for (const to of targets(app, board, from)) {
				assert.ok(to >= 0 && to < 64, `${piece}: ${from} -> ${to}`);
			}
		}
	}
});

test('sotilaan kaksi pitkä askel edellyttää kahta tyhjää ruutua', () => {
	const { app } = loadApp();

	for (const [piece, from, oneStep, twoStep] of [
		['P', 8, 16, 24],
		['p', 48, 40, 32]
	]) {
		// myös vastustajan nappula estää etenemisen suoraan eteenpäin
		for (const blocker of ['N', 'n']) {
			const firstBlocked = paikka({ 4: 'K', 60: 'k', [from]: piece, [oneStep]: blocker });
			assert.deepEqual(targets(app, firstBlocked, from), []);

			const secondBlocked = paikka({ 4: 'K', 60: 'k', [from]: piece, [twoStep]: blocker });
			assert.deepEqual(targets(app, secondBlocked, from), [oneStep]);
		}
	}
});

test('kuningas voi siirtyä kaikkiin kahdeksaan viereiseen ruutuun', () => {
	const { app } = loadApp();

	assert.deepEqual(targets(app, paikka({ 27: 'K', 63: 'k' }), 27), [18, 19, 20, 26, 28, 34, 35, 36]);
});

test('kuninkaan siirrot ei kierrä laudan reunan yli', () => {
	const { app } = loadApp();

	assert.deepEqual(targets(app, paikka({ 0: 'K', 63: 'k' }), 0), [1, 8, 9]);
});

test('sotilaattomassa asemassa kuningattaret estävät siirrot vasemmalle', () => {
	const { app } = loadApp();
	const board = paikka({
		0: 'R', 1: 'N', 2: 'B', 3: 'Q', 4: 'K', 5: 'B', 6: 'N', 7: 'R',
		56: 'r', 57: 'n', 58: 'b', 59: 'q', 60: 'k', 61: 'b', 62: 'n', 63: 'r'
	});
	
	assert.equal(board[62], 'n');
	assert.equal(board[61], 'b');
	assert.deepEqual(targets(app, board, 4), [12, 13]);

	board[3] = null;
	assert.deepEqual(targets(app, board, 4), [12, 13]);

	board[59] = null;
	assert.deepEqual(targets(app, board, 4), [3, 11, 12, 13]);
});

test('kuningas ei voi siirtyä sotilaan, ratsun tai kuninkaan uhkaamaan ruutuun', () => {
	const { app } = loadApp();

	for (const board of [
		paikka({ 4: 'K', 63: 'k', 21: 'p' }),
		paikka({ 4: 'K', 63: 'k', 29: 'n' }),
		paikka({ 4: 'K', 20: 'k' })
	]) {
		assert.equal(targets(app, board, 4).includes(12), false);
	}
});

test('kuninkaan siirron tai syönnin paljastama tornin uhka estää siirron', () => {
	const { app } = loadApp();
	
	assert.equal(targets(app, paikka({ 12: 'K', 63: 'k', 8: 'r' }), 12).includes(13), false);
	assert.equal(targets(app, paikka({ 4: 'K', 63: 'k', 12: 'n', 60: 'r' }), 4).includes(12), false);
});

test('tavallisessa aloitusasemassa on 20 laillista siirtoa molemmille pelaajille', () => {
	const { app } = loadApp();

	const boardi = [
		...'RNBQKBNR', ...'PPPPPPPP',
		...Array(32).fill(null),
		...'pppppppp', ...'rnbqkbnr'
	];
	const ennen = [...boardi];

	assert.equal(app.getLegalMoves(boardi, 'valkoinen').length, 20);
	assert.equal(app.getLegalMoves(boardi, 'musta').length, 20);

	assert.deepEqual(boardi, ennen);
});

test('laudan kulmaruudut ovat oikean värisiä', () => {
	const { app, lauta } = loadApp();
	const order = app.getSquareDisplayOrder();

	for (const [displayIndex, square, color] of [
		[0, 56, 'light'],  // a8 vasemmalla ylhäällä
		[7, 63, 'dark'],  // h8 oikealla ylhäällä
		[56, 0, 'dark'],  // a1 vasemmalla alhaalla
		[63, 7, 'light']  // h1 oikealla alhaalla
	]) {
		assert.equal(order[displayIndex], square);
		const classes = lauta.children[displayIndex].className.split(' ');
		assert.ok(classes.includes(color), `${app.squareName(square)}: ${color}`);
		assert.equal(classes.includes(color == 'light' ? 'dark' : 'light'), false);
	}
});

test('klikkaus korostaa valitun valkoisen nappulan lailliset siirrot', () => {
	const { app, lauta } = loadApp();

	// e2 sotilas voi siirtyä ruutuihin e3 ja e4
	app.handleSquareClick(12);

	const highlighted = lauta.children
		.map((button, index) => button.className.split(' ').includes('target')
		? app.getSquareDisplayOrder()[index] : null)
		.filter(square => square !== null)
		.sort((a, b) => a - b);
	
	assert.deepEqual(highlighted, [20, 28]);

	// toisen pejaana nappulan tai tyhjän ruudun klikkaus ei vaihda valittua nappulaa
	app.handleSquareClick(62);
	app.handleSquareClick(24);
	assert.equal(lauta.children.filter(button => button.className.split(' ').includes('target')).length, 2);
});
