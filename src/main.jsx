import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import {lazy, Suspense, useCallback, useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AppShell} from '@astryxdesign/core/AppShell';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@astryxdesign/core/SideNav';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Text} from '@astryxdesign/core/Text';
import {InternationalizationProvider} from '@astryxdesign/core/i18n';
import viVN from '@astryxdesign/core/locales/vi-VN.generated.js';
import {Theme} from '@astryxdesign/core/theme';
import {Activity, BookOpen, ClipboardList, GraduationCap, House, Layers, PenLine} from 'lucide-react';
import {themes, defaultThemeSlug} from './astryx-themes';
import {deckById, decks, readStudy, writeStudy} from './course';
import {Glyph, Page, PageTitle} from './components';
import {Home, Lesson, Library, Progress, SearchResults} from './pages/library';
const Practice = lazy(() => import('./pages/practice').then(module => ({default:module.Practice})));
const Flashcards = lazy(() => import('./pages/practice').then(module => ({default:module.Flashcards})));
const QuizBuilder = lazy(() => import('./pages/practice').then(module => ({default:module.QuizBuilder})));

const menu = [
  ['Tổng quan', '', House],
  ['Học liệu', 'thu-vien', BookOpen],
  ['Luyện trắc nghiệm', 'luyen-de', ClipboardList],
  ['Flashcard', 'flashcards', Layers],
  ['Tạo bộ đề', 'tao-de', PenLine],
  ['Tiến độ', 'tien-do', Activity],
];

function routeFromHash() {
  const [path, search] = window.location.hash.slice(1).split('?');
  const [page = '', id] = path.split('/').filter(Boolean);
  return {page, id, params: new URLSearchParams(search)};
}

function Navigation({selected, onNavigate}) {
  const item = ([label, page, icon]) => (
    <SideNavItem key={label} label={label} icon={<Glyph icon={icon} />}
      isSelected={selected === page} href={'#/' + page} onClick={onNavigate} />
  );
  return (
    <>
      <SideNavSection title="Học tập">{menu.slice(0, 2).map(item)}</SideNavSection>
      <SideNavSection title="Luyện tập">{menu.slice(2).map(item)}</SideNavSection>
    </>
  );
}

function Brand() {
  return (
    <SideNavHeading heading="Ôn thi TMĐT" subheading="Nhập môn thương mại điện tử" headingHref="#/"
      icon={<HStack as="i" className="brand-icon" vAlign="center" hAlign="center"><Glyph icon={GraduationCap} size="lg" /></HStack>} />
  );
}

function App() {
  const [route, setRoute] = useState(routeFromHash);
  const [study, setStudy] = useState(readStudy);
  const [mobile, setMobile] = useState(false);
  const currentStudy = useRef(study);
  const canSave = useRef(true);
  const [storageError, setStorageError] = useState(false);
  const {page, id, params} = route;
  const selected = page === 'bai' ? 'thu-vien' : page;
  const complete = decks.filter(deck => study.completed[deck.id]).length;
  const requestScope = params.get('scope') ?? 'all';
  const scope = ['lt', 'th', 'all'].includes(requestScope) || Object.hasOwn(deckById, requestScope) ? requestScope : 'all';
  const savedQuiz = study.quizzes.find(quiz => quiz.id === params.get('quiz'));
  const current = menu.find(item => item[1] === selected)?.[0] ?? 'Tìm kiếm';

  useEffect(() => {
    function hashChanged() { setRoute(routeFromHash()); setMobile(false); }
    function syncProgress(event) {
      if (event.key === 'on-thi-tmdt.v1' || event.key === null) {
        currentStudy.current = readStudy(currentStudy.current);
        setStudy(currentStudy.current);
      }
    }
    window.addEventListener('hashchange', hashChanged);
    window.addEventListener('storage', syncProgress);
    return () => {
      window.removeEventListener('hashchange', hashChanged);
      window.removeEventListener('storage', syncProgress);
    };
  }, []);

  const update = useCallback(produce => {
    const before = canSave.current ? readStudy(currentStudy.current) : currentStudy.current;
    const next = produce(before);
    if (before === next) return;
    currentStudy.current = next;
    canSave.current = writeStudy(next);
    setStudy(next);
    setStorageError(!canSave.current);
  }, []);

  let content;
  if (page === '') content = <Home study={study} />;
  else if (page === 'thu-vien') content = <Library study={study} />;
  else if (page === 'bai' && Object.hasOwn(deckById, id)) {
    content = <Lesson key={id} deck={deckById[id]} requestedSlide={params.get('slide')} study={study} update={update} />;
  } else if (page === 'tim-kiem') {
    const query = (params.get('q') ?? '').slice(0, 200);
    content = <SearchResults key={query} query={query} />;
  } else if (page === 'luyen-de' && (!params.has('quiz') || savedQuiz)) {
    content = <Practice key={savedQuiz?.id ?? scope} initialScope={scope} savedQuiz={savedQuiz} update={update} />;
  } else if (page === 'flashcards') content = <Flashcards key={scope} initialScope={scope} study={study} update={update} />;
  else if (page === 'tao-de') content = <QuizBuilder study={study} update={update} />;
  else if (page === 'tien-do') content = <Progress study={study} />;
  else content = <PageTitle title="Không tìm thấy trang" back="#/thu-vien"
    detail="Bài hoặc bộ đề này có thể không tồn tại trên trình duyệt hiện tại." />;

  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <AppShell variant="surface"
        sideNav={<SideNav header={<Brand />}
          footer={<VStack className="nav-progress" gap={2}>
            <HStack hAlign="between" gap={1} wrap="wrap">
              <Text type="label" weight="semibold">Tiến độ học</Text><Text type="supporting" color="secondary">{complete}/{decks.length} bài</Text>
            </HStack>
            <ProgressBar label="Tiến độ học" isLabelHidden value={complete} max={decks.length} />
          </VStack>}>
          <Navigation selected={selected} onNavigate={() => setMobile(false)} />
        </SideNav>}
        mobileNav={{isOpen: mobile, onOpenChange: setMobile, hasToggle: false}}>
        <Page current={current}>
          {storageError && <HStack padding={3} gap={2} className="form-error" role="alert">
            <Text>Trình duyệt hiện không lưu được dữ liệu học. Các thay đổi còn trong trang đang mở.</Text>
          </HStack>}
          <Suspense fallback={<Text as="p" role="status">Đang mở học liệu…</Text>}>{content}</Suspense>
        </Page>
      </AppShell>
    </Theme>
  );
}

createRoot(document.getElementById('root')).render(
  <InternationalizationProvider locale="vi-VN" messages={{'vi-VN': viVN}}>
    <App />
  </InternationalizationProvider>,
);
