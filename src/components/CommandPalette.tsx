import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, CornerDownLeft, X } from 'lucide-react';
import { filterCommands, type CommandItem } from '../utils/commandPalette';

export interface ExecutableCommand extends CommandItem {
  onSelect: () => void;
  icon?: React.ReactNode;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: ExecutableCommand[];
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onOpenChange,
  commands,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const filtered = useMemo(() => filterCommands(commands, query), [commands, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    setSelectedIndex((prev) =>
      filtered.length === 0 ? 0 : Math.min(prev, filtered.length - 1)
    );
  }, [filtered.length]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, selectedIndex, filtered.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onOpenChange(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) =>
          filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter') {
        const activeEl = document.activeElement;
        if (activeEl instanceof HTMLButtonElement && activeEl.dataset.paletteOption !== 'true') {
          return;
        }
        if (filtered[selectedIndex]) {
          e.preventDefault();
          filtered[selectedIndex].onSelect();
          onOpenChange(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, selectedIndex, onOpenChange]);

  if (!open) return null;

  const grouped = new Map<string, ExecutableCommand[]>();
  for (const cmd of filtered) {
    const bucket = grouped.get(cmd.group);
    if (bucket) bucket.push(cmd);
    else grouped.set(cmd.group, [cmd]);
  }

  let flatCursor = -1;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center pt-[14vh] px-4 bg-black/42 view-smooth-enter"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        data-testid="command-palette-dialog"
        className="opt-glass-dialog w-full max-w-[560px] rounded-[20px] overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 h-13 border-b border-[var(--separator)]">
          <Search className="w-4 h-4 text-[var(--label-3)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to analysis section, launch a past paper, or run an action…"
            aria-label="Search commands"
            className="flex-1 bg-transparent text-[14px] text-[var(--label)] placeholder:text-[var(--placeholder)] outline-none"
          />
          <button
            type="button"
            aria-label="Close command palette"
            onClick={() => onOpenChange(false)}
            className="text-[var(--label-3)] hover:text-[var(--label)] p-1 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2 space-y-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--label-2)]">
              No matching commands for “{query}”
            </div>
          ) : (
            Array.from(grouped.entries()).map(([groupName, groupItems]) => (
              <div key={groupName} className="space-y-0.5">
                <div className="px-2.5 py-1 text-[11px] font-semibold text-[var(--label-3)] tracking-wide">
                  {groupName}
                </div>
                {groupItems.map((cmd) => {
                  flatCursor += 1;
                  const idx = flatCursor;
                  const isActive = idx === selectedIndex;
                  return (
                    <button
                      key={cmd.id}
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      data-palette-option="true"
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        cmd.onSelect();
                        onOpenChange(false);
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[var(--accent-tint)] text-[var(--accent-text)]'
                          : 'text-[var(--label)] hover:bg-[var(--fill-2)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {cmd.icon ? (
                          <span className="shrink-0 [&_svg]:w-4 [&_svg]:h-4 opacity-80">
                            {cmd.icon}
                          </span>
                        ) : null}
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold truncate">{cmd.title}</div>
                          {cmd.subtitle ? (
                            <div className="text-[11.5px] text-[var(--label-2)] truncate">
                              {cmd.subtitle}
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {cmd.shortcut ? (
                          <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--fill-2)] text-[var(--label-2)] border border-[var(--separator)]">
                            {cmd.shortcut}
                          </kbd>
                        ) : null}
                        {isActive ? <CornerDownLeft className="w-3.5 h-3.5 opacity-75" /> : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--separator)] bg-[var(--bg-inset)] flex items-center justify-between text-[11.5px] text-[var(--label-2)]">
          <span>Use ↑ ↓ to navigate · Enter to execute</span>
          <span className="font-mono">Esc to close</span>
        </div>
      </div>
    </div>,
    document.body
  );
};
