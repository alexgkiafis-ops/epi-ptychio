(function() {
	// ../../w/book/src/ui/maths.js
	const UP = Object.fromEntries([..."⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᴿᵏᵐʲᵖ"].map((c, i) => [c, "0123456789+−=()niRkmjp"[i]]));
	const DOWN = Object.fromEntries([..."₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼᵣᵤᵥ"].map((c, i) => [c, "0123456789+−=()aeoxhklmnpstijruv"[i]]));
	const TWICE$1 = {
		"≪": "⟨",
		"≫": "⟩",
		"⟪": "⟨",
		"⟫": "⟩"
	};
	const UNDER = "̲";
	function signs(text) {
		const s = [...String(text ?? "")], out = [];
		/** The sign at i with the marks that ride on it. Returns where the next one starts. */
		const one = (i, lift, bar) => {
			let c = s[i++], head = false;
			for (; i < s.length && "̲̅̄".includes(s[i]); i++) if (s[i] === UNDER) head = true;
			else bar = true;
			if (c in UP || c in DOWN) {
				lift ??= c in UP ? "sup" : "sub";
				c = UP[c] ?? DOWN[c];
			}
			for (const k of c in TWICE$1 ? [TWICE$1[c], TWICE$1[c]] : [c]) out.push({
				c: k,
				...lift && { lift },
				...bar && { bar },
				...head && { head }
			});
			return i;
		};
		const read = (i, close, lift, bar) => {
			while (i < s.length) {
				const c = s[i];
				if (c === close) return i + 1;
				const arg = (c === "_" || c === "^") && i + 1 < s.length && !/\s/.test(s[i + 1]) && out.length && !/\s/.test(out.at(-1).c);
				if (arg || (c === "¯" || c === "‾") && s[i + 1] === "{") {
					const l = arg ? lift ?? (c === "_" ? "sub" : "sup") : lift, b = bar || !arg;
					if (s[++i] === "{") i = read(i + 1, "}", l, b);
					else if (/\d/.test(s[i])) while (/\d/.test(s[i] ?? "")) i = one(i, l, b);
					else i = one(i, l, b);
				} else if (c === "{" && close) {
					out.push({
						c,
						...lift && { lift },
						...bar && { bar }
					});
					i = read(i + 1, "}", lift, bar);
					out.push({
						c: "}",
						...lift && { lift },
						...bar && { bar }
					});
				} else i = one(i, lift, bar);
			}
			return i;
		};
		read(0, null, null, false);
		return out;
	}
	const draw = (name, w, d) => `<svg class="m-g" viewBox="0 0 ${w} 20" role="img" aria-label="${name}"><path d="${d}"/></svg>`;
	const DRAWN = {
		"⟨": draw("αριστερή γωνία", 7, "M5.6 1.5 1.8 10l3.8 8.5"),
		"⟩": draw("δεξιά γωνία", 7, "M1.4 1.5 5.2 10l-3.8 8.5"),
		"▷": draw("αρχή της ταινίας", 13, "M2 4.2 11.2 10 2 15.8z"),
		"⊔": draw("κενό", 13, "M2 5.5V16h9V5.5")
	};
	function glued(all) {
		const out = Array(all.length).fill(0);
		let from = 0, n = 0;
		for (let i = 0; i <= all.length; i++) {
			if (i < all.length && !/\s/.test(all[i].c)) continue;
			if (i - from > 1 && all.slice(from, i).some((t) => t.c in DRAWN)) out.fill(++n, from, i);
			from = i + 1;
		}
		return out;
	}
	const SAFE = {
		"&": "&amp;",
		"<": "&lt;",
		">": "&gt;",
		"\"": "&quot;",
		"'": "&#39;"
	};
	/** How a sign is wrapped, outermost first. speech.js builds the same wrappers as elements. */
	const WRAPS = [
		(t) => t.bar && "u class=\"m-bar\"",
		(t) => t.lift,
		(t) => t.head && "u class=\"m-head\""
	];
	function maths(text) {
		const all = signs(text), glue = glued(all), open = [];
		let out = "", word = 0;
		const shut = (to) => {
			while (open.length > to) {
				const tag = open.pop();
				if (tag) out += `</${tag.split(" ")[0]}>`;
			}
		};
		all.forEach((t, i) => {
			if (glue[i] !== word) {
				shut(0);
				out += (word ? "</span>" : "") + (glue[i] ? "<span class=\"m-w\">" : "");
				word = glue[i];
			}
			const want = WRAPS.map((f) => f(t) || "");
			let same = 0;
			while (same < open.length && open[same] === want[same]) same++;
			shut(same);
			for (let k = same; k < want.length; k++) {
				open.push(want[k]);
				if (want[k]) out += `<${want[k]}>`;
			}
			out += DRAWN[t.c] ?? SAFE[t.c] ?? t.c;
		});
		shut(0);
		return out + (word ? "</span>" : "");
	}
	// ../../w/book/src/ui/drawing.js
	const D = Math.PI / 180;
	const SVG = "http://www.w3.org/2000/svg";
	const LETTER = .42;
	const NOTE = .34;
	const GAP = .1;
	const TWICE = .83;
	const ARCH = {
		wide: 66,
		high: 1.147
	};
	const MARK = {
		arm: .62,
		open: 35
	};
	const STUB = {
		long: .9,
		ask: .28
	};
	const STEP = 500;
	const rim = (c, deg, d) => ({
		x: c.x + Math.sin(deg * D) * d,
		y: c.y - Math.cos(deg * D) * d
	});
	const bearing = (a, b) => (Math.atan2(b.x - a.x, a.y - b.y) / D + 360) % 360;
	const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
	function ends(a, b, r, turn) {
		const way = bearing(a, b), out = (way + turn + 360) % 360, back = (way + 180 - turn + 360) % 360, p = rim(a, out, r), q = rim(b, back, r);
		return {
			out,
			in: back,
			x0: p.x,
			y0: p.y,
			x1: q.x,
			y1: q.y
		};
	}
	function merge(moves, alphabet = []) {
		const all = /* @__PURE__ */ new Map(), place = (l) => {
			const i = alphabet.indexOf(l);
			return i < 0 ? alphabet.length : i;
		};
		for (const [from, letter, to] of moves) {
			const key = `${from}>${to}`;
			if (!all.has(key)) all.set(key, {
				key,
				from,
				to,
				letters: []
			});
			if (!all.get(key).letters.includes(letter)) all.get(key).letters.push(letter);
		}
		for (const a of all.values()) a.letters.sort((x, y) => place(x) - place(y));
		return [...all.values()];
	}
	const arch = (c, deg, r, { wide: w, high } = ARCH, n = 32) => Array.from({ length: n + 1 }, (_, i) => {
		const t = i / n * Math.PI, p = rim(c, deg - w / 2 * Math.cos(t), r + high * r * Math.sin(t) ** .75);
		return [p.x, p.y];
	});
	const measure = (pts) => {
		let n = 0;
		for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
		return n;
	};
	function along(pts, s) {
		let i = 1, left = Math.max(0, s);
		for (; i < pts.length - 1; i++) {
			const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
			if (left <= l) break;
			left -= l;
		}
		const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / l, dy = (y1 - y0) / l, d = Math.min(left, l);
		return {
			x: x0 + dx * d,
			y: y0 + dy * d,
			dx,
			dy
		};
	}
	/** Points of a line, close enough to each other that nothing slips between two of them. */
	const dense = (pts, gap) => {
		const l = measure(pts), n = Math.max(1, Math.ceil(l / gap));
		return Array.from({ length: n + 1 }, (_, i) => {
			const p = along(pts, l * i / n);
			return [p.x, p.y];
		});
	};
	const THIN = /[ijlrtfIιίϊ.,:;'!|() 1]/;
	const FAT = /[mwMWΜΩωμ—]/;
	const wide = (text, size) => [...String(text ?? "")].reduce((n, c) => n + (THIN.test(c) ? .34 : FAT.test(c) || /[A-ZΑ-Ω]/.test(c) ? .74 : .58), 0) * size;
	function layout({ states = [], alphabet = [], r = 1.7, turn = 13, pad = 1.2, may = null } = {}) {
		const S = states.map((s) => ({
			loop: 0,
			...s
		})), by = new Map(S.map((s) => [s.id, s])), all = alphabet.length ? [...alphabet] : ["a"], A = ARCH;
		const known = may && new Set(may.map(([from, to]) => `${from}>${to}`)), can = (a, b) => !known || known.has(`${a.id}>${b.id}`);
		const size = (letters) => {
			const em = LETTER * r, h = 1.2 * em;
			return {
				w: Math.max(h, (letters.length * 1.1 - .14) * em),
				h
			};
		};
		const routes = /* @__PURE__ */ new Map();
		function route(from, to) {
			const key = `${from}>${to}`, a = by.get(from), b = by.get(to);
			if (routes.has(key) || !a || !b) return routes.get(key) ?? null;
			let pts, out, back, bow = 0;
			if (a === b) {
				pts = arch(a, a.loop, r);
				out = a.loop - A.wide / 2;
				back = a.loop + A.wide / 2;
			} else {
				const e = ends(a, b, r, turn), others = S.filter((s) => s !== a && s !== b).map((o) => ({
					o,
					top: can(o, o) && rim(o, o.loop, r * (1 + A.high / 2))
				}));
				const tight = (p, wide = 1.3) => others.some(({ o, top }) => Math.hypot(p[0] - o.x, p[1] - o.y) < r * wide || top && Math.hypot(p[0] - top.x, p[1] - top.y) < r * (A.high / 2 + .3));
				({out, in: back} = e);
				pts = [[e.x0, e.y0], [e.x1, e.y1]];
				if (dense(pts, r * .1).some((p) => tight(p))) {
					const l = Math.hypot(b.x - a.x, b.y - a.y), nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l;
					for (bow = r; bow < 9 * r; bow += r * .25) {
						const c = {
							x: (a.x + b.x) / 2 + nx * 2 * bow,
							y: (a.y + b.y) / 2 + ny * 2 * bow
						};
						out = bearing(a, c);
						back = bearing(b, c);
						const p = rim(a, out, r), q = rim(b, back, r);
						pts = Array.from({ length: 25 }, (_, i) => {
							const t = i / 24, u = 1 - t;
							return [u * u * p.x + 2 * u * t * c.x + t * t * q.x, u * u * p.y + 2 * u * t * c.y + t * t * q.y];
						});
						if (!dense(pts, r * .1).some((p) => tight(p, others.some(({ o }) => o.note) ? 2.1 : 1.3))) break;
					}
				}
			}
			const way = {
				key,
				from,
				to,
				loop: a === b,
				pts,
				length: measure(pts),
				out: (out + 360) % 360,
				in: (back + 360) % 360,
				bow
			};
			routes.set(key, way);
			return way;
		}
		/** Is this point inside the loop of a, between the circle and the arch? */
		function inner(a, x, y, m) {
			const dx = x - a.x, dy = y - a.y, far = Math.hypot(dx, dy), c = (((Math.atan2(dx, -dy) / D - a.loop) % 360 + 540) % 360 - 180) / (A.wide / 2);
			return Math.abs(c) < 1 && far > r + m && far < r + A.high * r * (1 - c * c) ** .375 - m;
		}
		function label(from, to, letters = all) {
			const way = route(from, to), a = by.get(from), { w, h } = size(letters);
			if (way.loop) {
				const u = rim({
					x: 0,
					y: 0
				}, a.loop, 1), big = size(all);
				const fits = (d) => [-1, 1].every((i) => [-1, 1].every((j) => inner(a, a.x + u.x * d + i * big.w / 2, a.y + u.y * d + j * big.h / 2, r * .05)));
				const d = [
					.5,
					.45,
					.55,
					.4,
					.6
				].map((k) => r * (1 + A.high * k)).find(fits) ?? r * (1 + A.high + GAP + .05) + Math.abs(u.x) * w / 2 + Math.abs(u.y) * h / 2;
				return {
					x: a.x + u.x * d,
					y: a.y + u.y * d,
					w,
					h
				};
			}
			const p = along(way.pts, way.length / 2), nx = -p.dy, ny = p.dx, d = r * GAP + Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2;
			return {
				x: p.x + nx * d,
				y: p.y + ny * d,
				w,
				h
			};
		}
		const lines = [], boxes = [], core = {
			x0: 1e400,
			y0: 1e400,
			x1: -1e400,
			y1: -1e400
		};
		const grow = (o, x, y, m = 0) => {
			o.x0 = Math.min(o.x0, x - m);
			o.y0 = Math.min(o.y0, y - m);
			o.x1 = Math.max(o.x1, x + m);
			o.y1 = Math.max(o.y1, y + m);
		};
		for (const a of S) {
			grow(core, a.x, a.y, r);
			for (const b of S) if (can(a, b)) {
				for (const p of dense(route(a.id, b.id).pts, r * .12)) {
					lines.push(p);
					grow(core, p[0], p[1]);
				}
				boxes.push(label(a.id, b.id));
			}
		}
		/** Does a box touch a circle, a line or other letters? m: the room it wants round itself. */
		const hit = (R, m) => S.some((s) => Math.hypot(Math.max(Math.abs(s.x - R.x) - R.w / 2, 0), Math.max(Math.abs(s.y - R.y) - R.h / 2, 0)) < r + m * .5) || lines.some((p) => Math.abs(p[0] - R.x) < R.w / 2 + m && Math.abs(p[1] - R.y) < R.h / 2 + m) || boxes.some((b) => Math.abs(b.x - R.x) < (b.w + R.w) / 2 + m && Math.abs(b.y - R.y) < (b.h + R.h) / 2 + m);
		const taken = (s) => [...S.filter((o) => o !== s).flatMap((o) => [can(s, o) && [route(s.id, o.id).out, 0], can(o, s) && [route(o.id, s.id).in, 0]]), can(s, s) && [s.loop, A.wide / 2]].filter(Boolean);
		const room = (s, deg, more = []) => Math.min(360, ...[...taken(s), ...more].map(([t, half]) => apart(t, deg) - half));
		const LEFT = [[270, 45]];
		const near = (b, x, y) => Math.hypot(Math.max(Math.abs(b.x - x) - b.w / 2, 0), Math.max(Math.abs(b.y - y) - b.h / 2, 0));
		const stubs = /* @__PURE__ */ new Map();
		function stub(from, letter) {
			const s = by.get(from), key = `${from} ${letter}`;
			if (stubs.has(key) || !s) return stubs.get(key) ?? null;
			const { w, h } = size([letter]);
			const shape = (deg, side) => {
				const a = rim(s, deg, r), b = rim(s, deg, r * (1 + STUB.long)), q = rim(s, deg, r * (1 + STUB.long + STUB.ask + .06)), nx = Math.cos(deg * D) * side, ny = Math.sin(deg * D) * side;
				const d = r * GAP + Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2, m = rim(s, deg, r * (1 + STUB.long * .5));
				return {
					from,
					letter,
					deg: (deg + 360) % 360,
					pts: [[a.x, a.y], [b.x, b.y]],
					length: r * STUB.long,
					ask: {
						x: q.x,
						y: q.y,
						r: r * STUB.ask
					},
					label: {
						x: m.x + nx * d,
						y: m.y + ny * d,
						w,
						h
					}
				};
			};
			/** Does a round thing touch somebody else's circle, a line or letters? */
			const round = (x, y, d) => S.some((o) => o !== s && Math.hypot(o.x - x, o.y - y) < r + d) || lines.some((q) => Math.hypot(q[0] - x, q[1] - y) < d) || boxes.some((b) => near(b, x, y) < d);
			const free = (t) => !hit(t.label, r * .05) && !round(t.ask.x, t.ask.y, t.ask.r + r * .08) && !dense(t.pts, r * .15).slice(2).some((p) => round(p[0], p[1], r * .26));
			let best = null;
			const told = s.stubs?.[letter];
			for (const deg of told === void 0 ? Array.from({ length: 72 }, (_, i) => i * 5) : [told]) for (const side of [1, -1]) {
				const t = shape(deg, side), far = t.ask.r * 1.2, spill = Math.max(0, core.x0 - t.ask.x + far, t.ask.x + far - core.x1, core.y0 - t.ask.y + far, t.ask.y + far - core.y1);
				const rest = room(s, deg, LEFT) - 60 * spill / r + (side > 0 ? .5 : 0);
				if (best && 1e3 + rest <= best.score) continue;
				const score = (free(t) ? 1e3 : 0) + rest;
				if (!best || score > best.score) best = {
					...t,
					score
				};
			}
			const { score, ...t } = best;
			stubs.set(key, t);
			return t;
		}
		let asked = [];
		const pieces = () => {
			stubs.clear();
			asked = S.flatMap((s) => all.map((l) => stub(s.id, l)));
		};
		const tags = /* @__PURE__ */ new Map();
		/** heed: the pieces that may be asked for are in the way too. Returns whether a note found no room at all. */
		function notes(heed) {
			let stuck = false;
			for (const s of S) {
				if (!s.note) continue;
				const w = wide(s.note, NOTE * r) + .1 * r, h = NOTE * 1.25 * r, m = r * .16;
				const busy = (R) => hit(R, m) || heed && asked.some((t) => near(R, t.ask.x, t.ask.y) < t.ask.r + m || near(R, t.label.x, t.label.y) < Math.max(t.label.w, t.label.h) / 2 + m || dense(t.pts, r * .15).some((p) => near(R, p[0], p[1]) < m * 1.5));
				let best = null;
				for (const side of [1, -1]) for (const k of [
					0,
					-.2,
					.2,
					-.35,
					.35,
					-.5,
					.5,
					-.62,
					.62
				]) {
					const R = {
						x: s.x + k * w,
						y: s.y + side * (r * 1.24 + h / 2),
						w,
						h
					};
					const out = Math.max(0, core.x0 - R.x + w / 2, R.x + w / 2 - core.x1, core.y0 - R.y + h / 2, R.y + h / 2 - core.y1);
					const cost = (busy(R) ? 100 : 0) + 2 * out / r + Math.abs(k) + (side < 0 ? .15 : 0);
					if (!best || cost < best.cost) best = {
						...R,
						cost
					};
				}
				const { cost, ...R } = best;
				if (cost >= 100) stuck = true;
				tags.set(s.id, R);
				boxes.push(R);
			}
			return stuck;
		}
		pieces();
		if (notes(true)) {
			for (const t of tags.values()) boxes.splice(boxes.indexOf(t), 1);
			tags.clear();
			notes(false);
			pieces();
		}
		const marks = /* @__PURE__ */ new Map();
		for (const s of S) {
			const mine = asked.filter((t) => t.from === s.id).map((t) => [t.deg, 20]);
			const shape = (deg) => {
				const tip = rim(s, deg, r * 1.02), arm = (t) => {
					const p = rim(tip, deg + t, r * MARK.arm);
					return [p.x, p.y];
				};
				return {
					deg: (deg + 360) % 360,
					pts: [
						arm(MARK.open),
						[tip.x, tip.y],
						arm(-MARK.open)
					]
				};
			};
			const good = (t) => room(s, t.deg, mine) - (dense(t.pts, r * .12).some((p) => boxes.some((b) => near(b, p[0], p[1]) < r * .1) || lines.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < r * .2)) ? 100 : 0);
			const tries = Array.from({ length: 24 }, (_, i) => shape(270 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 15));
			marks.set(s.id, tries.find((t) => good(t) >= 24) ?? tries.reduce((a, b) => good(b) > good(a) ? b : a));
		}
		for (const m of marks.values()) lines.push(...dense(m.pts, r * .12));
		const all4 = { ...core };
		for (const p of lines) grow(all4, p[0], p[1], r * .1);
		const hold = (R) => {
			grow(all4, R.x - R.w / 2, R.y - R.h / 2);
			grow(all4, R.x + R.w / 2, R.y + R.h / 2);
		};
		boxes.forEach(hold);
		for (const t of asked) {
			hold(t.label);
			grow(all4, t.ask.x, t.ask.y, t.ask.r * 1.2);
		}
		if (!S.length) all4.x0 = all4.y0 = all4.x1 = all4.y1 = 0;
		const box = {
			x: all4.x0 - pad,
			y: all4.y0 - pad,
			w: all4.x1 - all4.x0 + 2 * pad,
			h: all4.y1 - all4.y0 + 2 * pad
		};
		const out = S.map((s) => ({
			...s,
			seat: {
				x: s.x,
				y: s.y - r * .52
			},
			mark: marks.get(s.id),
			tag: tags.get(s.id) ?? null
		}));
		return {
			r,
			turn,
			box,
			states: out,
			route,
			label,
			stub,
			state: (id) => out.find((s) => s.id === id) ?? null,
			order: (ids = out.map((s) => s.id)) => out.filter((s) => ids.includes(s.id)).sort((a, b) => a.x - b.x || a.y - b.y).map((s) => s.id)
		};
	}
	const U = 100;
	const HEAD = 30;
	const CSS = `
svg.dw{display:block;overflow:hidden;pointer-events:none;-webkit-user-select:none;user-select:none;font-family:Commissioner,system-ui,sans-serif;
  --dw-ink:var(--ink,#1c1208);--dw-cream:var(--cream,#fff2cf);--dw-hot:var(--yellow,#ffc42b);--dw-bad:var(--red,#e23a24);--dw-good:var(--good,#2f8a43);--dw-k:0}
.dw .dw-paper{opacity:var(--dw-k)}
.dw .dw-sheet{fill:#f0e3bd}
.dw :is(path,circle){fill:none;stroke-linecap:round;stroke-linejoin:round}
.dw .dw-l{stroke:var(--dw-ink);stroke-width:6}
.dw .dw-h{stroke:var(--dw-cream);stroke-width:19;opacity:calc(1 - var(--dw-k))}
.dw text{text-anchor:middle;fill:var(--dw-ink);stroke:var(--dw-cream);stroke-width:11px;stroke-linejoin:round;paint-order:stroke;stroke-opacity:calc(1 - var(--dw-k))}
@keyframes dw-grow{from{stroke-dashoffset:var(--n)}}
@keyframes dw-in{from{opacity:0}}
@keyframes dw-gone{to{opacity:0}}
@keyframes dw-no{20%{transform:translateX(-15px)}40%{transform:translateX(13px)}60%{transform:translateX(-9px)}80%{transform:translateX(5px)}}
@keyframes dw-turn{to{transform:rotate(27.692deg)}}
@keyframes dw-beat{to{transform:scale(1.14)}}

.dw .dw-state{opacity:0;transition:opacity .25s}
.dw .dw-state.dw-on{opacity:1}
.dw .dw-fill{stroke:none;fill:transparent;transition:fill .15s}
.dw .dw-rim circle,.dw .dw-twice circle{stroke-dasharray:var(--n)}
.dw .dw-on .dw-rim circle{animation:dw-grow .45s cubic-bezier(.3,.1,.2,1) backwards}
.dw .dw-on text{animation:dw-in .3s .15s backwards}
.dw .dw-name{font-size:54px;font-weight:600;font-style:italic}
.dw .dw-note{font-size:34px;font-weight:600}
.dw .dw-twice{opacity:0;transition:opacity .2s}
.dw .dw-final .dw-twice{opacity:1}
.dw .dw-final .dw-twice circle{animation:dw-grow .4s cubic-bezier(.3,.1,.2,1) backwards}
.dw .dw-hit{stroke:none;fill:transparent;pointer-events:none}
.dw .dw-start{opacity:0;transition:opacity .2s}
.dw .dw-start.dw-on{opacity:1}
.dw .dw-start path{stroke-dasharray:var(--n)}
.dw .dw-start.dw-on path{animation:dw-grow .35s backwards}

.dw .dw-way path{stroke-dasharray:var(--n);animation:dw-grow .4s cubic-bezier(.3,.1,.2,1) backwards}
.dw .dw-tip{animation:dw-in .12s .3s backwards}
.dw .dw-label{animation:dw-in .25s .2s backwards}
.dw .dw-label text{font-size:42px;font-weight:700;stroke:none}
.dw .dw-patch{fill:var(--dw-cream);opacity:calc(1 - var(--dw-k));transition:fill .15s}
.dw .dw-lamp{stroke:var(--dw-hot);stroke-width:36;opacity:0;transition:opacity .15s}

.dw .dw-lit>.dw-lamp{opacity:1}
.dw .dw-lit .dw-patch{fill:var(--dw-hot);opacity:1}
.dw .dw-lit .dw-label tspan:not(.dw-lit){opacity:.4}
.dw .dw-lit>.dw-fill{fill:color-mix(in srgb,var(--dw-hot) 62%,transparent)}
.dw .dw-good>.dw-lamp{stroke:var(--dw-good);opacity:.45}
.dw .dw-bad>.dw-lamp{stroke:var(--dw-bad);opacity:.45}
.dw .dw-good .dw-patch{fill:var(--dw-good)}
.dw .dw-bad .dw-patch{fill:var(--dw-bad)}
.dw :is(.dw-good,.dw-bad) .dw-label text{fill:var(--dw-cream)}
.dw .dw-good>.dw-fill{fill:color-mix(in srgb,var(--dw-good) 38%,transparent)}
.dw .dw-bad>.dw-fill{fill:color-mix(in srgb,var(--dw-bad) 38%,transparent)}
.dw .dw-good :is(.dw-rim,.dw-twice,.dw-way,.dw-tip) .dw-l{stroke:var(--dw-good)}
.dw .dw-bad :is(.dw-rim,.dw-twice,.dw-way,.dw-tip) .dw-l{stroke:var(--dw-bad)}

.dw .dw-stub{animation:dw-in .25s backwards}
.dw .dw-stub .dw-way path{animation:none;stroke-dasharray:none}
.dw .dw-stub .dw-way .dw-l{stroke-dasharray:15 17}
.dw .dw-stub .dw-tip{animation:none}
.dw .dw-ask{transform-box:fill-box;transform-origin:center;animation:dw-beat .8s ease-in-out infinite alternate}
.dw .dw-ask circle{fill:var(--dw-hot);stroke:var(--dw-ink);stroke-width:5}
.dw .dw-ask text{font-size:40px;font-weight:800;stroke:none}

.dw .dw-ring{opacity:0;transition:opacity .12s,transform .16s cubic-bezier(.2,.7,.2,1)}
.dw.dw-picking .dw-ring{opacity:1}
.dw .dw-ring circle:first-child{stroke:var(--dw-ink);stroke-width:16}
.dw .dw-ring circle:last-child{stroke:var(--dw-hot);stroke-width:8;stroke-dasharray:36 19.1;transform-box:fill-box;transform-origin:center}
.dw.dw-picking .dw-ring circle:last-child{animation:dw-turn 1.1s linear infinite}
.dw.dw-picking .dw-can .dw-hit{pointer-events:all;cursor:pointer}
.dw.dw-picking .dw-can:not(.dw-lit)>.dw-fill{fill:rgba(255,255,255,.5)}

.dw .dw-out{animation:dw-gone .25s forwards!important}

.dw .dw-token{opacity:0;transition:opacity .15s}
.dw .dw-token.dw-on{opacity:1}
.dw .dw-dot{fill:var(--dw-hot);stroke:var(--dw-ink);stroke-width:6}
.dw .dw-token.dw-no>g{animation:dw-no .4s}
.dw .dw-token.dw-no .dw-dot{fill:var(--dw-bad)}
@media (prefers-reduced-motion:reduce){.dw *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01s!important}}
`;
	const make = (tag, attrs = {}, kids = []) => {
		const e = document.createElementNS(SVG, tag);
		for (const k in attrs) e.setAttribute(k, attrs[k]);
		e.append(...kids);
		return e;
	};
	/** Every line twice: a light edge below, that reads on any picture and goes when the paper comes, and the ink above. */
	const pair = (tag, attrs, name) => make("g", { class: name }, [make(tag, {
		...attrs,
		class: "dw-h"
	}), make(tag, {
		...attrs,
		class: "dw-l"
	})]);
	/** Words as maths.js reads them: q_0 has its 0 below the line. */
	function write(text, size, attrs) {
		const t = make("text", attrs);
		let off = 0, run = null, was;
		for (const s of signs(text)) {
			if (!run || s.lift !== was) {
				const want = s.lift === "sub" ? .24 * size : s.lift === "sup" ? -.42 * size : 0;
				run = make("tspan", {
					...want !== off && { dy: +(want - off).toFixed(1) },
					...s.lift && {
						"font-size": +(size * .68).toFixed(1),
						"font-style": "normal"
					}
				});
				off = want;
				was = s.lift;
				t.append(run);
			}
			run.textContent += s.c;
		}
		return t;
	}
	const SLIP = 16;
	let made = 0;
	function createDrawing(given = {}) {
		const L = layout(given), { r, box } = L, alphabet = given.alphabet ?? [], k = U / r, n = (v) => +(v * k).toFixed(1);
		const line = (pts) => "M" + pts.map((p) => `${n(p[0])} ${n(p[1])}`).join("L");
		const root = make("svg", {
			class: "dw",
			viewBox: `${box.x} ${box.y} ${box.w} ${box.h}`,
			role: "img",
			"aria-label": "Το σχήμα του αυτομάτου"
		});
		const id = `dw-stain-${++made}`, far = Math.max(box.w, box.h, 1) * 60, stain = (name, x, y, d) => `<radialGradient id="${id}${name}" gradientUnits="userSpaceOnUse" cx="${box.x + box.w * x}" cy="${box.y + box.h * y}" r="${Math.max(box.w, box.h) * d}"><stop offset="0" stop-color="#96601e" stop-opacity=".15"/><stop offset="1" stop-color="#96601e" stop-opacity="0"/></radialGradient>`;
		const sheet = (fill) => `<rect x="${box.x - far}" y="${box.y - far}" width="${box.w + 2 * far}" height="${box.h + 2 * far}" ${fill}/>`;
		root.innerHTML = `<style>${CSS}</style><defs>${stain("a", .9, .04, .4)}${stain("b", 0, 1, .5)}</defs>
    <g class="dw-paper">${sheet("class=\"dw-sheet\"")}${sheet(`fill="url(#${id}a)"`)}${sheet(`fill="url(#${id}b)"`)}</g>
    <g transform="scale(${1 / k})"><g class="dw-arrows"></g><g class="dw-starts"></g><g class="dw-states"></g><g class="dw-stubs"></g>
      <g class="dw-ring"><circle r="114"/><circle r="114"/></g><g class="dw-token"><g><circle class="dw-h" r="21"/><circle class="dw-dot" r="21"/></g></g></g>`;
		const $ = (q) => root.querySelector(q), layer = {
			arrows: $(".dw-arrows"),
			starts: $(".dw-starts"),
			states: $(".dw-states"),
			stubs: $(".dw-stubs")
		}, ringG = $(".dw-ring"), tokenG = $(".dw-token");
		const waiting = /* @__PURE__ */ new Set();
		let gone = false;
		const sleep = (ms) => new Promise((ok) => {
			const w = {
				ok,
				id: setTimeout(() => {
					waiting.delete(w);
					ok(true);
				}, ms)
			};
			waiting.add(w);
		});
		const fade = (g) => {
			g.classList.add("dw-out");
			sleep(300).then(() => g.remove());
		};
		const still = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
		const nodes = /* @__PURE__ */ new Map(), offs = [];
		for (const s of L.states) {
			const hit = make("circle", {
				class: "dw-hit",
				r: 128
			}), around = (2 * Math.PI * U * 1.01).toFixed(0);
			const g = make("g", {
				class: "dw-state",
				transform: `translate(${n(s.x)} ${n(s.y)})`,
				style: `--n:${around}`
			}, [
				make("circle", {
					class: "dw-fill",
					r: U
				}),
				pair("circle", { r: U }, "dw-rim"),
				pair("circle", { r: U * TWICE }, "dw-twice"),
				write(s.name ?? s.id, 54, {
					class: "dw-name",
					y: 17
				})
			]);
			if (s.tag) {
				const t = make("text", {
					class: "dw-note",
					x: n(s.tag.x - s.x),
					y: n(s.tag.y - s.y) + 12
				});
				t.textContent = s.note;
				g.append(t);
			}
			g.append(hit);
			const start = pair("path", { d: line(s.mark.pts) }, "dw-start");
			start.setAttribute("style", `--n:${Math.ceil(2 * MARK.arm * U * 1.02)}`);
			layer.states.append(g);
			layer.starts.append(start);
			nodes.set(s.id, {
				g,
				start
			});
			let press = null;
			const down = (e) => {
				if (!asking?.list.includes(s.id) || e.button) return;
				e.preventDefault();
				e.stopPropagation();
				asking.at = asking.list.indexOf(s.id);
				ring();
				press = {
					id: e.pointerId,
					x: e.clientX,
					y: e.clientY
				};
			};
			const up = (e) => {
				const p = press;
				press = null;
				if (p?.id === e.pointerId && asking?.list.includes(s.id) && Math.hypot(e.clientX - p.x, e.clientY - p.y) < SLIP) done(s.id);
			}, lost = () => {
				press = null;
			};
			const over = (e) => {
				if (e.pointerType === "mouse" && asking?.list.includes(s.id)) {
					asking.at = asking.list.indexOf(s.id);
					ring();
				}
			};
			const on = {
				pointerdown: down,
				pointerup: up,
				pointercancel: lost,
				pointerenter: over
			};
			for (const t in on) hit.addEventListener(t, on[t]);
			offs.push(() => {
				for (const t in on) hit.removeEventListener(t, on[t]);
			});
		}
		const arrows = /* @__PURE__ */ new Map();
		/** The two strokes at the point of a line. */
		function tip(pts, length) {
			const e = along(pts, length), b = along(pts, Math.max(0, length - r * .2)), a = Math.atan2(e.y - b.y, e.x - b.x), p = (t) => `${(n(e.x) - Math.cos(a + t) * HEAD).toFixed(1)} ${(n(e.y) - Math.sin(a + t) * HEAD).toFixed(1)}`;
			return `M${p(.48)}L${n(e.x)} ${n(e.y)}L${p(-.48)}`;
		}
		function letters(a, at) {
			const g = make("g", {
				class: "dw-label",
				transform: `translate(${n(at.x)} ${n(at.y)})`
			}, [make("rect", {
				class: "dw-patch",
				x: n(-at.w / 2),
				y: n(-at.h / 2),
				width: n(at.w),
				height: n(at.h),
				rx: 13
			})]);
			const t = make("text", { y: 14 });
			a.letters.forEach((l, i) => {
				if (i) t.append(Object.assign(make("tspan"), { textContent: "," }));
				t.append(Object.assign(make("tspan", {
					"data-l": l,
					...i && { dx: 9 }
				}), { textContent: l }));
			});
			g.append(t);
			return {
				g,
				t
			};
		}
		function relabel(a) {
			a.label?.remove();
			const made = letters(a, L.label(a.from, a.to, a.letters));
			a.label = made.g;
			a.text = made.t;
			a.g.append(made.g);
		}
		function draw(w) {
			const way = L.route(w.from, w.to), d = line(way.pts);
			const g = make("g", {
				class: "dw-arrow",
				style: `--n:${Math.ceil(n(way.length) * 1.02 + 2)}`
			}, [
				make("path", {
					d,
					class: "dw-lamp"
				}),
				pair("path", { d }, "dw-way"),
				pair("path", { d: tip(way.pts, way.length) }, "dw-tip")
			]);
			const a = {
				...w,
				way,
				g
			};
			relabel(a);
			layer.arrows.append(g);
			return a;
		}
		function set({ circles = true, start = null, finals = [], moves = [] } = {}) {
			for (const [id, o] of nodes) {
				o.g.classList.toggle("dw-on", !!circles);
				o.g.classList.toggle("dw-final", finals.includes(id));
				o.start.classList.toggle("dw-on", start === id);
			}
			const want = merge(moves.filter((m) => nodes.has(m[0]) && nodes.has(m[2])), alphabet);
			for (const [key, a] of arrows) if (!want.some((w) => w.key === key)) {
				fade(a.g);
				arrows.delete(key);
			}
			for (const w of want) {
				const old = arrows.get(w.key);
				if (!old) arrows.set(w.key, draw(w));
				else if (old.letters.join() !== w.letters.join()) {
					old.letters = w.letters;
					relabel(old);
				}
			}
			relight();
		}
		function paper(v) {
			root.style.setProperty("--dw-k", Math.max(0, Math.min(1, +v || 0)));
		}
		let lit = null, glow = null;
		const look = (g, name) => {
			g.classList.toggle("dw-lit", !!name);
			g.classList.toggle("dw-good", name === "good");
			g.classList.toggle("dw-bad", name === "bad");
		};
		function relight() {
			for (const [id, o] of nodes) look(o.g, lit?.states.includes(id) ? lit.look : null);
			for (const a of arrows.values()) {
				const hot = glow?.key === a.key, on = hot ? [glow.letter] : lit ? lit.arrows.filter(([from, l]) => from === a.from && a.letters.includes(l)).map((m) => m[1]) : [];
				look(a.g, hot ? "hot" : on.length ? lit.look : null);
				for (const t of a.text.children) t.classList.toggle("dw-lit", on.includes(t.getAttribute("data-l")));
			}
		}
		function light(marks, name = "hot") {
			lit = marks ? {
				states: marks.states ?? [],
				arrows: marks.arrows ?? [],
				look: name
			} : null;
			relight();
		}
		let tok = null, motion = null, frame = 0;
		const put = (p) => tokenG.setAttribute("transform", `translate(${n(p.x)} ${n(p.y)})`);
		/** Whatever is on its way is there at once. */
		function arrive() {
			const m = motion;
			if (!m) return;
			motion = null;
			cancelAnimationFrame(frame);
			m.end();
		}
		function token(id) {
			arrive();
			const s = L.state(id);
			tok = s ? id : null;
			tokenG.classList.remove("dw-no");
			tokenG.classList.toggle("dw-on", !!s);
			if (s) put(s.seat);
		}
		function step(from, letter) {
			arrive();
			const s = L.state(from);
			if (!s || gone) return Promise.resolve(null);
			if (tok !== from) token(from);
			const a = [...arrows.values()].find((a) => a.from === from && a.letters.includes(letter));
			if (!a) {
				tokenG.classList.remove("dw-no");
				tokenG.getBoundingClientRect();
				tokenG.classList.add("dw-no");
				return sleep(400).then(() => {
					tokenG.classList.remove("dw-no");
					return null;
				});
			}
			const to = L.state(a.to), pts = [
				[s.seat.x, s.seat.y],
				...a.way.pts,
				[to.seat.x, to.seat.y]
			], length = measure(pts), t0 = performance.now(), glide = !still();
			glow = {
				key: a.key,
				letter
			};
			relight();
			return new Promise((ok) => {
				const mine = motion = { end() {
					tok = a.to;
					put(to.seat);
					ok(gone ? null : a.to);
					sleep(220).then(() => {
						if (glow?.key === a.key && !motion) {
							glow = null;
							relight();
						}
					});
				} };
				const tick = () => {
					if (motion !== mine) return;
					const t = (performance.now() - t0) / STEP;
					if (t >= 1) return arrive();
					if (glide) put(along(pts, (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) * length));
					frame = requestAnimationFrame(tick);
				};
				frame = requestAnimationFrame(tick);
				sleep(700).then(() => {
					if (motion === mine) arrive();
				});
			});
		}
		let asked = null;
		function stub(from, letter) {
			if (asked) {
				fade(asked);
				asked = null;
			}
			const t = from === null || from === void 0 ? null : L.stub(from, letter);
			if (!t) return;
			const made = letters({ letters: [letter] }, t.label), q = make("text", { y: 14 });
			q.textContent = "?";
			asked = make("g", { class: "dw-stub" }, [
				pair("path", { d: line(t.pts) }, "dw-way"),
				pair("path", { d: tip(t.pts, t.length) }, "dw-tip"),
				make("g", { transform: `translate(${n(t.ask.x)} ${n(t.ask.y)})` }, [make("g", { class: "dw-ask" }, [make("circle", { r: n(t.ask.r) }), q])]),
				made.g
			]);
			layer.stubs.append(asked);
		}
		let asking = null;
		function ring() {
			const s = L.state(asking.list[asking.at]);
			ringG.style.transform = `translate(${n(s.x)}px,${n(s.y)}px)`;
			for (const [id, o] of nodes) o.g.classList.toggle("dw-at", id === s.id);
		}
		function done(v) {
			const a = asking;
			if (!a) return false;
			asking = null;
			root.classList.remove("dw-picking");
			for (const o of nodes.values()) o.g.classList.remove("dw-can", "dw-at");
			a.ok(v);
			return true;
		}
		function pick({ among, first } = {}) {
			done(null);
			const list = L.order(among);
			if (!list.length || gone) return Promise.resolve(null);
			return new Promise((ok) => {
				asking = {
					ok,
					list,
					at: Math.max(0, list.indexOf(first))
				};
				for (const [id, o] of nodes) o.g.classList.toggle("dw-can", list.includes(id));
				ring();
				root.classList.add("dw-picking");
			});
		}
		function move(dir) {
			if (!asking) return false;
			asking.at = ((asking.at + Math.sign(dir)) % asking.list.length + asking.list.length) % asking.list.length;
			ring();
			return true;
		}
		function formal({ start = null, finals = [], moves = [] } = {}) {
			const name = (q) => L.state(q)?.name ?? "?", list = (ids) => ids.length ? `{${ids.map(name).join(", ")}}` : "∅", ids = L.states.map((s) => s.id);
			const part = (sign, words) => `<dt style="margin:0;font-weight:600;white-space:nowrap">${maths(sign)}</dt><dd style="margin:0;opacity:.75">${words}</dd>`;
			const cell = "padding:.1em .9em;text-align:center;font-weight:500", top = cell + ";border-bottom:.09em solid;font-style:italic";
			const e = document.createElement("div");
			e.className = "dw-formal";
			e.style.cssText = "display:inline-grid;gap:.55em;justify-items:start;text-align:left;font:500 1rem/1.4 Commissioner,system-ui,sans-serif";
			e.innerHTML = `<p style="margin:0">Το πεπερασμένο αυτόματο <b style="white-space:nowrap">M(K, Σ, δ, s, F)</b></p>
      <dl style="display:grid;grid-template-columns:auto auto;gap:.1em 1.1em;margin:0">${part(`K = ${list(ids)}`, "οι καταστάσεις")}${part(`Σ = {${alphabet.join(", ")}}`, "το αλφάβητο")}${part(`s = ${name(start)}`, "η αρχική κατάσταση")}${part(`F = ${list(ids.filter((q) => finals.includes(q)))}`, "οι τελικές καταστάσεις")}${part("δ", "η συνάρτηση μετάβασης: κάθε γραμμή της ένα βέλος")}</dl>
      <table style="border-collapse:collapse;margin-left:.6em"><thead><tr><th style="${top}">q</th><th style="${top}">σ</th><th style="${top}">δ(q, σ)</th></tr></thead><tbody>${ids.flatMap((q) => alphabet.map((l) => {
				const to = moves.find((m) => m[0] === q && m[1] === l)?.[2];
				return `<tr><td style="${cell}">${maths(name(q))}</td><td style="${cell}">${maths(l)}</td><td style="${cell}">${to === void 0 ? "—" : maths(name(to))}</td></tr>`;
			})).join("")}</tbody></table>`;
			return e;
		}
		function remove() {
			gone = true;
			done(null);
			arrive();
			cancelAnimationFrame(frame);
			for (const w of waiting) {
				clearTimeout(w.id);
				w.ok(false);
			}
			waiting.clear();
			for (const off of offs) off();
			root.remove();
		}
		return {
			el: root,
			box,
			set,
			paper,
			token,
			step,
			light,
			stub,
			pick,
			move,
			choose: () => !!asking && done(asking.list[asking.at]),
			cancel: () => done(null),
			formal,
			remove
		};
	}
	// work/demo-src.js
	const $ = (q, el = document) => el.querySelector(q);
	const $$ = (q, el = document) => [...el.querySelectorAll(q)];
	const ask = new URLSearchParams(location.search);
	const root = document.documentElement;
	const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
	if (ask.has("dark")) root.dataset.theme = "dark";
	if (ask.has("light")) root.dataset.theme = "light";
	document.body;
	if (ask.has("game")) {
		const desk = document.createElement("div"), sheet = document.createElement("div");
		desk.className = "vivlio-desk";
		sheet.className = "vivlio in-game";
		for (const n of [...document.body.childNodes]) if (n.nodeName !== "SCRIPT") sheet.append(n);
		document.body.className = "in-the-game";
		desk.append(sheet);
		document.body.append(desk);
		const s = document.createElement("style");
		s.textContent = "html{font-size:clamp(14px,min(1.17vw,2.08vh),28px);height:100%;background:#1c1208}body.in-the-game{height:100%;overflow:hidden;position:relative}";
		document.head.append(s);
		const back = document.createElement("button");
		back.className = "to-game";
		back.type = "button";
		back.innerHTML = "<kbd>Esc</kbd><span>Πίσω στο παιχνίδι</span>";
		$(".running .theme").before(back);
	}
	const scroller = ask.has("game") ? $(".vivlio-desk") : window;
	const top = () => ask.has("game") ? scroller.scrollTop : scrollY;
	$(".theme")?.addEventListener("click", () => {
		const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
		root.dataset.theme = dark ? "light" : "dark";
	});
	const heads = $$(".chapter > section[id]").filter((s) => $("h2", s));
	const links = $$(".sections a");
	const line = $(".read-line");
	const thumb = $(".thumb");
	let last = 0;
	let waiting = false;
	function where() {
		waiting = false;
		const y = top(), tall = (ask.has("game") ? scroller.scrollHeight - scroller.clientHeight : document.documentElement.scrollHeight - innerHeight) || 1;
		line?.style.setProperty("--read", Math.min(1, Math.max(0, y / tall)).toFixed(3));
		let at = heads[0];
		for (const s of heads) if (s.getBoundingClientRect().top < innerHeight * .35) at = s;
		for (const a of links) a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + at.id);
		const name = $("h2", at).lastChild?.textContent ?? "";
		if ($(".in-section")) $(".in-section").textContent = [...$("h2", at).childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim() || name;
		if (thumb && innerHeight < 480) thumb.classList.toggle("away", y > last && y > 80);
		last = y;
	}
	scroller.addEventListener("scroll", () => {
		if (!waiting) {
			waiting = true;
			requestAnimationFrame(where);
		}
	}, { passive: true });
	where();
	const MACHINES = {
		mod3: {
			states: [
				{
					id: "q0",
					name: "q_0",
					x: 0,
					y: 0,
					loop: 0
				},
				{
					id: "q1",
					name: "q_1",
					x: 7.4,
					y: 0,
					loop: 0
				},
				{
					id: "q2",
					name: "q_2",
					x: 14.8,
					y: 0,
					loop: 0
				}
			],
			alphabet: ["a", "b"],
			start: "q0",
			finals: ["q0"],
			moves: [
				[
					"q0",
					"a",
					"q1"
				],
				[
					"q1",
					"a",
					"q2"
				],
				[
					"q2",
					"a",
					"q0"
				],
				[
					"q0",
					"b",
					"q0"
				],
				[
					"q1",
					"b",
					"q1"
				],
				[
					"q2",
					"b",
					"q2"
				]
			]
		},
		silo: {
			states: [
				{
					id: "0",
					name: "0",
					x: 0,
					y: 0
				},
				{
					id: "1",
					name: "1",
					x: 6,
					y: 0
				},
				{
					id: "2",
					name: "2",
					x: 12,
					y: 0
				}
			],
			alphabet: ["a", "b"],
			start: "0",
			finals: ["0"],
			moves: [
				[
					"0",
					"a",
					"1"
				],
				[
					"1",
					"a",
					"2"
				],
				[
					"2",
					"b",
					"1"
				],
				[
					"1",
					"b",
					"0"
				]
			]
		}
	};
	const called = (m, id) => m.states.find((s) => s.id === id).name;
	for (const box of $$("[data-machine]")) {
		const m = MACHINES[box.dataset.machine], d = createDrawing({
			states: m.states,
			alphabet: m.alphabet,
			may: m.moves.map(([a, , b]) => [a, b]),
			pad: .25
		});
		($(".stage", box) ?? box).append(d.el);
		d.set({
			start: m.start,
			finals: m.finals,
			moves: m.moves
		});
		const run = $(".run", box);
		if (!run) continue;
		const tape = $(".tape", run), said = $(".said", run);
		let word = run.dataset.word ?? "", turn = 0;
		const strip = (at = -1) => tape.innerHTML = word ? [...word].map((l, i) => `<b class="${i === at ? "at" : i < at ? "read" : ""}">${l}</b>`).join("") : `<b class="none">ε</b>`;
		const put = (w) => {
			turn++;
			word = w;
			strip();
			d.token(null);
			said.innerHTML = maths(word ? "Πάτα «Διάβασε», και κοίτα την τελεία." : "Η ε, η κενή λέξη. Διαβάζεται κι αυτή.");
		};
		async function read(upTo = 1e400) {
			const mine = ++turn;
			said.innerHTML = maths(`Ξεκινάει από την ${called(m, m.start)}.`);
			d.token(m.start);
			strip(0);
			await sleep(350);
			let at = m.start;
			for (const [i, l] of [...word].entries()) {
				if (mine !== turn) return;
				if (i >= upTo) {
					strip(i);
					return;
				}
				strip(i);
				at = await d.step(at, l);
				if (mine !== turn) return;
				said.innerHTML = maths(`Διάβασε ${l}: είναι στην ${called(m, at)}.`);
				await sleep(200);
			}
			if (mine !== turn) return;
			const yes = m.finals.includes(at);
			strip(word.length);
			said.innerHTML = `<b class="verdict ${yes ? "yes" : "no"}">${yes ? "ΝΑΙ" : "ΟΧΙ"}</b>${maths(`Τελείωσε στην ${called(m, at)}, που ${yes ? "" : "δεν "}είναι τελική.`)}`;
		}
		run.addEventListener("click", (e) => {
			const b = e.target.closest("button");
			if (!b) return;
			if (b.dataset.l && word.length < 8) put(word + b.dataset.l);
			else if ("cut" in b.dataset) put(word.slice(0, -1));
			else if ("read" in b.dataset) read();
		});
		strip();
		box.demo = {
			read,
			put
		};
	}
	for (const box of $$("[data-right]")) {
		$("form", box).addEventListener("submit", (e) => {
			e.preventDefault();
			const chosen = $("input:checked", box);
			if (!chosen) return;
			const right = chosen.value === box.dataset.right;
			for (const o of $$(".option", box)) o.classList.remove("was-right", "was-wrong");
			chosen.closest(".option").classList.add(right ? "was-right" : "was-wrong");
			box.dataset.state = right ? "right" : "wrong";
		});
		box.addEventListener("change", () => {
			delete box.dataset.state;
			for (const o of $$(".option", box)) o.classList.remove("was-right", "was-wrong");
		});
	}
	for (const box of $$("[data-check]")) {
		const input = $("input[type=text]", box), many = (w, l) => [...w].filter((c) => c === l).length;
		box.addEventListener("click", (e) => {
			const b = e.target.closest("button");
			if (!b) return;
			if (b.dataset.l) input.value += b.dataset.l;
			else if ("cut" in b.dataset) input.value = input.value.slice(0, -1);
			else return;
			delete box.dataset.state;
		});
		$("form", box).addEventListener("submit", (e) => {
			e.preventDefault();
			const w = input.value.trim(), right = w === "aaabbb";
			if (!right) {
				$(".result.wrong .tape", box).innerHTML = w ? [...w].map((l) => `<b>${l.replace(/[<&]/g, "")}</b>`).join("") : "<b class=\"none\">ε</b>";
				$(".result.wrong .says", box).innerHTML = maths(/^[ab]*$/.test(w) ? /^a*b*$/.test(w) ? `Έχει ${many(w, "a")} a και ${many(w, "b")} b, και ${w.length} γράμματα.` : "Μετά από b έρχεται πάλι a." : "Έχει και γράμματα που δεν είναι a ή b.");
			}
			box.dataset.state = right ? "right" : "wrong";
		});
	}
	for (const box of $$("[data-cutter]")) {
		const word = box.dataset.word, first = +box.dataset.first, tape = $(".cutter .tape", box), out = $(".stepper output", box);
		let from = 1, long = 1, i = 1;
		const many = (w, l) => [...w].filter((c) => c === l).length, cells = (w) => [...w].map((l) => `<b>${l}</b>`).join("");
		function paint() {
			const x = word.slice(0, from), y = word.slice(from, from + long), z = word.slice(from + long), w = x + y.repeat(i) + z;
			tape.innerHTML = `<span class="part x" data-name="x${x ? "" : " = ε"}">${cells(x)}</span>` + Array.from({ length: i }, (_, k) => `<span class="part y${k ? " again" : ""}" data-name="y">${cells(y)}</span>`).join("") + `<span class="part z" data-name="z">${cells(z)}</span>`;
			out.innerHTML = maths(`i = ${i}`);
			const inside = many(w, "a") === many(w, "b");
			for (const s of $$(".says", box)) s.innerHTML = maths(`Τα a είναι ${many(w, "a")} και τα b ${many(w, "b")}.`);
			if (i === 1) delete box.dataset.state;
			else box.dataset.state = inside ? "wrong" : "right";
			if (i === 1 && box.dataset.touched) box.dataset.state = "wrong";
		}
		box.addEventListener("click", (e) => {
			const b = e.target.closest("button");
			if (!b) return;
			box.dataset.touched = 1;
			if (b.dataset.y === "left") from = Math.max(0, from - 1);
			else if (b.dataset.y === "right") from = Math.min(first - long, from + 1);
			else if (b.dataset.y === "more") long = Math.min(first - from, long + 1);
			else if (b.dataset.y === "less") long = Math.max(1, long - 1);
			else if (b.dataset.i) i = Math.max(0, Math.min(3, i + +b.dataset.i));
			paint();
		});
		paint();
	}
	for (const box of $$("[data-order]")) {
		const list = $(".order", box);
		list.addEventListener("click", (e) => {
			const b = e.target.closest("[data-move]");
			if (!b) return;
			const li = b.closest("li"), to = +b.dataset.move < 0 ? li.previousElementSibling : li.nextElementSibling;
			if (to) +b.dataset.move < 0 ? to.before(li) : to.after(li);
			delete box.dataset.state;
			b.focus();
		});
		$("form", box).addEventListener("submit", (e) => {
			e.preventDefault();
			const bad = $$("li", list).map((li) => +li.dataset.n).findIndex((n, k) => n !== k + 1);
			if (bad >= 0) $(".result.wrong .says", box).textContent = `Οι πρώτες ${bad} γραμμές είναι στη θέση τους. Κοίτα τη γραμμή ${bad + 1}: μπορείς να τη γράψεις πριν από αυτές που είναι κάτω της;`;
			box.dataset.state = bad < 0 ? "right" : "wrong";
		});
	}
	for (const box of $$(".corrector")) box.addEventListener("change", () => {
		const o = $(".sum output", box);
		if (o) o.textContent = $$("input:checked", box).reduce((n, c) => n + +c.value, 0);
	});
	window.demo = { async show(what) {
		const pick = (id, v) => {
			$(`#${id} input[value=${v}]`).checked = true;
			$(`#${id} form`).requestSubmit();
		};
		if (what === "run") await $("#fig-10-1").demo.read(3);
		if (what === "ran") await $("#fig-10-1").demo.read();
		if (what === "try-right") pick("try-10-1", "yes");
		if (what === "try-wrong") pick("try-10-1", "no");
		if (what === "cut") {
			for (const k of ["more", "more"]) $(`#try-10-2 [data-y=${k}]`).click();
			$("#try-10-2 [data-i=\"1\"]").click();
		}
		if (what === "cut-in") {
			$("#try-10-2 [data-i=\"-1\"]").click();
			$("#try-10-2 [data-i=\"1\"]").click();
		}
		if (what === "word-wrong") {
			$("#p101").value = "aabbbb";
			$("#p-10-1 form").requestSubmit();
			$("#p-10-1 .hint").open = true;
		}
		if (what === "word-right") {
			$("#p101").value = "aaabbb";
			$("#p-10-1 form").requestSubmit();
		}
		if (what === "order-wrong") $("#p-10-3 form").requestSubmit();
		if (what === "solution") {
			for (const h of $$("#p-10-4 .hint")) h.open = true;
			$("#p-10-4 .solution").open = true;
			for (const c of $$("#p-10-4 .point input").slice(0, 3)) c.click();
		}
		if (what === "p2-wrong") pick("p-10-2", "no");
	} };
})();
