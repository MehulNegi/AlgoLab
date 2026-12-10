import { ArrowLeft, BookOpen, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { recordTopic } from '@/features/overview/recent';
import type { Theme } from '@/features/preferences/theme';

export function Placeholder({
  category,
  title,
  description,
  icon: Icon,
  detail,
}: {
  category?: string;
  title: string;
  description: string;
  icon: LucideIcon;
  detail?: string;
}) {
  return (
    <div className="placeholder-page">
      <span className="feature-icon">
        <Icon size={22} />
      </span>
      <header>
        {category && <p className="eyebrow">{category}</p>}
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      {detail && <p className="placeholder-status">{detail}</p>}
      <Link to="/" className="text-link">
        <ArrowLeft size={16} /> Back to overview
      </Link>
    </div>
  );
}

export function Topic({
  path,
  title,
  description,
  group,
}: {
  path: string;
  title: string;
  description: string;
  group: string;
}) {
  useEffect(() => {
    recordTopic(path);
  }, [path]);
  return (
    <Placeholder
      category={group}
      title={title}
      description={description}
      icon={BookOpen}
      detail="Lesson content is planned for a later phase."
    />
  );
}

export function Settings({ theme, toggleTheme }: { theme: Theme; toggleTheme: () => void }) {
  return (
    <div className="placeholder-page">
      <header>
        <p className="eyebrow">Personal</p>
        <h1>Settings</h1>
        <p>Manage your workspace preferences.</p>
      </header>
      <div className="panel setting-row">
        <div>
          <h2>Appearance</h2>
          <p>Current theme is {theme}.</p>
        </div>
        <button type="button" className="secondary-button" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          {theme === 'dark' ? 'Use light mode' : 'Use dark mode'}
        </button>
      </div>
    </div>
  );
}
