/* Plays the coast (docs/places/coast.md, 6) from the hill to the sheet of June 2026. Four ways:
     tools/turn.sh node tools/play.mjs tools/play/coast.mjs /tmp/coast [--way=intended|mistakes|fast] [--phone] [--size=390x844] [--limit=600] [--from=title|light|tolls|sheet] [--breaks]
   intended   as the design has it: every step, every line read
   mistakes   the wrong arrow under the feet, words that took the other lamp until grandma does one with him, the arrow of the lighthouse wrong three times,
              every wrong circle at the tolls, the > and the double circles in the wrong place, a reload in the middle of everything
   strays     nobody listens: down the hill without a word, past the bar and on to the lighthouse, where Αργύρης asks him whether he can read a drawing
   fast       straight to the tolls, he knows it, and no mistake. Then the lighthouse, which he had left out
   --breaks   leaves, reloads and starts again before every part
   --from     begins at the start screen, or later, with what is remembered by then. What has to happen is checked in game.mem. The pictures are for the eye. */
export default async p => {
  const { ok } = p, way = p.options.way ?? 'intended', wrong = way === 'mistakes', from = p.options.from ?? (way === 'fast' ? 'tolls' : 'start'), P = 'game.place.probe';
  const get = code => p.run(code), mem = () => get('JSON.parse(JSON.stringify(game.mem))'), goal = async () => (await p.state()).goal?.text ?? null;
  let asked = null;   /* who asks something now, with the answers */
  const said = [], read = async () => { const all = await p.read(), l = all.map(o => o.text); asked = all.ask ?? null; if (asked) said.push(asked.text); said.push(...l); for (const t of l) if (/Λάθος/.test(t)) ok('nobody says «Λάθος»', false, t); return l; };
  const heard = part => ok(`«${part}»`, said.some(t => t.includes(part)), said.slice(-4).join(' | '));
  const wants = async (part, at) => { const g = await goal(); ok(`goal: ${part}`, g?.includes(part), g); { const w = await get(`${P}.asks`); ok('  and it says what is wanted and why', !!w.want && !!w.why, JSON.stringify(w)); } if (at !== undefined) ok(`  and its arrow is there`, !!(await p.state()).goal?.mark === at); };
  const where = (id, o) => get(`${P}.F['${id}'].where(${JSON.stringify(o)})`), to = async (id, o, near = .45) => { const w = await where(id, o); p.still = await get(`${P}.F['${id}'].inside(game.hero.x, game.hero.z, .4)`); await p.go(w.x, w.z, { near }); p.still = false; await p.wait(.15); };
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
  /** Onto the rim of a circle, as somebody stands there who has only just stepped on it: the whole circle has to answer. */
  const edge = async (id, q) => { const w = await where(id, { state: q }); await p.go(w.x + 1.2, w.z - 2.4, { near: .3 }); p.still = true; await p.go(w.x + .3, w.z - 1.2, { near: .1 }); p.still = false; await p.wait(.2); };
  const push = async () => { await p.use('bar'); await p.wait(1.4); }, coin = async () => { await p.use('slot'); await p.wait(1.4); };

  /* ---------- Into it ---------- */
  if (from !== 'title') { await p.begin(); await get(`import('/src/content/bag.js').then(m => m.takeBag(game))`); }
  if (from !== 'start' && from !== 'title') {
    const rails = { 'locked a': true, 'locked b': true, 'open a': true, 'open b': true }, start = { seen: true, met: true, pier: true, hands: 4, rails, letters: true, walked: 6, next: true };
    const at = { n: 1, text: { walk: 'turnstile', light: 'turnstile', tolls: way === 'fast' ? 'tolls' : 'light', sheet: 'tolls' }[from] };
    const m = way === 'fast' ? { seen: true } : from === 'walk' ? { ...start, walked: 0 } : from === 'light' ? start : { ...start, called: true, lamp: true, wish: from === 'sheet', told: from === 'sheet', bridge: from === 'sheet' };
    await get(`(async () => { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places['k25/coast'] ??= {}, ${JSON.stringify({ at, ...m })}); save.keep(); })()`);
  }
  if (from !== 'title') await p.travel('k25/coast');

  const balcony = async () => {
    await p.wait(1.5); await p.shot('01-dark'); await p.wait(3); await p.shot('01-lying'); await wants('Σήκω');
    await p.walk(0, 1, .3); await p.wait(1); await p.shot('02-hill'); await wants('Μίλα στη γιαγιά', true); await p.use('granny'); await p.wait(.6); await p.shot('02b-granny'); await quiet(); heard('μια μεγάλη μηχανή'); heard('κόλλησαν όλες');
    await wants('Κατέβα στην πλατεία', true); ok('she goes down', (await mem()).hill === 'told'); await p.go(75.5, -7, { near: 1 }); await p.go(71.5, 3.4, { near: 1 }); await p.go(65, 0, { near: 1 });
    await p.use('telescope'); await p.wait(1.2); await p.shot('03-telescope'); await quiet(); heard('ο πύργος του Παντογνώστη');
    await p.use('stathis'); await p.shot('03b-stathis'); await quiet(); heard('Εδώ στέλνουμε ερωτήσεις');
    await p.use('book-words'); await p.wait(.5); ok('the first book is in the bag', await get('!!game.shared.books?.words')); await quiet();
  };
  const square = async () => {
    await p.go(24, 0, { near: 1 }); await p.shot('04-square'); await wants('Μίλα στη γιαγιά, στην πλατεία', true);
    await p.use('granny'); await p.wait(1.5); await p.shot('05-granny'); await quiet(); heard('να σου δείξω πώς δουλεύει μια μηχανή'); ok('met', (await mem()).met);
    await wants('Ακολούθησε τη γιαγιά'); await p.go(-3, 1.5, { near: 1 }); await until(`game.mem.pier || ${P}.talking`, 20); await p.wait(.8); await p.shot('06-pier'); await quiet(); ok('pier', (await mem()).pier);
  };
  const hands = async () => {
    await wants('Σπρώξε την μπάρα', true); await p.shot('06b-task'); await push(); await p.shot('07-shut'); await quiet(); heard('Ρίξε ένα κέρμα');
    await wants('Ρίξε κέρμα'); await coin(); await quiet(); heard('Τώρα σπρώξε και πέρνα');
    await wants('πέρνα'); await push(); await p.shot('08-beyond'); ok('he is on the other side', await get(`game.hero.x < ${P}.P.bar.x`)); await quiet(); heard('κλείδωσε ξανά');
    await wants('από την μπλε πόρτα'); await p.shot('08b-door'); await p.go(-6, 0, { near: 1.5 }); await p.wait(1); await p.shot('09-sand'); await until(`game.mem.hands > 3 || ${P}.talking`, 12); await quiet(); ok('the drawing is there', (await mem()).hands === 4); await p.shot('09b-try');
    for (let i = 0; i < 8 && Object.keys((await mem()).rails ?? {}).length < 4; i++) { const g = await goal(); await (/Ρίξε/.test(g) ? coin : push)(); await p.shot(`10-arrow-${i}`); await quiet(); if (await get(`game.hero.x < ${P}.P.bar.x`)) { await wants('Γύρνα από την μπλε πόρτα'); await p.go(-9, 2, { near: 1 }); await p.wait(.4); } }
    await quiet(); heard('λέγεται αυτόματο'); heard('τα βέλη έχουν γράμματα'); ok('letters', (await mem()).letters); await p.shot('12-letters');
  };
  const walking = async () => {
    const T = 'turnstile', begin = async () => { await to(T, { state: 'locked' }); await p.wait(.7); };
    await p.wait(.5); await quiet(); await wants('Στάσου στον κύκλο Κλειδωμένο', true); await begin(); await p.shot('14-word-b'); await quiet(); heard('τα λέμε λέξη'); await wants('Λέξη b: ανέβα στο βέλος b, από το Κλειδωμένο', true); await p.shot('14b-walk-b');
    if (wrong) {
      await to(T, { plate: ['locked', 'a'] }, .2); await p.wait(.9); await quiet(); heard('Αυτό το βέλος γράφει a. Η λέξη τώρα θέλει b.');
      await p.shot('w1-astray');
      await p.reload(); await p.begin(); await p.travel('k25/coast'); await p.wait(1); await read(); await wants('Στάσου στον κύκλο Κλειδωμένο'); ok('he stands by the gate', await get('Math.abs(game.hero.x) < 8 && Math.abs(game.hero.z) < 8')); await quiet(); await begin(); await quiet();
    }
    await rail(T, 'locked', 'b', 'open'); await p.wait(.6); await p.shot('15-yes'); await quiet(); heard('το αυτόματο δέχεται τη λέξη b'); heard('γράφεται διπλός'); ok('b', (await mem()).walked === 1);
    await p.wait(.5); await wants('Γύρνα στον κύκλο Κλειδωμένο', true); await begin(); await p.shot('16-word-ba'); await quiet(); heard('Το > δείχνει τον κύκλο'); await rail(T, 'locked', 'b', 'open'); await p.wait(.6); await p.shot('17-open'); await wants('Λέξη ba: ανέβα στο βέλος a, από το Ξεκλείδωτο');
    if (wrong) { await p.wait(3); ok('on the double circle too early: nothing is lit', await get(`!${P}.F.turnstile.reading.over`)); await wants('το βέλος a'); }
    await rail(T, 'open', 'a', 'locked'); await p.wait(.5); await p.shot('17b-no'); await quiet(); heard('Μετράει μόνο το τέλος'); ok('ba', (await mem()).walked === 3);
    await p.wait(.8); await quiet(); heard('Λέγεται κενή λέξη και γράφεται ε'); await wants('Μην ανέβεις σε βέλος'); await p.shot('18-empty');
    if (wrong) { await rail(T, 'locked', 'b', 'open'); await wants('Σβήσε τη λέξη'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('Αυτή η λέξη έχει γράμματα'); await p.wait(.3); await wants('Γύρνα στον κύκλο με το >'); await begin(); }
    await p.key('KeyT'); await p.wait(.7); await p.shot('18b-epsilon'); await quiet(); heard('τελειώνει εκεί που ξεκινάει'); ok('the empty word', (await mem()).empty === true && (await mem()).walked === 3);
    await p.wait(.8); await quiet(); heard('μια δική σου λέξη'); await wants('Ανέβα σε βέλη'); await p.shot('19-own');
    if (wrong) {
      await rail(T, 'locked', 'b', 'open'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('Τη b την κάναμε ήδη'); await p.wait(.4); await begin();
      for (let i = 1; i < 4; i++) { await rail(T, 'locked', 'a', 'locked'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('Η a παίρνει ΟΧΙ'); if (i === 2) heard('Το τελευταίο βέλος που παίρνεις'); await p.wait(.4); if (i < 3) await begin(); }
      heard('Να κάνουμε μία μαζί, την ab'); await p.shot('w2-together'); await begin(); await wants('Λέξη ab: ανέβα στο βέλος a'); await rail(T, 'locked', 'a', 'locked'); await rail(T, 'locked', 'b', 'open'); await p.wait(.6); await quiet(); heard('Η ab παίρνει ΝΑΙ');
    } else { await rail(T, 'locked', 'a', 'locked'); await rail(T, 'locked', 'b', 'open'); await rail(T, 'open', 'b', 'open'); await wants('Λέξη abb: συνέχισε, ή πάτα'); await p.shot('19b-own'); await p.key('KeyT'); await p.wait(.6); await quiet(); heard('Η abb παίρνει ΝΑΙ'); }
    await p.wait(.5); await quiet(); heard('είναι η γλώσσα του'); heard('ο κύκλος λέγεται κατάσταση'); await p.shot('20-language'); ok('all of it', (await mem()).walked === 6);
    await wants('Ρώτα τη γιαγιά πού πάμε τώρα', true); await p.use('granny'); await p.wait(.6); await p.shot('20b-next'); await quiet(); heard('Στον φάρο λείπει ένα μόνο βέλος'); heard('Τον προσέχει ο Αργύρης'); ok('she has said who he is', (await mem()).next === true);
  };
  const light = async () => {
    await wants('Μίλα στον Αργύρη, στην πόρτα του φάρου', true); await p.go(-9, 2, { near: 1 }); await p.wait(2.5); await p.go(-16, 1, { near: 1.5 }); await p.go(-47, 0, { near: 1 }); await p.wait(1); await p.shot('21-light'); ok('nobody has said a word yet', !await get(`${P}.talking`)); await p.use('argyris'); await p.wait(1.5); await p.shot('21b-argyris'); await quiet(); heard('μόλις που φέγγει');
    await wants('Πήγαινε στο σχέδιο, μπροστά στον φάρο', true); await to('light', { state: 'low' }); await p.wait(.6); await p.shot('22-low'); await quiet(); heard('δεν πάει πουθενά'); await wants('Πιάσε το βέλος a', true); await p.shot('22b-task');
    if (wrong) {
      await p.use('up'); await p.wait(1.5); await quiet(); heard('Ο φάρος ρώτησε τον πύργο');
      for (const [i, to2, text] of [[1, 'off', 'έσβησε'], [2, 'low', 'έμεινε όπως ήταν'], [3, 'off', 'έσβησε']]) { await carry('light', 'low', 'a', to2); await wants('Τράβα τον μοχλό'); await p.use('up'); await p.wait(1.8); await p.shot(`w3-light-${i}`); await quiet(); heard(text); if (i === 2) heard('πρέπει μετά να φέγγει δυνατά'); await p.wait(.4); await wants('Πιάσε το βέλος a'); }
      heard('Να σου πω εγώ. Το βέλος πάει στον κύκλο Δυνατά'); await use('light-low-a', 'light'); await p.wait(.4); await wants('Άφησε το βέλος στον κύκλο Δυνατά', true); await p.shot('w4-together'); await put('light', 'high');
    } else { await use('light-low-a', 'light'); await p.wait(.5); await p.shot('23-held'); await wants('Άφησε το βέλος a στον σωστό κύκλο'); await p.key('KeyQ'); await p.wait(.4); await wants('Πιάσε το βέλος a'); await carry('light', 'low', 'a', 'high'); }
    await p.shot('24-laid'); await wants('Τράβα τον μοχλό'); await p.use('up'); await p.wait(.7); await p.shot('24b-pull'); await p.wait(2.8); await p.shot('25-shines'); await p.wait(3); await p.shot('26-boats'); await until('game.mem.lamp', 20); await quiet(); heard('Οι βάρκες γυρίζουν'); heard((await mem()).bridge ? 'Για σήμερα φτάνει' : 'Να ρωτήσουμε τη Φανή'); await p.wait(.5); await p.shot('27-after');
  };
  const F = 'tolls', STEPS = [['locked', 'a', 'alarm', 'Αυτό ζήτησε η Φανή'], ['alarm', 'a', 'alarm', 'Χτυπάει ακόμα, όπως πρέπει'], ['alarm', 'b', 'alarm', 'τον λέμε παγίδα'], ['locked', 'b', 'open', 'Ξεκλείδωσαν'], ['open', 'b', 'open', 'Το δεύτερο κέρμα δεν πειράζει'], ['open', 'a', 'locked', 'κλείδωσαν ξανά για τον επόμενο']];
  const IDS = ['alarm', 'open', 'locked'], NAME = { locked: 'Κλειδωμένο', open: 'Ξεκλείδωτο', alarm: 'Συναγερμός' };
  /** The tolls do what he has laid, and somebody says what that was. */
  const settle = async () => { await p.wait(.3); for (let i = 0; i < 60 && await get(`${P}.acting || ${P}.talking`); i++) { await read(); await p.wait(.3); } await p.wait(.3); };
  const wish = async () => { await p.go(8, -30, { near: 1 }); await p.wait(.5); await p.shot('28-tolls'); ok('nobody has said a word yet', !await get(`${P}.talking`)); if (way !== 'fast') await wants('Μίλα στη Φανή', true); await p.use('fani'); await p.wait(1.2); if (way === 'fast') await knows(2); await p.shot('28b-fani'); await quiet(); heard('να χτυπάει συναγερμός για πάντα'); heard('δεν το διορθώνει με ένα κέρμα μετά'); ok('the wish', (await mem()).wish); };
  const tolls = async () => {
    if (way !== 'fast') await wants('Μίλα στη Φανή', true); await wish();
    await wants('Πήγαινε στο σχέδιο των διοδίων', true); await to(F, { state: 'open' }); await until(`${P}.talking`, 8); await p.wait(.6); await p.shot('29-floor'); await settle(); heard('Γι’ αυτό οι κύκλοι είναι τρεις'); heard('σπρώχνω χωρίς κέρμα');
    for (const [i, [q, l, right, said2]] of STEPS.entries()) {
      await wants(`Πιάσε το βέλος ${l}, δίπλα στον κύκλο ${NAME[q]}`, true); await p.shot(`30-${i + 1}-ask`);
      if (wrong) {
        const bad = IDS.filter(id => id !== right);
        await carry(F, q, l, bad[0]); await p.wait(1.2); await p.shot(`w5-${i + 1}-wrong`); await settle(); ok('the arrow is in his beak again', await get(`${P}.F.tolls.held?.letter === '${l}'`)); await wants(`Άφησε το βέλος ${l} στον σωστό κύκλο`);
        await put(F, bad[1]); await settle(); ok('and again', await get(`!!${P}.F.tolls.held`));
        if (i === 0) { heard('Η Φανή είπε τι θέλει όταν'); await put(F, bad[0]); await settle(); heard('Να σου πω εγώ. Το βέλος πάει στον κύκλο Συναγερμός'); await wants('Άφησε το βέλος στον κύκλο Συναγερμός', true); await p.shot('w6-together'); }
        if (i === 2) { await p.reload(); await p.begin(); await p.travel('k25/coast'); await p.wait(1.5); await settle(); ok('what was right is still there, and nothing else', await get(`${P}.F.tolls.missing.length === 4`)); await p.go(3, -34, { near: 1 }); await settle(); await carry(F, q, l, right); }
        else if (i === 4) { await p.key('KeyQ'); await p.wait(.3); ok('«Άφησέ το»: back in its socket', await get(`!${P}.F.tolls.held && ${P}.F.tolls.missing.length === 2`)); await wants('Πιάσε το βέλος b'); await carry(F, q, l, right); }
        else await put(F, right);
      } else { await grab(F, q, l); await p.wait(.3); await wants(`Άφησε το βέλος ${l} στον σωστό κύκλο`); if (i < 1) await p.shot(`30-${i + 1}-held`); await put(F, right); }
      await p.wait(1); await p.shot(`30-${i + 1}-right`); await settle(); heard(said2); ok(`${q} ${l} stays`, await get(`${P}.F.tolls.missing.length === ${5 - i} && !${P}.F.tolls.held`));
    }
    await wants('Βάλε το >'); await p.shot('31-start');
    if (wrong) { for (const [id, text] of [['open', 'ο πρώτος περνάει χωρίς να πληρώσει'], ['alarm', 'δεν έχει έρθει ακόμα κανείς'], ['open', 'Να σου πω εγώ. Το > πάει στον κύκλο Κλειδωμένο']]) { await use(`tolls-${id}-start`, F); await settle(); heard(text); ok('the > is gone again', await get(`!${P}.F.tolls.start`)); } await wants('Βάλε το > στον κύκλο Κλειδωμένο', true); }
    await use('tolls-locked-start', F); await settle(); heard('Πριν έρθει κανείς, είναι κλειδωμένα'); await wants('Κάνε διπλό κάθε κύκλο όπου πρέπει να ανάβει ΝΑΙ'); await p.shot('32-finals');
    if (wrong) { for (let i = 0; i < 3; i++) { await use('tolls-alarm-final', F); await settle(); } heard('Εκεί η απάντηση είναι ΟΧΙ'); heard('Διπλός γίνεται ο κύκλος Κλειδωμένο'); ok('the alarm is not double', await get(`!${P}.F.tolls.finals.length`)); await wants('Κάνε διπλό τον κύκλο Κλειδωμένο', true); }
    await use('tolls-locked-final', F); await settle(); heard('Εδώ λείπει άλλος ένας'); await wants('Κάνε διπλό και τον άλλον κύκλο'); await edge(F, 'open'); await p.act(); await settle(); heard('Τράβα τον μοχλό');
    await wants('Τράβα τον μοχλό «ΔΟΚΙΜΗ»', true); await p.shot('33-ready'); await p.use('lever'); await p.wait(2.6); await p.shot('33b-trial'); await p.wait(5.5); await p.shot('33c-trial'); await settle(); heard('τα έφτιαξες εσύ'); await p.wait(3); await p.shot('34-bridge'); await until('game.mem.bridge', 20); await quiet(); heard('κάθε a εμφανίζεται αμέσως μετά από b'); await p.wait(.5); await p.shot('35-down');
  };
  const sheet = async () => {
    ok('the machine lies there whole', await get(`${P}.F.tolls.missing.length === 0`), await get(`${P}.F.tolls.text() + JSON.stringify(game.mem)`));
    await wants('Πάρε το χαρτί', true); await p.use('fani'); await p.wait(.5); await quiet(); heard('έπεσε στην εξέταση του Ιουνίου'); await until(`!!${P}.paper`, 15); await p.wait(1.5); await p.shot('36-sheet');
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
    ok('the sheet is written', (await mem()).sheet); await p.shot('39-written'); await quiet(); heard('Αυτό θα σου το μάθω την επόμενη φορά'); heard((await mem()).lamp ? 'Για σήμερα φτάνει' : 'Πάμε τώρα στον φάρο'); await p.wait(.5); await wants((await mem()).lamp ? 'Γύρνα στην τάξη' : 'Ρίξε κέρμα στη σχισμή'); await p.shot('40-after');
  };


  /** What whoever stands at the machine asks somebody who has not learned to read a drawing. i: 1 not yet, 2 he knows it, he says. */
  const knows = async i => { for (let n = 0; n < 12 && !asked; n++) { await read(); await p.wait(.3); } ok('he is asked whether he can read a drawing', /Ξέρεις να διαβάζεις/.test(asked?.text ?? ''), asked?.text); await p.shot(`q-${i}-${said.length}`); if (asked) await p.choose(i); asked = null; await p.wait(.4); };

  /** Somebody who knows nothing and does not listen. */
  const strays = async () => {
    await p.wait(1.5); await wants('Σήκω'); await p.walk(0, 1, .4); await p.wait(1); await p.go(65, 0, { near: 1.5 }); await quiet(); await p.shot('s01-down');
    await p.go(24, 0, { near: 1 }); await p.use('granny'); await quiet(); heard('δεν πρόλαβα να σου μιλήσω'); heard('τον Παντογνώστη'); await p.go(-3, 1.5, { near: 1 }); await until(`game.mem.pier || ${P}.talking`, 20); await p.wait(.8); await quiet();
    await push(); await quiet(); await coin(); await quiet(); await push(); await quiet(); await wants('Γύρνα στη γιαγιά από την μπλε πόρτα');
    await p.go(-26, 0, { near: 1.5 }); await p.wait(1); await wants('Γύρνα στη γιαγιά'); ok('nobody calls from far away', !await get(`${P}.talking`));
    await p.go(-49, 0, { near: 1.5 }); await p.wait(1); await to('light', { state: 'low' }); await p.wait(.5); ok('no arrow comes along before he knows what it is', !await p.use('light-low-a').then(() => get(`!!${P}.F.light.held`), () => false));
    await p.use('argyris'); await knows(1); await quiet(); heard('Η γιαγιά σου το δείχνει στο πορτάκι'); await p.shot('s04-asked'); await wants('Γύρνα στη γιαγιά');
    await p.go(8, -30, { near: 1.5 }); await p.wait(.5); await p.use('fani'); await knows(1); await quiet(); await wants('Γύρνα στη γιαγιά'); await p.shot('s05-fani');
    await p.go(-6, 0, { near: 1.5 }); await p.wait(1.5); await p.shot('s06-back'); await until(`game.mem.hands > 3 || ${P}.talking`, 12); await quiet(); heard('Γι’ αυτό οι κύκλοι είναι δύο'); ok('the lesson goes on where it was', (await mem()).hands === 4);
    for (let i = 0; i < 12 && Object.keys((await mem()).rails ?? {}).length < 4; i++) { const g = await goal(); await (/Ρίξε/.test(g) ? coin : push)(); await quiet(); if (await get(`game.hero.x < ${P}.P.bar.x`)) { await p.go(-9, 2, { near: 1 }); await p.wait(.4); } }
    await quiet(); ok('four arrows', Object.keys((await mem()).rails ?? {}).length === 4);
    await p.go(7, -38, { near: 1 }); await p.wait(1); await wants('Γύρνα στη γιαγιά, στην αρχή του μόλου', true); await p.go(3, 0, { near: 1 }); await p.wait(1); await quiet();
    await walking(); await light(); await wish(); await to(F, { state: 'open' }); await until(`${P}.talking`, 8); await settle();
    await grab(F, 'locked', 'a'); await p.wait(.4); await p.shot('s08-held'); ok('«Άφησέ το» is there', await get(`document.getElementById('ui').innerText.includes('Άφησέ το')`));
    await p.go(8.8, -24, { near: 1.5 }); await p.wait(.6); ok('the arrow stayed at the tolls', !await get(`${P}.F.tolls.held`)); await p.shot('s09-away'); await wants('Γύρνα στο σχέδιο', true);
    await p.use('granny'); await quiet(); heard('Αν σπρώξεις χωρίς κέρμα');
  };

  /** From the start screen: the yard, grandma's bag, the class, his chair, the lecture. */
  const title = async () => {
    await p.begin(); await p.shot('00-yard'); await wants('γιαγιά', true); await p.use('granny'); await read();
    if (!await get('!!game.mem.pack')) { await p.use('granny'); await read(); }
    ok('he has the bag', await get('!!game.mem.pack')); await wants('Κ25', true); await p.use('k25'); await p.wait(1.2); ok('the class', (await p.state()).place === 'k25'); await p.shot('00b-class'); await read();
    await wants('Κάθισε', true); await p.use('chair'); await p.wait(1); await p.shot('00c-seated'); await read(); heard('Υπάρχει μηχανή που απαντάει σωστά'); await p.wait(4); await p.shot('00d-lids'); await until(`game.name === 'k25/coast'`, 90); ok('he fell asleep, and it is the coast', (await p.state()).place === 'k25/coast');
  };
  /** Who began with the tolls finds the lighthouse afterwards, and grandma is there as well. */
  const late = async () => {
    await p.go(3, -2, { near: 1 }); await p.wait(.8); await p.shot('l1-pier'); await wants('Ρίξε κέρμα στη σχισμή, να περάσεις στον φάρο', true); await push(); await quiet(); heard('Είναι κλειδωμένο'); await coin(); await quiet(); await wants('Σπρώξε την μπάρα και πέρνα'); await push(); await quiet(); ok('he is through', await get(`game.hero.x < ${P}.P.bar.x`));
    await light(); await wants('Γύρνα στην τάξη');
  };
  /** And back again: who has been found sits in the class. */
  const back = async () => {
    if (p.phone) await p.click('.halt'); else await p.key('Escape'); await p.wait(.6); ok('the menu says «Ξύπνα»', await get(`document.querySelector('[data-room=leave]').textContent.includes('Ξύπνα')`)); await p.shot('38-menu'); await p.click('[data-room=leave]'); await until(`game.name === 'k25' && game.mode === 'play'`, 20); await p.wait(2.5);
    ok('he is in the class', (await p.state()).place === 'k25'); await p.shot('39-class'); console.log(await p.state()); await read(); await p.walk(0, 1, .5); await p.wait(.5); await p.shot('40-class-up'); await p.use('chair'); await until(`game.name === 'k25/coast'`, 40); await p.wait(2); ok('he sat down again, and is where he was', (await p.state()).place === 'k25/coast'); await p.shot('41-again');
  };
  /** --breaks: at every station he goes out by the menu, closes the page, and starts the place again. What he did stays, and there is always a goal. */
  const breaks = async name => {
    const kept = await mem(), g = await goal(), same = async what => { const m = await mem(), lost = Object.keys(kept).filter(k => k !== 'at' && JSON.stringify(m[k]) !== JSON.stringify(kept[k])); ok(`${name}: ${what} keeps everything`, !lost.length, lost.join(' ')); };
    const menu = async what => { if (p.phone) await p.click('.halt'); else await p.key('Escape'); await p.wait(.6); await p.click(what); await p.wait(2.5); };
    const now = async what => { const at = await p.state(), t = at.goal?.text; ok(`${name}: a goal after ${what}`, !!t, t); console.log(`  ${what}: ${g} → ${t}, at ${at.x?.toFixed?.(1) ?? ''} ${at.z?.toFixed?.(1) ?? ''}`); await p.shot(`x-${name}-${what}`); };
    await menu('[data-room=leave]'); await until(`game.name === 'k25' && game.mode === 'play'`, 20); ok(`${name}: out by the menu`, (await p.state()).place === 'k25'); await p.travel('k25/coast'); await p.wait(1.5); await same('leaving'); await now('leave');
    await p.reload(); await p.travel('k25/coast'); await p.wait(1.5); await same('a reload'); await now('reload');
    await menu('[data-room=again]'); await now('again'); await quiet();
  };

  const parts = { title: [title], start: [balcony, square, hands, walking], walk: [walking], light: [light], tolls: [tolls], sheet: way === 'fast' ? [sheet, late, back] : [sheet, back] }, order = ['title', 'start', 'walk', 'light', 'tolls', 'sheet'];
  if (way === 'strays') { await strays(); console.log(JSON.stringify(await mem())); return; }
  for (const name of order.slice(order.indexOf(from))) if (!(name === 'walk' && order.indexOf(from) < 2)) for (const part of parts[name]) { if ('breaks' in p.options && !['title', 'balcony', 'back'].includes(part.name)) await breaks(part.name); console.log(`\n--- ${part.name}`); await part(); }
  console.log(JSON.stringify(await mem()));
};
