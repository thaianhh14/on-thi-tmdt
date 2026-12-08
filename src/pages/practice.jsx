import {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, BookOpen, Check, Layers, ListChecks, Plus, RotateCcw, Trash2} from 'lucide-react';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {List, ListItem} from '@astryxdesign/core/List';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {ToggleButton, ToggleButtonGroup} from '@astryxdesign/core/ToggleButton';
import {Glyph, PageTitle, ScopePicker, SlideSource} from '../components';
import {deckById, deckLabel, decks, inScope, localId, normalize, prepareQuestion, shuffled} from '../course';
import questions from '../data/questions.json';
import practiceCards from '../data/flashcards.json';

const standardCount = 15;
const letters = ['A', 'B', 'C', 'D'];
const questionById = new Map(questions.map(question => [question.id, question]));
const cardById = new Map(practiceCards.map(card => [card.id, card]));
const quizQuestions = quiz => (quiz.questionIds ?? quiz.questions?.map(item => item.id) ?? [])
  .flatMap(id => questionById.has(id) ? [questionById.get(id)] : []);

function CountPicker({label, size, setSize, max}) {
  return (
    <label className="native-field">
      <Text type="label" weight="semibold">{label}</Text>
      <input type="number" aria-label={label} min="1" max={Math.max(1, max)} value={size} onChange={event => setSize(event.target.value)} required />
      <Text type="supporting" color="secondary">Tối đa {max} câu trong phạm vi này</Text>
    </label>
  );
}

function ScopeSettings({scope, setScope, size, setSize, max}) {
  return (
    <Grid columns={{minWidth: 230, max: 2}} gap={3}>
      <ScopePicker value={scope} onChange={value => {
        setScope(value);
        setSize(Math.min(Number(size) || standardCount, questions.filter(question => inScope(question.deck, value)).length));
      }} />
      <CountPicker label="Số câu" size={size} setSize={setSize} max={max} />
    </Grid>
  );
}

export function Practice({initialScope, savedQuiz, update}) {
  const [scope, setScope] = useState(initialScope);
  const pool = useMemo(() => questions.filter(question => inScope(question.deck, scope)), [scope]);
  const [size, setSize] = useState(Math.min(standardCount, pool.length));
  const [mode, setMode] = useState('study');
  const [run, setRun] = useState(null);
  const savedItems = savedQuiz ? quizQuestions(savedQuiz) : [];

  function start(items, title, runMode = mode) {
    if (!items.length) return;
    setRun({id: localId(), items: items.map(prepareQuestion), title, mode: runMode});
  }

  if (run) {
    return <QuizRun key={run.id} run={run} update={update} onExit={() => setRun(null)}
      onRetry={items => start(items, run.title + ' · Câu sai', 'study')} />;
  }

  return (
    <>
      <PageTitle title={savedQuiz?.title ?? 'Luyện trắc nghiệm'}
        detail={savedQuiz ? 'Đề bạn đã lưu trong trình duyệt này.' : 'Tạo lượt làm đề từ ngân hàng câu hỏi theo chủ đề hoặc toàn môn.'} />
      <Card padding={6}>
        <form onSubmit={event => {
          event.preventDefault();
          const selected = savedQuiz ? shuffled(savedItems) : shuffled(pool).slice(0, Number(size));
          const title = savedQuiz?.title || (deckById[scope] ? deckById[scope].title
            : scope === 'lt' ? 'Đề lý thuyết' : scope === 'th' ? 'Đề thực hành' : 'Đề tổng hợp');
          start(selected, title);
        }}>
          <VStack gap={4}>
            {savedQuiz
              ? <Text>{savedItems.length ? savedItems.length + ' câu trong bộ đề'
                : 'Bộ đề này thuộc phiên bản cũ. Mở Bộ đề của tôi để chọn lại câu có nguồn slide.'}</Text>
              : <ScopeSettings {...{scope, setScope, size, setSize, max: pool.length}} />}
            <VStack gap={1}>
              <Text type="label" weight="semibold">Chế độ</Text>
              <ToggleButtonGroup label="Chế độ làm đề" value={mode} onChange={value => setMode(value ?? 'study')}>
                <ToggleButton label="Luyện từng câu" value="study" />
                <ToggleButton label="Thi thử" value="exam" />
              </ToggleButtonGroup>
              <Text type="supporting" color="secondary">{mode === 'study'
                ? 'Xem đáp án và giải thích sau từng câu.'
                : 'Đáp án và điểm xuất hiện sau khi nộp bài.'}</Text>
            </VStack>
            <HStack gap={2} wrap="wrap">
              <Button label="Bắt đầu làm bài" type="submit" variant="primary" icon={<Glyph icon={ListChecks} />}
                isDisabled={Boolean(savedQuiz && !savedItems.length)} />
              <Button label="Bộ đề của tôi" href="#/tao-de" variant="ghost" />
            </HStack>
          </VStack>
        </form>
      </Card>
    </>
  );
}

