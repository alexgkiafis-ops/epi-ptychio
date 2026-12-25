export const meta = {
  name: 'book-chapters',
  description: 'Chapters of the study book: written, checked by an examiner who solves everything, read by a student with gaps, brought to its final form',
  phases: [
    { title: 'Write', detail: 'one writer for each chapter', model: 'fable' },
    { title: 'Examine', detail: 'somebody solves everything from the statement alone and repairs' },
    { title: 'Read', detail: 'a student with gaps reads it in order and stumbles' },
    { title: 'Finish', detail: 'the editor', model: 'fable' },
  ],
}
const J = '/home/alexturing/.claude/jobs/bdb68482/tmp', B = `${J}/book`, R = `${J}/w/book`
const ids = Array.isArray(args) ? args : []
const file = id => `${B}/chapters/${id}.md`, kit = id => `${B}/kit/${id}.md`
const check = id => `cd ${R} && timeout 120 tools/cap.sh 2G node tools/book.mjs check ${file(id)}`
const BASE = id => `The study book of the course K25, Theory of Computation (Greek department of informatics). It stands alone: who reads only this book and solves its problems passes the exam. The reader is a tired student with gaps, on a phone at night. The person who ordered it cares most about this: «teaching the material in a simple to understand way so even someone stupid with gaps can follow. Some people could get stuck at some part just because they have a fundamental gap.»
Your chapter: ${id}. Its text: ${file(id)} (Greek, in the format of docs/book-format.md). Languages that need code go beside it into ${B}/chapters/${id}.langs.js.
The checker: ${check(id)}
It has to end with «Όλα στέκουν». Never change the checker or any other file. No git commands. The computer and its internet line are shared by fifty others and nearly full: few steps with much thought in each, several commands in one step, read nothing you do not need (the kit has the whole format: the code of the checker need not be read, its complaints say what would be right), no browser, no connectors (Notion, Docs, artifacts).`
const SAID = { type: 'object', additionalProperties: false, required: ['words', 'tries', 'problems', 'checkIsGreen', 'summary', 'doubts'], properties: { words: { type: 'integer' }, tries: { type: 'integer' }, problems: { type: 'integer' }, checkIsGreen: { type: 'boolean' }, summary: { type: 'string', description: 'at most 60 words' }, doubts: { type: 'array', items: { type: 'string' }, description: 'claims you are not certain of, places that are weak, things another chapter has to know' } } }
const FOUND = { type: 'object', additionalProperties: false, required: ['findings', 'learned', 'solved', 'verdict'], properties: {
  findings: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['where', 'what', 'instead', 'serious'], properties: { where: { type: 'string', description: 'the first words of the sentence or the #name' }, what: { type: 'string' }, instead: { type: 'string', description: 'what would have helped, as an exact text where possible' }, serious: { type: 'boolean' } } } },
  learned: { type: 'string', description: 'in your own words, without looking: what you can do now' }, solved: { type: 'string', description: 'which tries and problems you solved alone, after how many hints, which not' }, verdict: { type: 'string' } } }

