export const meta = {
  name: 'book-last-chapters-and-mocks',
  description: 'The last chapters of the study book and three whole mock exams: written, solved blind, sat by a student, edited',
  phases: [{ title: 'Draft', model: 'fable' }, { title: 'Examine' }, { title: 'Student' }, { title: 'Editor', model: 'fable' }],
}
const T = 'HOME/.claude/jobs/bdb68482/tmp', K = `${T}/book2/kit`, R = `${T}/w/b2`
const list = Array.isArray(args) ? args : []          /* [{ id, words, draft }] */
const file = c => `${T}/book2/chapters/${c.id}.md`
const BASE = c => `The study book of K25, Theory of Computation, of a Greek department of informatics. Who reads only this book and solves its problems passes the exam. The reader: a tired student with gaps, on a phone at night. What matters most to the person who ordered it: «teaching the material in a simple to understand way so even someone stupid with gaps can follow».
The chapter: ${c.id}, file ${file(c)} (languages that need code beside it: ${c.id}.langs.js). Greek. Planned length: about ${c.words} words up to the first problem, at most a tenth more; then 8 to 12 problems of about 130 words each, solution included. Count: node ${T}/book2/words.mjs ${file(c)}
Checker: cd ${R} && timeout 100 tools/cap.sh 2G node tools/book.mjs check --quiet ${file(c)}   (it has to say «Όλα στέκουν»; if it does not end, go on and say so)
Few steps with much thought in each. Read only what is named here, not the code of the checker. No other file is changed, no git, no browser, no connectors.`
/* A Fable hand that is cut off by a limit is followed by an Opus one that finishes what lies there. */
const hand = async (prompt, opts) => {
  try { const r = await agent(prompt, opts); if (r) return r } catch (e) { log(`${opts.label}: ${e.message}`) }
  const { model, ...rest } = opts
  return agent(`Somebody began this and was cut off by a limit: look first at what lies there (the file itself), keep what is good and finish it.\n\n${prompt}`, { ...rest, label: `${opts.label}, second hand` })
}
const SAID = { type: 'object', additionalProperties: false, required: ['checkerGreen', 'textWords', 'problems', 'changedClaims', 'doubts'], properties: { checkerGreen: { type: 'boolean' }, textWords: { type: 'integer' }, problems: { type: 'integer' }, changedClaims: { type: 'array', items: { type: 'string' }, description: 'claims about the theory, solutions or answers that you changed or added, each in one line' }, doubts: { type: 'array', items: { type: 'string' } } } }
const FOUND = { type: 'object', additionalProperties: false, required: ['firstImpression', 'findings', 'canDo', 'verdict'], properties: { firstImpression: { type: 'string' }, findings: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['where', 'what', 'instead', 'serious'], properties: { where: { type: 'string', description: 'first words of the sentence or the #name' }, what: { type: 'string' }, instead: { type: 'string' }, serious: { type: 'boolean' } } } }, canDo: { type: 'string', description: 'without looking: what you can do now, and where it breaks' }, verdict: { type: 'string' } } }
const good = `Every sentence helps somebody who does not know; nothing is said twice; an example before each rule and beside it one that does not hold; each idea arrives when it is needed; no sign or term before its chapter; the thinking is shown, also a wrong road; a mistake is shown by a word and not by a judgement; «Στο χαρτί» is exactly what brings all points.`

