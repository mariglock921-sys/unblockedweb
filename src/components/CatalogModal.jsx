import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Copy, Download, Plus, RotateCcw, Trash2, X } from 'lucide-react';

const CATEGORIES = ['Games', 'Music', 'Video', 'Chat'];

export const CatalogModal = ({
  items,
  onClose,
  onUpdateItems,
  onResetDefault,
}) => {
  const [tab, setTab] = useState('sort');
  const [copied, setCopied] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Games');
  const [subgenre, setSubgenre] = useState('');
  const [iframeSrc, setIframeSrc] = useState('');
  const [description, setDescription] = useState('');

  const sortedItems = [...items].sort((a, b) => a.sortOrder - b.sortOrder);

  const jsonPayload = JSON.stringify(
    {
      catalogVersion: '1.0',
      sortedBy: 'sortOrder',
      items: sortedItems,
    },
    null,
    2
  );

  const moveItem = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= sortedItems.length) return;
    const copy = [...sortedItems];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const reindexed = copy.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
    onUpdateItems(reindexed);
  };

  const removeItem = (id) => {
    const filtered = sortedItems
      .filter((item) => item.id !== id)
      .map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
    onUpdateItems(filtered);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!title.trim() || !iframeSrc.trim()) return;
    const newItem = {
      id: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
      sortOrder: sortedItems.length + 1,
      title: title.trim(),
      category,
      subgenre: subgenre.trim() || 'Custom Embed',
      description: description.trim() || 'Custom iframe entry added to catalog.',
      iframeSrc: iframeSrc.trim(),
      coverImage: '',
      allow: 'autoplay; encrypted-media; picture-in-picture',
      featured: false,
    };
    onUpdateItems([...sortedItems, newItem]);
    setTitle('');
    setSubgenre('');
    setIframeSrc('');
    setDescription('');
    setTab('sort');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some contexts
    }
  };

  const handleDownload = () => {
    const blob = new Blob([jsonPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'catalog.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-modal-title"
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#27303F] bg-[#151A22]">
        <div className="flex items-center justify-between border-b border-[#232B38] px-5 py-4">
          <div>
            <h2 id="catalog-modal-title" className="font-display text-lg font-bold text-[#F1F5F9]">
              Iframe Catalog JSON
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Reorder entries, register custom iframe URLs, or export catalog.json
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-[#94A3B8] transition-colors hover:bg-[#1C222D] hover:text-[#F1F5F9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 border-b border-[#232B38] px-5 py-2.5">
          <div className="flex items-center gap-1 rounded-lg bg-[#0E1116] p-1 border border-[#232B38]">
            <button
              type="button"
              onClick={() => setTab('sort')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'sort' ? 'bg-[#1C222D] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Sort Order
            </button>
            <button
              type="button"
              onClick={() => setTab('add')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'add' ? 'bg-[#1C222D] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Add Iframe
            </button>
            <button
              type="button"
              onClick={() => setTab('json')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'json' ? 'bg-[#1C222D] text-white' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              View JSON
            </button>
          </div>

          <button
            type="button"
            onClick={onResetDefault}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'sort' && (
            <div className="flex flex-col divide-y divide-[#232B38] rounded-lg border border-[#232B38] bg-[#11151C]">
              {sortedItems.map((item, idx) => (
                <div key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#60A5FA] tabular-nums">
                        #{item.sortOrder}
                      </span>
                      <span className="truncate text-sm font-semibold text-[#F1F5F9]">
                        {item.title}
                      </span>
                    </div>
                    <div className="truncate text-xs text-[#94A3B8]">
                      {item.category} · {item.iframeSrc}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label={`Move ${item.title} up`}
                      className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#1C222D] hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sortedItems.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label={`Move ${item.title} down`}
                      className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#1C222D] hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="rounded-md p-1.5 text-[#94A3B8] hover:bg-[#2A1B1E] hover:text-[#F87171]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'add' && (
            <form onSubmit={handleAdd} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#CBD5E1]">
                  Title
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Classic Tetris"
                    className="rounded-lg border border-[#27303F] bg-[#0E1116] px-3 py-2 text-sm text-[#F1F5F9] outline-none focus:border-[#3B82F6]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#CBD5E1]">
                  Category
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded-lg border border-[#27303F] bg-[#0E1116] px-3 py-2 text-sm text-[#F1F5F9] outline-none focus:border-[#3B82F6]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#CBD5E1]">
                  Iframe URL or Path
                  <input
                    type="text"
                    required
                    value={iframeSrc}
                    onChange={(e) => setIframeSrc(e.target.value)}
                    placeholder="/sites/custom/index.html or https://..."
                    className="rounded-lg border border-[#27303F] bg-[#0E1116] px-3 py-2 text-sm text-[#F1F5F9] outline-none focus:border-[#3B82F6]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#CBD5E1]">
                  Subgenre
                  <input
                    type="text"
                    value={subgenre}
                    onChange={(e) => setSubgenre(e.target.value)}
                    placeholder="e.g. Puzzle, Radio, Stream"
                    className="rounded-lg border border-[#27303F] bg-[#0E1116] px-3 py-2 text-sm text-[#F1F5F9] outline-none focus:border-[#3B82F6]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-[#CBD5E1]">
                Description
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short summary shown on the catalog card..."
                  className="rounded-lg border border-[#27303F] bg-[#0E1116] px-3 py-2 text-sm text-[#F1F5F9] outline-none focus:border-[#3B82F6]"
                />
              </label>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  <Plus className="h-4 w-4" />
                  Add to Catalog
                </button>
              </div>
            </form>
          )}

          {tab === 'json' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#27303F] bg-[#1C222D] px-3 py-1.5 text-xs font-semibold text-[#E2E8F0] hover:bg-[#252D3B]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy JSON'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download catalog.json
                </button>
              </div>
              <pre className="max-h-[420px] overflow-auto rounded-lg border border-[#232B38] bg-[#0E1116] p-4 font-mono text-xs leading-relaxed text-[#CBD5E1]">
                {jsonPayload}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
