// Adapted from the Astryx library page template.
import {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Bot, Check, ChevronRight, Clapperboard, Cpu,
  FileQuestion, FlaskConical, GraduationCap, Layers, Lightbulb, ListChecks, NotebookText,
  PenTool, Search, ShieldCheck, ShoppingBag, Sparkles, UsersRound,
} from 'lucide-react';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {List, ListItem} from '@astryxdesign/core/List';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Section} from '@astryxdesign/core/Section';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Heading, Text} from '@astryxdesign/core/Text';
import {ToggleButton, ToggleButtonGroup} from '@astryxdesign/core/ToggleButton';
import {
  counts, decks, deckLabel, exerciseLink, lessonLink, normalize, searchSlides,
  slideCount, slideDescription, slideImage,
} from '../course';
import {Glyph, PageTitle} from '../components';
import guide from '../data/study-guide.json';
import memoryNotes from '../data/memory-notes.json';

const visuals = {
  lt1: [ShoppingBag, 'orange'], lt2: [Cpu, 'purple'], lt3: [GraduationCap, 'blue'],
  lt4: [UsersRound, 'teal'], lt5: [ShieldCheck, 'red'], th1: [Sparkles, 'purple'],
  th2: [FlaskConical, 'blue'], th3: [NotebookText, 'teal'], th4: [PenTool, 'orange'],
  th5: [Clapperboard, 'red'], th6: [Bot, 'purple'],
};

function IconTile({icon, tone}) {
  return <HStack className="icon-tile" style={{'--tile-bg': 'var(--color-background-' + tone + ')', '--tile-ink': 'var(--color-icon-' + tone + ')'}}
    as="i" vAlign="center" hAlign="center" aria-hidden="true"><Glyph icon={icon} size="md" /></HStack>;
}

function DeckRows({items, completed}) {
  return (
    <Card padding={0}>
      <List hasDividers density="spacious">
        {items.map(deck => {
          const [icon, tone] = visuals[deck.id];
          return <ListItem
            key={deck.id} href={lessonLink(deck.id)}
            startContent={<IconTile icon={icon} tone={tone} />}
            label={<Text weight="semibold">{deckLabel(deck)} · {deck.title}</Text>}
            description={<Text type="supporting" color="secondary">{deck.description}</Text>}
            endContent={<HStack gap={1.5} vAlign="center" className="deck-meta">
              {completed[deck.id] && <Glyph icon={Check} />}
              <Text type="supporting" color="secondary">{deck.slides.length} slide</Text>
              <Glyph icon={ChevronRight} />
            </HStack>}
          />;
        })}
      </List>
    </Card>
  );
}

