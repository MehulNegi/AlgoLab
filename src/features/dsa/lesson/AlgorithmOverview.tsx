import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AlgorithmRegistration } from '@/algorithms/registry';
import type { LanguageId } from '@/algorithms/languages';
import { curriculum, type CurriculumEntry, type DsaCategory } from '@/content/dsa';
import { entryPath } from '@/content/dsa-routes';
import { getAlgorithmLesson, type DiagramNode } from '@/content/lessons/sorting';
import { AlgorithmFacts } from '@/features/visualizer/ExecutionPanels';
import { detailSearch } from '../languagePreference';
import { ArrayCells, Walkthrough } from './Walkthrough';
import { KnowledgeCheck } from './KnowledgeCheck';
import './lesson.css';

const sections = [
  ['intuition', 'Intuition'],
  ['how-it-works', 'How it works'],
  ['walkthrough', 'Guided walkthrough'],
  ['complexity', 'Complexity'],
  ['trade-offs', 'Optimizations and trade-offs'],
  ['mistakes', 'Common mistakes'],
  ['knowledge-check', 'Knowledge check'],
] as const;

function TopicLinks({ ids, language }: { ids: readonly string[]; language: LanguageId }) {
  return (
    <ul className="lesson-topic-links">
      {ids.map((id) => {
        const topic = curriculum.find(({ entry }) => entry.id === id);
        return (
          topic && (
            <li key={id}>
              <Link
                className="text-link"
                to={
                  entryPath(topic.category, topic.entry) +
                  (topic.entry.kind === 'algorithm' ? detailSearch('overview', language) : '')
                }
              >
                {topic.entry.name} <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </li>
          )
        );
      })}
    </ul>
  );
}

function SplitDiagram({ node }: { node: DiagramNode }) {
  return (
    <li>
      <span>{node.label}</span>
      <ArrayCells values={node.values} />
      {node.children && (
        <ul>
          {node.children.map((child, index) => (
            <SplitDiagram key={index} node={child} />
          ))}
        </ul>
      )}
    </li>
  );
}

function Growth({ complexity }: { complexity: NonNullable<AlgorithmRegistration['complexity']> }) {
  const { best, worst } = complexity;
  if (best !== 'O(n)' || worst !== 'O(n²)') return null;
  return (
    <figure className="lesson-growth">
      <figcaption>Illustrative growth as input doubles</figcaption>
      <div className="lesson-growth-labels">
        <span>Best {best}</span>
        <span>Worst {worst}</span>
      </div>
      <ul aria-label="Relative growth factors from n equals 4">
        {[4, 8, 16].map((n) => (
          <li key={n}>
            <code>n = {n}</code>
            <div aria-label={`Best-case growth ${n / 4} times`}>
              <span
                className="lesson-growth-bar"
                style={{ width: `${(n / 64) * 100}%` }}
                aria-hidden="true"
              />
              <small>{n / 4}×</small>
            </div>
            <div aria-label={`Worst-case growth ${(n / 4) ** 2} times`}>
              <span
                className="lesson-growth-bar"
                style={{ width: `${(n / 16) ** 2 * 100}%` }}
                aria-hidden="true"
              />
              <small>{(n / 4) ** 2}×</small>
            </div>
          </li>
        ))}
      </ul>
      <p>
        Each curve starts at 1×. These factors illustrate growth and do not represent measured
        comparisons or runtimes.
      </p>
    </figure>
  );
}

