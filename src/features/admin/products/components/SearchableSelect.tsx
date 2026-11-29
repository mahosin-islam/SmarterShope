'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface SearchableOption {
  value: string;
  label: string;
  meta?: string;
}

interface SearchableSelectProps {
  options: SearchableOption[];
  value?: string;
  onChange: (value: string | undefined) => void;
  onBlur?: () => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  allowClear?: boolean;
  invalid?: boolean;
  id?: string;
  ariaDescribedBy?: string;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  onBlur,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No matching options',
  loading = false,
  disabled = false,
  allowClear = false,
  invalid = false,
  id,
  ariaDescribedBy,
}: SearchableSelectProps) {
  const generatedId = useId();
  const triggerId = id ?? `searchable-${generatedId}`;
  const listboxId = `${triggerId}-listbox`;
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const selected = options.find((option) => option.value === value);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;

    return options.filter((option) =>
      `${option.label} ${option.meta ?? ''}`.toLowerCase().includes(normalized),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        onBlur?.();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open, onBlur]);

  useEffect(() => {
    if (!open) return;
    const timeout = window.setTimeout(() => searchRef.current?.focus(), 0);
    return () => window.clearTimeout(timeout);
  }, [open]);

  const selectOption = (option: SearchableOption) => {
    onChange(option.value);
    setOpen(false);
    onBlur?.();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      onBlur?.();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, Math.max(0, filtered.length - 1)));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const option = filtered[activeIndex];
      if (option) selectOption(option);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id={triggerId}
        type="button"
        disabled={disabled || loading}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        data-invalid={invalid || undefined}
        aria-describedby={ariaDescribedBy}
        onClick={() => {
          if (open) {
            setOpen(false);
            onBlur?.();
            return;
          }
          setQuery('');
          setActiveIndex(0);
          setOpen(true);
        }}
        className={`w-full rounded-xl px-3.5 py-3 text-sm transition-all flex items-center justify-between gap-2 text-left focus:outline-none focus:ring-2 focus:ring-[#ff4600]/25 ${
          selected
            ? 'border-2 border-[#ff4600] bg-[#fff7f2] shadow-sm font-medium text-neutral-900'
            : invalid
            ? 'border-2 border-red-300 bg-red-50/30'
            : 'border border-[#e8e6e3] bg-white hover:border-neutral-300'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          {selected && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#ff4600] text-white">
              <Check className="h-2.5 w-2.5 stroke-[3]" />
            </span>
          )}
          <span className={selected ? 'truncate font-bold text-neutral-900' : 'truncate text-neutral-400'}>
            {loading ? 'Loading categories...' : selected?.label ?? placeholder}
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {selected && (
            <span className="rounded-md bg-[#ff4600] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Selected
            </span>
          )}
          <ChevronDown className={`h-4 w-4 text-neutral-400 transition-transform ${open ? 'rotate-180 text-[#ff4600]' : ''}`} />
        </div>
      </button>

      {allowClear && selected && !disabled && (
        <button
          type="button"
          aria-label="Clear selection"
          className="absolute right-12 top-1/2 -translate-y-1/2 rounded p-0.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
          onClick={(e) => {
            e.stopPropagation();
            onChange(undefined);
            onBlur?.();
          }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-[#e8e6e3] bg-white shadow-xl">
          <div className="relative border-b border-neutral-100 p-2.5 bg-[#faf9f6]">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-autocomplete="list"
              aria-activedescendant={
                filtered[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined
              }
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-[#e8e6e3] bg-white py-2 pl-9 pr-3 text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#ff4600] focus:outline-none focus:ring-1 focus:ring-[#ff4600]"
            />
          </div>

          <ul id={listboxId} role="listbox" className="max-h-60 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs leading-relaxed text-neutral-500">{emptyMessage}</li>
            ) : (
              filtered.map((option, index) => {
                const isSelected = option.value === value;
                return (
                  <li key={option.value} id={`${listboxId}-option-${index}`} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => selectOption(option)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-xs transition ${
                        isSelected
                          ? 'border border-[#ff4600]/30 bg-[#fff3ec] font-bold text-[#ff4600]'
                          : index === activeIndex
                          ? 'bg-neutral-100 text-neutral-900'
                          : 'text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{option.label}</span>
                        {option.meta && <span className="mt-0.5 block truncate text-[10px] text-neutral-400">{option.meta}</span>}
                      </span>
                      {isSelected && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-[#ff4600]">
                          <Check className="h-4 w-4 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
