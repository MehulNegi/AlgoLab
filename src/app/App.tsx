import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  ArrowUpRight,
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
import { Fragment, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { personal, resolveBreadcrumbs, searchNavigation, tools } from '@/app/navigation';
import { Navigation } from '@/app/SidebarNavigation';
import {
  isCategoryExpanded,
  readExpandedCategories,
  writeExpandedCategories,
} from '@/app/categoryExpansion';
import { bubbleSortTopic, curriculum, sortingCategory, type CategoryId } from '@/content/dsa';
import {
  entryPath,
  normalizePath,
  resolveDsaRoute,
  resolveLearningPath,
} from '@/content/dsa-routes';
import { DsaRoute } from '@/features/dsa/DsaPages';
import { Overview } from '@/features/overview/Overview';
import { useTheme } from '@/features/preferences/theme';
import { VisualizerWorkspace } from '@/features/visualizer/VisualizerWorkspace';
import { Placeholder, Settings } from '@/routes/pages';
import { Hint, IconButton } from '@/shared/ui/controls';
import { ModalContent } from '@/shared/ui/Modal';

const bubbleSortVisualizer = `${entryPath(sortingCategory, bubbleSortTopic)}?tab=visualize`;

function LegacyTopic() {
  const { pathname, search, hash } = useLocation();
  const target = normalizePath(pathname) === '/learn' ? '/dsa' : resolveLearningPath(pathname);
  return target ? (
    <Navigate replace to={{ pathname: target, search, hash }} />
  ) : (
    <Placeholder
      title="Topic not found"
      description="This topic is unavailable in the current curriculum."
      icon={FlaskConical}
      backTo="/dsa"
      backLabel="Back to the DSA Library"
    />
  );
}

function SearchDialog({ open, setOpen }: { open: boolean; setOpen: (open: boolean) => void }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const matches = searchNavigation(query);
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
          {matches.map(({ path, title, context }) => (
            <Link to={path} key={path} onClick={() => changeOpen(false)}>
              <span>
                {title}
                <small>{context}</small>
              </span>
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
  const activePath = normalizePath(pathname);
  const dsa = resolveDsaRoute(activePath);
  const activeCategory =
    dsa?.kind === 'category' || dsa?.kind === 'entry' ? dsa.category.id : undefined;
  const breadcrumbs = resolveBreadcrumbs(activePath);
  const title = breadcrumbs.at(-1)?.title;
  const [expandedCategories, setExpandedCategories] = useState(() => {
    try {
      return readExpandedCategories(window.localStorage);
    } catch {
      return ['sorting'] as CategoryId[];
    }
  });
  const [closedAt, setClosedAt] = useState<string>();

  useEffect(() => {
    try {
      writeExpandedCategories(window.localStorage, expandedCategories);
    } catch {
      /* storage is optional */
    }
  }, [expandedCategories]);

  function isExpanded(id: CategoryId) {
    return isCategoryExpanded(id, expandedCategories, activeCategory, activePath, closedAt);
  }

  function toggleCategory(id: CategoryId) {
    const closing = isExpanded(id);
    if (id === activeCategory) setClosedAt(closing ? activePath : undefined);
    setExpandedCategories((current) =>
      closing ? current.filter((value) => value !== id) : [...new Set([...current, id])],
    );
  }

  const navigationProps = { activeCategory, isExpanded, toggleCategory };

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
          <Navigation {...navigationProps} collapsed={collapsed} />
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
                <Navigation {...navigationProps} onNavigate={() => setMobileOpen(false)} />
              </ModalContent>
            </Dialog.Root>
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              {breadcrumbs.map(({ title, path }, index) => (
                <Fragment key={title}>
                  {index > 0 && <ChevronRight size={14} aria-hidden="true" />}
                  {path ? (
                    <Link to={path}>{title}</Link>
                  ) : (
                    <span aria-current={index === breadcrumbs.length - 1 ? 'page' : undefined}>
                      {title}
                    </span>
                  )}
                </Fragment>
              ))}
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
              <Route path="/dsa/*" element={<DsaRoute />} />
              <Route path="/learn/*" element={<LegacyTopic />} />
              <Route path="/visualizer" element={<Navigate replace to={bubbleSortVisualizer} />} />
              <Route path="/visualizer/demo" element={<VisualizerWorkspace />} />
              {tools
                .filter(({ path }) => path !== '/visualizer')
                .map((item) => (
                  <Route
                    key={item.path}
                    path={item.path}
                    element={<Placeholder {...item} category="Tools" />}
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
                            ? `0 of ${curriculum.length} topics completed`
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
