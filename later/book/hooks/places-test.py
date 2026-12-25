import sys
p=sys.argv[1]+'/test/places.test.js'; t=open(p,encoding='utf8').read()
def r(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
r("  const p = { saved: 3, seats: 12, bar: .2 }, shown = [];\n","  const p = { saved: 3, seats: 12, bar: .2 }, shown = [], { places } = save.course('campus'), was = places.yard; places.yard = { pack: true };   /* with his bag: without it, test/bag.test.js */\n")
r("place.on.insist({ barrier: 'van' }); assert.equal(said.length, 2);\n","place.on.insist({ barrier: 'van' }); assert.equal(said.length, 2);\n  places.yard = was;\n")
r("   tells what has happened and hands the bag over. None of it is a lock: whoever walks past her walks in. */","   tells what has happened and hands the bag over. Whoever walks past her to the class without it: test/bag.test.js. */")
r("  assert.ok(!door.when || door.when(), 'and the door is open for whoever does not talk to her');\n","  assert.ok(!door.when || door.when(), 'and E at the door does something for whoever does not talk to her');\n")
open(p,'w',encoding='utf8').write(t)
p=sys.argv[1]+'/src/content/talk.js'; t=open(p,encoding='utf8').read(); i=t.index("  /* At the door of Κ25 without the bag"); j=t.index("  turns: ['Πήγαινε",i); t=t[:i]+t[j:]; open(p,'w',encoding='utf8').write(t)
p=sys.argv[1]+'/docs/script.md'; t=open(p,encoding='utf8').read(); i=t.index("**Αν πας στην πόρτα της Κ25 χωρίς την τσάντα**"); j=t.index("**Αν της ξαναμιλήσεις**",i); t=t[:i]+t[j:]
a="| Παύση | «Το βιβλίο της Κ25»,"; assert t.count(a)==1
t=t.replace(a,"| Όσο παίζεις, από τη στιγμή που έχεις την τσάντα | Ένα μικρό κόκκινο βιβλίο πάνω δεξιά, με το πλήκτρο B. Στο κινητό είναι κουμπί. Ανοίγει στο κεφάλαιο για ό,τι έχεις μπροστά σου |\n| Ώσπου να ανοίξει, την πρώτη φορά | «Ανοίγει…» |\n| Στην κορυφή της σελίδας, αν διάβαζες άλλο κεφάλαιο | «Είχες μείνει στο 5: …» με τον τίτλο του. Σε πάει πίσω εκεί |\n"+a)
open(p,'w',encoding='utf8').write(t)

p=sys.argv[1]+'/docs/script.md'; t=open(p,encoding='utf8').read(); a='«Άγγιξέ το για να ανοίξει. Αλλιώς θα το βρεις στο μενού.»'; assert t.count(a)==1; t=t.replace(a,'«Άγγιξέ το για να ανοίξει. Αλλιώς πάτα το μικρό κόκκινο βιβλίο, πάνω δεξιά.»'); open(p,'w',encoding='utf8').write(t)
