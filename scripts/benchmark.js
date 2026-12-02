const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { parseArgs } = require('node:util');
const { createContext, runInContext } = require('node:vm');

const root = path.resolve(__dirname, '..');

function git(...args) {
	return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

// vain pelilogiikka ladataan; ui ja workeri ei kuulu mittaukseen
function loadEngine(revision) {
	const engine = createContext({});

	for (const filename of ['board.js', 'moves.js', 'ai.js']) {
		const source = revision
			? git('show', `${revision}:public/${filename}`)
			: readFileSync(path.join(root, 'public', filename), 'utf8');
		runInContext(source, engine, { filename: `${revision || 'working-tree'}/${filename}` });
	}

	return engine;
}

function createPositions(engine) {
	
	// siirtosarjan jokainen siirto tarkistetaan ennen mittausta
	function play(sequence) {
		let board = Array.from(engine.createInitialBoard());
		let color = 'valkoinen';
	
		for (const notation of sequence.split(' ')) {
			const move = engine.getLegalMoves(board, color)
				.find(candidate => engine.moveToString(candidate) === notation);
			assert.ok(move, `Virheellinen mittausaseman siirto: ${notation}`);
			board = Array.from(engine.applyMove(board, move));
			color = engine.getOpponentColor(color);
		}
	
		assert.equal(color, 'musta');
		return board;
	}

	return [
		{ name: 'Avaus', board: play('e2e4') },
		{
			name: 'Keskipeli',
			board: play('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 c2c3 d7d6 b1d2 c8g4 h2h3 g4h5 d1b3')
		},
		{
			name: 'Loppupeli',
			board: Object.assign(Array(64).fill(null), {
				4: 'R', 14: 'K', 13: 'P', 22: 'P', 31: 'P',
				60: 'r', 54: 'k', 53: 'p', 46: 'p', 55: 'p'
			})
		}
	];
}

function median(samples) {
	const sorted = [...samples].sort((a, b) => a - b);
	const middle = Math.floor(sorted.length / 2);

	return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

// solmut lasketaan erillisellä haulla -> laskuri ei vaikuta mitattuihin aikoihin
// jokainen minimaxab kutsu on yksi solmu, myös lehti. chooseSearchedMove ei kuulu määrään
function countNodes(engine, position, depth, expectedMove) {
	const minimax = engine.minimaxab;
	let nodes = 0;

	engine.minimaxab = (...args) => {
		nodes += 1;
		return minimax(...args);
	};
	
	try {
		const board = [...position];
		const move = engine.chooseSearchedMove(board, depth);
		assert.deepEqual(board, position, 'solmulaskenta muutti alkuperäistä lautaa!');
		assert.equal(engine.moveToString(move), expectedMove, 'solmulaskenta muutti hakutulosta!');
		return nodes;
	} finally {
		engine.minimaxab = minimax;
	}
}

function main() {
	const { values } = parseArgs({ options: {
		compare: { type: 'string' },
		depths: { type: 'string', default: '2,3' },
		repeats: { type: 'string', default: '5' },
		output: { type: 'string' },
		help: { type: 'boolean', default: false }
	} });

	if (values.help) {
		console.log('npm run benchmark -- [--compare GIT_REF] [--depths 2,3] [--repeats 5] [--output tulokset.json]');
		return;
	}

	const depths = values.depths.split(',').map(Number);
	const repeats = Number(values.repeats);

	assert.ok(depths.length && depths.every(depth => Number.isInteger(depth) && depth >= 0)
		&& values.depths.split(',').every(value => value.trim()), 'syvyyksien pitää olla ei negatiivisia kokonaislukuja');
	assert.ok(Number.isInteger(repeats) && repeats > 0, 'toistojen pitää olla positiivinen kokonaisluku');
	
	const baselineRevision = values.compare ? git('rev-parse', '--verify', '--end-of-options', `${values.compare}^{commit}`) : null;
	const versions = [];
	
	if (baselineRevision)
		versions.push({ name: 'Ennen', engine: loadEngine(baselineRevision) });
	
	const current = { name: 'Nyt', engine: loadEngine() };
	versions.push(current);
	const positions = createPositions(current.engine);

	const report = {
		startedAt: new Date().toISOString(),
		node: process.version,
		platform: `${os.platform()} ${os.release()} ${os.arch()}`,
		cpu: os.cpus()[0]?.model,
		revision: git('rev-parse', 'HEAD'),
		engineModified: Boolean(git('status', '--porcelain', '--', 'public/board.js', 'public/moves.js', 'public/ai.js')),
		baselineRevision,
		depths, repeats, warmups: 1,
		nodeDefinition: 'minimaxab calls including leaves; counted separately from timing',
		results: []
	};

	console.log(`Node ${report.node}, ${report.cpu}; ${repeats} toistoa, yksi lämmittelyhaku / asema, syvyys ja versio.`);
	console.log('| Asema | Syvyys | Siirto | Ennen, ms | Nyt, ms | Ajan vähennys | Solmut ennen | Solmut nyt |');
	console.log('|---|---:|---|---:|---:|---:|---:|---:|');
	for (const position of positions) {
		const legalMoves = versions.map(version => Array.from(version.engine.getLegalMoves(position.board, 'musta'),
			move => version.engine.moveToString(move)));
		assert.ok(legalMoves[0].length, 'mittausasemassa pitää olla laillisia siirtoja');

		for (const moves of legalMoves)
			assert.deepEqual(moves, legalMoves[0], 'versioiden lailliset siirrot eroavat');

		for (const depth of depths) {
			const samples = versions.map(() => []);
			let expectedMove;
		
			function search(index, measured) {
				const { engine } = versions[index];
				const board = [...position.board];
				const start = performance.now();
				const move = engine.chooseSearchedMove(board, depth);
				const elapsed = performance.now() - start;

				// tarkistukset tehdään ajastuksen ulkopuolella
				assert.deepEqual(board, position.board, 'haku muutti alkuperäistä lautaa!');
				assert.ok(move, 'haku ei palauttanut siirtoa!');

				const notation = engine.moveToString(move);

				assert.ok(legalMoves[index].includes(notation), 'haku palautti laittoman siirron!');

				expectedMove ??= notation;
				
				assert.equal(notation, expectedMove, 'valittu siirto vaihtui toistojen tai versioiden välillä!');
				
				if (measured)
					samples[index].push(elapsed);
			}
			for (let index = 0; index < versions.length; index++)
				search(index, false);

			for (let repeat = 0; repeat < repeats; repeat++) {
				// versioiden suoritusjärjestys vuorottelee jotta toinen ei ole aina ensin
				const order = versions.map((_, index) => index);

				if (repeat % 2)
					order.reverse();

				for (const index of order)
					search(index, true);
			}

			const timings = versions.map((version, index) => ({
				version: version.name, samplesMs: samples[index],
				medianMs: median(samples[index]), minMs: Math.min(...samples[index]), maxMs: Math.max(...samples[index]),
				nodes: countNodes(version.engine, position.board, depth, expectedMove)
			}));

			const currentMs = timings.at(-1).medianMs;
			const reduction = baselineRevision ? 100 * (1 - currentMs / timings[0].medianMs) : null;
			report.results.push({ position: position.name, board: position.board, depth, move: expectedMove, timings, reductionPercent: reduction });
			console.log(`| ${position.name} | ${depth} | ${expectedMove} | ${baselineRevision ? timings[0].medianMs.toFixed(1) : '-'} | ${currentMs.toFixed(1)} | ${reduction === null ? '-' : `${reduction.toFixed(1)} %`} | ${baselineRevision ? timings[0].nodes : '-'} | ${timings.at(-1).nodes} |`);
		}
	}
	if (values.output) {
		const filename = path.resolve(values.output);

		mkdirSync(path.dirname(filename), { recursive: true });
		writeFileSync(filename, `${JSON.stringify(report, null, 2)}\n`);
		console.log(`\nraakamittaukset tallennettu: ${filename}`);
	}
}

try {
	main();
} catch (error) {
	console.error(`mittaus epäonnistui: ${error.message}`);
	process.exitCode = 1;
}
