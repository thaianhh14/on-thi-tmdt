import source from './data/slides.json';
import lessons from './data/lessons.json';
import visualNotes from './data/visual-notes.json';
import counts from './data/study-counts.json';

export {counts};
export const decks = source.map(deck => ({...deck, ...lessons[deck.id]}));
export const deckById = Object.fromEntries(decks.map(deck => [deck.id, deck]));
export const slideCount = decks.reduce((total, deck) => total + deck.slides.length, 0);
export const deckLabel = deck => (deck.group === 'lt' ? 'Chương ' : 'Buổi ') + deck.number;
export const lessonLink = (deck, slide) => '#/bai/' + deck + (slide ? '?slide=' + slide : '');
export const exerciseLink = (page, scope) => '#/' + page + (scope ? '?scope=' + scope : '');
export const slideImage = (deck, number) => import.meta.env.BASE_URL + 'slides/' + deck + '/' + number + '.jpg';
export const slideDescription = (deck, number) => visualNotes[deck + '-' + number] ?? [];

export function normalize(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
}

const slideIndex = decks.flatMap(deck => deck.slides.map(slide => {
  const lines = [...slide.lines, ...slideDescription(deck.id, slide.number)];
  return {
    deck,
    slide,
    lines,
    title: normalize(slide.title + ' ' + deck.title),
    text: normalize(lines.join(' ')),
  };
}));

export function searchSlides(query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return slideIndex.flatMap(record => {
    if (!words.every(word => record.title.includes(word) || record.text.includes(word))) return [];
    const score = words.filter(word => record.title.includes(word)).length;
    const excerpt = record.lines.find(line =>
      line.length > 12 && words.some(word => normalize(line).includes(word)),
    );
    return [{...record, score, excerpt}];
  }).sort((a, b) => b.score - a.score);
}

export function inScope(deckId, scope) {
  return scope === 'all' || deckId === scope || deckById[deckId]?.group === scope;
}

export function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function prepareQuestion(question) {
  const choices = shuffled(question.options.map((text, index) => ({text, isCorrect: index === question.answer})));
  return {...question, options: choices.map(option => option.text), answer: choices.findIndex(option => option.isCorrect)};
}

const storageKey = 'on-thi-tmdt.v1';
const empty = {completed: {}, last: null, attempts: [], marks: {}, quizzes: [], cards: []};

export function readStudy(fallback = empty) {
  try {
    return {...empty, ...JSON.parse(localStorage.getItem(storageKey) || 'null')};
  } catch {
    return fallback;
  }
}

export function writeStudy(study) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(study));
    return true;
  } catch {
    return false;
  }
}

export function localId() {
  return globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
}
