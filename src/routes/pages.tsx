import { ArrowLeft, Moon, Sun, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Theme } from '@/features/preferences/theme';

export function Placeholder({
  category,
  title,
  description,
  icon: Icon,
  detail,
  backTo = '/',
  backLabel = 'Back to overview',
}: {
  category?: string;
  title: string;
  description: string;
  icon: LucideIcon;
  detail?: string;
  backTo?: string;
  backLabel?: string;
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
      <Link to={backTo} className="text-link">
        <ArrowLeft size={16} /> {backLabel}
      </Link>
    </div>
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
