/* Plays the coast (docs/places/coast.md, 6) from the hill to the sheet of June 2026, and on over the bridge. Five ways:
     tools/turn.sh node tools/play.mjs tools/play/coast.mjs /tmp/coast [--way=intended|mistakes|strays|fast|old] [--phone] [--size=390x844] [--limit=600] [--from=title|light|tolls|sheet] [--breaks]
   intended   as the design has it: every step, every line read. What he does first at the little gate is a coin
   mistakes   the wrong arrow under the feet, words that took the other lamp until grandma does one with him, the arrow of the lighthouse wrong three times,
              every arrow of the tolls wrong three times, the > and the double circles too, and then he pays there first, twice, and goes away in the middle,
              a reload in the middle of everything
   strays     nobody listens: down the hill without a word, straight through the bar before anybody knows him, and on to the lighthouse. There he pulls a lever, and Αργύρης asks
              him whether he can read a drawing. So he goes back and learns it, what he does first is a push, and he runs through in the middle of what she says
   fast       straight to the tolls, where only the paper of Φανή hangs. Then the lighthouse: he can read a drawing, he says, and makes no mistake
   old        a save of an older version, where the bridge was down before the lighthouse shone: the sheet, then the lighthouse, and no dead end
   --breaks   leaves, reloads and starts again before every part
   --from     begins at the start screen, or later, with what is remembered by then. What has to happen is checked in game.mem. The pictures are for the eye.
   At the end it says how many goal lines there were, and that none of them was gone before it could be read. */
