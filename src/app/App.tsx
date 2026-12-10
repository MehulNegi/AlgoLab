import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { overview, personal, tools } from '@/app/navigation';
import { learningGroups, topics } from '@/content/topics';
import { Overview } from '@/features/overview/Overview';
import { useTheme } from '@/features/preferences/theme';
import { VisualizerWorkspace } from '@/features/visualizer/VisualizerWorkspace';
import { Placeholder, Settings, Topic } from '@/routes/pages';
import { Hint, IconButton } from '@/shared/ui/controls';
import { ModalContent } from '@/shared/ui/Modal';

const workspace = [overview, ...tools];
const entries = [...workspace, ...topics, ...personal];

function Navigation({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const { pathname } = useLocation();
  const activePath = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const [learningOpen, setLearningOpen] = useState(true);
  const links = (items: typeof workspace) =>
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
  const firstTopic = topics[0].path;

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
          <h2>Workspace</h2>
          {links(workspace)}
        </div>
        <div className="nav-section">
          <h2>Learn</h2>
          {collapsed ? (
            <Hint label="Learning topics" side="right">
              <Link
                to={firstTopic}
                className={`nav-link ${activePath.startsWith('/learn/') ? 'section-active' : ''}`}
                aria-label="Learning topics"
              >
                <BookOpen size={17} />
              </Link>
            </Hint>
          ) : (
            <>
              <button
                type="button"
                className="nav-link learning-toggle"
                aria-expanded={learningOpen}
                onClick={() => setLearningOpen(!learningOpen)}
              >
                <BookOpen size={17} />
                <span>Learning Topics</span>
                {learningOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
              {learningOpen && (
                <div className="topic-branches">
                  {learningGroups.map(({ name, topics: groupTopics }, index) => (
                    <details
                      key={name}
                      open={
                        index === 0 ||
                        groupTopics.some(({ path }) => path === activePath) ||
                        undefined
                      }
                    >
                      <summary>
                        {name}
                        <ChevronRight size={13} aria-hidden="true" />
                      </summary>
                      {groupTopics.map(({ title, path }) => (
                        <NavLink className="topic-link" to={path} key={path} onClick={onNavigate}>
                          {title}
                        </NavLink>
                      ))}
                    </details>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        <div className="nav-section">
          <h2>Personal</h2>
          {links(personal)}
        </div>
      </nav>
    </>
  );
}

function SearchDialog({ open, setOpen }: { open: boolean; setOpen: (open: boolean) => void }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const matches = entries.filter(({ title }) =>
    title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function changeOpen(next: boolean) {
    setQuery('');
    setOpen(next);
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>
        <button
          className="search-trigger"
          aria-label="Search AlgoLab"
          aria-keyshortcuts="Control+K Meta+K"
        >
          <Search size={16} />
          <span>Search AlgoLab…</span>
          <kbd>Ctrl / ⌘ K</kbd>
        </button>
      </Dialog.Trigger>
      <ModalContent className="search-modal">
        <Dialog.Title className="sr-only">Search AlgoLab</Dialog.Title>
        <Dialog.Description className="sr-only">
          Find a workspace page or learning topic.
        </Dialog.Description>
        <div className="search-input">
          <Search size={19} aria-hidden="true" />
          <input
            aria-label="Search pages and topics"
            placeholder="Search pages and topics…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                !event.nativeEvent.isComposing &&
                query.trim() &&
                matches[0]
              ) {
                navigate(matches[0].path);
                changeOpen(false);
              }
            }}
          />
          <Dialog.Close className="icon-button" aria-label="Close search">
            <X size={17} />
          </Dialog.Close>
        </div>
        <div className="search-results">
          {matches.map(({ path, title }) => (
            <Link to={path} key={path} onClick={() => changeOpen(false)}>
              {title}
              <ArrowUpRight size={15} />
            </Link>
          ))}
          {!matches.length && <p role="status">No matching pages or topics.</p>}
        </div>
      </ModalContent>
    </Dialog.Root>
  );
}

export function App() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const activePath = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const current = entries.find(({ path }) => path === activePath);
  const title = current?.title ?? 'Page not found';
  const category =
    current && 'group' in current
      ? 'Learn'
      : personal.some(({ path }) => path === activePath)
        ? 'Personal'
        : 'Workspace';

  useEffect(() => {
    document.title = `${title} · AlgoLab`;
  }, [title]);

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !mobileOpen) {
        event.preventDefault();
        setSearchOpen((isOpen) => !isOpen);
      }
    }
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [mobileOpen]);

  return (
    <Tooltip.Provider delayDuration={200}>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <div className={`shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <aside className="sidebar">
          <Navigation collapsed={collapsed} />
          <div className="sidebar-footer">
            <Hint label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} side="right">
              <button
                type="button"
                className="nav-link"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={() => setCollapsed(!collapsed)}
              >
                {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
                <span>Collapse sidebar</span>
              </button>
            </Hint>
          </div>
        </aside>
        <div className="workspace">
          <header className="topbar">
            <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
              <Dialog.Trigger asChild>
                <button className="icon-button mobile-menu" aria-label="Open navigation">
                  <Menu size={20} />
                </button>
              </Dialog.Trigger>
              <ModalContent className="mobile-drawer">
                <Dialog.Title className="sr-only">AlgoLab navigation</Dialog.Title>
                <Dialog.Description className="sr-only">
                  Browse workspace, learning, and personal pages.
                </Dialog.Description>
                <Dialog.Close className="icon-button drawer-close" aria-label="Close navigation">
                  <X size={18} />
                </Dialog.Close>
                <Navigation onNavigate={() => setMobileOpen(false)} />
              </ModalContent>
            </Dialog.Root>
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              <span>{category}</span>
              <ChevronRight size={14} aria-hidden="true" />
              <span aria-current="page">{title}</span>
            </nav>
            <div className="topbar-actions">
              <SearchDialog open={searchOpen} setOpen={setSearchOpen} />
              <IconButton
                label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                onClick={toggleTheme}
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </IconButton>
            </div>
          </header>
          <main className="main-content" id="main-content" tabIndex={-1}>
            <Routes>
              <Route index element={<Overview />} />
              {tools.map((item) => (
                <Route
                  key={item.path}
                  path={item.path}
                  element={
                    item.path === '/visualizer' ? (
                      <VisualizerWorkspace />
                    ) : (
                      <Placeholder {...item} category="Workspace" />
                    )
                  }
                />
              ))}
              {topics.map((item) => (
                <Route
                  key={item.path}
                  path={item.path}
                  element={<Topic key={item.path} {...item} />}
                />
              ))}
              {personal.map((item) => (
                <Route
                  key={item.path}
                  path={item.path}
                  element={
                    item.path === '/settings' ? (
                      <Settings theme={theme} toggleTheme={toggleTheme} />
                    ) : (
                      <Placeholder
                        {...item}
                        category="Personal"
                        detail={
                          item.path === '/progress'
                            ? `0 of ${topics.length} topics completed`
                            : 'No bookmarks yet'
                        }
                      />
                    )
                  }
                />
              ))}
              <Route
                path="*"
                element={
                  <Placeholder
                    title="Page not found"
                    description="This page isn’t part of the AlgoLab workspace."
                    icon={FlaskConical}
                  />
                }
              />
            </Routes>
          </main>
        </div>
      </div>
    </Tooltip.Provider>
  );
}
