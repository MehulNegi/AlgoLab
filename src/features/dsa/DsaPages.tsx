import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, FlaskConical, LibraryBig } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  categories,
  curriculum,
  kindTitles,
  type CurriculumEntry,
  type DsaCategory,
} from '@/content/dsa';
import {
  categoryPath,
  detailTabs,
  entryPath,
  resolveDetailTab,
  resolveDsaRoute,
} from '@/content/dsa-routes';
import {
  algorithmRegistry,
  getImplementation,
  implementationMessage,
  type AlgorithmSource,
  type LanguageImplementation,
} from '@/algorithms/registry';
import { languages, parseLanguage, type LanguageId } from '@/algorithms/languages';
import {
  detailSearch,
  readPreferredLanguage,
  resolveDetailLanguage,
  writePreferredLanguage,
} from './languagePreference';
import { recordTopic } from '@/features/overview/recent';
import { AlgorithmFacts, SourcePanel } from '@/features/visualizer/ExecutionPanels';
import type { SourceView } from '@/features/visualizer/source';
import { VisualizerWorkspace } from '@/features/visualizer/VisualizerWorkspace';
import { Placeholder } from '@/routes/pages';
import { executableEntry, implementationProgress } from './catalogue';
import { categoryIcons } from './icons';
import './dsa.css';

function CategoryIcon({ category }: { category: DsaCategory }) {
  const Icon = categoryIcons[category.icon];
  return (
    <span className="dsa-icon">
      <Icon size={19} aria-hidden="true" />
    </span>
  );
}

function ImplementationSummary({ category }: { category: DsaCategory }) {
  const { implemented, total } = implementationProgress(category);
  if (!total) return <span className="dsa-muted">Structures and techniques</span>;
  const label = `${implemented} of ${total} algorithms implemented`;
  return (
    <div className="dsa-implementation">
      <progress aria-label={label} value={implemented} max={total} />
      <span>{label}</span>
    </div>
  );
}