export default function AlgorithmOverview({
  category,
  entry,
  registration,
  language,
}: {
  category: DsaCategory;
  entry: CurriculumEntry;
  registration?: AlgorithmRegistration;
  language: LanguageId;
}) {
  const lesson = getAlgorithmLesson(entry.id);
  const prerequisites = entry.prerequisites ?? [];
  if (!lesson || !registration) {
    return (
      <section className="panel dsa-detail-section" aria-labelledby="entry-overview">
        <h2 id="entry-overview">Overview</h2>
        <p>{entry.description}</p>
        {prerequisites.length > 0 && (
          <>
            <h3>Prerequisites</h3>
            <TopicLinks ids={prerequisites} language={language} />
          </>
        )}
        {!registration && (
          <p className="dsa-muted">Implementation and lesson materials are planned.</p>
        )}
        {registration?.complexity && <AlgorithmFacts entry={registration} />}
      </section>
    );
  }
  const path = entryPath(category, entry);
  const algorithms = category.entries.filter(({ kind }) => kind === 'algorithm');
  const current = algorithms.findIndex(({ id }) => id === entry.id);
  const neighbors = [
    { label: 'Previous algorithm', item: algorithms[current - 1], icon: ArrowLeft },
    { label: 'Next algorithm', item: algorithms[current + 1], icon: ArrowRight },
  ];

  return (
    <div className="lesson-layout">
      <div className="lesson-main">
        <p className="lesson-summary">{lesson.summary}</p>
        <section id="intuition">
          <h2>Intuition</h2>
          <p>{lesson.intuition}</p>
        </section>
        <section id="how-it-works">
          <h2>How it works</h2>
          <ol className="lesson-process">
            {lesson.steps.map(({ title, text }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
          <figure className="lesson-diagram">
            <figcaption>{lesson.diagram.title}</figcaption>
            {lesson.diagram.tree && (
              <ul className="lesson-split-diagram">
                <SplitDiagram node={lesson.diagram.tree} />
              </ul>
            )}
            {lesson.diagram.rows?.map(({ label, ...row }) => (
              <div className="lesson-diagram-row" key={label}>
                <span>{label}</span>
                <ArrayCells {...row} />
              </div>
            ))}
            <p>{lesson.diagram.caption}</p>
          </figure>
        </section>
        <section id="walkthrough">
          <h2>Guided walkthrough</h2>
          <Walkthrough registration={registration} walkthrough={lesson.walkthrough} />
          <Link
            className="text-link lesson-visualize-link"
            to={path + detailSearch('visualize', language)}
          >
            <Play size={15} aria-hidden="true" /> Continue in Visualize{' '}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </section>
        <section id="complexity">
          <h2>Complexity</h2>
          {lesson.complexity.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {registration.complexity && <Growth complexity={registration.complexity} />}
        </section>
        <section id="trade-offs">
          <h2>Optimizations and trade-offs</h2>
          <h3>Optimization in this implementation</h3>
          <p>{lesson.optimization}</p>
          <h3>Advantages</h3>
          <p>{lesson.advantages}</p>
          <h3>Limitations</h3>
          <p>{lesson.limitations}</p>
        </section>
        <section id="mistakes">
          <h2>Common mistakes</h2>
          <ul className="lesson-mistakes">
            {lesson.mistakes.map((mistake) => (
              <li key={mistake}>{mistake}</li>
            ))}
          </ul>
        </section>
        <section id="knowledge-check">
          <h2>Knowledge check</h2>
          <KnowledgeCheck questions={lesson.questions} />
        </section>
        <nav className="lesson-neighbors" aria-label="Algorithm sequence">
          {neighbors.map(
            ({ label, item, icon: Icon }) =>
              item && (
                <Link
                  key={label}
                  to={entryPath(category, item) + detailSearch('overview', language)}
                >
                  <span>
                    <Icon size={14} aria-hidden="true" /> {label}
                  </span>
                  <strong>{item.name}</strong>
                </Link>
              ),
          )}
        </nav>
      </div>
      <aside className="lesson-rail">
        <nav aria-label="On this page">
          <h2>On this page</h2>
          <ul>
            {sections.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <section aria-label="Complexity and properties">
          <h2>Complexity and properties</h2>
          <AlgorithmFacts entry={registration} />
        </section>
        {prerequisites.length > 0 && (
          <section aria-label="Prerequisites">
            <h2>Prerequisites</h2>
            <TopicLinks ids={prerequisites} language={language} />
          </section>
        )}
        <section aria-label="Related algorithms">
          <h2>Related algorithms</h2>
          <TopicLinks ids={lesson.related} language={language} />
        </section>
      </aside>
    </div>
  );
}