function QuizRun({run, onExit, onRetry, update}) {
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState({});
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);
  const heading = useRef(null);
  const recorded = useRef(false);
  const question = run.items[index];
  const total = run.items.length;
  const choice = picks[question.id];
  const remainingWrong = run.items.filter(item => picks[item.id] !== item.answer);
  const correct = total - remainingWrong.length;

  useEffect(() => { heading.current?.focus(); }, [index, finished]);

  function submit() {
    if (recorded.current) return;
    recorded.current = true;
    setFinished(true);
    update(current => ({...current, attempts: [
      {id: run.id, title: run.title, total, correct, time: new Date().toISOString()}, ...current.attempts,
    ].slice(0, 50)}));
  }

  if (finished) return (
    <>
      <VStack gap={2}>
        <h1 ref={heading} tabIndex={-1} className="question-title">Kết quả làm đề</h1>
        <Text color="secondary">{run.title}</Text>
      </VStack>
      <Card padding={5} variant={correct === total ? 'green' : 'default'}>
        <VStack gap={3}>
          <Text type="display-3" weight="bold">{correct}/{total} câu đúng</Text>
          <ProgressBar label="Tỷ lệ làm đúng" value={correct} max={total} hasValueLabel />
          <HStack gap={2} wrap="wrap">
            {remainingWrong.length > 0 && <Button label="Ôn lại câu sai" variant="primary" icon={<Glyph icon={RotateCcw} />} onClick={() => onRetry(remainingWrong)} />}
            <Button label="Chọn đề khác" onClick={onExit} />
            <Button label="Xem tiến độ" href="#/tien-do" variant="ghost" />
          </HStack>
        </VStack>
      </Card>
      <VStack gap={3}>
        <Heading level={2}>Đối chiếu đáp án</Heading>
        {run.items.map((item, itemIndex) => (
          <Card padding={4} key={item.id}>
            <VStack gap={2}>
              <Heading level={3}>{itemIndex + 1}. {item.prompt}</Heading>
              <Text as="p" color={picks[item.id] === item.answer ? 'primary' : 'secondary'}>Bạn chọn · {item.options[picks[item.id]]}</Text>
              <Text as="p" weight="semibold">Đáp án · {item.options[item.answer]}</Text>
              {item.explanation && <Text as="p">{item.explanation}</Text>}
              <SlideSource deck={item.deck} slide={item.slide} />
            </VStack>
          </Card>
        ))}
      </VStack>
    </>
  );

  return (
    <>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
        <Text type="label" color="accent" weight="bold">{run.title}</Text>
        <Button label="Thoát lượt làm" variant="ghost" onClick={() => {
          if (!Object.keys(picks).length || window.confirm('Thoát lượt làm đang dở?')) onExit();
        }} />
      </HStack>
      <Card padding={5}>
        <VStack gap={3}>
          <ProgressBar label={'Câu ' + (index + 1) + '/' + total} value={index + 1} max={total} />
          <h1 ref={heading} tabIndex={-1} className="question-title">{question.prompt}</h1>
          <fieldset className="options" disabled={checked}>
            <legend className="visually-hidden">Chọn một đáp án</legend>
            {question.options.map((option, optionIndex) => (
              <label key={optionIndex} className="choice"
                data-state={checked ? (optionIndex === question.answer ? 'correct' : choice === optionIndex ? 'incorrect' : 'idle') : 'idle'}>
                <input type="radio" name={'question-' + question.id} checked={choice === optionIndex}
                  onChange={() => setPicks({...picks, [question.id]: optionIndex})} />
                <b aria-hidden="true">{letters[optionIndex]}</b>
                <Text>{option}</Text>
                {checked && optionIndex === question.answer && <Glyph icon={Check} />}
              </label>
            ))}
          </fieldset>
          {checked && (
            <aside className="feedback" data-state={choice === question.answer ? 'correct' : 'incorrect'} aria-live="polite">
              <VStack gap={1.5}>
                <Text weight="bold">{choice === question.answer ? 'Chính xác' : 'Đáp án đúng · ' + question.options[question.answer]}</Text>
                {question.explanation && <Text as="p">{question.explanation}</Text>}
                <SlideSource deck={question.deck} slide={question.slide} />
              </VStack>
            </aside>
          )}
          <HStack hAlign="between" wrap="wrap" gap={2}>
            {run.mode === 'exam' && index > 0
              ? <Button label="Câu trước" icon={<Glyph icon={ArrowLeft} />} onClick={() => setIndex(index - 1)} />
              : <Text type="supporting" color="secondary">Câu {index + 1} / {total}</Text>}
            {run.mode === 'study' && !checked
              ? <Button label="Kiểm tra đáp án" variant="primary" isDisabled={choice === undefined} onClick={() => setChecked(true)} />
              : <Button label={index === total - 1 ? 'Nộp bài' : 'Câu tiếp theo'} variant="primary" isDisabled={choice === undefined}
                endContent={<Glyph icon={ArrowRight} />} onClick={() => {
                  if (index === total - 1) submit();
                  else { setIndex(index + 1); setChecked(false); }
                }} />}
          </HStack>
        </VStack>
      </Card>
    </>
  );
}