function Library() {
  return (
    <div className="dsa-page">
      <header className="dsa-heading">
        <div>
          <p className="eyebrow">
            <LibraryBig size={15} aria-hidden="true" /> Curriculum
          </p>
          <h1>DSA Library</h1>
          <p>Explore algorithms, data structures, and problem-solving techniques by category.</p>
        </div>
        <div className="dsa-library-counts">
          <div>
            <strong>{categories.length}</strong>
            <span>Categories</span>
          </div>
          <div>
            <strong>{curriculum.length}</strong>
            <span>Topics</span>
          </div>
          <div>
            <strong>{curriculum.filter(({ entry }) => executableEntry(entry)).length}</strong>
            <span>Implemented</span>
          </div>
        </div>
      </header>
      <ul className="dsa-category-grid" aria-label="DSA categories">
        {categories.map((category) => (
          <li key={category.id}>
            <Link to={categoryPath(category)} className="panel dsa-category-card">
              <div className="dsa-card-heading">
                <CategoryIcon category={category} />
                <h2>{category.name}</h2>
                <ArrowUpRight size={16} aria-hidden="true" />
              </div>
              <p>{category.description}</p>
              <p className="dsa-topic-preview">
                {category.entries.map(({ name }) => name).join(' · ')}
              </p>
              <footer>
                <span>{category.entries.length} topics</span>
                <ImplementationSummary category={category} />
              </footer>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/visualizer/demo" className="text-link">
        Open synthetic trace demo <ArrowRight size={15} />
      </Link>
    </div>
  );
}

function CategoryPage({ category }: { category: DsaCategory }) {
  return (
    <div className="dsa-page">
      <header className="dsa-heading">
        <div>
          <CategoryIcon category={category} />
          <h1>{category.name}</h1>
          <p>{category.description}</p>
        </div>
        {category.entries.some(({ kind }) => kind === 'data-structure') && (
          <Link to="/structures" className="secondary-button">
            Data Structure Playground <ArrowUpRight size={15} />
          </Link>
        )}
      </header>
      <section className="panel dsa-entry-list" aria-labelledby="category-entries">
        <header>
          <h2 id="category-entries">Topics in {category.name}</h2>
          <ImplementationSummary category={category} />
        </header>
        <ul>
          {category.entries.map((entry) => (
            <li key={entry.id}>
              <Link to={entryPath(category, entry)}>
                <span>
                  <strong>{entry.name}</strong>
                  <small>{entry.description}</small>
                </span>
                <span className="dsa-kind">{kindTitles[entry.kind]}</span>
                <span className={executableEntry(entry) ? 'dsa-implemented' : 'dsa-muted'}>
                  {executableEntry(entry) ? 'Implemented' : 'Planned'}
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function CodeSection({
  source,
  implementation,
}: {
  source?: AlgorithmSource;
  implementation?: LanguageImplementation;
}) {
  const [view, setView] = useState<SourceView>('algorithm');
  if (!source)
    return (
      <p className="dsa-empty">
        {implementation
          ? (implementationMessage(implementation) ??
            'Source code is unavailable for this language.')
          : 'Source code is planned for this topic.'}
      </p>
    );
  return (
    <div className="panel dsa-code">
      <SourcePanel source={source} view={view} setView={setView} />
    </div>
  );
}

function LanguageSelection({
  implementation,
  select,
}: {
  implementation: LanguageImplementation;
  select: (language: LanguageId) => void;
}) {
  return (
    <div className="dsa-language-toolbar">
      <label>
        Language
        <select
          value={implementation.language}
          onChange={(event) => {
            const language = parseLanguage(event.currentTarget.value);
            if (language) select(language);
          }}
        >
          {Object.entries(languages).map(([id, name]) => (
            <option value={id} key={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <span className={implementation.status === 'implemented' ? 'dsa-implemented' : 'dsa-muted'}>
        {implementation.status === 'implemented'
          ? 'Implementation available'
          : 'Implementation planned'}
      </span>
      <span
        className={implementation.runtime.status === 'available' ? 'dsa-implemented' : 'dsa-muted'}
        title={
          implementation.runtime.status === 'unavailable'
            ? implementation.runtime.reason
            : undefined
        }
      >
        {implementation.runtime.status === 'available'
          ? 'Runtime available'
          : 'Runtime unavailable'}
      </span>
    </div>
  );
}

function EntryPage({ category, entry }: { category: DsaCategory; entry: CurriculumEntry }) {
  const { search } = useLocation();
  const navigate = useNavigate();
  const [preferred, setPreferred] = useState(() => {
    try {
      return readPreferredLanguage(window.localStorage);
    } catch {
      return 'typescript' as const;
    }
  });
  const language = resolveDetailLanguage(search, preferred);
  const algorithm = entry.kind === 'algorithm' ? algorithmRegistry.get(entry.id) : undefined;
  const implementation =
    entry.kind === 'algorithm' ? getImplementation(algorithm, language) : undefined;
  const selected = resolveDetailTab(new URLSearchParams(search).get('tab'));
  const registration = executableEntry(entry);
  const implementedLanguages =
    registration?.implementations.filter(({ status }) => status === 'implemented').length ?? 0;
  const path = entryPath(category, entry);
  function selectLanguage(next: LanguageId) {
    setPreferred(next);
    try {
      writePreferredLanguage(window.localStorage, next);
    } catch {
      /* Local storage is optional. */
    }
    navigate({ pathname: path, search: detailSearch(selected, next) });
  }
  const prerequisites = curriculum.filter(({ entry: item }) =>
    entry.prerequisites?.includes(item.id),
  );

  return (
    <div
      className={`dsa-page dsa-detail ${selected === 'visualize' && algorithm ? 'dsa-detail-visualize' : ''}`}
    >
      <header className="dsa-heading">
        <div>
          <p className="eyebrow">{kindTitles[entry.kind]}</p>
          <h1>{entry.name}</h1>
          <p>
            {category.name}
            {registration ? ` · ${registration.difficulty}` : ''}
          </p>
        </div>
        <span className={registration ? 'dsa-implemented' : 'dsa-muted'}>
          {registration
            ? `Implemented in ${implementedLanguages} ${implementedLanguages === 1 ? 'language' : 'languages'}`
            : 'Planned'}
        </span>
      </header>
      <nav className="dsa-detail-tabs" aria-label={`${entry.name} sections`}>
        {detailTabs.map((tab) => (
          <Link
            key={tab}
            to={`${path}${detailSearch(tab, entry.kind === 'algorithm' ? language : undefined)}`}
            aria-current={selected === tab ? 'page' : undefined}
          >
            {tab[0].toUpperCase() + tab.slice(1)}
          </Link>
        ))}
      </nav>
      {(selected === 'code' || selected === 'visualize') && implementation && (
        <LanguageSelection implementation={implementation} select={selectLanguage} />
      )}
      {selected === 'overview' && (
        <div className="dsa-overview-columns">
          <section className="panel dsa-detail-section" aria-labelledby="entry-overview">
            <h2 id="entry-overview">Overview</h2>
            <p>{entry.description}</p>
            {prerequisites.length > 0 && (
              <>
                <h3>Prerequisites</h3>
                <ul>
                  {prerequisites.map(({ category, entry }) => (
                    <li key={entry.id}>
                      <Link className="text-link" to={entryPath(category, entry)}>
                        {entry.name} <ArrowRight size={14} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {!registration && (
              <p className="dsa-muted">Implementation and lesson materials are planned.</p>
            )}
          </section>
          {registration?.complexity && (
            <section className="panel dsa-detail-section" aria-labelledby="entry-complexity">
              <h2 id="entry-complexity">Complexity and properties</h2>
              <AlgorithmFacts entry={registration} />
            </section>
          )}
        </div>
      )}
      {selected === 'visualize' &&
        (algorithm ? (
          <VisualizerWorkspace algorithmId={algorithm.id} language={language} />
        ) : (
          <div className="dsa-empty">
            <p>Visualization is planned for this topic.</p>
            {implementation && (
              <>
                <p>{implementationMessage(implementation)}</p>
                <button type="button" className="secondary-button" disabled>
                  Run algorithm
                </button>
              </>
            )}
            {entry.kind === 'data-structure' && (
              <Link className="text-link" to="/structures">
                Data Structure Playground <ArrowRight size={15} />
              </Link>
            )}
          </div>
        ))}
      {selected === 'code' && (
        <CodeSection
          key={language}
          source={implementation?.source}
          implementation={implementation}
        />
      )}
      {selected === 'practice' &&
        (entry.practice?.length ? (
          <section className="panel dsa-entry-list" aria-labelledby="practice-title">
            <header>
              <h2 id="practice-title">Curated problems</h2>
            </header>
            <ul>
              {entry.practice.map((problem) => (
                <li key={problem.href}>
                  <a href={problem.href} target="_blank" rel="noreferrer">
                    <span>
                      <strong>{problem.title}</strong>
                      <small>{problem.description}</small>
                    </span>
                    <span className="dsa-muted">{problem.provider}</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <p className="dsa-empty">Practice problems are planned for this topic.</p>
        ))}
    </div>
  );
}

export function DsaRoute() {
  const { pathname } = useLocation();
  const route = resolveDsaRoute(pathname);
  const visit =
    route?.kind === 'entry'
      ? entryPath(route.category, route.entry)
      : route?.kind === 'category'
        ? categoryPath(route.category)
        : undefined;
  useEffect(() => {
    if (visit) recordTopic(visit);
  }, [visit]);
  if (route?.kind === 'library') return <Library />;
  if (route?.kind === 'category') return <CategoryPage category={route.category} />;
  if (route?.kind === 'entry')
    return <EntryPage key={route.entry.id} category={route.category} entry={route.entry} />;
  return (
    <Placeholder
      title="DSA page not found"
      description="This category or topic could not be found."
      icon={FlaskConical}
      backTo="/dsa"
      backLabel="Back to the DSA Library"
    />
  );
}
