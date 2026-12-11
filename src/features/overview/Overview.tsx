import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Circle,
  Clock3,
  Layers3,
  Map,
  Play,
  Route,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { tools } from '@/app/navigation';
import { categories, curriculum } from '@/content/dsa';
import { categoryPath, entryPath, resolveDsaRoute } from '@/content/dsa-routes';
import { readRecent } from './recent';

const firstTopic = { path: '/dsa', title: 'DSA Library', group: 'Curriculum' };
const toolSummaries = [
  'Inspect execution one step at a time.',
  'Explore operations and internal state.',
  'Write and test your implementations.',
  'Compare behavior and complexity.',
];

export function Overview() {
  const recent = readRecent().map((path) => {
    const route = resolveDsaRoute(path);
    if (route?.kind === 'entry')
      return { path, title: route.entry.name, group: route.category.name };
    if (route?.kind === 'category') return { path, title: route.category.name, group: 'Category' };
    return firstTopic;
  });
  const nextTopic = recent[0] ?? firstTopic;

  return (
    <div className="overview">
      <section className="welcome" aria-labelledby="welcome-title">
        <div className="welcome-copy">
          <p className="eyebrow">
            <Route size={15} /> DSA workspace
          </p>
          <h1 id="welcome-title">Welcome to AlgoLab</h1>
          <p>Build your understanding of data structures and algorithms, one topic at a time.</p>
          <div className="welcome-actions">
            <Link to={nextTopic.path} className="primary-button">
              {recent.length ? 'Resume learning' : 'Start learning'}
              <ArrowRight size={16} />
            </Link>
            <a href="#roadmap" className="secondary-button">
              View roadmap
              <ArrowDown size={15} />
            </a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="tree-figure">
            <div className="tree-root">A</div>
            <div className="tree-connector" />
            <div className="tree-children">
              <span>B</span>
              <span>C</span>
            </div>
            <div className="tree-leaf-connectors">
              <i />
              <i />
            </div>
            <div className="tree-leaves">
              <span>D</span>
              <span>E</span>
              <span>F</span>
              <span>G</span>
            </div>
          </div>
        </div>
      </section>

      <div className="overview-columns">
        <div className="overview-stack">
          <section aria-labelledby="continue-title">
            <h2 className="section-title" id="continue-title">
              <BookOpen size={18} /> Continue Learning
            </h2>
            <Link className="panel continue-panel" to={nextTopic.path}>
              <span className="feature-icon">
                <Layers3 size={21} />
              </span>
              <span className="row-copy">
                <strong>{nextTopic.title}</strong>
                <small>
                  {nextTopic.group} · {recent.length ? 'Last explored' : 'Start here'}
                </small>
              </span>
              <span className="row-action">
                <Play size={14} /> Open topic
              </span>
            </Link>
          </section>

          <section id="roadmap" aria-labelledby="roadmap-title">
            <h2 className="section-title" id="roadmap-title">
              <Map size={18} /> DSA Learning Roadmap
            </h2>
            <p className="section-description">
              Explore the curriculum from fundamentals to advanced techniques.
            </p>
            <div className="panel roadmap">
              {categories.map((category, index) => (
                <details key={category.id} open={index === 0 || undefined}>
                  <summary>
                    <span className="roadmap-number">{String(index + 1).padStart(2, '0')}</span>
                    <strong>{category.name}</strong>
                    <small>{category.entries.length} topics</small>
                    <ArrowDown className="roadmap-chevron" size={15} aria-hidden="true" />
                  </summary>
                  <div className="topic-chips">
                    <Link to={categoryPath(category)}>
                      <ArrowRight size={12} /> Browse category
                    </Link>
                    {category.entries.map((entry) => (
                      <Link key={entry.id} to={entryPath(category, entry)}>
                        <Circle size={9} />
                        {entry.name}
                      </Link>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </section>

          <section aria-labelledby="tools-title">
            <h2 className="section-title" id="tools-title">
              <Layers3 size={18} /> Workspace Tools
            </h2>
            <div className="panel tools-panel">
              {tools.map(({ icon: Icon, path, title }, index) => (
                <Link key={path} to={path}>
                  <Icon size={18} />
                  <span className="row-copy">
                    <strong>{title}</strong>
                    <small>{toolSummaries[index]}</small>
                  </span>
                  <ArrowUpRight size={15} />
                </Link>
              ))}
            </div>
          </section>
        </div>

        <aside className="overview-stack" aria-label="Learning activity">
          <section className="panel activity-panel" aria-labelledby="progress-title">
            <h2 id="progress-title">
              <Target size={17} /> Learning Progress
            </h2>
            <div className="progress-value">
              0<span> / {curriculum.length}</span>
            </div>
            <p>Topics completed</p>
            <progress value={0} max={curriculum.length} aria-label="Topics completed" />
            <div className="progress-caption">
              <span>Curriculum completion</span>
              <span>0%</span>
            </div>
            <Link className="text-link" to="/progress">
              View progress
              <ArrowRight size={14} />
            </Link>
          </section>
          <section className="panel activity-panel" aria-labelledby="topics-title">
            <h2 id="topics-title">
              <Layers3 size={17} /> Topic Overview
            </h2>
            <dl className="topic-counts">
              <div>
                <dt>Categories</dt>
                <dd>{categories.length}</dd>
              </div>
              <div>
                <dt>Available topics</dt>
                <dd>{curriculum.length}</dd>
              </div>
            </dl>
          </section>
          <section className="panel activity-panel" aria-labelledby="recent-title">
            <h2 id="recent-title">
              <Clock3 size={17} /> Recently Explored
            </h2>
            {recent.length ? (
              <ul className="recent-list">
                {recent.map(({ path, title }) => (
                  <li key={path}>
                    <Link to={path}>
                      {title}
                      <ArrowUpRight size={14} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="recent-empty">Topics you open will appear here.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
