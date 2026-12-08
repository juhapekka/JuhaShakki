const { readFileSync } = require('node:fs');
const { createContext, runInContext } = require('node:vm');

// tässä pitää olla sama latausjärjestys kuin index.html:ssä
// app.js käynnistää pelin viimeisenä
// Absoluuttinen tiedostopolku yhdistää vm-koodin kattavuusraportissa lähdetiedostoon.
const scripts = ['board.js', 'moves.js', 'ai.js', 'ui.js', 'app.js'].map(filename => ({
	filename: require.resolve(`../../public/${filename}`),
	source: readFileSync(require.resolve(`../../public/${filename}`), 'utf8')
}));

// Testeille korvikeselain :) käyttöliittymän elementit pitää lisää tänne
function loadApp(difficulty = 'normal') {
	const workers = [];
	const timers = new Map();
	let nextTimerId = 1;
	// worker ja ajastimet käynnistetään testeissä hallitusti
	class TestWorker {
		constructor(filename) {
			this.filename = filename;
			this.messages = [];
			this.terminated = false;
			workers.push(this);
		}
		postMessage(message) { this.messages.push(structuredClone(message)); }
		terminate() { this.terminated = true; }
		respond(move) { this.onmessage({ data: structuredClone(move) }); }
	}
	function runTimers() {
		const callbacks = [...timers.values()];
		timers.clear();
		for (const callback of callbacks)
			callback();
	}

	// tää tarvitaan vain historian takia, muuten createElement voisi olla tyhjä
	function createElement() {
		const element = {
			children: [], className: '', textContent: '', hidden: false, disabled: false,
			scrollHeight: 0, scrollTop: 0, attributes: {},
			replaceChildren(...children) { this.children = children; },
			append(...children) { this.children.push(...children); },
			setAttribute(name, value) { this.attributes[name] = String(value); },
			getAttribute(name) { return this.attributes[name]; }
		};

		element.classList = {
			contains: name => element.className.split(' ').includes(name),
			toggle: (name, force) => {
				const classes = new Set(element.className.split(' ').filter(Boolean));
				const enabled = force ?? !classes.has(name);

				if (enabled)
					classes.add(name);
				else
					classes.delete(name);

				element.className = [...classes].join(' ');
				
				return enabled;
			}
		};
		return element;
	}

	const lauta = createElement();
	const body = createElement();
	const historyList = createElement();
	const statusElement = { textContent: '' };
	const difficultyElement = { value: difficulty };
	const newGameElement = {};
	const elements = {
		'#board': lauta,
		'#status': statusElement,
		'#vaikeus': difficultyElement,
		'#uusipeli': newGameElement,
		'#move-history': historyList
	};
	const app = createContext({
		Worker: TestWorker,
		setTimeout: callback => {
			const id = nextTimerId++;
			timers.set(id, callback);
			return id;
		},
		clearTimeout: id => timers.delete(id),
		document: {
			body,
			querySelector: selector => elements[selector] ?? null,
			createElement
		}
	});
	for (const { filename, source } of scripts) {
		runInContext(source, app, { filename });
	}
	return { app,
			 lauta,
			 statusElement,
			 difficultyElement,
			 newGameElement,
			 workers,
			 timers,
			 runTimers,
			 body,
			 historyList
			};
}

module.exports = { loadApp };