export function Home({study}) {
  const done = decks.filter(deck => study.completed[deck.id]).length;
  const resume = study.last ? lessonLink(study.last.deck, study.last.slide) : lessonLink('lt1');
  return (
    <>
      <section className="hero" aria-labelledby="home-title">
        <img className="hero-image" alt="" src={import.meta.env.BASE_URL + 'study-hero.webp'} />
        <VStack gap={3} padding={8} className="hero-content">
          <HStack gap={1.5} vAlign="center" className="hero-label">
            <Glyph icon={GraduationCap} /><Text type="label" color="inherit" weight="semibold">NHẬP MÔN THƯƠNG MẠI ĐIỆN TỬ</Text>
          </HStack>
          <Heading level={1} id="home-title" className="hero-title" color="inherit">Ôn vững TMĐT,<br />sẵn sàng cuối kỳ.</Heading>
          <Text as="p" color="inherit" display="block">Học theo từng chương, luyện đề và ghi nhớ kiến thức từ bộ slide môn học.</Text>
          <HStack gap={2} wrap="wrap" vAlign="center" paddingBlockStart={1}>
            <a className="hero-action" href={resume}>{study.last ? 'Học tiếp' : 'Bắt đầu ôn tập'} <Glyph icon={ArrowRight} /></a>
            <a className="hero-action hero-action-outline" href={exerciseLink('luyen-de', 'lt')}>
              <Glyph icon={FileQuestion} /> Làm đề thử
            </a>
          </HStack>
        </VStack>
      </section>

      <Card padding={0}>
        <Grid columns={{minWidth: 170, max: 4}} gap={0}>
          {[
            [BookOpen, 'red', '5', 'Chương lý thuyết'],
            [FlaskConical, 'orange', '6', 'Buổi thực hành'],
            [Layers, 'purple', String(slideCount), 'Slide gốc'],
            [ListChecks, 'teal', counts.questions.toLocaleString('vi-VN'), 'Câu hỏi ôn tập'],
          ].map(([icon, tone, count, label]) => (
            <HStack key={label} gap={2} padding={4} vAlign="center" className="stat">
              <IconTile icon={icon} tone={tone} />
              <VStack gap={0}>
                <Text type="large" weight="bold">{count}</Text>
                <Text type="supporting" color="secondary">{label}</Text>
              </VStack>
            </HStack>
          ))}
        </Grid>
      </Card>

      <VStack as="section" gap={3}>
        <HStack hAlign="between" wrap="wrap" gap={2} vAlign="center">
          <VStack gap={0.5}>
            <Heading level={2}>Lộ trình ôn tập</Heading>
            <Text as="p" color="secondary">Tóm tắt trọng tâm và đối chiếu với slide gốc.</Text>
          </VStack>
          <Button label="Toàn bộ học liệu" href="#/thu-vien" variant="ghost" endContent={<Glyph icon={ArrowRight} />} />
        </HStack>
        <DeckRows items={decks.filter(deck => deck.group === 'lt')} completed={study.completed} />
      </VStack>

      <VStack as="section" gap={3}>
        <Heading level={2}>Tự kiểm tra</Heading>
        <Grid columns={{minWidth: 240, max: 3}} gap={3}>
          {[
            ['#/luyen-de', ListChecks, 'teal', 'Luyện trắc nghiệm', 'Chọn phạm vi và xem giải thích từng câu.'],
            ['#/flashcards', Layers, 'purple', 'Ôn bằng flashcard', 'Lật thẻ và đánh dấu câu cần ôn lại.'],
            ['#/tao-de', PenTool, 'orange', 'Tạo bộ đề riêng', 'Trộn câu hỏi có sẵn hoặc tự soạn.'],
          ].map(([href, icon, tone, label, description]) => (
            <Card padding={0} key={href}>
              <List><ListItem href={href} startContent={<IconTile icon={icon} tone={tone} />}
                label={<Text weight="semibold">{label}</Text>}
                description={<Text type="supporting" color="secondary">{description}</Text>}
                endContent={<Glyph icon={ChevronRight} />} /></List>
            </Card>
          ))}
        </Grid>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Text type="supporting" color="secondary">{done}/{decks.length} bài đã đánh dấu hoàn thành</Text>
          <Button label="Xem tiến độ" href="#/tien-do" variant="ghost" size="sm" />
        </HStack>
      </VStack>
    </>
  );
}

export function Library({study}) {
  const [filter, setFilter] = useState('all');
  return (
    <>
      <PageTitle title="Học liệu" detail="Chọn một bài để đọc tóm tắt, xem slide và luyện câu hỏi cùng chủ đề." />
      <ToggleButtonGroup label="Lọc học liệu" value={filter} onChange={value => setFilter(value ?? 'all')}>
        <ToggleButton label="Tất cả" value="all" />
        <ToggleButton label="Lý thuyết" value="lt" />
        <ToggleButton label="Thực hành" value="th" />
      </ToggleButtonGroup>
      {([['lt', 'Lý thuyết'], ['th', 'Thực hành']]).filter(([group]) => filter === 'all' || filter === group)
        .map(([group, title]) => (
          <VStack as="section" gap={3} key={group}>
            <Heading level={2}>{title}</Heading>
            <DeckRows completed={study.completed} items={decks.filter(deck => deck.group === group)} />
          </VStack>
        ))}
    </>
  );
}

