import {readFileSync, writeFileSync} from 'node:fs';

const root = new URL('../src/data/', import.meta.url);
const load = file => JSON.parse(readFileSync(new URL(file, root), 'utf8'));
const save = (file, data) => {
  const content = Array.isArray(data)
    ? '[\n' + data.map(entry => JSON.stringify(entry)).join(',\n') + '\n]'
    : JSON.stringify(data, null, 2);
  writeFileSync(new URL(file, root), content + '\n');
};
const decks = load('slides.json');
const lessons = load('lessons.json');
const visuals = load('visual-notes.json');

const normalize = value => value.normalize('NFC').toLocaleLowerCase('vi').replace(/\s+/g, ' ').trim();
const clean = value => value.replace(/^[•▪◦*–—-]\s*/u, '').replace(/\s+/g, ' ').trim();
const allowed = value => !/^[\p{P}\s]*chỉ(?:\P{L}|$)/iu.test(value);
const wordCount = str => (str.match(/[\p{L}\p{N}]+/gu) ?? []).length;
const alpha = /\p{L}/u;
const credits = /^(?:image sources?|nguồn (?:hình|ảnh)|q\s*&\s*a|hỏi\s*&\s*đáp|(?:xin )?cảm ơn)/iu;
const admin = /^(?:nhiệm vụ của sinh viên|quy định đối với sinh viên|đánh giá kết quả học tập|điểm tâm|quy trình đăng ký|slide \d+)$|(?:giảng viên|phòng khoa|đại học phenikaa)/iu;
const generic = /^(?:nội dung|lưu ý|bước \d+|thực hành|định nghĩa|khái niệm|giải thích|ví dụ|kết quả|ứng dụng|ưu điểm|nhược điểm|đặc điểm|giai đoạn|lợi ích|chức năng|mô hình|kết luận|phân loại|ảnh minh họa|gợi ý|bài tập|phần \d+)(?:\s*[:.]?)$/iu;
const lowContext = /^(?:chương|mục|phần|bước|buổi)\s+\d+\s*$/iu;
const functionWord = /^(?:có|các|của|một|với|và|hoặc|qua|từ|để|được|về|trong|bằng|đến|thì|là|cho|khi|theo|mà|rằng|nhiều|những|bị|sẽ|phải|cần|cùng|do|như|việc|ở|tại|lên|ra|vào|lại)$/iu;
const domain = /^(?:[a-z0-9-]+\.){1,3}[a-z]{2,6}(?:\/.*)?$/iu;
const footers = /^(?:‹#›|slide\s*\d+|hỏi\s*[&và]+\s*đáp|q\s*&\s*a|(?:xin\s+)?cảm ơn(?:\s+các bạn)?.*)$/iu;
const noContact = /^[^@]*$/u;
const plain = rows => rows.filter(value => Boolean(value)).join(' · ');
const stableHash = value => {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return hash >>> 0;
};

function visibleLine(text) {
  return text.length >= 4 && alpha.test(text) && noContact.test(text)
    && !domain.test(text) && !footers.test(text) && !/^https?:/iu.test(text)
    && !/^(?:nguồn|source)\s*:/iu.test(text);
}

function heading(text) {
  return text.replace(/^[\p{N}.]+\s+/u, '').replace(/[:?.!]+$/u, '');
}

const cards = [];
const study = {};
const candidates = [];
const scopes = new Map();

function add(candidate) {
  const {answer, mode, evidence, prompt} = candidate;
  if (wordCount(answer) < 1 || !allowed(answer) || answer.length > 220 || !prompt || !evidence || !allowed(evidence)) return;
  if (mode !== 'number' && (!alpha.test(answer) || !noContact.test(answer))) return;
  candidates.push(candidate);
}

function cloze(unit, evidence, source) {
  if (evidence.length < 30 || evidence.length > 320 || /\?$/.test(evidence)) return;
  const pieces = [...evidence.matchAll(/(?:\blà\b|\blà\b|\bgồm\b|\bgiúp\b|\bđể\b|\bnhằm\b|\bcần\b|\btừ\b|\bbằng\b|\bqua\b|chẳng hạn|bao gồm|sử dụng|thông qua|liên quan đến|tập trung vào|có thể)\s+([^,;:.!?()[\]«»“”"]+)/giu)];
  let best = null;
  for (const part of pieces) {
    const remaining = part[1].trim();
    if (!remaining || /^(\d+|[\p{P}])/u.test(remaining)) continue;
    const answer = remaining.split(/\s+(?:trong đó|mà còn|để giúp|theo đó|như)\s+/iu)[0];
    if (!answer || wordCount(answer) < 2 || wordCount(answer) > 9 || !allowed(answer)) continue;
    if (functionWord.test(answer.split(' ').at(-1))) continue;
    const start = part.index + part[0].indexOf(part[1]);
    const questionLine = evidence.slice(0, start) + '____' + evidence.slice(start + answer.length);
    if (wordCount(questionLine) < 5 || normalize(questionLine).includes(normalize(answer))) continue;
    const score = Math.min(wordCount(answer), 6) * 2 + (answer === remaining ? 7 : 0) + (start > 12 ? 5 : 0);
    if (!best || best.priority < score) {
      best = {...unit, mode: 'fill', evidence, source, answer, priority: score,
        prompt: 'Cụm nào điền vào chỗ trống theo nội dung slide? “' + questionLine + '”'};
    }
  }
  if (best) add(best);
  return Boolean(best);
}

function excerptGap(unit, evidence, source) {
  if (evidence.length < 20 || evidence.length > 235 || /\?$|^[“"]|^https?:/iu.test(evidence)) return;
  const tokens = [...evidence.matchAll(/[\p{L}\p{N}]+(?:[-/][\p{L}\p{N}]+)*/gu)];
  if (tokens.length < 5) return;
  let best = null;
  for (let first = 0; first < tokens.length - 1; first++) {
    for (let length = 2; length <= 5 && first + length <= tokens.length; length++) {
      const last = first + length - 1;
      const start = tokens[first].index;
      const end = tokens[last].index + tokens[last][0].length;
      const answer = evidence.slice(start, end);
      if (!allowed(answer) || functionWord.test(tokens[first][0]) || functionWord.test(tokens[last][0])
        || !/^[\p{L}][\p{L}\p{N} /-]*$/u.test(answer) || tokens.length - length < 4) continue;
      const before = start === 0 || /[,;:()–—-]\s*$/u.test(evidence.slice(0, start))
        || /^(?:và|hoặc|là|gồm|với|như|về|qua|cho|bằng|đến|trong)$/iu.test(tokens[first - 1]?.[0] ?? '');
      const after = /^(?:\s*[,.;:()!?–—-]|\s*$)/u.test(evidence.slice(end))
        || /^(?:và|hoặc|để|là|gồm|nhằm|của|cho|với|trong)$/iu.test(tokens[last + 1]?.[0] ?? '');
      if (!before || !after) continue;
      const masked = evidence.slice(0, start) + '____' + evidence.slice(end);
      if (normalize(masked).includes(normalize(answer))) continue;
      const score = 8 + length * 2 + (end >= evidence.length - 2 ? 4 : 0)
        + (start === 0 ? 0 : 3) - (/[0-9]/u.test(answer) ? 5 : 0);
      if (!best || score > best.priority) best = {...unit, mode:'fill',
        source, evidence, answer, priority:score, prompt:'Cụm nào điền vào chỗ trống theo nội dung slide? “' + masked + '”'};
    }
  }
  if (best) add(best);
}

function focusLine(lines, slide, topic) {
  const short = lines.find(line => line.length <= 84 && wordCount(line) >= 2
    && !generic.test(line) && !admin.test(line) && !/^https?:/iu.test(line));
  const cleanTitle = heading(slide.title);
  return (!generic.test(cleanTitle) && !/^slide \d+$/iu.test(cleanTitle) && cleanTitle.length <= 105)
    ? (short && normalize(short) !== normalize(cleanTitle) && cleanTitle === heading(topic)
      ? heading(short) : cleanTitle)
    : (short ? heading(short) : topic);
}

for (const deck of decks) {
  for (const slide of deck.slides) {
    const slideKey = deck.id + '-' + slide.number;
    const topic = lessons[deck.id].sections.find(section => slide.number >= section.start && slide.number <= section.end)?.title ?? lessons[deck.id].title;
    const visible = slide.lines.map(clean).filter(visibleLine);
    const tables = slide.tables ?? [];
    const cells = new Set(tables.flatMap(table => table.flat().flatMap(cell => cell.split(' / ').map(clean))));
    const body = visible.filter(line => normalize(line) !== normalize(slide.title) && !cells.has(line));
    const described = (visuals[slideKey] ?? []).map(clean).filter(visibleLine);
    const tableRows = tables.flatMap(table => table.slice(1).map(row => plain(row)));
    const caption = focusLine(body, slide, topic);
    const isCore = slide.number > 1 && !credits.test(slide.title) && !body.some(line => /^image sources?/iu.test(line))
      && !admin.test(slide.title) && !(body.length === 1 && /\?$/.test(body[0]) && /^phần \d+/iu.test(slide.title))
      && [...body, ...described, ...tableRows].some(line => wordCount(line) >= 2 && !generic.test(line));
    const core = isCore ? [...new Set([...body, ...described, ...tableRows])] : [];
    study[slideKey] = {caption, points: body, core: isCore};
    if (!core.length) continue;
    scopes.set(slideKey, normalize([...visible, ...described, ...tableRows].join(' | ')));

    core.forEach((evidence, index) => {
      const unit = {deck: deck.id, slide: slide.number, topic, slideKey};
      const source = described.includes(evidence) ? 'diagram' : tableRows.includes(evidence) ? 'table' : 'text';
      if (source === 'table' || generic.test(evidence) || evidence.length < 10
        || wordCount(evidence) < 2 || credits.test(evidence) || /^(?:https?:|www\.|@)/iu.test(evidence)) return;

      const entry = evidence.match(/^([^:;.!?]{3,72}):\s+(.{18,700})$/u)
        ?? evidence.match(/^([^:;.!?]{3,72})\s+là\s+(.{18,650})$/u);
      if (entry && !generic.test(entry[1]) && !admin.test(entry[1]) && !lowContext.test(entry[1]) && !/["“”]/u.test(entry[1])
        && !normalize(entry[2]).includes(normalize(entry[1]))) {
        const definition = entry[2].split(/(?<=[.!?])\s+/u)[0].trim();
        add({...unit, mode:'term', source, evidence, answer:entry[1], priority:37,
          prompt:'Khái niệm hoặc mục nào được diễn giải như sau trong slide? “' + definition + '”'});
      }

      if (!cloze(unit, evidence, source)) excerptGap(unit, evidence, source);
      if (evidence.length <= 155 && allowed(evidence) && !/\?$/.test(evidence)) {
        add({...unit, mode: wordCount(evidence) <= 5 ? 'label' : 'claim',
          source, evidence, answer:evidence, priority: (wordCount(evidence) >= 5 ? 10 : 7) + (index < 4 ? 5 : 0),
          prompt:'Ý nào thuộc slide ' + slide.number + ' về “' + caption + '”?'});
      }
    });

    tables.forEach(table => {
      const headers = table[0] ?? [];
      table.slice(1).forEach(row => {
        const evidence = plain(row);
        for (const [column, value] of row.entries()) {
          const label = headers[column];
          if (!value || !label || column === 0) continue;
          const credit = /số tín chỉ|^tc$/iu.test(label) && /^\d{1,2}$/.test(value);
          if (credit && row[column - 1]) {
            add({deck:deck.id, slide:slide.number, slideKey, topic, mode:'number', source:'table', evidence,
              answer:value, priority:34, prompt:'Theo bảng ở slide ' + slide.number + ', học phần “' + row[column - 1] + '” có bao nhiêu tín chỉ?'});
          } else if (alpha.test(value) && row[0] && /tiêu chí|tính năng|hoàn thành một số môn học|đánh giá|^bước /iu.test(headers[0])) {
            add({deck:deck.id, slide:slide.number, slideKey, topic, mode:'table', source:'table', evidence,
              answer:value, priority:35, prompt:'Theo bảng “' + heading(slide.title) + '”, dòng “' + row[0] + '” ghi gì trong cột “' + label + '”?'});
          }
        }
      });
    });

    const ask = paragraph => !generic.test(paragraph) && !credits.test(paragraph);
    const facts = core.filter(ask);
    for (let i = 0; i < facts.length; i += 4) {
      const lines = facts.slice(i, i + 4);
      const title = caption || topic;
      cards.push({id:'card-' + slideKey + '-' + stableHash(lines.join('\n')).toString(36), deck:deck.id, slide:slide.number,
        front: title + (facts.length > 4 ? ' · Ý ' + (i + 1) + '–' + (i + lines.length) : ''), back:lines});
    }
  }
}

const byMode = new Map();
for (const candidate of candidates) {
  if (!byMode.has(candidate.mode)) byMode.set(candidate.mode, []);
  byMode.get(candidate.mode).push(candidate);
}

function multipleChoice(candidate) {
  const target = normalize(candidate.answer);
  const seed = stableHash(candidate.prompt);
  const inSlide = scopes.get(candidate.slideKey);
  const words = wordCount(candidate.answer);
  const alternatives = byMode.get(candidate.mode);
  const eligible = alternatives.flatMap(other => {
    const label = normalize(other.answer);
    if (label === target || (other.slideKey === candidate.slideKey && !['number','table'].includes(candidate.mode)) || !allowed(other.answer)) return [];
    if (!['number','table'].includes(candidate.mode) && (inSlide.includes(label) || label.includes(target) || target.includes(label))) return [];
    if (candidate.mode === 'table' && normalize(candidate.evidence).includes(label)) return [];
    const distance = Math.abs(wordCount(other.answer) - words);
    if (distance > Math.max(3, Math.ceil(words * .62))) return [];
    const score = (other.deck === candidate.deck ? 16 : 0)
      + (other.topic === candidate.topic && candidate.mode !== 'claim' && candidate.mode !== 'label' ? 7 : 0)
      - distance * 4 - Math.abs(other.answer.length - candidate.answer.length) / 38
      + (stableHash(other.answer + seed) % 1000) / 1000;
    return [{label, answer:other.answer, score}];
  }).sort((a, b) => b.score - a.score);

  const options = [candidate.answer];
  const seen = new Set([target]);
  for (const {label, answer} of eligible) {
    if (seen.has(label)) continue;
    options.push(answer);
    seen.add(label);
    if (options.length === 4) return options;
  }
  return null;
}

const groups = new Map();
for (const candidate of candidates) {
  if (!groups.has(candidate.slideKey)) groups.set(candidate.slideKey, []);
  groups.get(candidate.slideKey).push(candidate);
}
for (const entries of groups.values()) entries.sort((a, b) => b.priority - a.priority);
const questions = [];
const usedPrompts = new Set();
const usedAnswers = new Set();
const usedEvidence = new Set();
const counts = new Map();
const target = 1250;
for (let pass = 0; pass < 32 && questions.length < target; pass++) {
  for (const [slideKey, entries] of groups) {
    while (entries.length) {
      const candidate = entries.shift();
      const promptKey = normalize(candidate.prompt);
      const answerKey = slideKey + ':' + normalize(candidate.answer);
      const evidenceKey = normalize(candidate.evidence);
      if (usedAnswers.has(answerKey) && !['number','table'].includes(candidate.mode)) continue;
      if (usedEvidence.has(evidenceKey) && !['number','table'].includes(candidate.mode)) continue;
      if (usedPrompts.has(promptKey)) continue;
      const options = multipleChoice(candidate);
      if (!options) continue;
      const n = (counts.get(slideKey) ?? 0) + 1;
      counts.set(slideKey, n);
      usedPrompts.add(promptKey);
      usedAnswers.add(answerKey);
      usedEvidence.add(evidenceKey);
      questions.push({id:'q-' + slideKey + '-' + stableHash(candidate.prompt + '\n' + candidate.answer).toString(36),
        deck:candidate.deck, slide:candidate.slide, mode:candidate.mode,
        source:candidate.source, prompt:candidate.prompt, options,
        answer:0, explanation:candidate.evidence});
      break;
    }
    if (questions.length === target) break;
  }
}

const coverage = {questions:questions.length, flashcards:cards.length,
  slides:Object.values(study).filter(entry => entry.core).length,
  questionSlides:counts.size};
const breakdown = Object.fromEntries(decks.map(deck => [
  deck.id,
  {
    questions:questions.filter(question => question.deck === deck.id).length,
    flashcards:cards.filter(card => card.deck === deck.id).length,
  },
]));
console.log({candidates:candidates.length, ...coverage, breakdown,
  modes:Object.fromEntries([...byMode.keys()].map(mode => [mode, questions.filter(q => q.mode === mode).length]))});
if (questions.length < 1000) throw new Error('Only ' + questions.length + ' source-grounded questions available.');
save('questions.json', questions);
save('flashcards.json', cards);
save('study-guide.json', study);
save('study-counts.json', {...coverage, decks:breakdown});
