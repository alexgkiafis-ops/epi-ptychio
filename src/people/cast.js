/* The people of the department, finished and ready to use. Every one is a look for person() with a name, a voice and one line.
     CAST            id → { name, voice, line, look, trim, make }   trim(model): what he alone has, put on afterwards. make(): his own model
     cast(id, more)  → a model: person() with that look, and `more` over it (another colour, one more thing to carry)
     role(id, more)  → { id, name, voice, model }, to spread into game.actor({ ...role('porter'), x: 2, z: -3 })
   The people of the way through Κ25 (docs/adventure.md) are here too, each in the clothes he has everywhere, on the coast and at his desk:
     role('granny')    Γιαγιά on her feet: the grandmother of the yard (src/world/granny.js) with the same shapes and pictures, stood up
                       by src/people/peristera.js. She is not made from the kit, but has every pose of it. pose('knit') with seat(height)
                       and she knits as on the kerb, model.work(n) adds n stripes to the end of it
     role('professor') the bull who teaches Κ25, with his chalk: pose('teach') talks slowly, 'write' at the board, 'show' with a hand to it
     role('argyris')   the lighthouse     role('fani')   the tolls     role('stathis')   the telegraph
   In a scene and in the talk box they have the names and voices written here.
   Somebody who is not in the CAST comes as a plain dog called by that id, and the console says who there is.
   src/people/gallery.js stands them all in a row. No name or face of a real person (docs/rules.md). */
import { miss } from './names.js';
import { person } from './people.js';
import { granny } from './peristera.js';
import { trim as stamps } from './argyris.js';