/* A mock exam is no chapter: a sheet of two hours, and then its solutions as a corrector reads them. */
const MOCK = c => `The study book of K25, Theory of Computation, of a Greek department of informatics ends with three whole mock exams of two hours, in the form of June 2026. This is ${c.id}, file ${file(c)} (languages that need code beside it: ${c.id}.langs.js). Greek.
Checker: cd ${R} && timeout 100 tools/cap.sh 2G node tools/book.mjs check --quiet ${file(c)}   (it has to say «Όλα στέκουν»)
Few steps with much thought in each. Read only what is named here. No other file is changed, no git, no browser, no connectors.`
const mocks = {
  write: c => `${MOCK(c)}

YOU WRITE IT. Read ${K}/${c.id}.edit.md completely (Read with allow_large: true): the whole exam with its answers and points stands in the plan, then the voice, signs and terms, and the text format.
The file: head · a few lines on how to use it (two hours, on paper, book closed, then correct yourself) with the plan of the time · «## Το φύλλο #sheet»: all questions as they stand on an exam sheet, with their points, nothing else, so that it can be printed · «## Λύσεις #solutions»: every question once more as a :::problem 4 with its own #name, the short statement, the answer the code can check where it can (automaton, regex, grammar …), else answer: paper; two hints; the whole solution as one writes it for all points; corrector: with points that add up to the points of the question; the chapter to go back to. Question 4: ten statements, each a Σωστό or Λάθος that is checked, with the reason in one or two sentences · «## Πόσο πήρες #points»: a small table, which chapter for which lost points.
Everything right to the last sign. Checker green.`,
  examine: (c, d) => `${MOCK(c)}

YOU ARE THE EXAMINER and did not write this. Read of ${file(c)} FIRST ONLY the part «Το φύλλο» (sed -n), and solve the whole exam from it alone, in writing, into ${T}/book2/exam/${c.id}.txt. Then read the rest (${K}/${c.id}.edit.md only for the text format) and compare question by question. Is every statement without doubt? Is every solution right and complete, would it get all points? Is another right answer refused? Do the points add up to 15, 10, 15, 10, 25, 25? Has question 4 at least three Σωστό and three Λάθος, and is each reason true? Can it be done in two hours by somebody who has read the book? What code can test, test (${R}/src/theory). Repair the file yourself, as little as possible and as much as necessary. Checker green.${d.doubts?.length ? ` The author was not certain of: ${JSON.stringify(d.doubts)}` : ''}`,
  student: c => `YOU ARE A STUDENT who failed the course K25 (Theory of Computation) twice and has now read a new study book, chapters 1 to 40 (the signs and terms you know: ${K}/${c.id}.known.md). Tonight you sit its mock exam. Read of ${file(c)} first only the part «Το φύλλο» and do it honestly, as you really would after one good reading: with the mistakes you would make, and with ΔΕΝ ΓΝΩΡΙΖΩ where you would write that. Then read the solutions and correct yourself with the corrector's list: how many points? You change nothing and read nothing else.
Findings: statements you had to read twice, solutions you could not follow, points you could not decide, hints that do not help, what the table at the end should have told you. At most 12, the most important first.`,
  finish: (c, x) => `${MOCK(c)}

YOU ARE THE EDITOR of the whole book, with a merciless Greek ear. This mock exam was written, solved blind by an examiner, and sat by a student. Read ${file(c)} (allow_large: true) and of ${K}/${c.id}.edit.md the voice and the text format.
WHAT THE STUDENT SAID: ${JSON.stringify(x.r)}
WHAT THE EXAMINER LEFT DOUBTFUL: ${JSON.stringify(x.e.doubts)}
Make every statement clear at the first reading and every solution one that he can follow and correct himself with. Do not touch what is right; what you must change you prove first and list in changedClaims. Read it aloud. Checker green at the end.`
}
const results = await pipeline(list,
  c => hand(c.mock ? mocks.write(c) : c.draft ? `${BASE(c)}

YOU ARE THE EDITOR with a red pencil. A first draft exists: ${T}/book2/first/${c.id}.md (${c.id}.langs.js beside it, if there is one: copy it along). It is right in most things and too long. Read ${K}/${c.id}.edit.md (Read with allow_large: true: the plan of the chapter, its neighbours, the voice, signs and terms, the text format) and the draft (allow_large: true), nothing else.
Write the chapter anew at its planned length into ${file(c)}: keep the best explanation of each step, the best example with its counterexample, the figures that carry something, the best 8 to 12 problems from warming up to the exam; throw out repetitions, second examples of the same thing, sentences that only accompany. The order is the plan's. ${good} Where an answer or a proof of the draft looks wrong, do it right. Then the checker, until it is green.` : `${BASE(c)}

YOU ARE ITS AUTHOR: a teacher whom students thank years later, and Greek is your mother tongue. Read ${K}/${c.id}.write.md completely (Read with allow_large: true): plan of the chapter, voice, signs and terms, the checked wording of the skills with the mistakes that are made, pages that exist, the text format. Nothing else.
Think before you write: what does this reader know now, which example makes it click, where will he go wrong? The plan gives steps, examples and answers; the text is yours. ${good} A «try» after every second or third step, of different kinds, with the wrong answers people really give and a «why» that helps exactly him. Write the file in one go at its planned length, then the checker, until it is green. Read it once as that student and change every sentence at which he would stop.`, { label: `${c.draft ? 'cut' : 'write'} ${c.id}`, phase: 'Draft', model: 'fable', effort: 'high', schema: SAID }),

  (d, c) => d && agent(c.mock ? mocks.examine(c, d) : `${BASE(c)}

YOU ARE THE EXAMINER. You have taught and corrected this course for years; you did not write this chapter. A single wrong claim in a study book is worse than ten missing ones. Read ${file(c)} (allow_large: true) and of ${K}/${c.id}.edit.md the plan of the chapter and «Signs and terms»; the text format only where you repair a block.
1. Cover the solutions. Solve every try and every problem from the statement alone, then compare. Is the statement without doubt? Is a second right answer refused, does a wrong one pass? Are the hints true?
2. Every sentence that claims something: quantifiers, the empty word, n = 0, the direction of an implication, the names of signs. Try to refute each. What code can test, test with code (${R}/src/theory, one script in ${T}/book2/exam/${c.id}.mjs, «cd ${R} && timeout 100 tools/cap.sh 2G node …»).
3. Every proof and every «Στο χαρτί» as a corrector: all points? Is something used that is only explained later?
Repair the file yourself, in its voice, as little as possible and as much as necessary, not longer than before. Checker green.${d.doubts?.length ? ` The author was not certain of: ${JSON.stringify(d.doubts)}` : ''}`, { label: `examine ${c.id}`, phase: 'Examine', effort: 'high', schema: SAID }),

  (e, c) => e && agent(c.mock ? mocks.student(c) : `YOU ARE A STUDENT who failed the course K25 (Theory of Computation) twice. You have gaps, you are tired, it is night, you read on a phone, and nobody sits beside you. A new study book exists; this is one chapter of it.
What you know before it: ${K}/${c.id}.known.md (read it; you know these things a little shakily, and nothing else of the course). Then read ${file(c)} (allow_large: true) once, slowly, in order. Skip «check» blocks and lines that begin with keys like language:, right:, skills:. You change nothing and read nothing else.
After the first screen write down your first impression: do you want to go on? At every sentence where you stop, read twice, guess, get bored or feel stupid, note the exact place and what would have helped. Do each «try» honestly before you look at its answer, with the mistakes you would really make: does what you are told then help you? Solve the problems of level 1 to 3 and one of level 4 the same way, with the hints one after the other.
At the end, without looking: what can you do now? Think of the smallest exam question on this subject: where does it break? At most 15 findings, the most important first.`, { label: `student ${c.id}`, phase: 'Student', effort: 'medium', schema: FOUND }).then(r => ({ e, r })),

  (x, c) => x && (x.r ? hand(c.mock ? mocks.finish(c, x) : `${BASE(c)}

YOU ARE THE EDITOR of the whole book, with a merciless Greek ear and much love for the reader. This chapter was written, examined, and read by a student with gaps. Read ${file(c)} (allow_large: true) and ${K}/${c.id}.edit.md (allow_large: true), nothing else.
WHAT THE STUDENT SAID: ${JSON.stringify(x.r)}
WHAT THE EXAMINER LEFT DOUBTFUL: ${JSON.stringify(x.e.doubts)}
Repair it so that he does not stop any more: a missing step gets a step, a dark sentence is written anew, a boring stretch gets shorter, a hint that did not help gets another. The chapter stays at its planned length: what comes in pushes something out. Do not touch claims, solutions and proofs that are right; what you must change there you prove first and list in changedClaims. Then read it aloud from the first to the last line and change what no Greek friend would say, what is translated, what cheers or lectures. Checker green at the end.`, { label: `finish ${c.id}`, phase: 'Editor', model: 'fable', effort: 'high', schema: SAID }).then(f => ({ id: c.id, ...(f ?? x.e), student: x.r.verdict })) : { id: c.id, ...x.e, student: 'not read' })
)
return results.map((r, i) => r ?? { id: list[i].id, failed: true })
