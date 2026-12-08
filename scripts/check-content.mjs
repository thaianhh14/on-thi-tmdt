import assert from 'node:assert/strict';
import {readFile, readdir, stat} from 'node:fs/promises';

const project = new URL('../', import.meta.url);
const json = async file => JSON.parse(await readFile(new URL(file, project), 'utf8'));

const [decks, lessons, questions, visualNotes, flashcards, guide, memory, counts] = await Promise.all([
  json('src/data/slides.json'), json('src/data/lessons.json'), json('src/data/questions.json'),
  json('src/data/visual-notes.json'), json('src/data/flashcards.json'), json('src/data/study-guide.json'),
  json('src/data/memory-notes.json'), json('src/data/study-counts.json'),
]);
const expected = {lt1: 58, lt2: 72, lt3: 45, lt4: 72, lt5: 30, th1: 21, th2: 25, th3: 31, th4: 30, th5: 31, th6: 24};
assert.deepEqual(Object.fromEntries(decks.map(deck => [deck.id, deck.slides.length])), expected);
assert.deepEqual(Object.keys(lessons).sort(), Object.keys(expected).sort());

const totalSlides = Object.values(expected).reduce((sum, amount) => sum + amount, 0);
let imageCount = 0;
const evidence = new Map();
const normalize = text => text.normalize('NFC').toLocaleLowerCase('vi')
  .replace(/^[•▪◦*–—-]\s*/u, '').replace(/\s+/g, ' ').trim();
const forbidden = /^[\p{P}\s]*chỉ(?:\P{L}|$)/iu;
for (const deck of decks) {
  const count = expected[deck.id];
  const imageFolder = new URL('public/slides/' + deck.id + '/', project);
  assert.equal((await readdir(imageFolder)).filter(file => /^\d+\.jpg$/.test(file)).length, count);
  for (const [index, slide] of deck.slides.entries()) {
    assert.equal(slide.number, index + 1);
    assert.ok(slide.title.length, 'Slide title is required.');
    const key = deck.id + '-' + slide.number;
    assert.ok(guide[key]?.caption);
    const tables = (slide.tables ?? []).flatMap(table => table.flatMap(row => [...row, row.filter(Boolean).join(' · ')]));
    evidence.set(key, new Set([...slide.lines, ...tables, ...(visualNotes[key] ?? [])].map(normalize)));
    assert.ok((await stat(new URL(slide.number + '.jpg', imageFolder))).size > 0);
    imageCount++;
  }
  const lesson = lessons[deck.id];
  assert.ok(lesson.title && lesson.description && lesson.sections.length);
  assert.ok(memory[deck.id].length >= 3);
  for (const note of memory[deck.id]) {
    assert.ok(note.slide >= 1 && note.slide <= count && note.title && note.detail);
  }
  for (const {start, end, title, points} of lesson.sections) {
    assert.ok(start >= 1 && end >= start && end <= count);
    assert.ok(title && points.length);
  }
}

assert.equal(imageCount, totalSlides);
for (const [source, lines] of Object.entries(visualNotes)) {
  const [deck, slide] = source.split('-');
  assert.ok(Number(slide) >= 1 && Number(slide) <= expected[deck]);
  assert.ok(lines.length && lines.every(line => line.trim().length));
}
assert.equal(new Set(questions.map(question => question.id)).size, questions.length);
assert.equal(new Set(questions.map(question => question.prompt)).size, questions.length);
assert.ok(questions.length >= 1000 && questions.length <= 2000);
const corpus = [...evidence.values()].flatMap(set => [...set]).join('\u0000');
const questionSlides = new Set();
for (const {id, deck, slide, prompt, options, answer, explanation} of questions) {
  assert.ok(slide >= 1 && slide <= expected[deck], 'Question must point to an existing slide.');
  const key = deck + '-' + slide;
  questionSlides.add(key);
  assert.ok(prompt.length > 5 && explanation.length > 5);
  assert.equal(options.length, 4);
  assert.equal(new Set(options.map(option => option.trim().toLowerCase())).size, 4);
  assert.ok(options.every(option => option.trim().length && !forbidden.test(option.trim())));
  assert.ok(!forbidden.test(explanation), id + ' has a quoted answer beginning with Chỉ');
  assert.ok(Number.isInteger(answer) && answer >= 0 && answer < options.length);
  assert.ok(evidence.get(key).has(normalize(explanation)), id + ' must cite visible slide text, a table row or an annotated diagram');
  assert.ok(normalize(explanation).includes(normalize(options[answer])), id + ' correct answer must appear in that evidence');
  for (const option of options) assert.ok(corpus.includes(normalize(option)), id + ' has an option without slide evidence');
}
assert.deepEqual(new Set(questions.map(question => question.deck)), new Set(Object.keys(expected)));
const cardSlides = new Set();
assert.equal(new Set(flashcards.map(card => card.id)).size, flashcards.length);
for (const {id, deck, slide, front, back} of flashcards) {
  const key = deck + '-' + slide;
  assert.ok(front && Array.isArray(back) && back.length);
  assert.ok(back.every(line => evidence.get(key)?.has(normalize(line))), id + ' flashcard must quote its slide');
  cardSlides.add(key);
}
const learningSlides = Object.keys(guide).filter(key => guide[key].core);
assert.ok(learningSlides.every(key => questionSlides.has(key) && cardSlides.has(key)), 'A learning slide lacks a question or flashcard');
assert.equal(counts.questions, questions.length);
assert.equal(counts.flashcards, flashcards.length);
assert.equal(counts.slides, learningSlides.length);
console.log(decks.length + ' bộ / ' + totalSlides + ' slide / ' + questions.length + ' câu hỏi / ' + flashcards.length + ' flashcard.');
console.log(learningSlides.length + ' slide kiến thức đều có cả câu hỏi và flashcard. Đáp án, lựa chọn và nguồn đã đối chiếu.');
