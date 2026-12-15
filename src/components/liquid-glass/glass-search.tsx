import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X, CornerDownLeft } from 'lucide-react';

export interface GlassSearchItem {
  value: string;
  label: string;
  description?: string;
  keywords?: string[];
}

export interface GlassSearchLayer {
  value: string;
  label: string;
  icon?: React.ReactNode;
  items: GlassSearchItem[];
}

export interface GlassSearchProps {
  label?: string;
  placeholder?: string;
  material?: 'tinted' | 'clear';
  layers: GlassSearchLayer[];
  className?: string;
  onAction?: (item: GlassSearchItem) => void;
}

export const GlassSearch: React.FC<GlassSearchProps> = ({
  label = 'Search',
  placeholder = 'Search…',
  layers,
  className = '',
  onAction,
}) => {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setFocused(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const out: { layerLabel: string; item: GlassSearchItem }[] = [];
    for (const layer of layers) {
      for (const item of layer.items) {
        const hay = `${layer.label} ${item.label} ${item.description || ''} ${(item.keywords || []).join(' ')}`.toLowerCase();
        if (hay.includes(q)) {
          out.push({ layerLabel: layer.label, item });
        }
      }
    }
    return out.slice(0, 8);
  }, [query, layers]);

  const showDropdown = focused && query.trim().length > 0;

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`}>
      <div className="opt-glass-input h-10 px-3.5 rounded-xl flex items-center gap-2.5 w-full">
        <Search className="w-4 h-4 text-[var(--label-3)] shrink-0" />
        <input
          type="search"
          aria-label={label}
          value={query}
          onFocus={() => setFocused(true)}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setQuery('');
              setFocused(false);
            } else if (e.key === 'Enter' && results.length > 0) {
              onAction?.(results[0].item);
              setQuery('');
              setFocused(false);
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 bg-transparent text-[13px] text-[var(--label)] placeholder:text-[var(--placeholder)] outline-none"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery('')}
            className="text-[var(--label-3)] hover:text-[var(--label)] p-0.5 rounded-full cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </div>

      {showDropdown && (
        <div
          role="listbox"
          className="opt-glass-popover absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-2xl p-1.5 max-h-[280px] overflow-y-auto view-smooth-enter"
        >
          {results.length === 0 ? (
            <div className="px-3 py-4 text-center text-[12.5px] text-[var(--label-2)]">
              No papers or topics match “{query}”
            </div>
          ) : (
            results.map(({ layerLabel, item }) => (
              <button
                key={item.value}
                type="button"
                role="option"
                onClick={() => {
                  onAction?.(item);
                  setQuery('');
                  setFocused(false);
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left hover:bg-[var(--fill-2)] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-mono font-semibold text-[var(--accent-text)]">
                    {layerLabel}
                  </div>
                  <div className="text-[13px] font-semibold text-[var(--label)] truncate">
                    {item.label}
                  </div>
                  {item.description ? (
                    <div className="text-[11.5px] text-[var(--label-2)] truncate">
                      {item.description}
                    </div>
                  ) : null}
                </div>
                <CornerDownLeft className="w-3.5 h-3.5 text-[var(--label-3)] shrink-0" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