function ReviewTable({rows, label}) {
  const [header, ...entries] = rows;
  return <VStack className="review-table" tabIndex={0} role="region" aria-label={label}>
    <table>
      <caption className="visually-hidden">{label}</caption>
      <thead><tr>{header.map((cell, i) => <th scope="col" key={i}>{cell || '—'}</th>)}</tr></thead>
      <tbody>{entries.map((row, i) => <tr key={i}>{row.map((cell, j) =>
        <td key={j}>{cell || '—'}</td>)}</tr>)}</tbody>
    </table>
  </VStack>;
}

function SlideReview({deck, slide}) {
  const {caption, points} = guide[deck.id + '-' + slide.number];
  const diagram = slideDescription(deck.id, slide.number);
  return <details className="review-slide">
    <summary><Text weight="semibold">Slide {slide.number}</Text><Text>{caption}</Text></summary>
    <VStack gap={2} paddingBlock={2}>
      {points.length > 0 && <VStack as="ul" gap={1} className="study-points">
        {points.map((point, index) => <li key={index}><Text>{point}</Text></li>)}
      </VStack>}
      {(slide.tables ?? []).map((rows, index) => <ReviewTable key={index} rows={rows}
        label={'Bảng ' + (index + 1) + ', slide ' + slide.number} />)}
      {diagram.map(line => <Text as="p" key={line}>{line}</Text>)}
      {!points.length && !slide.tables?.length && !diagram.length &&
        <Text as="p" color="secondary">Xem hình hoặc phần mở đầu trong slide gốc.</Text>}
      <HStack><Button label="Đối chiếu slide gốc" href={lessonLink(deck.id, slide.number)} size="sm" variant="ghost"
        endContent={<Glyph icon={ChevronRight} />} /></HStack>
    </VStack>
  </details>;
}

function LessonSummary({deck}) {
  const sections = deck.sections;
  const uncategorized = deck.slides.filter(slide => !sections.some(({start, end}) => slide.number >= start && slide.number <= end));
  return <VStack as="article" gap={4}>
    <section className="memory-panel" aria-labelledby="memory-title">
      <VStack gap={3} padding={4}>
        <HStack gap={2} vAlign="center">
          <IconTile icon={Lightbulb} tone="yellow" />
          <Heading level={2} id="memory-title">Điểm cần nhớ</Heading>
        </HStack>
        <Grid columns={{minWidth: 250, max: 2}} gap={3}>
          {memoryNotes[deck.id].map(note => <VStack gap={1.5} className="memory-note" key={note.title}>
            <Heading level={3}>{note.title}</Heading>
            <Text as="p">{note.detail}</Text>
            <HStack><Button label={'Slide ' + note.slide} href={lessonLink(deck.id, note.slide)} variant="ghost" size="sm"
              endContent={<Glyph icon={ChevronRight} />} /></HStack>
          </VStack>)}
        </Grid>
      </VStack>
    </section>
    <VStack gap={1}>
      <Heading level={2}>Tóm tắt chi tiết</Heading>
      <Text as="p" color="secondary">Mở từng slide để đọc ý chính, bảng số liệu và mô tả sơ đồ.</Text>
    </VStack>
    {sections.map(({start, end, title, points}, index) => {
      const slides = deck.slides.slice(start - 1, end);
      return <Card key={start} padding={4}>
        <VStack gap={2}>
          <Text type="label" color="accent" weight="semibold">Slide {start}–{end}</Text>
          <Heading level={3}>{title}</Heading>
          <VStack as="ul" gap={1} className="study-points">
            {points.map(point => <li key={point}><Text>{point}</Text></li>)}
          </VStack>
          <details className="review-group" open={index === 0 ? true : undefined}>
            <summary>Ghi chú từng slide · {slides.length}</summary>
            {slides.map(slide => <SlideReview key={slide.number} deck={deck} slide={slide} />)}
          </details>
        </VStack>
      </Card>;
    })}
    {uncategorized.length > 0 && <Card padding={4}>
      <details className="review-group">
        <summary>Slide bổ sung và tài liệu tham chiếu · {uncategorized.length}</summary>
        {uncategorized.map(slide => <SlideReview key={slide.number} deck={deck} slide={slide} />)}
      </details>
    </Card>}
    <Section variant="transparent" padding={2}>
      <Text as="p" color="secondary">Nguồn học liệu · {deck.filename}</Text>
    </Section>
  </VStack>;
}