import { GOALS as FIELDS } from '../../src/courses/k25/plain/lines.js';
export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', from = p.options.from ?? ({ fast: 'light', old: 'sheet' }[way] ?? 'start'), P = 'game.place.probe';
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null;
  let asked = null;   /* who asks something now, with the answers */
  const said = [], read = async () => { const all = await p.read(), l = all.map(o => o.text); asked = all.ask ?? null; if (asked) said.push(asked.text); said.push(...l); for (const t of l) if (/Λάθος/.test(t)) ok('nobody says «Λάθος»', false, t); return l; };
  const heard = part => ok(`«${part}»`, said.some(t => t.includes(part)), said.slice(-4).join(' | '));
  /** The line may come a moment later: whatever stood there before stands for two seconds. */
  /* Can he be spoken to? Not for a moment after he has spoken, and not once he has gone to lie down. */
  const here = async id => { for (let i = 0; i < 8; i++) { if (await get(`!!game.place.spots.find(s => s.id === '${id}')?.when()`)) return true; await p.wait(.2); } return false; };
  const wants = async (part, at) => { let g = await goal(); for (let i = 0; i < 13 && !g?.includes(part); i++) { await p.wait(.2); g = await goal(); } ok(`goal: ${part}`, g?.includes(part), g); if (!/^Σήκω|^Αυτά ήταν|κάτω από το πεύκο$/.test(g ?? '')) { const w = await get(`${P}.asks`); ok('  and it says what is wanted and why', !!w.want && !!w.why, JSON.stringify(w)); } if (at !== undefined) ok(`  and its arrow is there`, !!(await p.state()).goal?.mark === at); };
  const where = (id, o) => get(`${P}.F['${id}'].where(${JSON.stringify(o)})`), to = async (id, o, near = .45) => { const w = await where(id, o); p.still = await get(`${P}.F['${id}'].inside(game.hero.x, game.hero.z, .4)`); await p.go(w.x, w.z, { near }); p.still = false; await p.wait(.15); };
  /** On, line by line, until this one is in the box and the camera has come to what it speaks of. */
  const showing = async part => { for (let i = 0; i < 8 && !p.heard.at(-1)?.text?.includes(part); i++) { await p.act(); await p.wait(.3); } await p.wait(1.4); };
  /** On a floor nobody turns the camera: what is written there stays upright. */
  const use = async (id, floor) => { p.still = await get(`${P}.F['${floor}'].inside(game.hero.x, game.hero.z, .4)`); await p.use(id); p.still = false; };
  const until = (code, secs = 15) => p.until(code, secs), quiet = async () => { for (let i = 0; i < 8; i++) { await read(); if (asked) return; await p.wait(.3); if (!await get(`${P}.talking`)) return; } };
  /** One arrow with the feet: the plate, and the disc at its point. */
  const rail = async (id, q, l, r) => { await to(id, { plate: [q, l] }, .2); await to(id, { state: r }, .6); await p.wait(.2); };
  /** The end of an arrow, out of its socket. It answers only to who stands beside it. */
  const grab = async (id, q, l) => { await to(id, { socket: [q, l] }, .3); await p.act(); };
  const carry = async (id, q, l, r) => { await grab(id, q, l); await p.wait(.3); ok(`holds ${l} of ${q}`, await get(`!!${P}.F['${id}'].held`)); await put(id, r); };
  /** The arrow he holds, onto this circle. */
  const put = async (id, r) => { await to(id, { state: r }, .5); await p.act(); await p.wait(.4); };
  /** The > or the second ring, on the circle he stands on. */
  const set = async q => { await to(F, { state: q }, .4); await p.wait(.2); await p.act(); };
  /** Onto the rim of a circle, as somebody stands there who has only just stepped on it: the whole circle has to answer. */
  const edge = async (id, q) => { const w = await where(id, { state: q }); await p.go(w.x + 1.2, w.z - 2.4, { near: .3 }); p.still = true; await p.go(w.x + .3, w.z - 1.2, { near: .1 }); p.still = false; await p.wait(.2); };
  const push = async () => { await p.use('bar'); await p.wait(1.4); }, coin = async () => { await p.use('slot'); await p.wait(1.4); };

  /* ---------- Into it ---------- */
  if (from !== 'title') { await p.begin(); await get(`import('/src/content/bag.js').then(m => m.takeBag(game))`); }
  if (from !== 'start' && from !== 'title') {
    const rails = { 'locked a': true, 'locked b': true, 'open a': true, 'open b': true }, start = { seen: true, met: true, pier: true, hands: 4, rails, letters: true, walked: 6 };
    const at = { n: 1, text: { walk: 'turnstile', light: 'turnstile', tolls: 'light', sheet: 'tolls' }[from] };
    const m = way === 'fast' ? { seen: true, hill: 'told' } : way === 'old' ? { seen: true, hill: 'told', turn: 'later', wish: true, told: true, bridge: true } : from === 'walk' ? { ...start, walked: 0 } : from === 'light' ? start : { ...start, called: true, lamp: true, wish: from === 'sheet', told: from === 'sheet', bridge: from === 'sheet' };
    await get(`(async () => { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places['k25/coast'] ??= {}, ${JSON.stringify({ at, ...m })}); save.keep(); })()`);
  }
  if (from !== 'title') await p.travel('k25/coast');

  const balcony = async () => {
    await p.wait(1.5); await p.shot('01-dark'); await p.wait(3); await p.shot('01-lying'); await wants('Σήκω');
    await p.walk(0, 1, .3); await p.wait(1); await p.shot('02-hill'); await wants('Μίλα στη γιαγιά', true); await p.use('granny'); await p.wait(.6); await p.shot('02b-granny'); await showing('απέναντι'); await p.shot('02c-tower'); await quiet(); heard('Βλέπεις εκείνον τον πύργο απέναντι; Τον'); heard('Ε, χθες το απόγευμα σταμάτησε ξαφνικά'); heard('Λέω να πάμε να δούμε τι έπαθε. Εγώ');
    await wants('Κατέβα στην πλατεία', true); ok('  and it is the square, and not she', await get(`Math.hypot(${P}.asks.at.x - ${P}.P.granny.square.x, ${P}.asks.at.z - ${P}.P.granny.square.z) < 4`)); ok('she goes down', (await mem()).hill === 'told');
    await p.use('telescope'); await p.wait(1.6); await p.shot('03-telescope'); await quiet(); heard('Ο πύργος του Παντογνώστη');
    await p.go(75.5, -7, { near: 1 }); await p.go(71.5, 3.4, { near: 1 }); await p.go(65, 0, { near: 1 });
    await p.use('lamp'); await quiet(); heard('Μπα, έχει ακόμα ήλιο και το φανάρι'); await p.use('local-washing'); await p.wait(1.2); await p.shot('03a-washing'); await quiet(); heard('Καλά, εσύ καταλαβαίνεις τι ώρα είναι;');
    await p.use('stathis'); await p.shot('03b-stathis'); await quiet(); heard('Γεια σου! Αν θες να ρωτήσεις κάτι τον'); await p.use('stathis'); await quiet(); heard('Τίποτα ακόμα');
    await p.use('book-words'); await p.wait(.5); ok('the first book is in the bag', await get('!!game.shared.books?.words')); await quiet();
  };
  /** What closes the way, and why the lighthouse comes first: he sees the bridge, and then the lighthouse. */
  const bridges = async () => {
    await p.use('granny'); await p.wait(1.6); await p.shot('05-bridge'); for (const [i, name] of [[1, '05b-granny'], [2, '05c-light'], [3, '05d-light']]) { await p.act(); await p.wait(.2); await p.act(); await p.wait(1.4); if (!await get(`${P}.talking`)) break; await p.shot(name); }
    await quiet(); ok('met', (await mem()).met); heard('Για να πάμε στον πύργο πρέπει να'); heard('Βλέπεις τις βάρκες εκεί έξω; Για να'); heard('Έχει πρόβλημα κι ο φάρος, ίσα που');
  };
  const square = async () => {
    await p.use('clock'); await quiet(); heard('Αυτό το ρολόι έχει σταματήσει στις εφτά'); await p.go(24, 0, { near: 1 }); await p.shot('04-square'); await wants('Ρώτα τη γιαγιά πώς πάμε στον πύργο', true); await bridges();
    await p.use('local-cafe'); await p.wait(1.2); await p.shot('05e-cafe'); await quiet(); heard('Αν ήρθες για καφέ, συγγνώμη, αλλά δεν');
    await wants('Πήγαινε στον φάρο, στην άκρη του μόλου', true); await p.go(-3, 1.5, { near: 1 }); await until(`game.mem.pier || ${P}.talking`, 20); await p.wait(.8); await p.shot('06-pier'); await quiet(); ok('pier', (await mem()).pier);
  };
  /** The little gate. What he does first there is the first of the four arrows: she stops him before he is through. In all he goes through once, and comes back once. */
  let coins = 0, through = 0;
  const past = () => get(`game.hero.x < ${P}.P.bar.x`), arrows = async () => Object.keys((await mem()).rails ?? {});
  const does = async what => { if (what === 'coin') { coins++; await coin(); } else { const before = await past(); await push(); if (!before && await past()) through++; } };
  const tries = async () => {
    for (let i = 0; i < 9 && (await arrows()).length < 4; i++) {
      if (await past()) { await wants('Γύρνα στη γιαγιά από την μπλε πόρτα'); await p.shot('11-door'); await p.go(-9, 2, { near: 1 }); await p.wait(.4); }
      let g = await goal(); for (let k = 0; k < 13 && !/^(Ρίξε|Τώρα σπρώξε|Σπρώξε χωρίς)/.test(g); k++) { await p.wait(.2); g = await goal(); }
      if (/^Τώρα σπρώξε/.test(g)) { await p.use('granny'); await quiet(); heard('Ωραία, το κέρμα το έριξες. Σπρώξε τώρα την μπάρα και πέρνα.'); }
      await does(/^Ρίξε/.test(g) ? 'coin' : 'push'); await p.shot(`10-arrow-${i}`); await quiet();
    }
    await quiet(); heard('Χωρίς κέρμα δεν ανοίγει, όσο κι αν'); heard('Αφού ήταν ήδη ξεκλείδωτο, το δεύτερο'); heard('Έλα πάλι προς τα εδώ, πέρνα από την'); heard('Όταν μια μηχανή δουλεύει έτσι, με'); heard('Στην εξέταση θα δεις γράμματα πάνω στα'); ok('letters', (await mem()).letters); await p.shot('12-letters');
  };
  const hands = async () => {
    heard('Για να πάμε στον φάρο, περνάμε από αυτό'); await p.use('local-harbour'); await p.wait(1.2); await p.shot('06a-harbour'); await quiet(); heard('Βλέπεις τον φάρο, εκεί στην άκρη του');
    await wants('Για να περάσεις, ρίξε πρώτα ένα κέρμα', true); await p.shot('06b-task'); await p.use('granny'); await quiet(); heard('και μετά σπρώξε την μπάρα');
    await does('coin'); await p.shot('07-stopped'); await wants('Άκου τη γιαγιά'); await showing('Βλέπεις και το φανάρι πάνω στο σχέδιο;'); await p.shot('08-drawing'); await showing('Είδες; Μόλις έριξες το κέρμα, το φανάρι'); await p.shot('09-first'); await quiet(); heard('Στάσου λίγο πριν περάσεις, θέλω να σου δείξω κάτι.');
    ok('the drawing is there, and the coin is its first arrow', (await mem()).hands === 4 && (await arrows()).join() === 'locked b' && await get(`${P}.lamp === 'open' && ${P}.F.turnstile.lit === 'open'`), JSON.stringify(await mem())); ok('and he has not been through yet', !await past());
    await tries(); ok('two coins, once through', coins === 2 && through === 1, `${coins} coins, ${through} times`); ok('and she has said nothing twice', ['Για να πάμε στον φάρο, περνάμε από αυτό', 'Ευτυχώς αυτό δουλεύει ακόμα, δεν', 'Στάσου λίγο', 'Βλέπεις αυτό που είναι ζωγραφισμένο', 'Ο ένας κύκλος είναι για όταν το πορτάκι'].every(t => said.filter(l => l.includes(t)).length === 1));
  };
  const walking = async () => {
    const T = 'turnstile', begin = async () => { await to(T, { state: 'locked' }); await p.wait(.7); };
    await p.wait(.5); await quiet(); await wants('Στάσου στον κύκλο «Κλειδωμένο»', true); await begin(); await p.shot('14-word-b'); await quiet(); heard('Αυτό που βγαίνει το λένε λέξη. Αν γράψω'); await wants('Περπάτα πάνω στο βέλος b, για να γράψεις τη λέξη b', true); await p.shot('14b-walk-b');
    if (wrong) {
      await to(T, { plate: ['locked', 'a'] }, .2); await p.wait(.9); await quiet(); heard('Όχι αυτό, αυτό γράφει a. Ψάξε το βέλος που γράφει b.');
      await p.shot('w1-astray');
      await to(T, { state: 'open' }, .6); await p.wait(.6); await quiet(); heard('Μην πας έτσι κατευθείαν στον άλλο'); await to(T, { plate: ['open', 'a'] }, .2); await p.wait(.9); await quiet(); heard('Αυτό το βέλος ξεκινάει από τον άλλο κύκλο, κι η λέξη μας είναι ακόμα στο «Κλειδωμένο». Γύρνα πίσω και πάρε ένα βέλος που ξεκινάει από εκεί.');
      await p.reload(); await p.begin(); await p.travel('k25/coast'); await p.wait(1); await read(); await wants('Στάσου στον κύκλο «Κλειδωμένο»'); ok('he stands by the gate', await get('Math.abs(game.hero.x) < 8 && Math.abs(game.hero.z) < 8')); await quiet(); await begin(); await quiet();
    }
    await rail(T, 'locked', 'b', 'open'); await p.wait(.6); await p.shot('15-yes'); await quiet(); heard('Όταν μια λέξη βγάζει ΝΑΙ, όπως τώρα η'); heard('Κοίτα και το «Ξεκλείδωτο», που είναι'); ok('b', (await mem()).walked === 1);
    await p.wait(.5); await wants('Στάσου στον κύκλο «Κλειδωμένο»', true); await begin(); await p.shot('16-word-ba'); await quiet(); heard('Βλέπεις το μικρό βελάκι, το >, δίπλα'); await rail(T, 'locked', 'b', 'open'); await p.wait(.6); await p.shot('17-open'); await wants('Λέξη ba: ανέβα στο βέλος a');
    if (wrong) { await p.wait(3); ok('on the double circle too early: nothing is lit', await get(`!${P}.F.turnstile.reading.over`)); await wants('το βέλος a'); }
    await rail(T, 'open', 'a', 'locked'); await p.wait(.5); await p.shot('17b-no'); await quiet(); heard('Δεν έχει σημασία από πού πέρασες στη'); ok('ba', (await mem()).walked === 3);
    await p.wait(.8); await quiet(); heard('Κι αν δεν κάνει κανείς τίποτα στο'); await wants('Πάτα «Τέλος λέξης» χωρίς να πας σε κανένα βέλος'); await p.shot('18-empty');
    if (wrong) { await rail(T, 'locked', 'b', 'open'); await wants('Σβήσε τη λέξη'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('Α, περπάτησες πάνω σε βέλος και μπήκε'); await p.wait(.3); await wants('Γύρνα στον κύκλο «Κλειδωμένο», από όπου ξεκινάει κάθε λέξη'); await begin(); }
    await p.key('KeyT'); await p.wait(.7); await p.shot('18b-epsilon'); await quiet(); heard('Αφού δεν κουνήθηκες, έμεινες στο'); ok('the empty word', (await mem()).empty === true && (await mem()).walked === 3);
    await p.wait(.8); await quiet(); heard('Θες να φτιάξεις τώρα και μια δική σου;'); await wants('Φτιάξε μια δική σου λέξη που να βγάζει ΝΑΙ'); await p.shot('19-own');
    if (wrong) {
      for (let i = 1; i < 4; i++) { await rail(T, 'locked', 'a', 'locked'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('Η a παίρνει ΟΧΙ, γιατί τελείωσε στο «Κλειδωμένο»'); if (i === 2) heard('Για δοκίμασε άλλη μία, και πρόσεξε ποιο'); await p.wait(.4); if (i < 3) await begin(); }
      heard('Έλα να κάνουμε μία μαζί, την ab.'); await p.shot('w2-together'); await begin(); await wants('Λέξη ab: ανέβα στο βέλος a'); await rail(T, 'locked', 'a', 'locked'); await rail(T, 'locked', 'b', 'open'); await p.wait(.6); await quiet(); heard('Η ab παίρνει ΝΑΙ');
    } else { await rail(T, 'locked', 'a', 'locked'); await rail(T, 'locked', 'b', 'open'); await rail(T, 'open', 'b', 'open'); await wants('Φτιάξε μια δική σου λέξη που να βγάζει ΝΑΙ'); await p.shot('19b-own'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('Η abb παίρνει ΝΑΙ, γιατί τελειώνει στον διπλό κύκλο'); }
    await p.wait(.5); await quiet(); heard('Αν μαζέψεις όλες τις λέξεις που βγάζουν'); heard('Α, και να ξέρεις, στην εξέταση τον κάθε'); await p.shot('20-language'); ok('all of it', (await mem()).walked === 6);
    if ((await mem()).lamp) { await p.go(-7, 2.5, { near: .5 }); await p.wait(.5); await quiet(); return heard('Μπράβο, το έπιασες κι αυτό.'); }   /* he came back for it later */
    await wants('Μίλα στον Αργύρη, στην πόρτα του φάρου', true); await p.go(-7, 2.5, { near: .5 }); await p.wait(.5); await p.shot('20b-onward'); await quiet(); heard('Στην πόρτα θα βρεις τον Αργύρη, αυτός'); await p.use('granny'); await quiet(); if (await get('!!game.shared.books')) heard('Α, βρήκες το βιβλίο μου! Κράτα το εσύ,'); heard('Βλέπεις τον φάρο, εκεί στην άκρη του');
  };
  /** She comes in with the first boat, her shoes on its planks and clear of its nets, and runs to the tolls. */
  const shoes = async () => { const s = await get(`(f => { const b = ${P}.her.boat, V = b.position.constructor; b.updateMatrixWorld(true); f.model.root.updateMatrixWorld(true); const [l, r] = ['footL', 'footR'].map(n => b.worldToLocal(new V().setFromMatrixPosition(f.model.joints[n].matrixWorld)).y - f.model.measures.ankle), p = b.worldToLocal(new V(f.x, f.y, f.z)); return { at: ${P}.her.at, off: ${P}.her.off, low: Math.min(l, r), nets: Math.hypot(p.x + 1.65, p.z - .11), pose: f.model.root.visible }; })(${P}.fani)`);
    ok('she stands on the planks of the boat, beside its nets', s.at === 'boat' && s.pose && (s.off > 0 || Math.abs(s.low - .682) < .03 && s.nets > 1), JSON.stringify(s)); };
  const landing = async () => {
    await wants('Μίλα στη Φανή', true); await shoes(); await p.go(-42, .5, { near: 1 }); await p.wait(1); if (await get(`${P}.her.at === 'boat'`)) await shoes(); await p.shot('27b-boat'); await until(`${P}.her.at !== 'boat'`, 25); await p.wait(.6); await p.shot('27c-quay');
    ok('Fani is on her way to the tolls', await get(`['quay', 'tolls'].includes(${P}.her.at)`)); ok('and Αργύρης has gone to lie down', await get(`!${P}.P || !game.spots.some(s => s.id === 'argyris' && s.when())`)); for (let i = 0; i < 4; i++) { await p.wait(1.2); console.log('  Fani', await get(`[${P}.her.at, ${P}.fani.x.toFixed(1), ${P}.fani.z.toFixed(1)].join(' ')`)); } await p.go(8, -28, { near: 1.5 }); console.log('  Fani', await get(`[${P}.her.at, ${P}.fani.x.toFixed(1), ${P}.fani.z.toFixed(1)].join(' ')`)); await until(`${P}.her.at === 'tolls'`, 25); ok('and there she stands', await get(`Math.hypot(${P}.fani.x - ${P}.P.fani.x, ${P}.fani.z - ${P}.P.fani.z) < 1`));
  };
  /** Before the lighthouse is bright: a paper, and nothing else. */
  const paper = async () => {
    await p.go(8, -32, { near: 1 }); await p.wait(.6); await wants('Διάβασε το χαρτί στα διόδια', true); ok('nobody stands at the tolls', await get(`!${P}.fani.model.root.visible`)); await p.shot('n1-tolls'); await p.use('note'); await p.wait(1.2); await p.shot('n2-paper'); await quiet(); heard('Έχω βγει με τη βάρκα. Θα γυρίσω μόλις'); await p.wait(.3); if (!(await mem()).pier) await wants('Πήγαινε στον φάρο, στην άκρη του μόλου', true);
    await to(F, { state: 'open' }); await p.wait(1.5); await p.shot('n3-floor'); ok('nothing can be built here', !await get(`!!${P}.F.tolls.held || game.mem.wish || game.mem.told`));
  };
  const light = async () => {
    if (!(await mem()).called) {
      await wants('Μίλα στον Αργύρη, στην πόρτα του φάρου', true); await p.go(-9, 2, { near: 1 }); await p.wait(2.5); await p.go(-16, 1, { near: 1.5 }); await p.go(-47, 0, { near: 1 }); await p.wait(1); await p.shot('21-light'); ok('nobody has said a word yet', !await get(`${P}.talking`));
      await p.use('argyris'); await p.wait(1.5); await p.shot('21b-argyris'); await quiet(); heard('Γεια σου! Μήπως ξέρεις από φάρους;'); heard('Εδώ μπροστά έχει ένα σχέδιο που δείχνει');
    }
    await wants('Πήγαινε στο σχέδιο, μπροστά στον φάρο', true); const before = said.length; await p.use('down'); await p.wait(1.2); await p.shot('21c-lever'); await until(`${P}.F.light.lit === 'off'`, 5); await p.wait(1.6); await quiet(); heard('Βλέπεις; Χαμηλώνει μια χαρά. Εγώ όμως θέλω να φέξει δυνατά, κι αυτό δεν το κάνει με τίποτα.'); ok('nobody says that nothing has happened, when it has', !said.slice(before).some(t => /Τίποτα\. Κοίτα/.test(t)));
    await p.use('up'); await p.wait(2.4); await quiet(); ok('and up again it goes from there', await get(`${P}.F.light.lit === 'low'`)); await p.wait(.4); await p.use('up'); await p.wait(1.2); await p.shot('21d-stuck'); await quiet(); heard('Είδες; Τα ίδια κάνει και σε μένα. Για ρίξε μια ματιά στο σχέδιο, εδώ μπροστά.'); ok('only there has it no arrow', await get(`${P}.F.light.lit === 'low'`));
    await to('light', { state: 'low' }); await p.wait(.6); await p.shot('22-low'); await quiet(); heard('Βλέπεις το βέλος a, δίπλα στον κύκλο'); await wants('Βλέπεις το βέλος a, δίπλα στον κύκλο', true); await p.shot('22b-task');
    if (wrong) {
      await p.use('argyris'); await quiet(); await p.use('up'); await p.wait(1.5); await quiet(); heard('Τίποτα ακόμα. Μήπως πρέπει να βάλεις');
      for (const [i, to2, text] of [[1, 'off', 'Ωχ, έσβησε τελείως! Εμείς θέλαμε να'], [2, 'low', 'Μπα, δεν άλλαξε τίποτα. Φέγγει το ίδιο'], [3, 'off', 'Ωχ, έσβησε τελείως! Εμείς θέλαμε να']]) { await carry('light', 'low', 'a', to2); await wants('Για τράβα το «δυνάμωσε», να δούμε αν'); await p.use('up'); await p.wait(1.8); await p.shot(`w3-light-${i}`); await quiet(); heard(text); if (i === 2) heard('Για σκέψου το λίγο: όταν τράβηξες το'); await p.wait(.4); await wants('Βλέπεις το βέλος a, δίπλα στον κύκλο'); }
      heard('Έλα, πάμε μαζί. Πιάσε το βέλος a και'); await use('light-low-a', 'light'); await p.wait(.4); await wants('Βάλε το βέλος a στον κύκλο «Δυνατά»', true); await p.shot('w4-together'); await put('light', 'high');
    } else { await p.use('granny'); await quiet(); heard('Τώρα ο φάρος φέγγει χαμηλά. Αν τραβήξει'); await p.use('granny'); await quiet(); heard('Βλέπεις το βέλος a, δίπλα στον κύκλο'); await use('light-low-a', 'light'); await p.wait(.5); await p.shot('23-held'); await wants('Βάλε το βέλος a στον κύκλο που δείχνει πώς θα φέγγει ο φάρος όταν δυναμώσει'); await p.key('KeyQ'); await p.wait(.4); await wants('Βλέπεις το βέλος a, δίπλα στον κύκλο'); await carry('light', 'low', 'a', 'high'); await p.use('granny'); await quiet(); heard('να δούμε αν δουλεύει'); }
    await p.shot('24-laid'); await wants('Για τράβα το «δυνάμωσε», να δούμε αν'); await p.use('up'); await p.wait(.7); await p.shot('24b-pull'); await p.wait(2.8); await p.shot('25-shines'); await p.wait(3); await p.shot('26-boats'); await quiet(); await until('game.mem.lamp', 20); await quiet(); heard('Κοίτα, γυρίζουν οι βάρκες!'); heard('Σ’ ευχαριστώ, με έσωσες! Πάω επιτέλους'); heard((await mem()).bridge ? 'Πάμε απέναντι, στον σταθμό' : 'Να και η Φανή, γύρισε! Θα πηγαίνει στα'); await p.wait(.5); await p.shot('27-after'); ok('Αργύρης has gone in through the blue door', !await get(`!!${P}.argyris`)); if (!(await mem()).bridge) await landing();
  };
  const F = 'tolls', STEPS = [['locked', 'a', 'alarm', 'Μπράβο, χτύπησε! Έτσι ακριβώς το ήθελε'], ['alarm', 'a', 'alarm', 'Ωραία, χτυπάει ακόμα, όπως πρέπει.'], ['alarm', 'b', 'alarm', 'Γι’ αυτό έναν τέτοιο κύκλο τον λένε'], ['locked', 'b', 'open', 'Σηκώθηκε, ωραία! Τώρα μπορώ να περάσω.'], ['open', 'b', 'open', 'Σωστά, έμεινε πάνω. Κρίμα τα λεφτά μου'], ['open', 'a', 'locked', 'Ωραία, κατέβηκε πίσω μου. Έτσι θα']];
  const IDS = ['alarm', 'open', 'locked'], NAME = { locked: 'Μπάρα κάτω', open: 'Μπάρα πάνω', alarm: 'Μόνο όταν χτυπάει ο συναγερμός έχει' }, at = o => get(`${P}.tolls`).then(t => Object.entries(o).every(([k, v]) => t[k] === v) ? true : console.log('  ', JSON.stringify(t)));
  /** The tolls do what he has laid, and somebody says what that was. */
  const settle = async () => { await p.wait(.3); for (let i = 0; i < 60 && await get(`${P}.acting || ${P}.talking`); i++) { await read(); await p.wait(.3); } await p.wait(.3); };
  const wish = async () => { await p.go(7.5, -30, { near: 1 }); await p.wait(.5); await p.shot('28-tolls'); ok('nobody has said a word yet', !await get(`${P}.talking`)); await wants('Μίλα στη Φανή', true); await p.use('fani'); await p.wait(1.2); await p.shot('28b-fani'); await quiet(); heard('Μόνο που κόλλησαν και τα διόδια. Αν'); heard('Να σου το ξαναπώ: θέλω να πληρώνει ο'); heard('Και να μη σταματάει ό,τι κι αν κάνει ο'); ok('the wish', (await mem()).wish); };
  const tolls = async () => {
    await wish();
    { const g = await goal(); ok('goal: the drawing, or grandma, who is on her way', /σχέδιο των διοδίων|Περίμενε τη γιαγιά/.test(g), g); } await to(F, { state: 'alarm' }); await until(`${P}.talking`, 8); await p.wait(.6); await p.shot('29-floor'); await settle(); heard('Βλέπεις τους τρεις κύκλους; Ο ένας'); heard('Κοίτα, θα περάσω από κάτω χωρίς να');
    for (const [i, [q, l, right, said2]] of STEPS.entries()) {
      await wants(`Πιάσε το βέλος ${l}, δίπλα στον κύκλο «${NAME[q]}»`, true); await p.shot(`30-${i + 1}-ask`);
      if (wrong) {
        const bad = IDS.filter(id => id !== right);
        await carry(F, q, l, bad[0]); await p.wait(1.2); await p.shot(`w5-${i + 1}-wrong`); await settle(); ok('the arrow is in his beak again', await get(`${P}.F.tolls.held?.letter === '${l}'`)); await wants('Βάλε το βέλος στον κύκλο που δείχνει τι πρέπει να γίνει μετά');
        await put(F, bad[1]); await p.wait(1.2); await p.shot(`w5-${i + 1}-other`); await settle(); ok('and again', await get(`!!${P}.F.tolls.held`));
        await put(F, bad[0]); await settle(); heard(`Πάμε μαζί. Βάλ’ το στον κύκλο «${NAME[right]}»`); await wants(`Βάλε το βέλος στον κύκλο «${NAME[right]}»`, true); await p.shot(`w6-${i + 1}-together`);
        if (i === 2) { await p.reload(); await p.begin(); await p.travel('k25/coast'); await p.wait(1.5); await settle(); ok('what was right is still there, and nothing else', await get(`${P}.F.tolls.missing.length === 4`)); await p.go(3, -38.6, { near: 1 }); await settle(); await carry(F, q, l, right); }
        else if (i === 4) { await p.key('KeyQ'); await p.wait(.3); ok('«Άφησέ το»: back in its socket', await get(`!${P}.F.tolls.held && ${P}.F.tolls.missing.length === 2`)); await wants('Πιάσε το βέλος b'); await carry(F, q, l, right); }
        else await put(F, right);
      } else { await grab(F, q, l); await p.wait(.3); await wants('Βάλε το βέλος στον κύκλο που δείχνει τι πρέπει να γίνει μετά'); if (i < 1) await p.shot(`30-${i + 1}-held`); await put(F, right); }
      await p.wait(1); await p.shot(`30-${i + 1}-right`); await settle(); heard(said2); ok(`${q} ${l} stays`, await get(`${P}.F.tolls.missing.length === ${5 - i} && !${P}.F.tolls.held`));
    }
    await wants('Βάλε το > στον κύκλο'); await p.shot('31-start'); ok('no lantern gives the answer away', await at({ lit: null, up: false, rings: false }));
    if (wrong) { await p.warp(5.8, -44.2, 180); await p.wait(.5); await p.use('under'); await p.wait(1.2); ok('whoever ran through behind grandma gets out again, and nothing rings', await at({ rings: false, done: '' }) && await get(`game.hero.z > ${P}.P.tollBar.z`)); }
    if (wrong) { for (const [i, [id, text]] of [['open', 'Έτσι όμως, ο πρώτος που θα έρθει θα'], ['alarm', 'Μα έτσι θα χτυπάει συναγερμός πριν καν'], ['open', 'Πάμε μαζί. Βάλ’ το στον κύκλο «Μπάρα κάτω»']].entries()) { await set(id); await p.wait(1.4); await p.shot(`w7-${i + 1}-start`); await settle(); heard(text); ok('the > is gone again', await get(`!${P}.F.tolls.start`)); } await wants('Βάλε το > στον κύκλο «Μπάρα κάτω»', true); }
    await set('locked'); await settle(); heard('Σωστά, είναι κάτω και περιμένει να'); await wants('Κάνε διπλό έναν κύκλο που αφήνει το τρένο να μπει'); await p.shot('32-finals');
    if (wrong) { for (let i = 0; i < 3; i++) { await set('alarm'); await p.wait(1.4); await p.shot(`w8-${i + 1}-final`); await settle(); } heard('Άρα ΟΧΙ'); heard('Κάνε διπλό τον κύκλο «Μπάρα κάτω»'); ok('the alarm is not double', await get(`!${P}.F.tolls.finals.length`)); await wants('Κάνε διπλό τον κύκλο «Μπάρα κάτω»', true); }
    await set('locked'); await settle(); heard('Έχει κι άλλον έναν. Ποια άλλα τρένα δεν'); await wants('Κάνε διπλό και τον άλλον κύκλο'); await edge(F, 'open'); await p.act(); await settle(); heard('Τον κύκλο «Συναγερμός» δεν τον κάνουμε'); heard('Αυτό ήταν, τα έφτιαξες! Θες να τα');
    /* he has not gone anywhere: from far off she is set down there, and nobody saw that she had no way to her door (docs/feedback.md, 27) */
    await until(`${P}.her.at === 'booth'`, 9).catch(() => {}); ok('Φανή has gone in, and stands behind her window', await get(`${P}.her.at === 'booth'`), await get(`[${P}.her.at, ${P}.fani.x.toFixed(2), ${P}.fani.z.toFixed(2)].join(' ')`));
    await wants('Πέρνα κάτω από την μπάρα, χωρίς να πληρώσεις', true); await p.shot('33-ready');
    await (wrong ? paysFirst : onFoot)();
    await until(`${P}.film === 'bridge' || game.mem.bridge`, 20); await p.wait(2.6); await p.shot('34-bridge'); ok('he stands before the bridge, and grandma beside him', await get(`((a, b) => Math.hypot(game.hero.x - a.x, game.hero.z - a.z) < 1 && Math.hypot(${P}.granny.x - b.x, ${P}.granny.z - b.z) < 1)(${P}.P.tollEdge, ${P}.P.tollSide)`));
    await until('game.mem.bridge', 20); await quiet(); heard('Ξέρεις ότι αυτό που έφτιαξες πέφτει και'); heard('Είναι το ίδιο που έκανες εδώ: για να'); await p.wait(.5); await p.shot('35-down');
    await wants('Πάρε το χαρτί', true); ok('and Φανή, whom the goal names, answers at once', await here('fani'), await get(`${P}.her.at`));
    ok('the bar stays up for him', await at({ up: true, rings: false, lit: 'open' })); await crosses(true); await p.shot('35b-gate'); await wants(FIELDS.road.go.text); await crosses(false); await wants('Πάρε το χαρτί'); await p.go(6, -40, { near: 1 }); ok('over the bridge without the paper and back, and nothing rings', await at({ rings: false }));
  };
  /** Over the bridge into the plain, or back. Grandma is with him, and may stand where he wants to go. */
  const crosses = async there => {
    if (there) await p.go(6, -48, { near: 1 }); else await p.go(39.2, 62, { near: 1.2 }); await p.look(there ? 180 : 0, 6); await p.walk(0, 1, 1.5); await p.wait(.4);
    ok(there ? 'over the bridge begins the plain' : 'and back over it the village', (await p.state()).place === (there ? 'k25/plain' : 'k25/coast')); ok('  and grandma walks beside him', await get(`(g => Math.hypot(g.x - game.hero.x, g.z - game.hero.z) < 6)(${P}.granny ?? ${P}.WHO.granny)`));
  };
  /** As he is told: under the bar, and then he pays and walks through. */
  const onFoot = async () => {
    await p.use('under'); await p.wait(1.6); await p.shot('33b-rings'); ok('a: the alarm rings, and the post says ΟΧΙ', await at({ rings: true, done: 'a', lit: 'alarm', side: -1 })); await quiet(); heard('Χτυπάει, τέλεια! Μισό λεπτό να τον'); await settle();
    ok('he is back before the bar, and it is down', await at({ side: 1, up: false, rings: false, done: '', lit: 'locked' }) && await get(`game.hero.z > ${P}.P.tollBar.z`)); await wants('Πήγαινε τώρα να πληρώσεις κανονικά στο', true); await p.shot('33c-back');
    /* A finger on the roof of the booth means the booth, and on the bare ground beyond the bar it means: go there. It never pays a second time. */
    const finger = async (x, y, z) => p.click(await get(`(() => { const v = new game.view.camera.position.constructor(${x}, ${y}, ${z}).project(game.view.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; })()`));
    if (p.phone) { await p.go(5.4, -39.2, { near: .5 }); await p.wait(1.2); await finger(9.4, 4, -42.2); await p.wait(3.2); } else await p.use('pay');
    await p.wait(1.6); await p.shot('33d-paid'); ok('b: the bar is up', await at({ up: true, done: 'b', lit: 'open' })); await wants('Πέρνα, τώρα που σηκώθηκε η μπάρα', true);
    if (p.phone) { await finger(5.9, 1, -43.8); await p.wait(2.6); } else { await p.go(5.9, -41.2, { near: .4 }); await p.go(5.9, -43.6, { near: .3 }); } await p.wait(1.3); await p.shot('33e-through'); ok('ba: it came down behind him', await at({ up: false, done: 'ba', lit: 'locked', side: -1 })); await quiet(); heard('Δουλεύουν! Σ’ ευχαριστώ πάρα πολύ.');
  };
  /** The other way round, and with everything that nobody asked for. */
  const paysFirst = async () => {
    await p.walk(0, 1, 1); await p.go(6, -41.3, { near: .4 }); await p.walk(0, 1, 1.2); ok('nobody gets through a bar that is down by walking', await at({ side: 1, done: '' })); await p.jump(); await p.walk(0, 1, .5); ok('nor over it', await get(`game.hero.z > ${P}.P.tollBar.z`));
    await p.use('pay'); await p.wait(1.6); await wants('Πέρνα, τώρα που σηκώθηκε η μπάρα', true); await p.use('pay'); await p.wait(1.6); await p.shot('w9-bb'); ok('bb: still up', await at({ up: true, done: 'bb', lit: 'open' }));
    await p.go(8, -24, { near: 1.5 }); await p.wait(.6); await wants('Γύρνα στα διόδια', true); await p.shot('w9-away'); await p.go(5.9, -41.2, { near: .4 }); await p.go(5.9, -43.6, { near: .3 }); await p.wait(1.4); ok('bba: down behind him', await at({ up: false, done: 'bba', side: -1 })); await quiet(); heard('Για πέρνα τώρα μια φορά και χωρίς να'); await wants('Πέρνα κάτω από την μπάρα, χωρίς να πληρώσεις', true); await p.shot('w9-bba');
    await p.reload(); await p.begin(); await p.travel('k25/coast'); await p.wait(1.5); ok('he stands before the tolls again, and not behind the bar', await get(`game.hero.z > ${P}.P.tollBar.z`)); await p.go(6, -40.6, { near: .6 }); await settle(); await wants('Πέρνα κάτω από την μπάρα, χωρίς να πληρώσεις', true);
    /* twice paid and twice through: as many as there are people, and it rings all the same */
    await p.use('pay'); await p.wait(1.6); await p.use('pay'); await p.wait(1.6); await p.go(5.9, -41.2, { near: .4 }); await p.go(5.9, -43.6, { near: .3 }); await p.wait(1.4); await quiet(); ok('bba', await at({ done: 'bba', side: -1 }));
    await p.use('under'); await p.wait(1.8); await p.shot('w9-rings'); await quiet(); heard('Και δύο φορές να πληρώσεις, η μπάρα κατεβαίνει μόλις περάσει ο πρώτος. Γι’ αυτό χτύπησε όταν ξαναπέρασες.'); heard('Δουλεύουν! Σ’ ευχαριστώ πάρα πολύ.');
  };
  const sheet = async () => {
    ok('the machine lies there whole', await get(`${P}.F.tolls.missing.length === 0`), await get(`${P}.F.tolls.text() + JSON.stringify(game.mem)`));
    await wants('Πάρε το χαρτί', true); await p.use('fani'); await p.wait(.5); await quiet(); heard('Α, περίμενε, πριν φύγεις! Έχω εδώ ένα'); await until(`!!${P}.paper`, 15); await p.wait(1.5); await p.shot('36-sheet');
    let shots = 0;
    for (let i = 0; i < 90 && !(await mem()).sheet; i++) {
      const ask = await get(`document.querySelector('.exam-sheet')?.dataset.ask ?? null`), g = await goal();
      if (p.phone) {   /* a finger answers on the sheet itself */
        const circles = await get(`[...document.querySelectorAll('.exam-sheet .dw-can')].map(e => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })`);
        if (ask === 'circle' && circles.length) { if (shots < 9) await p.shot(`37-circle-${i}`); await p.click(circles[/αρχικ/.test(g ?? '') ? 0 : shots % circles.length]); shots++; }
        else if (ask === 'next') await p.click('.exam-sheet .now button');
      }
      else if (/αρχική/.test(g ?? '')) { await p.shot('37-start'); await to(F, { state: 'locked' }); await p.wait(.7); await p.act(); }
      else if (/τελικ/.test(g ?? '')) { const n = await get(`document.querySelectorAll('.exam-sheet .final').length`); await to(F, { state: shots++ % 2 ? 'locked' : 'open' }); await p.wait(.7); await p.act(); }
      else if (/πάει το βέλος/.test(g ?? '')) { if (shots < 12) await p.shot(`38-arrow-${i}`); await to(F, { state: IDS[shots++ % 3] }); await p.wait(.7); await p.act(); }
      else await p.act();
      await p.wait(.6);
    }
    ok('the sheet is written', (await mem()).sheet); await p.shot('39-written'); await until(`${P}.talking`, 8); await quiet(); heard('Το έλυσες! Και να σκεφτείς ότι εγώ το'); heard((await mem()).lamp ? 'Κατέβηκε η γέφυρα! Έλα, πάμε απέναντι' : 'Μην αγχώνεσαι, θα σου δείξω εγώ'); await p.wait(.5); await wants((await mem()).lamp ? 'Πέρνα τη γέφυρα μαζί με τη γιαγιά' : 'Για να περάσεις, ρίξε πρώτα ένα κέρμα'); await p.shot('40-after');
  };


  /** What whoever stands at the machine asks somebody who has not learned to read a drawing. i: 1 not yet, 2 he knows it, he says. */
  const knows = async i => { for (let n = 0; n < 12 && !asked; n++) { await read(); await p.wait(.3); } ok('he is asked whether he can read a drawing', /Ξέρεις να διαβάζεις/.test(asked?.text ?? ''), asked?.text); await p.shot(`q-${i}-${said.length}`); if (asked) await p.choose(i); asked = null; await p.wait(.4); };

  /** Somebody who knows nothing and does not listen. */
  const strays = async () => {
    await p.wait(3.5); await wants('Σήκω'); await p.walk(0, 1, .4); await p.wait(1); await p.go(65, 0, { near: 1.5 }); await quiet(); await p.shot('s01-down');
    await p.go(24, 4, { near: 1 }); await p.go(-7, 0, { near: 1 }); await p.wait(.6); await wants('Μίλα στη γιαγιά, στην πλατεία', true); ok('she is not here, and nobody speaks', !await get(`${P}.talking`)); await push(); await quiet(); heard('Κλειδωμένο είναι. Μάλλον πρέπει να ρίξω πρώτα ένα κέρμα.'); await coin(); await push(); await quiet(); ok('he is through', await past()); await p.wait(.5); await wants('Μίλα στη γιαγιά, στην πλατεία');
    await push(); await quiet(); heard('Δεν ανοίγει από αυτή τη μεριά. Θα βγω'); await p.go(-26, 0, { near: 1.5 }); await p.go(-49, 0, { near: 1.5 }); await p.wait(1); await wants('Μίλα στον Αργύρη, στην πόρτα του φάρου', true); await to('light', { state: 'low' }); await p.wait(.5); ok('no arrow comes along before he knows what it is', !await p.use('light-low-a').then(() => get(`!!${P}.F.light.held`), () => false));
    await p.use('up'); await p.wait(1); await p.shot('s03-lever'); await knows(1); await quiet(); heard('Γεια σου! Μήπως ξέρεις από φάρους; Είμαι στο πόδι από χθες με αυτόν εδώ και δεν ξέρω τι άλλο να κάνω.'); heard('Είδες; Τα ίδια κάνει και σε μένα. Για'); heard('Έχει ένα τέτοιο σχέδιο και στο πορτάκι'); await p.shot('s04-asked'); await wants('Γύρνα στη γιαγιά');
    await p.go(-16, 1, { near: 1 }); await p.go(-9, 2, { near: .6 }); await paper(); await wants('Γύρνα στη γιαγιά');
    await p.go(-6, 0, { near: 1.5 }); await p.wait(1.5); await p.shot('s06-back'); await until(`game.mem.hands > 3 || ${P}.talking`, 12); await quiet(); heard('Ο ένας κύκλος είναι για όταν το πορτάκι'); heard('Για ρίξε ένα κέρμα, και κοίτα σε ποιον'); ok('the lesson goes on where it was', (await mem()).hands === 4); ok('and nobody stops him before a bar he has been through', !said.some(t => /Στάσου λίγο/.test(t)));
    await tries();
    await p.go(3.4, -38.6, { near: 1 }); await p.wait(1); await wants('Γύρνα στη γιαγιά, στην αρχή του μόλου', true); await p.go(3, 0, { near: 1 }); await p.wait(1); await quiet();
    await walking(); await light(); await wish(); await to(F, { state: 'open' }); await until(`${P}.talking`, 8); await settle();
    await grab(F, 'locked', 'a'); await p.wait(.4); await p.shot('s08-held'); ok('«Άφησέ το» is there', await get(`document.getElementById('ui').innerText.includes('Άφησέ το')`));
    await p.go(8.8, -24, { near: 1.5 }); await p.wait(.6); ok('the arrow stayed at the tolls', !await get(`${P}.F.tolls.held`)); await p.shot('s09-away'); await wants('Γύρνα στα διόδια', true);
    await p.go(4.8, -39.2, { near: 1 }); await p.use('fani'); await quiet(); heard('Να σου το ξαναπώ: θέλω να πληρώνει ο');
  };

  /** From the start screen: the yard, grandma's bag, the class, his chair, the lecture. */
  const title = async () => {
    await p.begin(); await p.shot('00-yard'); { const g = await p.state(); ok('the goal is granny, and its arrow is there', g.goal?.text.includes('γιαγιά') && !!g.goal.mark, g.goal?.text); } await p.use('granny'); await read();
    if (!await get('!!game.mem.pack')) { await p.use('granny'); await read(); }
    ok('he has the bag', await get('!!game.mem.pack')); await wants('Κ25', true); await p.use('k25'); await p.wait(1.2); ok('the class', (await p.state()).place === 'k25'); await p.shot('00b-class'); await read();
    { const g = await p.state(); ok('the goal is his chair', g.goal?.text === 'Κάθισε στο άδειο θρανίο' && !!g.goal.mark, g.goal?.text); } await p.use('chair'); await p.wait(1); await p.shot('00c-seated'); await read(); heard('Υπάρχει μηχανή που απαντάει σωστά'); await p.wait(4); await p.shot('00d-lids'); await until(`game.name === 'k25/coast'`, 90); ok('he fell asleep, and it is the coast', (await p.state()).place === 'k25/coast');
  };
  /** Somebody who runs straight to the bridge and can read a drawing. */
  const fast = async () => {
    await paper(); await p.go(8.5, -24, { near: 1 }); await p.wait(.6); await wants('Ρώτα τη γιαγιά πώς πάμε στον φάρο', true);
    await p.go(-6, 0, { near: 1.5 }); await push(); await quiet(); heard('Κλειδωμένο είναι. Μάλλον πρέπει να ρίξω πρώτα ένα κέρμα.'); await coin(); await push(); await quiet(); ok('he is through', await get(`game.hero.x < ${P}.P.bar.x`));
    await p.go(-47, 0, { near: 1 }); await p.use('argyris'); await knows(2); await quiet(); heard('Βλέπεις πόσο λίγο φέγγει; Τραβάω τον'); await light();
  };
  /** Who began with the tolls finds the lighthouse afterwards, and grandma is there as well. */
  const late = async () => {
    await p.go(3, -2, { near: 1 }); await p.wait(.8); await p.shot('l1-pier'); await wants('Για να περάσεις, ρίξε πρώτα ένα κέρμα', true); await push(); await quiet(); heard('Κλειδωμένο είναι. Μάλλον πρέπει να ρίξω'); await coin(); await quiet(); await wants('Σπρώξε την μπάρα και πέρνα'); await push(); await quiet(); ok('he is through', await get(`game.hero.x < ${P}.P.bar.x`));
    await light(); await wants('Πέρνα τη γέφυρα μαζί με τη γιαγιά');
  };
  /** The little gate that he has walked past, because he can read a drawing, he said: the lesson waits there, whenever he comes back. Nobody sends him there any more, now that the road goes on behind the bridge. */
  const left = async () => {
    if (((await mem()).walked ?? 0) > 5) return;
    await p.shot('g0-told'); await p.go(6, 2.4, { near: 1 }); await p.go(-2.5, 2.6, { near: .8 }); await until(`${P}.talking`, 10); await p.wait(.8); await p.shot('g1-comes'); await quiet(); heard('Βλέπεις αυτό που είναι ζωγραφισμένο'); heard('Αφού έφτιαξες τον φάρο, αυτό θα σου');
    for (let i = 0; i < 9 && (await arrows()).length < 4; i++) {
      if (await past()) { await p.go(-9, 2, { near: 1 }); await p.wait(.4); } let g = await goal(); for (let k = 0; k < 13 && !/^(Ρίξε|Τώρα σπρώξε|Σπρώξε χωρίς)/.test(g); k++) { await p.wait(.2); g = await goal(); }
      await (/^Ρίξε/.test(g) ? coin : push)(); await quiet();
    }
    await quiet(); heard('Όταν μια μηχανή δουλεύει έτσι, με'); await p.shot('g2-letters'); if (await past()) await p.go(-9, 2, { near: 1 }); await walking(); await p.shot('g3-done'); await wants('Πέρνα τη γέφυρα μαζί με τη γιαγιά');
  };
  /** And back again: who has been found sits in the class. Whoever sleeps again finds the road over the bridge, and the way back over it. */
  const back = async () => {
    if (p.phone) await p.click('.halt'); else await p.key('Escape'); await p.wait(.6); ok('the menu says «Ξύπνα»', await get(`document.querySelector('[data-room=leave]').textContent.includes('Ξύπνα')`)); await p.shot('38-menu'); await p.click('[data-room=leave]'); await until(`game.name === 'k25' && game.mode === 'play'`, 20); await p.wait(2.5);
    ok('he is in the class', (await p.state()).place === 'k25'); await p.shot('39-class'); console.log(await p.state()); await read(); await p.walk(0, 1, .5); await p.wait(.5); await p.shot('40-class-up');
    /* whoever has not been over the bridge yet: the class and the yard tell him that the road goes on. A run that began before the sheet has been there once (tolls) */
    const been = await get(`import('/src/game/save.js').then(({ save }) => Object.keys(save.course('k25').places['k25/plain'] ?? {}).length > 0)`), sleeps = 'Αν ξανακοιμηθείς στο θρανίο σου, θα γυρίσεις στο χωριό.';
    const news = async where => { const g = p.goals.at(-1); ok(`${where}: it says ${been ? 'where he goes when he sleeps' : 'that the road goes on'}`, been ? g?.want === sleeps : g?.want === 'Η γέφυρα στο χωριό κατέβηκε, και τώρα μπορείς να περάσεις απέναντι.' && g.why === sleeps, JSON.stringify(g)); await p.shot(`42-news-${where}`); };
    await wants('Θες να ξαναπάς εκεί που ήσουν πριν;'); await news('class'); await p.use('seat-argyris'); await quiet(); await p.use('seat-arrow'); await quiet(); heard('Είδα στον ύπνο μου ότι δούλευα σε'); await p.use('professor'); await quiet(); heard('Αν νυστάζεις ακόμα, κάτσε λίγο στο');
    await p.travel('yard'); await wants('Μπες στο μάθημα της Κ25'); await news('yard'); for (let i = 0; i < 6; i++) { await p.use('granny'); await quiet(); } if (!been) heard('Θυμάσαι τη γέφυρα στο χωριό; Τώρα μπορούμε να περάσουμε απέναντι. Αν θες να πάμε, κάθισε στο θρανίο σου και κοιμήσου λίγο.'); heard('Θες να ξαναπάς εκεί που ήσουν πριν;');
    await p.travel('k25', 'k25/coast'); await p.wait(2.5); await quiet(); await p.wait(1.2); await p.key('KeyE'); await p.wait(.8); ok('E at his desk lets him get up, and not fall asleep again', !await get(`['sat', 'doze', 'nap'].includes(game.hero.doing)`)); await p.wait(3); await p.use('chair'); await until(`game.name === 'k25/coast'`, 40);
    await p.wait(2); ok('he sat down again, and is where he was', (await p.state()).place === 'k25/coast'); await until('!!game.ui.aim.text', 15); if (/^Σήκω/.test(await goal())) { await p.walk(0, 1, .4); await p.wait(1); }   /* an older save: he opens his eyes on the hill, once */
    await wants('Πέρνα τη γέφυρα μαζί με τη γιαγιά'); await p.shot('43-again'); await p.use('granny'); await quiet(); heard('Πάμε απέναντι, στον σταθμό');
    await p.go(6, -48, { near: .6 }); await p.shot('44-bridge'); await crosses(true); await p.shot('45-plain'); await wants(FIELDS.road.go.text, true); await quiet(); await crosses(false); await p.shot('46-back'); await wants('Πέρνα τη γέφυρα μαζί με τη γιαγιά');
  };
  /** Every goal line of the coast, but those of the sheet: how many there were, and whether each could be read. film: something was shown then, and the goal was taken off for it. */
  const count = () => {
    const all = p.goals.map((g, i) => ({ ...g, stood: (p.goals[i + 1]?.at ?? Infinity) - g.at, film: p.goals[i + 1] && !p.goals[i + 1].text })).filter(g => g.text && g.want !== null && g.stood >= 0 && !/αμφιθέατρο|Κ25|θρανίο/.test(g.text)), short = all.filter(g => g.stood < (g.film ? .9 : 1.9)), at = all.filter(g => /διοδίων|διόδια|βέλος [ab], δίπλα|Βάλε το|Κάνε διπλό|μπάρα|σπιτάκι|Φανή/.test(g.text));
    console.log(`\n--- ${all.length} goal lines, ${at.length} of them at the tolls. The shortest: ${[...all].sort((a, b) => a.stood - b.stood).slice(0, 4).map(g => `${g.stood.toFixed(1)} s «${g.text}»`).join(', ')}`); ok('no goal line is gone before it can be read', !short.length, short.map(g => `${g.stood.toFixed(1)} s «${g.text}»`).join(' | '));
    const stuck = p.page.logs.filter(l => /finds no way/.test(l)); ok('everybody who was sent somewhere found the way', !stuck.length, stuck.join(' | '));
  };
  /** --breaks: at every station he goes out by the menu, closes the page, and starts the place again. What he did stays, and there is always a goal. */
  const breaks = async name => {
    const kept = await mem(), g = await goal(), same = async what => { const m = await mem(), lost = Object.keys(kept).filter(k => k !== 'at' && JSON.stringify(m[k]) !== JSON.stringify(kept[k])); ok(`${name}: ${what} keeps everything`, !lost.length, lost.join(' ')); };
    const menu = async what => { if (p.phone) await p.click('.halt'); else await p.key('Escape'); await p.wait(.6); await p.click(what); await p.wait(2.5); };
    const now = async what => { for (let i = 0; i < 10 && !await goal(); i++) await p.wait(.4);   /* no goal lies over the picture while his eyes open */
      const at = await p.state(), t = at.goal?.text; ok(`${name}: a goal after ${what}`, !!t, t); console.log(`  ${what}: ${g} → ${t}, at ${at.x?.toFixed?.(1) ?? ''} ${at.z?.toFixed?.(1) ?? ''}`); await p.shot(`x-${name}-${what}`); };
    await menu('[data-room=leave]'); await until(`game.name === 'k25' && game.mode === 'play'`, 20); ok(`${name}: out by the menu`, (await p.state()).place === 'k25'); await p.travel('k25/coast'); await p.wait(1.5); await same('leaving'); await now('leave');
    await p.reload(); await p.travel('k25/coast'); await p.wait(1.5); await same('a reload'); await now('reload');
    if (await get('!!game.place.begun?.()')) { await menu('[data-room=again]'); await now('again'); }   /* only where a machine is begun can it be begun anew */
    await quiet();
  };

  const parts = { title: [title], start: [balcony, square, hands, walking], walk: [walking], light: [way === 'fast' ? fast : light], tolls: [tolls], sheet: way === 'old' ? [sheet, late, left, back] : [sheet, left, back] }, order = ['title', 'start', 'walk', 'light', 'tolls', 'sheet'];
  if (way === 'strays') { await strays(); count(); console.log(JSON.stringify(await mem())); return; }
  for (const name of order.slice(order.indexOf(from))) if (!(name === 'walk' && order.indexOf(from) < 2)) for (const part of parts[name]) { if ('breaks' in p.options && !['title', 'balcony', 'back'].includes(part.name)) await breaks(part.name); console.log(`\n--- ${part.name}`); await part(); }
  count(); console.log(JSON.stringify(await mem()));
};
