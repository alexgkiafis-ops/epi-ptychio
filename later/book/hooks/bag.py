"""bag.py <folder>: nobody goes to the class without his bag (user, 25/12/2026). On master or on plain: exact places, or it stops."""
import sys, os
F=sys.argv[1]
def change(path, *pairs):
    p=os.path.join(F,path); t=open(p,encoding='utf8').read()
    for a,b in pairs:
        assert t.count(a)==1, (path, t.count(a), a[:90]); t=t.replace(a,b)
    open(p,'w',encoding='utf8').write(t)
change('src/world/spots.js',
("import { CLEANER, DOORS, GRANNY as SEAT, NOTICE_BOARDS, SOUTH, SPAWN, VANS, WET, door, facing } from './layout.js';\n",
 "import { CLEANER, DOORS, GRANNY as SEAT, NOTICE_BOARDS, SOUTH, SPAWN, VANS, WET, door, facing } from './layout.js';\nimport { box } from '../engine/physics.js';\n"),
("    as it has been taken she says where to go. None of it is needed to go through the door: whoever walks past her gets the\n    bag in the village. She never leaves:",
 "    as it has been taken she says where to go. Nobody goes to the class without it (user, 25/12/2026): whoever walks past her to the door hears her call\n    after him, sees her hold it out, and the door stays shut until he has it. Whoever has been in the village without it, in an older save, goes in, and\n    has it from her there (lacks). She never leaves:"),
("    → { start(), update(dt), spot, asks: { want, why } of the goal of the moment } */\n",
 "    → { start(), update(dt), spot, lacks: he may not go in yet, call(): she calls after him, asks: { want, why } of the goal of the moment } */\n"),
("  /** sent: he has heard that she will be on the hill",
 "  /** He is at the door without it. The first time the picture shows him where she sits and what she holds out to him: from then on one E takes it. */\n"
 "  let calling = false;\n"
 "  function call() {\n"
 "    if (calling) return;\n"
 "    const first = !mem.called, { x, z, yaw } = SEAT, before = (d, turn, y) => ({ x: x + Math.sin(yaw + turn) * d, y, z: z + Math.cos(yaw + turn) * d });\n"
 "    calling = mem.called = mem.told = true; game.keep(); granny.offer(true);\n"
 "    game.scene('call', async s => { try { if (first) s.look({ from: before(3.9, .3, 1.7), at: before(.4, .3, 1.25) }, { secs: .6 }); await s.say(granny, GRANNY.calls); } finally { calling = false; } }, { free: !first });\n"
 "  }\n"
 "  /** sent: he has heard that she will be on the hill"),
("    get asks() { return asks; },\n    start() { granny.here(true);",
 "    get asks() { return asks; }, get lacks() { return !hasBag() && !been(); }, call,\n    start() { calling = false; granny.here(true);"),
("granny = grannyOf(game, yard.granny, needles), go = () => game.resume(K25.id);\n",
 "granny = grannyOf(game, yard.granny, needles), go = () => granny.lacks ? granny.call() : game.resume(K25.id);\n"
 "  /* Without the bag the two leaves stay where they are, and one bumps into them. They are drawn already, this is only what is solid of them. */\n"
 "  const leaves = box(K25.x - K25.w / 2, K25.x + K25.w / 2, K25.z - .3, K25.z, 0, K25.h, { tag: 'door', barrier: K25.id, cam: false });\n"
 "  function bar(yes) { const { solids } = yard.world ?? {}; if (!solids || yes === solids.includes(leaves)) return; if (yes) solids.push(leaves); else solids.splice(solids.indexOf(leaves), 1); yard.world.grid = null; }\n"),
("  let open = false, ajar = 0, shown = null;\n",
 "  let open = false, ajar = 0, shown = null, called = false, last = -99;   /* called: she has, since he came to the door. Before he touches it, so that it is never just a locked door. last: when. Whoever goes on pushing does not hear it at once again */\n"),
("    start() { granny.start(); if (doors?.group)", "    start() { granny.start(); bar(granny.lacks); called = false; if (doors?.group)"),
("      const away = Math.hypot(who.x - K25.x, who.z - K25.z), was = open;\n      open = away < (open ? 4.6 : 3.4);\n",
 "      const away = Math.hypot(who.x - K25.x, who.z - K25.z), was = open, shut = granny.lacks;\n      bar(shut); open = !shut && away < (open ? 4.6 : 3.4);\n"
 "      if (!shut || away > 8) called = false; else if (away < 4 && !called && game.mode !== 'title' && !game.ui.saying) { called = true; last = game.time; granny.call(); }\n"),
("      if (who.z < K25.z - .25 && Math.abs(who.x - K25.x) < K25.w / 2) go();\n",
 "      if (!shut && who.z < K25.z - .25 && Math.abs(who.x - K25.x) < K25.w / 2) go();\n"),
("      insist(e) { if (!game.ui.saying || game.about !== e.barrier) bark(e.barrier); },\n",
 "      insist(e) { if (e.barrier === K25.id) { if (!game.ui.saying && game.time - last > 9) { last = game.time; granny.call(); } } else if (!game.ui.saying || game.about !== e.barrier) bark(e.barrier); },\n"))