export function Lesson({deck, requestedSlide, study, update}) {
  const count = deck.slides.length;
  const number = Math.min(count, Math.max(1, Number.parseInt(requestedSlide, 10) || 1));
  const showingSlide = requestedSlide !== null;
  const slide = deck.slides[number - 1];
  const diagram = slideDescription(deck.id, number);
  const complete = Boolean(study.completed[deck.id]);

  useEffect(() => {
    const resumeAt = showingSlide ? number : null;
    update(current => current.last?.deck === deck.id && current.last?.slide === resumeAt
      ? current : {...current, last: {deck: deck.id, slide: resumeAt}});
  }, [deck.id, number, showingSlide, update]);

  const go = next => { window.location.hash = lessonLink(deck.id, next); };
  return (
    <>
      <PageTitle back="#/thu-vien" overline={deckLabel(deck)} title={deck.title} detail={deck.description}
        action={<Button label={complete ? 'Bỏ đánh dấu đã học' : 'Đánh dấu đã học'} icon={<Glyph icon={Check} />}
          variant={complete ? 'secondary' : 'primary'}
          onClick={() => update(current => ({...current, completed: {...current.completed, [deck.id]: !current.completed[deck.id]}}))} />} />
      <HStack wrap="wrap" gap={2}>
        <Button label="Tóm tắt" href={lessonLink(deck.id)} variant={showingSlide ? 'ghost' : 'secondary'} />
        <Button label={'Slide gốc (' + count + ')'} href={lessonLink(deck.id, number)} variant={showingSlide ? 'secondary' : 'ghost'} />
        <Button label="Trắc nghiệm theo bài" href={exerciseLink('luyen-de', deck.id)} icon={<Glyph icon={ListChecks} />} variant="ghost" />
        <Button label="Flashcard theo bài" href={exerciseLink('flashcards', deck.id)} icon={<Glyph icon={Layers} />} variant="ghost" />
      </HStack>

      {showingSlide ? (
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
            <HStack gap={2} wrap="wrap" vAlign="center">
              <Button label="Slide trước" isIconOnly icon={<Glyph icon={ArrowLeft} />} isDisabled={number <= 1} onClick={() => go(number - 1)} />
              <label className="native-field slide-picker">
                <Text type="supporting" color="secondary">Chọn slide</Text>
                <select aria-label="Chọn slide" value={number} onChange={event => go(Number(event.target.value))}>
                  {deck.slides.map(entry => <option key={entry.number} value={entry.number}>{entry.number}. {entry.title}</option>)}
                </select>
              </label>
              <Button label="Slide sau" isIconOnly icon={<Glyph icon={ArrowRight} />} isDisabled={number >= count} onClick={() => go(number + 1)} />
            </HStack>
            <Text type="label" color="secondary" hasTabularNumbers>Slide {number}/{count}</Text>
          </HStack>
          <figure className="slide-frame">
            <a href={slideImage(deck.id, number)} target="_blank" rel="noreferrer" aria-label={'Mở ảnh slide ' + number + ' trong tab mới'}>
              <img key={number} src={slideImage(deck.id, number)} alt={'Slide ' + number + ' · ' + slide.title} />
            </a>
            <figcaption><Text type="supporting" color="secondary">{deck.filename}</Text></figcaption>
          </figure>
          <details className="slide-text">
            <summary>Đọc văn bản trích từ slide</summary>
            <VStack gap={1.5} paddingBlock={3}>
              {slide.lines.length
                ? slide.lines.map(line => <Text key={line} as="p" display="block">{line}</Text>)
                : <Text as="p" color="secondary">Slide này cần xem ở dạng ảnh.</Text>}
            </VStack>
          </details>
          {diagram.length > 0 && <details className="slide-text">
            <summary>Đọc mô tả hình và sơ đồ</summary>
            <VStack gap={1.5} paddingBlock={3}>
              {diagram.map(line => <Text key={line} as="p">{line}</Text>)}
            </VStack>
          </details>}
          {slide.notes?.length > 0 && <details className="slide-text">
            <summary>Đọc ghi chú trong PowerPoint</summary>
            <VStack gap={1.5} paddingBlock={3}>
              {slide.notes.map(line => <Text key={line} as="p">{line}</Text>)}
            </VStack>
          </details>}
        </VStack>
      ) : <LessonSummary deck={deck} />}
    </>
  );
}