const results = await pipeline(ids,
  id => agent(`${BASE(id)}

YOU ARE ITS AUTHOR: a teacher whom students thank years later, and Greek is your mother tongue. Read ${kit(id)} completely and in one go (Read with allow_large: true): it has the plan of your chapter, the voice, all signs and terms with the chapter that introduces each, the checked wording of the skills with the mistakes that are made, pages that exist already, and the text format. You need nothing else.

Then think for a long time before you write: what does this reader know at this moment, which picture or example makes it click, where will he go wrong, in which order do the ideas have to come so that each one is needed when it arrives? The plan gives the steps; the text is yours, and it should be the best explanation of this subject that exists in Greek. Follow the plan's order, examples and answers. If something in the plan is wrong or does not work, do it right and say so in doubts.
- Every sentence helps somebody who does not know. Nothing is said twice, nothing is decoration. No sign and no term before its chapter (list in the kit). Links to chapters that explain what is assumed.
- At least one «try» after every second or third step, of different kinds, checked by the code. Wrong answers with the mistakes that are really made, each with a «why» that helps exactly him.
- Solved examples show the thinking, also the wrong road and how one notices.
- Problems as in the plan (8 to 14), from warming up to the exam, each with hints that lead without giving it away, a whole solution, and what the corrector wants to see.
- «Στο χαρτί»: exactly what brings all points.
- Figures wherever a figure says it faster. Everything the text claims about a word or a language stands in a check block.
Write the file in one go, run the checker, repair until it is green. Then read your chapter once from the first line as that student, and change every sentence at which he would stop.`, { label: `write ${id}`, phase: 'Write', model: 'fable', effort: 'high', schema: SAID }),

  (w, id) => w && agent(`${BASE(id)}

YOU ARE THE EXAMINER. You have taught and corrected this course for years; you did not write this chapter. A single wrong claim in a study book is worse than ten missing ones. Read ${file(id)}. From ${kit(id)} read only part 1 (the plan of the chapter), part 5 (signs and terms) and, if you want to repair something, part 9 (the text format).
1. Cover the solutions. Solve every try and every problem from its statement alone, as a student who knows the course. Compare. Is the statement without doubt? Is there a second right answer that is refused, a wrong one that passes? Are the hints true?
2. Check every sentence that claims something, also the harmless ones: quantifiers, «κάθε» and «υπάρχει», the empty word, n = 0, the direction of an implication, names of signs as in the course. Try to refute each. Test with code (src/theory of ${R}, scripts of your own in ${B}/chapters/exam-${id}/) whatever code can test.
3. Read each proof and each «Στο χαρτί» as a corrector: would it get all points? What is missing?
4. Does the chapter teach what the exam asks at this place? Is something used that is only explained later?
Repair the file yourself, in the voice of the text, as little as possible and as much as necessary, until all is right and the checker is green.${w.doubts?.length ? ` The author was not certain of: ${JSON.stringify(w.doubts)}` : ''}
Report what was wrong (doubts: what remains doubtful).`, { label: `examine ${id}`, phase: 'Examine', effort: 'high', schema: SAID }),

  (e, id) => e && agent(`${BASE(id)}

YOU ARE THE READER. You failed this course twice, you have gaps, you are tired, and nobody sits beside you. You know what the chapters before this one explain (${kit(id)}, part 5, lists the signs and terms with the chapter that introduces them: you know those with a smaller number, a little shakily, and none of the others). Read nothing else of the kit. You change nothing in the file.
Read ${file(id)} in order, slowly, as on a phone: line by line what a person sees (you may skip check blocks and keys). At every sentence where you stop, read twice, guess, get bored or feel stupid, write it down with the exact place and what would have helped. Do each «δοκίμασε» honestly in your head BEFORE you look at its answer, with the mistakes you would really make, and see whether what you are told then helps you. Solve the problems of level 1 to 3 and one of level 4 the same way, with the hints one after the other.
At the end, without looking: what can you do now that you could not do before? Try the smallest exam question on this subject that you can think of. Where does it break?`, { label: `read ${id}`, phase: 'Read', schema: FOUND }).then(r => ({ e, r })),

  (x, id) => x?.r && agent(`${BASE(id)}

YOU ARE THE EDITOR of the whole book, with a merciless Greek ear and much love for the reader. This chapter was written, examined, and then read by a student with gaps. Read ${file(id)}, and of ${kit(id)} the parts 1, 3 (the voice), 5 and 9.
WHAT THE STUDENT SAID: ${JSON.stringify(x.r)}
WHAT THE EXAMINER LEFT DOUBTFUL: ${JSON.stringify(x.e.doubts)}
Repair the chapter so that he does not stop any more: a missing step gets a step, a dark sentence is written anew, a boring stretch gets shorter, a hint that did not help gets another. Do not explain everything twice, and do not blow it up: the chapter stays a clear road. Every claim that you change you prove. Then read it aloud from the first to the last line and change what no Greek friend would say, what is translated English, what cheers or lectures. Checker green at the end.`, { label: `finish ${id}`, phase: 'Finish', model: 'fable', effort: 'high', schema: SAID }).then(f => ({ id, ...(f ?? x.e), reader: x.r.verdict }))
)
return results.map((r, i) => r ?? { id: ids[i], failed: true })