/* Who is at the tower (docs/places/tower.md, 11), as src/people/cast.js has its people. When a name is in the CAST, that one is taken.
     folk('dafni') → { id, name, voice, model } for game.actor({ ...folk('dafni'), x, z, yaw }) */
import { CAST, role } from '../../../people/cast.js';
import { person } from '../../../people/people.js';

export const FOLK = {
  dafni: { name: 'Δάφνη', voice: { like: 'thought', pitch: 1.12, rough: .1 },
    look: { species: 'fox', build: { tall: 1.5, round: .35 }, top: ['hoodie', '#3f5a78'], bottom: ['jeans', '#2f3f5e'], shoes: ['sneakers', '#f1ede2', '#d8321f'], extras: ['backpack', 'phone'], pack: '#e8b21e', face: { lids: .15 } } },
  lefteris: { name: 'Λευτέρης', voice: { like: 'mouse', pitch: .86, rough: .15 },
    look: { species: 'frog', build: 'thin', top: ['vest', '#7a5f9f', '#e8d6b0'], bottom: ['trousers', '#4a4038'], shoes: ['sneakers', '#f1ede2', '#7a5f9f'], extras: ['glasses', 'papers'], face: { lids: .4 } } },
  miller: { name: 'Μυλωνάς', voice: { like: 'guard', pitch: .92, rough: .3 },
    look: { species: 'donkey', build: 'round', fur: '#cfc6ba', top: ['apron', '#f1ede2', '#d8c8a0'], bottom: ['trousers', '#6a5a4a'], shoes: ['boots', '#5a3a22'], extras: ['cap'], hat: '#f1ede2', hat2: '#d8c8a0', face: { lids: .3 } } },
  fisher: { name: 'Ψαράς', voice: { like: 'door', pitch: 1.05, rough: .35 },
    look: { species: 'gull', build: { tall: 1.5, round: .6 }, top: ['sweater', '#2f5d8a', '#f1ede2'], bottom: ['trousers', '#3a3a44'], shoes: ['boots', '#e8b21e'], extras: ['beanie'], hat: '#c8322a', hat2: '#f1ede2', face: { lids: .25 } } },
  mirror: { name: 'Καθρεφτού', voice: { like: 'office', pitch: 1.1, rough: .05 },
    look: { species: 'cat', pattern: 'plain', build: { tall: 1.56, round: .4 }, fur: '#e8e0ea', alt: '#ffffff', top: ['coat', '#8a3a6a', '#f2c230'], bottom: ['skirt', '#3a2a4a'], shoes: ['boots', '#2a2430'], extras: ['scarf', 'glasses'], scarf: '#f2c230', frames: '#f2c230', face: { lids: .2 } } }
};
/* Until somebody has drawn her: the one of the CAST who has a uniform and a cap. */
if (!CAST.stationmistress) FOLK.stationmistress = { name: 'Σταθμάρχισσα', voice: { like: 'guard', pitch: 1.25, rough: .1 }, look: { ...CAST.porter.look, build: { tall: 1.55, round: .5 } } };
export const folk = id => CAST[id] || !FOLK[id] ? role(id) : { id, name: FOLK[id].name, voice: FOLK[id].voice, model: person(FOLK[id].look) };
