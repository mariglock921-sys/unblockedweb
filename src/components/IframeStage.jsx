import React, { useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, Maximize2, RotateCw } from 'lucide-react';

export const IframeStage = ({
  activeItem,
  allItems,
  onSelect,
  onBack,
}) => {
  const [reloadNonce, setReloadNonce] = useState(0);
  const frameWrapRef = useRef(null);

  const handleFullscreen = () => {
    const el = frameWrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen().catch(() => {});
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-[1400px] flex-col gap-4 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232B38] pb-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-[#27303F] bg-[#151A22] px-3.5 py-2 text-xs font-semibold text-[#E2E8F0] transition-colors hover:bg-[#1C222D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#3B82F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Library
          </button>

          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-bold text-[#F1F5F9]">
              {activeItem.title}
            </h1>
            <div className="flex items-center gap-2 text-xs text-[#94A3B8] tabular-nums">
              <span>{activeItem.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeItem.subgenre}</span>
              <span aria-hidden="true">·</span>
              <span>Entry #{activeItem.sortOrder}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27303F] bg-[#151A22] px-3 py-2 text-xs font-semibold text-[#E2E8F0] transition-colors hover:bg-[#1C222D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#3B82F6]"
          >
            <RotateCw className="h-3.5 w-3.5" />
            Reload
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27303F] bg-[#151A22] px-3 py-2 text-xs font-semibold text-[#E2E8F0] transition-colors hover:bg-[#1C222D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#3B82F6]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Fullscreen
          </button>
          <a
            href={activeItem.iframeSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#60A5FA]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Tab
          </a>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {allItems.map((item) => {
          const isActive = item.id === activeItem.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#2563EB] text-white'
                  : 'border border-[#232B38] bg-[#151A22] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {item.title}
            </button>
          );
        })}
      </div>

      <div
        ref={frameWrapRef}
        className="relative h-[74vh] min-h-[520px] w-full overflow-hidden rounded-xl border border-[#27303F] bg-[#0B0D12]"
      >
        <iframe
          key={`${activeItem.id}-${reloadNonce}`}
          src={activeItem.iframeSrc}
          title={activeItem.title}
          allow={activeItem.allow || undefined}
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
    </section>
  );
};
