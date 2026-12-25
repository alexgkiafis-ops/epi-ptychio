"""docs-ingame.py <folder>: docs/book.md and docs/feedback.md say how the book is opened inside the game and what the user had found."""
import sys, re
F=sys.argv[1]
p=F+'/docs/book.md'; t=open(p,encoding='utf8').read(); a='## Τι έχει κάθε κεφάλαιο\n'; assert t.count(a)==1
t=t.replace(a,'''## Μέσα στο παιχνίδι

Ο χρήστης, 25/12/2026: «btw the book should be opened within the game, they wont open it like a site». Και πριν: «you do not find the books randomly at places where its easy to miss, game should actually make you pick them», «content of the book is not locked before you progress the game».

- **Ποιος το δίνει.** Η γιαγιά, μέσα στην τσάντα. Στην πόρτα της Κ25 κανείς δεν περνάει χωρίς αυτήν: τον φωνάζει, η εικόνα δείχνει μια στιγμή πού κάθεται και τι κρατάει, και η πόρτα μένει κλειστή ώσπου να την πάρει (`src/world/spots.js`). Όποιος πέρασε χωρίς τσάντα σε παλιό αρχείο την παίρνει από αυτήν στον λόφο ή στην πλατεία.
- **Πώς ανοίγει.** Με το B, ή με το μικρό κόκκινο βιβλίο πάνω δεξιά, που είναι πάντα εκεί. Επίσης από την αρχική οθόνη, το μενού και το σκονάκι. Ανοίγει στο κεφάλαιο για ό,τι έχει μπροστά του ο παίκτης (`src/book/stations.js`), και αν διάβαζε αλλού, μια γραμμή πάνω πάνω τον γυρίζει εκεί.
- **Πώς κλείνει.** Με Esc, με το «Πίσω» ή με το κουμπί πίσω του κινητού. Ο παίκτης στέκεται ακριβώς εκεί που στεκόταν.
- **Τι κοστίζει.** Μετρημένο στη χτισμένη έκδοση, 25/12/2026: πριν ανοίξει πρώτη φορά δεν κατεβαίνει τίποτα δικό του, με το πρώτο άνοιγμα 352 KB χωρίς συμπίεση, πίσω του δεν ζωγραφίζεται ούτε ένα καρέ, και η μνήμη είναι 10,5 MB πριν και 11,8 MB αφού άνοιξε και έκλεισε επτά φορές, με όσους κόμβους και ακροατές είχε και πριν.
- **Για όποιον χτίζει περιοχή:** ένας σταθμός παίρνει σελίδα με μία γραμμή στο `STATIONS`, και το `AROUND` λέει τι ανοίγει το B εκεί. Τα παγκάκια καλούν `openAt(game, 'περιοχή/σταθμός')`.

'''+a)
open(p,'w',encoding='utf8').write(t)
p=F+'/docs/feedback.md'; t=open(p,encoding='utf8').read(); a='## Απόφαση για το 24:'; assert t.count(a)==1
t=t.replace(a,'''## 25/12/2026, 08:00 ως 08:40, το βιβλίο και η τσάντα

| # | Τι είπε | Κατάσταση |
|---|---|---|
| Β1 | «I can enter classroom and go to the adventure without taking the bag from the grandma in the intro» | διορθωμένο: η γιαγιά φωνάζει, η πόρτα περιμένει, παλιά αρχεία την παίρνουν στον λόφο (`test/bag.test.js`). PLAYERS |
| Β2 | «Im already seeing an issue where there is that graph and the line "το τελευταίο γράμμα ήταν b" is behind soem arrows and letters of the graph so hard to read» (κεφάλαιο 1) | διορθωμένο σε όλα τα σχέδια: 83 συγκρούσεις σε 23 σχέδια, τώρα καμία. Το ελέγχει πια το `node tools/book.mjs check` |
| Β3 | «btw the book should be opened within the game, they wont open it like a site» | διορθωμένο: B ή το μικρό κόκκινο βιβλίο, πάνω από το παιχνίδι (`docs/book.md`, «Μέσα στο παιχνίδι»). PLAYERS |

'''+a)
import os
said=os.path.join(os.path.dirname(os.path.abspath(__file__)),'players.txt'); say=open(said,encoding='utf8').read().strip() if os.path.exists(said) else 'Δεν το έχει δοκιμάσει ακόμα άλλος'
t=t.replace('PLAYERS',say); open(p,'w',encoding='utf8').write(t); print('docs')
p=F+'/docs/next-session.md'
if os.path.exists(p):
    L=open(p,encoding='utf8').read().split('\n')
    L=[l for l in L if not l.startswith('| Το βιβλίο μέσα στο παιχνίδι:')]
    for i,l in enumerate(L):
        if l.startswith('- Το βιβλίο ολόκληρο, 40 κεφάλαια'): L[i]='- Το βιβλίο ολόκληρο, 40 κεφάλαια και τρία δοκιμαστικά φύλλα: μέσα στο παιχνίδι με το B ή το μικρό κόκκινο βιβλίο (`docs/book.md`), και μόνο του στο `/vivlio/`. Η γιαγιά το δίνει με την τσάντα, και χωρίς αυτήν δεν μπαίνεις στην Κ25.'
    open(p,'w',encoding='utf8').write('\n'.join(L))
