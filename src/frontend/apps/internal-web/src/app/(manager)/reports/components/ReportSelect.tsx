'use client';

import { useEffect, useId, useRef, useState } from 'react';

export interface ReportSelectOption<T extends string = string> {
  value: T;
  label: string;
}

export function ReportSelect<T extends string>({
  label,
  ariaLabel,
  value,
  options,
  onChange,
  className = '',
}: {
  label?: string;
  ariaLabel?: string;
  value: T;
  options: Array<ReportSelectOption<T>>;
  onChange: (value: T) => void;
  className?: string;
}) {
  const listboxId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const selected = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const selectAt = (index: number) => {
    const opt = options[index];
    if (!opt) return;
    onChange(opt.value);
    setIsOpen(false);
  };

  return (
    <div ref={wrapperRef} className={`relative ${label ? 'min-w-[160px] flex-1' : ''} ${className}`}>
      <button
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel || label}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setActiveIndex(Math.max(0, options.findIndex((opt) => opt.value === value)));
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setIsOpen(false);
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((prev) => (prev + 1) % options.length);
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
          } else if (event.key === 'Enter' && isOpen && activeIndex >= 0) {
            event.preventDefault();
            selectAt(activeIndex);
          }
        }}
        className={`flex w-full items-center justify-between gap-2 text-left transition-all cursor-pointer ${
          label
            ? 'min-h-11 rounded-xl border bg-white px-3 py-1.5 dark:bg-slate-950'
            : 'min-h-10 rounded-lg border bg-white px-3 dark:bg-slate-950'
        } ${
          isOpen
            ? 'border-blue-600 ring-2 ring-blue-600/15 dark:border-blue-500'
            : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
        }`}
      >
        <span className="min-w-0 flex-1">
          {label && (
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {label}
            </span>
          )}
          <span
            className={`block truncate ${
              label
                ? 'text-sm font-semibold text-slate-900 dark:text-slate-100'
                : 'text-xs font-semibold text-slate-700 dark:text-slate-200'
            }`}
          >
            {selected?.label ?? ''}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`material-symbols-outlined shrink-0 text-[18px] text-slate-500 transition-transform duration-150 dark:text-slate-400 ${
            isOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
          }`}
        >
          expand_more
        </span>
      </button>

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          className="styled-scrollbar absolute left-0 right-0 z-50 mt-1.5 min-w-[170px] max-h-60 overflow-y-auto rounded-xl border border-slate-200/90 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isFocused = idx === activeIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => selectAt(idx)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs transition-colors ${
                  isSelected
                    ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : isFocused
                    ? 'bg-slate-100 font-medium text-slate-900 dark:bg-slate-800 dark:text-white'
                    : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-300'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <span aria-hidden="true" className="material-symbols-outlined shrink-0 text-[16px] text-blue-600 dark:text-blue-400">
                    check
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