export const CAST = {
  granny: { name: 'Γιαγιά', voice: 'peristera', line: 'Έφαγες, έτσι;', make: granny, look: { species: 'pigeon' } },
  argyris: { name: 'Αργύρης', voice: 'argyris', line: 'Σελίδα ένα. Δεν βιάζομαι.', trim: stamps,
    look: { species: 'tortoise', build: ['short', { tall: 1.24, round: .85, legs: .27 }], top: ['vest', '#5b6a8a', '#e8d6b0'], bottom: ['trousers', '#4a4038'], shoes: ['slippers', '#7a3a2c', '#e8d6b0'], extras: ['glasses'], frames: '#2a2430', marks: ['bags'], face: { lids: .58, frown: -.1 }, style: { bounce: .3, swing: .3 } } },
  fani: { name: 'Φανή', voice: { like: 'crow', pitch: 1.1, rough: .3 }, line: 'Κύκλοι, βέλη, αρχική, τελικές. Τώρα δεν αφήνω τίποτα λευκό.',
    look: { species: 'crow', build: { tall: 1.5, round: .4 }, top: ['hoodie', '#e8b43a'], bottom: ['jeans', '#3d4f7a'], shoes: ['sneakers', '#f1ede2', '#d8321f'], extras: ['beanie'], hat: '#d8321f', hat2: '#f2c230', face: { lids: .12, frown: -.1 } } },
  stathis: { name: 'Στάθης', voice: 'mouse', line: 'Στέλνουμε ερωτήσεις. Απαντήσεις δεν έχουμε.',
    look: { species: 'mouse', build: 'short', top: ['hoodie', '#2f8f8a'], bottom: ['jeans', '#3d4f7a'], shoes: ['sneakers', '#f1ede2', '#4a8ac8'], extras: ['cap'], hat: '#3a6a5a', hat2: '#f2c230', face: { lids: .35 } } },
  porter: { name: 'Ο Πορτιέρης', voice: 'guard', line: 'Δεν περνάει κανείς. Εγώ απλώς το ανακοινώνω.',
    look: { species: 'bulldog', build: 'broad', top: ['uniform', '#26364f', '#f2c230'], bottom: ['trousers', '#26364f'], shoes: ['boots', '#2a2430'], extras: ['cap', 'badge'], hat: '#26364f', hat2: '#f2c230', face: { lids: .5, frown: .3 } } },
  freshman: { name: 'Η Πρωτοετής', voice: 'thought', line: 'Ψάχνω το αμφιθέατρο. Από τον Οκτώβριο.',
    look: { species: 'rabbit', build: ['short', { tall: 1.3 }], fur: '#d9c2a4', top: ['hoodie', '#e8b21e'], bottom: ['jeans', '#4a6a9a'], shoes: ['sneakers', '#f1ede2', '#d8321f'], extras: ['backpack', 'lanyard'], pack: '#d8321f', lanyard: '#2a4fa8', marks: ['blush'], face: { lids: 0 } } },
  eternal: { name: 'Ο Αιώνιος', voice: 'door', line: 'Χρωστάω ένα μάθημα. Το ίδιο, από τότε που ήταν καινούργιο το κτίριο.',
    look: { species: 'tortoise', build: { tall: 1.56, round: .75, legs: .32 }, top: ['tracksuit', '#7a2a3a', '#e8d6b0'], bottom: ['tracksuit', '#7a2a3a', '#e8d6b0'], shoes: ['slippers', '#5a7a9a', '#e8d6b0'], extras: ['frappe'], marks: ['bags'], face: { lids: .62 }, style: { bounce: .5, swing: .5 } } },
  nerd: { name: 'Ο Διαβασμένος', voice: 'office', line: 'Έχω σημειώσεις για όλα. Δεν ξέρω ποια είναι ποια.',
    look: { species: 'owl', build: ['short', { tall: 1.3, round: .8 }], top: ['vest', '#b8742a', '#7a2a3a'], bottom: ['trousers', '#5a5048'], shoes: ['loafers', '#5a3a22', '#f2c230'], extras: ['glasses', 'papers'], face: { lids: .22 } } },
  hacker: { name: 'Η Αλεπού', voice: 'thought', line: 'Δεν ακούω μουσική. Απλώς δεν θέλω να μου μιλάνε.',
    look: { species: 'fox', build: 'thin', top: ['hoodie', '#2a2a34'], bottom: ['jeans', '#2a2a34'], shoes: ['boots', '#2a2430'], extras: ['headphones', 'phone'], phones: '#8ad0f0', face: { lids: .5, frown: .15 } } },
  secretary: { name: 'Η Γραμματέας', voice: 'office', line: 'Η αίτηση θέλει σφραγίδα. Η σφραγίδα θέλει αίτηση.',
    look: { species: 'donkey', build: { tall: 1.7, round: .6 }, top: ['sweater', '#8a4a7a', '#e8d6b0'], bottom: ['skirt', '#5a5048'], shoes: ['loafers', '#2a2430', '#f2c230'], extras: ['glasses', 'scarf', 'clipboard'], frames: '#d8321f', scarf: '#e8d6b0', scarf2: '#8a4a7a', face: { lids: .5, frown: .25 } } },
  official: { name: 'Ο Υπάλληλος', voice: 'office', line: 'Ωράριο κοινού: 11:00 με 11:10. Ήταν χθες.',
    look: { species: 'stork', build: 'official', top: ['suit', '#6a6a76', '#4a5a8a'], bottom: ['trousers', '#6a6a76'], shoes: ['loafers', '#2a2430', '#b8b0a0'], extras: ['glasses', 'lanyard', 'clipboard'], lanyard: '#d8321f', face: { lids: .46, frown: .1 }, style: { bounce: .6 } } },
  minotaur: { name: 'Ο Μινώταυρος', voice: 'door', line: 'Φυλάω τον λαβύρινθο. Τον λένε Γραμματεία.',
    look: { species: 'bull', build: 'giant', top: ['blazer', '#8a6a3a', '#5a3a22'], bottom: ['trousers', '#4a4038'], shoes: 'bare', extras: ['glasses', 'bowtie'], tie: '#d8321f', frames: '#f2c230', face: { lids: .34, frown: .3 } } },
  mouse: { name: 'Το Ποντίκι', voice: 'thought', line: 'Είμαι περιφερειακή συσκευή. Μη με κουνάς.',
    look: { species: 'mouse', build: 'mite', top: ['tee', '#d8321f', '#f1ede2'], bottom: 'bare', shoes: 'bare', face: { lids: 0 }, style: { bounce: 1.6 } } },
  /* The bull who teaches Κ25: huge, slow and kind (docs/world.md). His blackboard is in src/courses/k25/class/. */
  professor: { name: 'Ο Καθηγητής', voice: { like: 'cow', pitch: 1.02, speed: .92, rough: .1 }, line: 'Ρώτα ό,τι θέλεις. Καμία ερώτηση δεν είναι χαζή.',
    look: { species: 'bull', pattern: 'gentle', build: ['giant', { tall: 2.5 }], fur: '#b98a5e', alt: '#f3e2c4', nose: '#6a4a44', top: ['tweed', '#5f7350', '#d9a53a'], bottom: ['trousers', '#8a7a5a'], shoes: ['loafers', '#5a3a22', '#f2c230'], extras: ['glasses', 'bowtie', 'chalk'], tie: '#c8442a', frames: '#f2c230', face: { lids: .3, frown: -.06 }, style: { bounce: .5, swing: .5 } } },
  cook: { name: 'Ο Κυλικειάρχης', voice: 'guard', line: 'Τυρόπιτα έχει. Τυρί δεν έχει.',
    look: { species: 'bear', build: 'round', fur: '#eee6d6', alt: '#fbf6ea', top: ['apron', '#4a8ac8', '#f7f2e4'], bottom: ['trousers', '#4a4a5a'], shoes: ['slippers', '#8a2238', '#e8c9a0'], extras: ['cap', 'moustache'], hat: '#f7f2e4', hat2: '#f7f2e4', hair: '#5a4a44', face: { lids: .3 } } },
  gull: { name: 'Ο Γλάρος', voice: 'guard', line: 'Αυτό το κουλούρι το βρήκα. Στο χέρι σου.',
    look: { species: 'gull', build: { tall: 1.5, round: .55 }, top: ['tracksuit', '#2a2a34', '#f1ede2'], bottom: 'bare', shoes: 'bare', extras: ['shades', 'bag'], pack: '#2a2a34', face: { lids: .3, frown: .4 }, style: { swagger: 1.6 } } },
  crow: { name: 'Η Κουρούνα', voice: 'paper', line: 'Προβλέπω βροχή στις εξετάσεις. Κάθε χρόνο πέφτω μέσα.',
    look: { species: 'crow', build: 'thin', top: ['coat', '#5a4470', '#d8321f'], bottom: ['trousers', '#2a2430'], shoes: ['boots', '#2a2430'], extras: ['scarf'], scarf: '#d8321f', scarf2: '#f2c230', face: { lids: .28, frown: -.2 } } },
  rep: { name: 'Ο Εκπρόσωπος', voice: 'office', line: 'Ψήφισέ με. Υπόσχομαι περισσότερες υποσχέσεις.',
    look: { species: 'frog', build: ['short', { tall: 1.36, round: .85 }], top: ['suit', '#2a4fa8', '#d8321f'], bottom: ['trousers', '#2a4fa8'], shoes: ['loafers', '#2a2430', '#f2c230'], extras: ['tie', 'badge'], tie: '#d8321f', face: { lids: .1 } } },
  erasmus: { name: 'Ο Erasmus', voice: 'thought', line: 'Ήρθα για ένα εξάμηνο. Η γυάλα είναι για το κλίμα.',
    look: { species: 'fish', build: { tall: 1.66, round: .35 }, fur: '#f28a1e', top: ['shirt', '#3aa6a0', '#f2c230'], bottom: ['shorts', '#d8c8a0'], shoes: ['sandals', '#5a3a22'], extras: ['backpack'], pack: '#4a5a8a', face: { lids: 0 } } },
  assistant: { name: 'Η Βοηθός', voice: 'guard', line: 'Οι ώρες γραφείου μου είναι όταν δεν είσαι εδώ.',
    look: { species: 'cat', pattern: 'plain', build: { tall: 1.58, round: .3 }, fur: '#2e2a36', alt: '#f1ede2', top: ['sweater', '#3a7a6a', '#e8d6b0'], bottom: ['trousers', '#4a4038'], shoes: ['boots', '#5a3a22'], extras: ['glasses', 'lanyard'], frames: '#f1ede2', lanyard: '#f2c230', face: { lids: .52, frown: .1 } } },
  technician: { name: 'Ο Τεχνικός', voice: 'door', line: 'Το εργαστήριο δουλεύει. Αρκεί να μην το ανοίξει κανείς.',
    look: { species: 'hedgehog', build: ['short', { tall: 1.24 }], top: ['coat', '#e8e4d8', '#4a8ac8'], bottom: ['jeans', '#3d4f7a'], shoes: ['sneakers', '#3a7a5a'], extras: ['lanyard'], lanyard: '#3a7a5a', face: { lids: .12 } } },
  sheep: { name: 'Το Πρόβατο', voice: 'thought', line: 'Πού πάμε; Δεν ξέρω, ακολουθώ τον μπροστινό.',
    look: { species: 'sheep', build: { tall: 1.52, round: .7 }, top: ['hoodie', '#8a8a96'], bottom: ['tracksuit', '#4a4a5a', '#f1ede2'], shoes: ['sneakers', '#f1ede2', '#4a8ac8'], extras: ['beanie', 'phone'], hat: '#3a7a5a', hat2: '#f2c230', face: { lids: .3 } } },
  eager: { name: 'Ο Πρόθυμος', voice: 'thought', line: 'Έφερα τις σημειώσεις! Τίνος είναι, δεν ξέρω.',
    look: { species: 'dog', build: { tall: 1.56, round: .4 }, top: ['tee', '#f1ede2', '#2a4fa8'], bottom: ['shorts', '#4a6a4a'], shoes: ['sneakers', '#2a4fa8'], extras: ['backpack'], pack: '#e8b21e', marks: ['patch', 'freckles'], face: { lids: 0 }, style: { bounce: 1.5 } } },
  bursar: { name: 'Ο Ταμίας', voice: 'office', line: 'Το παράβολο πληρώθηκε. Λείπει το παράβολο για την απόδειξη.',
    look: { species: 'pig', build: { tall: 1.5, round: .9 }, top: ['vest', '#4a5a3a', '#8a2238'], bottom: ['trousers', '#3a3a44'], shoes: ['loafers', '#2a2430', '#f2c230'], extras: ['glasses', 'tie'], tie: '#8a2238', frames: '#b8842a', face: { lids: .4, frown: .2 } } },
  mother: { name: 'Η Μάνα', voice: 'guard', line: 'Έφαγες; Πήρες πτυχίο; Με αυτή τη σειρά.',
    look: { species: 'rabbit', ears: 'flop', build: 'round', fur: '#f1e9dc', alt: '#fbf6ee', top: ['sweater', '#d86a8a', '#f7f2e4'], bottom: ['skirt', '#5a4a7a'], shoes: ['slippers', '#d86a8a', '#f7f2e4'], extras: ['scarf', 'tupper'], scarf: '#5a4a7a', scarf2: '#f2c230', marks: ['blush'], face: { lids: .2, frown: -.3 } } },
  /* The one who makes the game (src/world/maker.js, src/trials), and the only human among them: a young man in black, tall and lean beside the pigeons, drawn as a comic draws somebody cool. His hair
     is parted, with one long lock between his eyes and one before each ear, and tied high into a tail that falls to his left shoulder, with a brush stuck through its band. Glasses that catch the
     light, a pencil in one hand and the other in his pocket. He stands on one leg and is in no hurry, and where another would wipe his brow he takes his head in his hand (palm). Black is black:
     no blue in it (wear.js, dim). Nothing of him says who that is outside of it. */
  maker: { name: 'Ο Δημιουργός', voice: { pitch: 130, speed: .88, melody: .6, len: .17, breath: .16, gain: .58 }, line: 'Αύριο θα είναι έτοιμο. Το λέω από πέρσι.',
    look: { species: 'human', build: { tall: 2, round: .1, legs: .47, head: .248, arms: .8, broad: 1.28, neck: .22, stand: 1.045 }, hair: '#4a3430', top: ['blouson', '#28282e', '#e2dfd6'], bottom: ['worn', '#28282e'], shoes: ['sneakers', '#26262c', '#f1ede2'],
      extras: ['glasses', 'ponytail', 'brush', 'pencil', 'pocket', 'splashes'], glass: '#dff3ff', band: '#c8442a', face: { lids: .4, frown: .1 }, style: { hip: -1, chin: 6, palm: 24, walk: 1.25, run: .875, bounce: 1.2, swagger: .8, swing: .8 } } },
  invigilator: { name: 'Ο Επιτηρητής', voice: 'door', line: 'Τα μάτια στην κόλλα σου. Τα δικά μου είναι παντού.',
    look: { species: 'bear', build: 'broad', top: ['suit', '#2a2430', '#f1ede2'], bottom: ['trousers', '#2a2430'], shoes: ['loafers', '#2a2430', '#b8b0a0'], extras: ['shades', 'tie'], tie: '#2a2430', face: { lids: .3, frown: .4 } } }
};

const found = id => CAST[id] ?? (miss('role', id, Object.keys(CAST)), { name: String(id), voice: 'door', look: {} });
/* make: somebody who is not made from the kit, and builds himself. */
export const cast = (id, more) => { const c = found(id), model = c.make ? c.make() : person({ ...c.look, ...more }); c.trim?.(model); return model; };
export const role = (id, more) => { const { name, voice } = found(id); return { id, name, voice, model: cast(id, more) }; };
