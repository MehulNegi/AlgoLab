import { ChevronRight, FlaskConical } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { categories, type CategoryId } from '@/content/dsa';
import { categoryPath, entryPath } from '@/content/dsa-routes';
import { categoryIcons } from '@/features/dsa/icons';
import { Hint } from '@/shared/ui/controls';
import { library, overview, personal, toolLinks } from './navigation';

interface NavigationProps {
  collapsed?: boolean;
  activeCategory?: string;
  isExpanded: (id: CategoryId) => boolean;
  toggleCategory: (id: CategoryId) => void;
  onNavigate?: () => void;
}

export function Navigation({
  collapsed = false,
  activeCategory,
  isExpanded,
  toggleCategory,
  onNavigate,
}: NavigationProps) {
  const links = (items: typeof personal) =>
    items.map(({ path, title, icon: Icon }) => {
      const link = (
        <NavLink end to={path} className="nav-link" aria-label={title} onClick={onNavigate}>
          <Icon size={17} aria-hidden="true" />
          <span>{title}</span>
        </NavLink>
      );
      return collapsed ? (
        <Hint key={path} label={title} side="right">
          {link}
        </Hint>
      ) : (
        <div key={path}>{link}</div>
      );
    });

  return (
    <>
      <Link to="/" className="brand" aria-label="AlgoLab home" onClick={onNavigate}>
        <span className="brand-mark">
          <FlaskConical size={19} aria-hidden="true" />
        </span>
        <strong>AlgoLab</strong>
      </Link>
      <nav className="navigation" aria-label="Primary navigation">
        <div className="nav-section">
          <h2>General</h2>
          {links([overview, library])}
        </div>
        <div className="nav-section">
          <h2>Data Structures &amp; Algorithms</h2>
          {categories.map((category) => {
            const id = category.id;
            const Icon = categoryIcons[category.icon];
            const expanded = isExpanded(id);
            const path = categoryPath(category);
            const link = (
              <NavLink
                end
                to={path}
                aria-label={category.name}
                onClick={onNavigate}
                className={`nav-link ${activeCategory === id ? 'section-active' : ''}`}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{category.name}</span>
              </NavLink>
            );
            if (collapsed)
              return (
                <Hint key={id} label={category.name} side="right">
                  {link}
                </Hint>
              );
            return (
              <div key={id}>
                <div className="nav-category-row">
                  {link}
                  <button
                    type="button"
                    aria-label={`${expanded ? 'Collapse' : 'Expand'} ${category.name}`}
                    className="nav-category-toggle"
                    aria-expanded={expanded}
                    onClick={() => toggleCategory(id)}
                  >
                    <ChevronRight size={15} aria-hidden="true" />
                  </button>
                </div>
                {expanded && (
                  <div className="topic-branches">
                    {category.entries.map((entry) => (
                      <NavLink
                        end
                        to={entryPath(category, entry)}
                        className="topic-link"
                        key={entry.id}
                        onClick={onNavigate}
                      >
                        {entry.name}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="nav-section">
          <h2>Tools</h2>
          {links(toolLinks)}
        </div>
        <div className="nav-section">
          <h2>Personal</h2>
          {links(personal)}
        </div>
      </nav>
    </>
  );
}