export function SearchResults({query}) {
  const [limit, setLimit] = useState(24);
  const hits = useMemo(() => searchSlides(query), [query]);
  return (
    <>
      <PageTitle title="Tìm trong học liệu" detail={normalize(query)
        ? 'Tìm thấy ' + hits.length + ' slide với từ khóa “' + query + '”.'
        : 'Nhập một thuật ngữ ở ô tìm kiếm để tra cứu toàn bộ slide.'} />
      {hits.length ? <>
        <Card padding={0}>
          <List hasDividers density="spacious">
            {hits.slice(0, limit).map(({deck, slide, excerpt}) => (
              <ListItem key={deck.id + '-' + slide.number} href={lessonLink(deck.id, slide.number)}
                label={<Text weight="semibold">{slide.title}</Text>}
                description={<VStack gap={0.5}>
                  <Text type="supporting" color="accent">{deckLabel(deck)} · Slide {slide.number} · {deck.title}</Text>
                  {excerpt && <Text color="secondary" type="supporting" maxLines={2}>{excerpt}</Text>}
                </VStack>}
                endContent={<Glyph icon={ChevronRight} />} />
            ))}
          </List>
        </Card>
        {hits.length > limit && <HStack><Button label="Xem thêm kết quả" onClick={() => setLimit(limit + 24)} /></HStack>}
      </> : <HStack gap={2} vAlign="center">
        <Glyph icon={Search} /><Text color="secondary">{query ? 'Thử một từ khóa ngắn hơn, ví dụ IoT hoặc RAG.' : 'Tìm không dấu cũng được.'}</Text>
      </HStack>}
    </>
  );
}

export function Progress({study}) {
  const done = decks.filter(deck => study.completed[deck.id]).length;
  return (
    <>
      <PageTitle title="Tiến độ của bạn" detail="Tiến độ và lịch sử làm đề được lưu trong trình duyệt này." />
      <Card padding={4}>
        <VStack gap={2}>
          <Heading level={2}>Học liệu đã hoàn thành</Heading>
          <ProgressBar label={done + '/' + decks.length + ' bài đã học'} value={done} max={decks.length} hasValueLabel />
        </VStack>
      </Card>
      <VStack gap={3}>
        <Heading level={2}>Lịch sử làm đề</Heading>
        {study.attempts.length ? <Card padding={0}><List hasDividers>
          {study.attempts.map(attempt =>
            <ListItem key={attempt.id} label={attempt.title}
              description={new Date(attempt.time).toLocaleString('vi-VN')}
              endContent={<Text weight="bold">{attempt.correct}/{attempt.total} câu</Text>} />)}
        </List></Card> : <Text as="p" color="secondary">Kết quả sẽ xuất hiện sau khi bạn nộp đề đầu tiên.</Text>}
      </VStack>
      <HStack gap={2} wrap="wrap">
        <Button label="Luyện trắc nghiệm" href="#/luyen-de" variant="primary" />
        <Button label="Xem bài đã học" href="#/thu-vien" />
      </HStack>
    </>
  );
}
