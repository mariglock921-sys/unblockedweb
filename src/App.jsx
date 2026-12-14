import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { CatalogModal } from './components/CatalogModal.jsx';
import { CoverVisual } from './components/CoverVisual.jsx';
import { IframeStage } from './components/IframeStage.jsx';

const STORAGE_KEY = 'arcadedeck_catalog_v1';
const NAV_CATEGORIES = ['All', 'Games', 'Music', 'Video', 'Chat'];

export default function App() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState('catalog');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showCatalogModal, setShowCatalogModal] = useState(false);

  const loadDefaultCatalog = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/catalog.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const sorted = [...(data.items || [])].sort((a, b) => a.sortOrder - b.sortOrder);
      setItems(sorted);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    } catch {
      setLoadError('Could not load catalog.json.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems([...parsed].sort((a, b) => a.sortOrder - b.sortOrder));
          setLoading(false);
          return;
        }
      } catch {
        // Fall back to fetch
      }
    }
    loadDefaultCatalog();
  }, []);

  const handleUpdateItems = (next) => {
    const sorted = [...next].sort((a, b) => a.sortOrder - b.sortOrder);
    setItems(sorted);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    if (selectedItem) {
      const refreshed = sorted.find((i) => i.id === selectedItem.id) || null;
      setSelectedItem(refreshed);
    }
  };

  const handleResetDefault = () => {
    localStorage.removeItem(STORAGE_KEY);
    loadDefaultCatalog();
  };

  const visibleItems = useMemo(() => {
    const filtered = items.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.subgenre.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortMode === 'title') return a.title.localeCompare(b.title);
      if (sortMode === 'category') {
        const catCmp = a.category.localeCompare(b.category);
        return catCmp !== 0 ? catCmp : a.sortOrder - b.sortOrder;
      }
      return a.sortOrder - b.sortOrder;
    });
  }, [items, activeCategory, searchQuery, sortMode]);

  const spotlightItem = useMemo(
    () => items.find((i) => i.id === 'pulse-fm') || items[0] || null,
    [items]
  );

  return (
    <div className="min-h-screen bg-[#0E1116] text-[#F1F5F9]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#232B38] bg-[#0E1116]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setSelectedItem(null);
              setActiveCategory('All');
            }}
            className="font-display text-lg font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#3B82F6]"
          >
            ArcadeDeck
          </button>

          <nav aria-label="Catalog categories" className="hidden md:flex items-center gap-6">
            {NAV_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat);
                    setSelectedItem(null);
                  }}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#3B82F6] text-[#F1F5F9]'
                      : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setShowCatalogModal(true)}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#60A5FA]"
            >
              Catalog JSON
            </button>
          </div>
        </div>
      </header>

      {selectedItem ? (
        <main>
          <IframeStage
            activeItem={selectedItem}
            allItems={items}
            onSelect={(item) => setSelectedItem(item)}
            onBack={() => setSelectedItem(null)}
          />
        </main>
      ) : (
        <main className="mx-auto flex max-w-[1400px] flex-col gap-10 px-4 py-8 sm:px-6">
          {/* Editorial Spotlight */}
          {spotlightItem && (
            <section className="grid grid-cols-1 items-stretch gap-6 rounded-2xl border border-[#232B38] bg-[#151A22] p-6 lg:grid-cols-12 lg:p-8">
              <div className="flex flex-col justify-center gap-4 lg:col-span-6">
                <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <span>Standalone HTML, JS &amp; CSS</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{items.length} Sorted Iframe Apps</span>
                </div>
                <h1 className="max-w-xl text-balance font-display text-3xl font-bold leading-tight text-[#F1F5F9] sm:text-4xl">
                  Play games, stream audio, watch loops, and chat in one iframe deck.
                </h1>
                <p className="max-w-xl text-[15px] leading-relaxed text-[#94A3B8]">
                  Every game and web app is built with standalone HTML, CSS, and JavaScript files
                  indexed and sorted in <code className="text-[#CBD5E1]">catalog.json</code>.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(items[0])}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                  >
                    Launch {items[0]?.title || 'First App'}
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(spotlightItem)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#27303F] bg-[#1C222D] px-4 py-2.5 text-sm font-semibold text-[#E2E8F0] transition-colors hover:bg-[#252D3B] whitespace-nowrap shrink-0"
                  >
                    Open {spotlightItem.title}
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#27303F] bg-[#0E1116] lg:col-span-6">
                <div className="aspect-video h-full w-full">
                  <CoverVisual item={spotlightItem} />
                </div>
              </div>
            </section>
          )}

          {/* Filter & Sort Toolbar */}
          <section className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-[#232B38] bg-[#151A22] p-1 md:hidden">
                {NAV_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeCategory === cat
                        ? 'bg-[#1C222D] text-white'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full justify-between">
                <div className="relative w-full max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter games, music, video, chat..."
                    aria-label="Filter catalog"
                    className="w-full rounded-lg border border-[#27303F] bg-[#151A22] py-2 pl-9 pr-3 text-sm text-[#F1F5F9] placeholder-[#64748B] outline-none focus:border-[#3B82F6]"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-[#94A3B8] tabular-nums">
                    {visibleItems.length} {visibleItems.length === 1 ? 'entry' : 'entries'}
                  </span>
                  <div className="flex items-center gap-1 rounded-lg border border-[#232B38] bg-[#151A22] p-1">
                    <button
                      type="button"
                      onClick={() => setSortMode('catalog')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        sortMode === 'catalog'
                          ? 'bg-[#1C222D] text-white'
                          : 'text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      JSON Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortMode('title')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        sortMode === 'title'
                          ? 'bg-[#1C222D] text-white'
                          : 'text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      Title A–Z
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortMode('category')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        sortMode === 'category'
                          ? 'bg-[#1C222D] text-white'
                          : 'text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      Category
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-72 animate-pulse rounded-xl border border-[#232B38] bg-[#151A22]"
                  />
                ))}
              </div>
            ) : loadError ? (
              <div className="rounded-xl border border-[#27303F] bg-[#151A22] p-8 text-center">
                <p className="text-sm text-[#F87171]">{loadError}</p>
                <button
                  type="button"
                  onClick={loadDefaultCatalog}
                  className="mt-4 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
                >
                  Retry Loading
                </button>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="rounded-xl border border-[#27303F] bg-[#151A22] p-10 text-center">
                <p className="text-sm text-[#94A3B8]">
                  No catalog entries match your current filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setSearchQuery('');
                  }}
                  className="mt-4 rounded-lg border border-[#27303F] bg-[#1C222D] px-4 py-2 text-xs font-semibold text-[#E2E8F0]"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleItems.map((item) => (
                  <article
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-[#232B38] bg-[#151A22] transition-colors hover:border-[#3B82F6]/60"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="flex flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-[#3B82F6]"
                    >
                      <div className="aspect-video w-full overflow-hidden border-b border-[#232B38] bg-[#0E1116]">
                        <CoverVisual
                          item={item}
                          className="transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-5">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                            {item.title}
                          </h2>
                          <span className="font-mono text-xs text-[#64748B] tabular-nums">
                            #{item.sortOrder}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.subgenre}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#CBD5E1]">
                          {item.description}
                        </p>
                        <div className="mt-auto pt-4 flex items-center justify-between text-xs font-semibold text-[#60A5FA]">
                          <span>Open in Iframe</span>
                          <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </div>
                      </div>
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      )}

      <footer className="mt-12 border-t border-[#232B38] py-6">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#64748B] sm:px-6">
          <span>ArcadeDeck · Standalone HTML, JS &amp; CSS Iframe Directory</span>
          <button
            type="button"
            onClick={() => setShowCatalogModal(true)}
            className="text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            Inspect &amp; Sort catalog.json
          </button>
        </div>
      </footer>

      {showCatalogModal && (
        <CatalogModal
          items={items}
          onClose={() => setShowCatalogModal(false)}
          onUpdateItems={handleUpdateItems}
          onResetDefault={handleResetDefault}
        />
      )}
    </div>
  );
}
