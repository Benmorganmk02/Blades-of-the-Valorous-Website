import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import Markdown from '../components/Markdown';
import EntryCard from '../components/EntryCard';
import { ModulesHere } from '../components/ModuleCard';
import NotFound from './NotFound';
import { WORLDS, hasPage, modulesFor, type Entry, type Period, type World } from '../content';

/** Previous / up / next links under a lore page. */
function PageNav({ prev, next, up }: { prev?: [string, string]; next?: [string, string]; up: [string, string] }) {
  return (
    <nav className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-between gap-4 px-4 font-display text-sm uppercase tracking-[0.15em] sm:px-0">
      {prev ? <Link to={prev[0]} className="text-royal-300 hover:text-white">← {prev[1]}</Link> : <span />}
      <Link to={up[0]} className="text-silver-400 hover:text-white">{up[1]}</Link>
      {next ? <Link to={next[0]} className="text-royal-300 hover:text-white">{next[1]} →</Link> : <span />}
    </nav>
  );
}

/** Neighbours among the entries that have text or sub-pages (empty ones aren't pages yet). */
function neighbours<T extends Entry>(list: T[], current: T) {
  const readable = list.filter(hasPage);
  const i = readable.indexOf(current);
  return { prev: readable[i - 1], next: readable[i + 1] };
}

function PeriodPage({ world, period }: { world: World; period: Period }) {
  const base = `/lore/${world.slug}`;
  const i = world.periods.indexOf(period);
  const prev = world.periods[i - 1];
  const next = world.periods[i + 1];
  return (
    <>
      <PageHeader eyebrow={period.era || world.title} title={period.title}>
        {period.summary}
      </PageHeader>
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {period.body && (
          <article className="panel mx-auto mb-10 max-w-3xl p-6 sm:p-10">
            <Markdown>{period.body}</Markdown>
          </article>
        )}
        {period.sections.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2">
            {period.sections.map(s => <EntryCard key={s.slug} entry={s} to={`${base}/${period.slug}/${s.slug}`} icon={false} />)}
          </div>
        ) : (
          <div className="panel mx-auto max-w-xl p-10 text-center">
            <p className="font-display uppercase tracking-[0.2em] text-silver-300">The chronicle of this age is yet to be written</p>
          </div>
        )}
        <ModulesHere modules={modulesFor(world.slug, period.slug)} title="Modules set in this age" />
      </div>
      <PageNav
        prev={prev && [`${base}/${prev.slug}`, prev.title]}
        next={next && [`${base}/${next.slug}`, next.title]}
        up={[base, world.title]}
      />
    </>
  );
}

/**
 * A chapter, a section, or a sub-page of either. `base` is the parent's address, `siblings` the
 * parent's list of pages; sub-pages of this page (if it is a folder) show as cards under its text.
 */
function ChapterPage({ chapter, siblings, base, up, eyebrow }: { chapter: Entry; siblings: Entry[]; base: string; up: string; eyebrow: string }) {
  const { prev, next } = neighbours(siblings, chapter);
  const here = `${base}/${chapter.slug}`;
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={chapter.title}>
        {chapter.summary}
      </PageHeader>
      {chapter.body && (
        <article className="panel mx-4 max-w-3xl p-6 sm:mx-auto sm:p-10">
          <Markdown>{chapter.body}</Markdown>
        </article>
      )}
      {chapter.children.length > 0 && (
        <div className={`mx-auto grid max-w-5xl gap-6 px-4 sm:grid-cols-2 sm:px-6 ${chapter.body ? 'mt-10' : ''}`}>
          {chapter.children.map(c => <EntryCard key={c.slug} entry={c} to={`${here}/${c.slug}`} icon={false} />)}
        </div>
      )}
      <PageNav
        prev={prev && [`${base}/${prev.slug}`, prev.title]}
        next={next && [`${base}/${next.slug}`, next.title]}
        up={[base, up]}
      />
    </>
  );
}

/**
 * /lore/:world/:slug is either a period (e.g. an Aeontide) or a general chapter;
 * /lore/:world/:period/:section is a section within a period, or a sub-page of a chapter;
 * /lore/:world/:period/:section/:sub is a sub-page of a section.
 */
export default function LoreChapter() {
  const { world: worldSlug, chapter: slug, section: sectionSlug, sub: subSlug } = useParams();
  const world = WORLDS.find(w => w.slug === worldSlug);
  if (!world) return <NotFound />;
  const worldBase = `/lore/${world.slug}`;
  const find = (list: Entry[], s?: string) => list.find(e => e.slug === s && hasPage(e));

  const period = world.periods.find(p => p.slug === slug);
  if (period) {
    if (!sectionSlug) return <PeriodPage world={world} period={period} />;
    const section = find(period.sections, sectionSlug);
    if (!section) return <NotFound />;
    const periodBase = `${worldBase}/${period.slug}`;
    const eyebrow = [period.era, period.title].filter(Boolean).join(' · ');
    if (!subSlug) return <ChapterPage chapter={section} siblings={period.sections} base={periodBase} up={period.title} eyebrow={eyebrow} />;
    const sub = find(section.children, subSlug);
    return sub
      ? <ChapterPage chapter={sub} siblings={section.children} base={`${periodBase}/${section.slug}`} up={section.title} eyebrow={`${eyebrow} · ${section.title}`} />
      : <NotFound />;
  }
  if (subSlug) return <NotFound />;
  const chapter = find(world.chapters, slug);
  if (!chapter) return <NotFound />;
  if (!sectionSlug) return <ChapterPage chapter={chapter} siblings={world.chapters} base={worldBase} up={world.title} eyebrow={world.title} />;
  const sub = find(chapter.children, sectionSlug);
  return sub
    ? <ChapterPage chapter={sub} siblings={chapter.children} base={`${worldBase}/${chapter.slug}`} up={chapter.title} eyebrow={`${world.title} · ${chapter.title}`} />
    : <NotFound />;
}