function FlashcardFacts({lines}) {
  return <VStack as="ul" gap={1.5} className="flash-facts">
    {lines.map((line, index) => <li key={index}><Text>{line}</Text></li>)}
  </VStack>;
}

export function Flashcards({initialScope, study, update}) {
  const [scope, setScope] = useState(initialScope);
  const [filter, setFilter] = useState('all');
  const [order, setOrder] = useState([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [editorScope, setEditorScope] = useState(deckById[initialScope] ? initialScope : 'lt1');
  const [sourceId, setSourceId] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const personal = study.cards.flatMap(saved => {
    const source = cardById.get(saved.sourceId);
    return source ? [{...source, id:saved.id, personal:true}] : [];
  });
  const rank = useMemo(() => new Map(order.map((id, position) => [id, position])), [order]);
  const eligible = (scope === 'personal' ? personal : practiceCards.filter(card => inScope(card.deck, scope)))
    .filter(card => filter === 'all' || study.marks[card.id] === 'review')
    .sort((a, b) => (rank.get(a.id) ?? order.length) - (rank.get(b.id) ?? order.length));
  const cardIndex = Math.min(index, eligible.length - 1);
  const card = eligible[cardIndex];
  const known = eligible.filter(item => study.marks[item.id] === 'known').length;
  const options = practiceCards.filter(item => inScope(item.deck, editorScope)
    && !study.cards.some(saved => saved.sourceId === item.id));
  const source = options.find(item => item.id === sourceId) ?? options[0];

  function changeIndex(next) {
    setIndex(next);
    setFlipped(false);
  }

  function rate(value) {
    update(current => ({...current, marks: {...current.marks, [card.id]: value}}));
    changeIndex(filter === 'review' && value === 'known' ? cardIndex : Math.min(cardIndex + 1, eligible.length - 1));
  }

  function saveCard(event) {
    event.preventDefault();
    if (!source) return;
    update(current => current.cards.some(saved => saved.sourceId === source.id) ? current
      : {...current, cards:[...current.cards, {id:localId(), sourceId:source.id}]});
    setSourceId('');
    setShowEditor(false);
    setScope('personal');
    setFilter('all');
    setOrder([]);
    changeIndex(personal.length);
  }

  return (
    <>
      <PageTitle title="Flashcard" detail="Nhớ các ý trong slide trước khi lật thẻ. Thẻ có số slide để bạn đối chiếu."
        action={<Button label={showEditor ? 'Đóng khung tạo thẻ' : 'Tạo thẻ từ slide'} onClick={() => setShowEditor(!showEditor)} icon={<Glyph icon={Plus} />} />} />
      {showEditor && <Card padding={4}>
        <form onSubmit={saveCard}>
          <VStack gap={3}>
            <Grid columns={{minWidth: 230, max: 2}} gap={3}>
              <label className="native-field">
                <Text type="label" weight="semibold">Bài học lấy thẻ</Text>
                <select aria-label="Bài học lấy thẻ" value={editorScope} onChange={event => {setEditorScope(event.target.value); setSourceId('');}}>
                  {decks.map(deck => <option value={deck.id} key={deck.id}>{deckLabel(deck)} · {deck.title}</option>)}
                </select>
              </label>
              <label className="native-field">
                <Text type="label" weight="semibold">Nội dung từ slide</Text>
                <select aria-label="Nội dung từ slide" value={source?.id ?? ''} onChange={event => setSourceId(event.target.value)} disabled={!source}>
                  {!source && <option value="">Đã lưu hết thẻ trong bài này</option>}
                  {options.map(item => <option value={item.id} key={item.id}>Slide {item.slide} · {item.front}</option>)}
                </select>
              </label>
            </Grid>
            {source && <FlashcardFacts lines={source.back} />}
            <HStack gap={2} wrap="wrap">
              <Button label="Lưu flashcard riêng" type="submit" variant="primary" isDisabled={!source} />
              {source && <SlideSource deck={source.deck} slide={source.slide} />}
            </HStack>
          </VStack>
        </form>
      </Card>}
      <Grid columns={{minWidth: 230, max: 2}} gap={3}>
        <ScopePicker value={scope} onChange={value => { setScope(value); changeIndex(0); }}
          extras={[{value: 'personal', label: 'Flashcard của tôi'}]} />
        <VStack gap={1}>
          <Text type="label" weight="semibold">Hiện thẻ</Text>
          <ToggleButtonGroup label="Lọc flashcard" value={filter} onChange={value => {setFilter(value ?? 'all'); changeIndex(0);}}>
            <ToggleButton label="Tất cả" value="all" />
            <ToggleButton label="Cần ôn lại" value="review" />
          </ToggleButtonGroup>
        </VStack>
      </Grid>
      {scope === 'personal' && personal.length < study.cards.length &&
        <Text as="p" color="secondary">Có thẻ cũ chưa gắn nguồn. Dùng “Tạo thẻ từ slide” để thêm thẻ có thể ôn trong bộ này.</Text>}
      {card ? <>
        <HStack hAlign="between" gap={2} wrap="wrap" vAlign="center">
          <Text type="label" color="secondary">Thẻ {cardIndex + 1}/{eligible.length} · Đã thuộc {known}</Text>
          <Button label="Xáo thẻ" variant="ghost" size="sm" icon={<Glyph icon={RotateCcw} />} onClick={() => {
            setOrder(shuffled(eligible).map(item => item.id)); changeIndex(0);
          }} />
        </HStack>
        <button className="flip-card" type="button" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
          <VStack as="span" gap={3} hAlign="center" vAlign="center">
            <Glyph icon={Layers} size="lg" />
            <Text type="label" color="accent" weight="bold">{flipped ? 'MẶT SAU' : 'MẶT TRƯỚC'}</Text>
            {flipped ? <VStack as="span" gap={2} className="flash-card-lines" hAlign="start">
              {card.back.map((line, position) => <Text key={position} as="span" display="block">{line}</Text>)}
            </VStack> : <Text type="large" weight="bold">{card.front}</Text>}
            <Text type="supporting" color="secondary">{flipped ? 'Bấm để xem lại chủ đề' : 'Tự nhắc lại các ý chính rồi bấm để đối chiếu'}</Text>
          </VStack>
        </button>
        {flipped && <>
          <SlideSource deck={card.deck} slide={card.slide} />
          <HStack gap={2} wrap="wrap">
            <Button label="Cần ôn lại" icon={<Glyph icon={RotateCcw} />} onClick={() => rate('review')} />
            <Button label="Đã thuộc" variant="primary" icon={<Glyph icon={Check} />} onClick={() => rate('known')} />
          </HStack>
        </>}
        <HStack hAlign="between" wrap="wrap" gap={2}>
          <Button label="Thẻ trước" icon={<Glyph icon={ArrowLeft} />} isDisabled={cardIndex === 0} onClick={() => changeIndex(cardIndex - 1)} />
          {card.personal && <Button label="Xóa thẻ riêng" variant="ghost" icon={<Glyph icon={Trash2} />} onClick={() => {
            if (window.confirm('Xóa flashcard này?')) {
              update(current => ({...current, cards: current.cards.filter(item => item.id !== card.id)}));
              changeIndex(Math.max(0, cardIndex - 1));
            }
          }} />}
          <Button label="Thẻ sau" endContent={<Glyph icon={ArrowRight} />} isDisabled={cardIndex >= eligible.length - 1}
            onClick={() => changeIndex(cardIndex + 1)} />
        </HStack>
      </> : <Card padding={4}><Text color="secondary">{filter === 'review'
        ? 'Chưa có thẻ cần ôn lại trong phạm vi này.' : 'Chưa có thẻ trong phạm vi này.'}</Text></Card>}
    </>
  );
}

export function QuizBuilder({study, update}) {
  const [kind, setKind] = useState('bank');
  const [scope, setScope] = useState('all');
  const [size, setSize] = useState(15);
  const [title, setTitle] = useState('');
  const [draft, setDraft] = useState([]);
  const [search, setSearch] = useState('');
  const [choice, setChoice] = useState('');
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState(null);
  const editor = useRef(null);
  const pool = questions.filter(question => inScope(question.deck, scope));
  const query = normalize(search);
  const matches = kind === 'select' ? pool.filter(item => !draft.includes(item.id)
    && normalize(item.prompt + ' ' + item.explanation).includes(query)) : [];
  const choiceId = matches.some(item => item.id === choice) ? choice : matches[0]?.id ?? '';
  const selected = draft.map(id => questionById.get(id)).filter(Boolean);

  function reset() {
    setTitle('');
    setDraft([]);
    setEditing(null);
    setSearch('');
    setChoice('');
  }

  function edit(quiz) {
    setKind('select');
    setEditing(quiz.id);
    setTitle(quiz.title);
    setDraft(quizQuestions(quiz).map(question => question.id));
    setStatus(null);
    editor.current?.scrollIntoView({block: 'start'});
  }

  function save(event) {
    event.preventDefault();
    const name = title.trim();
    const count = Number(size);
    if (!name || (kind === 'select' && !selected.length) || (kind === 'bank' && (!Number.isInteger(count) || count < 1 || count > pool.length))) {
      const text = !name ? 'Hãy nhập tên bộ đề.' : kind === 'select' ? 'Hãy thêm ít nhất một câu từ slide.' : 'Hãy chọn số câu trong phạm vi hợp lệ.';
      setStatus({text, error:true});
      return;
    }
    const id = editing ?? localId();
    const items = kind === 'bank' ? shuffled(pool).slice(0, count) : selected;
    const quiz = {id, title:name, questionIds:items.map(question => question.id)};
    update(current => ({...current, quizzes: editing
      ? current.quizzes.map(previous => previous.id === editing ? quiz : previous)
      : [quiz, ...current.quizzes]}));
    setStatus({text:'Đã lưu bộ đề “' + name + '”.'});
    reset();
  }

  return (
    <>
      <PageTitle title="Tạo bộ đề" detail="Trộn ngẫu nhiên hoặc chọn từng câu có nguồn slide. Bộ đề được lưu trên trình duyệt này." />
      <section ref={editor} aria-label="Soạn bộ đề">
        <Card padding={5}>
          <form onSubmit={save}>
            <VStack gap={4}>
              <Heading level={2}>{editing ? 'Chỉnh sửa bộ đề' : 'Soạn bộ đề mới'}</Heading>
              <TextInput label="Tên bộ đề" value={title} onChange={setTitle} placeholder="Công nghệ TMĐT" maxLength={120} />
              <ToggleButtonGroup label="Cách tạo bộ đề" value={kind} onChange={value => setKind(value ?? 'bank')}>
                <ToggleButton label="Trộn ngân hàng câu hỏi" value="bank" />
                <ToggleButton label="Chọn từng câu từ slide" value="select" />
              </ToggleButtonGroup>
              {kind === 'bank' ? <ScopeSettings {...{scope, setScope, size, setSize, max:pool.length}} /> :
                <VStack gap={3}>
                  <Grid columns={{minWidth: 230, max: 2}} gap={3}>
                    <ScopePicker value={scope} onChange={setScope} />
                    <TextInput label="Tìm trong câu hỏi" value={search} onChange={setSearch} placeholder="IoT, AIDA, RAG…" maxLength={120}
                      onKeyDown={event => {if (event.key === 'Enter' && !event.isComposing) event.preventDefault();}} />
                  </Grid>
                  <label className="native-field">
                    <Text type="label" weight="semibold">Câu hỏi từ slide</Text>
                    <select aria-label="Câu hỏi từ slide" value={choiceId} onChange={event => setChoice(event.target.value)} disabled={!matches.length}>
                      {!matches.length && <option value="">Không có câu phù hợp</option>}
                      {matches.map(item => <option value={item.id} key={item.id}>
                        {deckLabel(deckById[item.deck])} · Slide {item.slide} · {item.prompt}
                      </option>)}
                    </select>
                  </label>
                  <HStack gap={2} wrap="wrap">
                    <Button label="Thêm vào đề" isDisabled={!choiceId} onClick={() => {setDraft([...draft, choiceId]); setChoice('');}}
                      icon={<Glyph icon={Plus} />} />
                    {choiceId && <SlideSource deck={questionById.get(choiceId).deck} slide={questionById.get(choiceId).slide} />}
                  </HStack>
                  {selected.length > 0 && <VStack gap={2}>
                    <Text type="label" weight="semibold">Đã chọn {selected.length} câu</Text>
                    <List hasDividers>
                      {selected.map((item, pos) => <ListItem key={item.id} label={<Text>{pos + 1}. {item.prompt}</Text>}
                        endContent={<Button label={'Bỏ câu ' + (pos + 1)} variant="ghost" size="sm" isIconOnly icon={<Glyph icon={Trash2} />}
                          onClick={() => setDraft(draft.filter(id => id !== item.id))} />} />)}
                    </List>
                  </VStack>}
                </VStack>}
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Button label="Lưu bộ đề" type="submit" variant="primary" />
                {editing && <Button label="Hủy chỉnh sửa" variant="ghost" onClick={reset} />}
                {status && <VStack as="p" role={status.error ? 'alert' : 'status'} className={status.error ? 'form-error' : ''}><Text>{status.text}</Text></VStack>}
              </HStack>
            </VStack>
          </form>
        </Card>
      </section>
      <VStack as="section" gap={3}>
        <Heading level={2}>Bộ đề của tôi</Heading>
        {!study.quizzes.length && <Text as="p" color="secondary">Các đề bạn tạo sẽ xuất hiện ở đây.</Text>}
        {study.quizzes.length > 0 && <Card padding={0}>
          <List hasDividers density="spacious">
            {study.quizzes.map(quiz => {
              const items = quizQuestions(quiz);
              return <ListItem key={quiz.id} label={<Text weight="semibold">{quiz.title}</Text>}
                startContent={<Glyph icon={BookOpen} />} description={items.length ? items.length + ' câu hỏi có nguồn' : 'Bộ đề cũ · cần chọn lại câu'}
                endContent={<HStack className="quiz-actions" gap={1} wrap="wrap">
                  {items.length > 0 && <Button label="Làm đề" size="sm" href={'#/luyen-de?quiz=' + quiz.id} />}
                  <Button label="Sửa" size="sm" variant="ghost" onClick={() => edit(quiz)} />
                  <Button label={'Xóa bộ đề ' + quiz.title} size="sm" variant="ghost" isIconOnly icon={<Glyph icon={Trash2} />}
                    onClick={() => {
                      if (window.confirm('Xóa bộ đề “' + quiz.title + '”?')) {
                        update(current => ({...current, quizzes: current.quizzes.filter(item => item.id !== quiz.id)}));
                        if (editing === quiz.id) reset();
                      }
                    }} />
                </HStack>} />;
            })}
          </List>
        </Card>}
      </VStack>
    </>
  );
}