change('src/content/talk.js',
("    each E, the last one from then on. goals: what the goal line says in the yard. */",
 "    each E, the last one from then on. calls: after whoever goes to the class without it. goals: what the goal line says in the yard. */"),
("  turns: ['Πήγαινε στο μάθημα, θα αργήσεις.", "  calls: 'Πού πας χωρίς την τσάντα σου; Έχει μέσα το βιβλίο του μαθήματος.',\n  turns: ['Πήγαινε στο μάθημα, θα αργήσεις."))
change('src/content/bag.js',
("granny gives it in the yard (src/world/spots.js), or on the square of the coast to whoever walked\n   past her.",
 "granny gives it in the yard (src/world/spots.js), and nobody goes to the class without it. Whoever did, in an\n   older save, has it from her where he meets her next: on the hill, or on the square of the coast."))
change('src/courses/k25/coast/lines.js',
("new: ['Καλώς ήρθες! Σε πήρε ο ύπνος στο μάθημα;'],\n",
 "new: ['Καλώς ήρθες! Σε πήρε ο ύπνος στο μάθημα;'],\n  bag: ['Καλώς ήρθες! Πάρε την τσάντα σου, την ξέχασες.'],   /* to whoever has come here without it, in an older save. Then he has it */\n"))
change('src/courses/k25/coast/index.js',
("    const hello = save.course('campus').places.yard?.sent ? HILL.told : HILL.new;\n",
 "    const hello = !hasBag() ? HILL.bag : save.course('campus').places.yard?.sent ? HILL.told : HILL.new;\n"),
("{ between: i => { shows = i === hello.length ? 'tower' : null; } }).then(() => { shows = null; if (mem.hill === 'new')",
 "{ between: i => { if (i === hello.length) takeBag(game); shows = i === hello.length ? 'tower' : null; } }).then(() => { shows = null; if (mem.hill === 'new')"))
print('done', F)
change('docs/script.md',
("**Αν της ξαναμιλήσεις**\n> Γ: «Πήγαινε στο μάθημα, θα αργήσεις.",
 "**Αν πας στην πόρτα της Κ25 χωρίς την τσάντα.** Η πόρτα μένει κλειστή, η εικόνα δείχνει μια στιγμή τη γιαγιά που σου απλώνει την τσάντα, και ο στόχος με το βέλος του δείχνει αυτήν. Από εκεί και πέρα την παίρνεις με ένα πάτημα.\n> Γ: «Πού πας χωρίς την τσάντα σου; Έχει μέσα το βιβλίο του μαθήματος.»\n\n**Αν της ξαναμιλήσεις**\n> Γ: «Πήγαινε στο μάθημα, θα αργήσεις."),
("Αν δεν της είχες μιλήσει: «Καλώς ήρθες! Σε πήρε ο ύπνος στο μάθημα;»\n",
 "Αν δεν της είχες μιλήσει: «Καλώς ήρθες! Σε πήρε ο ύπνος στο μάθημα;»\n\nΑν έφτασες ως εδώ χωρίς την τσάντα, από παλιό αρχείο: «Καλώς ήρθες! Πάρε την τσάντα σου, την ξέχασες.» *(και την έχεις στην πλάτη)*\n"))

change('src/content/talk.js', ("    bag: { want: 'Ξέχασες την τσάντα σου και σου την έφερε.', why: 'Έχει μέσα κέρματα που θα σου χρειαστούν.' },", "    bag: { want: 'Ξέχασες την τσάντα σου και σου την έφερε.', why: 'Έχει μέσα κέρματα και το βιβλίο του μαθήματος.' },"))
import re as _re
p=os.path.join(F,'docs/script.md'); t=open(p,encoding='utf8').read(); a='| Πάρε την τσάντα από τη γιαγιά | Ξέχασες την τσάντα σου και σου την έφερε. | Έχει μέσα κέρματα που θα σου χρειαστούν. |'; i=t.index(a); t=t[:i]+a.replace('κέρματα που θα σου χρειαστούν','κέρματα και το βιβλίο του μαθήματος')+t[i+len(a):]; open(p,'w',encoding='utf8').write(t)
