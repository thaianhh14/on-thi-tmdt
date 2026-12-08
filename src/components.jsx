import {ArrowLeft, ChevronRight, Search} from 'lucide-react';
import {Layout, LayoutContent, LayoutHeader} from '@astryxdesign/core/Layout';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {Button} from '@astryxdesign/core/Button';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Heading, Text} from '@astryxdesign/core/Text';
import {Icon} from '@astryxdesign/core/Icon';
import {MobileNavToggle} from '@astryxdesign/core/MobileNav';
import {useEffect, useRef, useState} from 'react';
import {decks, deckLabel, deckById, lessonLink} from './course';

export function Glyph({icon, size = 'sm'}) {
  return <Icon icon={icon} size={size} />;
}

export function Page({current, children}) {
  const [search, setSearch] = useState('');
  const field = useRef(null);
  const scroll = useRef(null);

  useEffect(() => {
    function shortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (!event.isComposing) {
          event.preventDefault();
          field.current?.querySelector('input')?.focus();
        }
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  useEffect(() => { scroll.current?.scrollTo({top: 0}); }, [current]);

  function submit(event) {
    event.preventDefault();
    const query = search.trim();
    if (query) window.location.hash = '/tim-kiem?q=' + encodeURIComponent(query);
  }

  return (
    <Layout
      header={
        <LayoutHeader hasDivider padding={6}>
          <HStack className="top-bar" hAlign="between" vAlign="center" gap={2}>
            <HStack gap={2} vAlign="center">
              <MobileNavToggle label="Mở điều hướng" />
              <Text type="label" color="secondary" weight="medium">{current}</Text>
            </HStack>
            <form ref={field} className="global-search" role="search" onSubmit={submit}>
              <TextInput
                label="Tìm trên toàn bộ học liệu"
                isLabelHidden hasClear type="search" size="md" enterKeyHint="search"
                placeholder="Tìm kiến thức…"
                value={search} onChange={setSearch} startIcon={<Glyph icon={Search} />}
              />
              <kbd aria-hidden="true">Ctrl K</kbd>
            </form>
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent ref={scroll} padding={6}>
          <VStack className="page-content" gap={6}>
            {children}
          </VStack>
        </LayoutContent>
      }
    />
  );
}

export function PageTitle({overline, title, detail, back, action}) {
  return (
    <VStack gap={2}>
      {back && <HStack><Button label="Quay lại học liệu" variant="ghost" size="sm" href={back} icon={<Glyph icon={ArrowLeft} />} /></HStack>}
      {overline && <Text type="label" color="accent" weight="bold">{overline}</Text>}
      <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
        <Heading level={1} className="page-title" textWrap="balance">{title}</Heading>
        {action}
      </HStack>
      {detail && <Text as="p" color="secondary">{detail}</Text>}
    </VStack>
  );
}

export function ScopePicker({value, onChange, label = 'Phạm vi ôn tập', extras = []}) {
  return (
    <label className="native-field">
      <Text type="label" weight="semibold">{label}</Text>
      <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
        <option value="all">Toàn bộ học liệu</option>
        <option value="lt">5 chương lý thuyết</option>
        <option value="th">6 buổi thực hành</option>
        <optgroup label="Theo bài học">
          {decks.map(deck => <option key={deck.id} value={deck.id}>{deckLabel(deck)} · {deck.title}</option>)}
        </optgroup>
        {extras.map(extra => <option key={extra.value} value={extra.value}>{extra.label}</option>)}
      </select>
    </label>
  );
}

export function SlideSource({deck, slide}) {
  if (!deckById[deck] || !slide) return null;
  return (
    <HStack>
      <Button label={deckLabel(deckById[deck]) + ' · Slide ' + slide} href={lessonLink(deck, slide)}
        variant="ghost" size="sm" endContent={<Icon icon={ChevronRight} />} />
    </HStack>
  );
}
