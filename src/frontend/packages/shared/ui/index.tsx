'use client';

import React, { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useReportWebVitals } from 'next/web-vitals';
import { usePathname } from 'next/navigation';

/**
 * Shared Core Web Vitals RUM beacon reporter for both customer-web and internal-web.
 */
export function WebVitalsReporter({ appName }: { appName: 'customer-web' | 'internal-web' }) {
  const pathname = usePathname();

  useReportWebVitals((metric) => {
    if (process.env.NODE_ENV !== 'production') return;
    if (!['LCP', 'INP', 'CLS', 'FCP', 'TTFB'].includes(metric.name)) return;

    const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
    const url = `${apiBase}/api/public/web-vitals`;
    const body = JSON.stringify({
      app: appName,
      path: pathname || '/',
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
    });

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon(url, blob);
    }
  });

  return null;
}

export interface IconProps {
  name: string;
  className?: string;
  decorative?: boolean;
  label?: string;
}

/**
 * Shared accessible Material Symbols icon wrapper.
 * Hides decorative ligature text from screen readers by default.
 */
export function Icon({ name, className = '', decorative = true, label }: IconProps) {
  if (name === 'content_copy') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`w-[1em] h-[1em] shrink-0 ${className}`.trim()}
        aria-hidden={decorative && !label ? 'true' : undefined}
        aria-label={!decorative && label ? label : undefined}
        role={!decorative && label ? 'img' : undefined}
      >
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
      </svg>
    );
  }

  return (
    <span
      className={`material-symbols-outlined ${className}`.trim()}
      aria-hidden={decorative && !label ? 'true' : undefined}
      aria-label={!decorative && label ? label : undefined}
      role={!decorative && label ? 'img' : undefined}
    >
      {name}
    </span>
  );
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface UseDialogA11yOptions {
  isOpen: boolean;
  dialogRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  disabled?: boolean;
}

/**
 * Shared WCAG 2.2 AA dialog hook:
 * - Moves initial focus into dialog on open
 * - Traps Tab / Shift+Tab focus inside dialog
 * - Closes on Escape (unless disabled)
 * - Locks body scroll and restores focus on close
 */
export function useDialogA11y({ isOpen, dialogRef, onClose, disabled = false }: UseDialogA11yOptions) {
  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = requestAnimationFrame(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusable = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      (focusable[0] ?? container).focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disabled) {
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, [isOpen, dialogRef, onClose, disabled]);
}

export interface UseSessionWatcherOptions {
  isAuthenticated: boolean;
  userId?: number | string | null;
  checkSessionRequest: () => Promise<unknown>;
  onLogout: () => void;
}

export function useSessionWatcher({
  isAuthenticated,
  userId,
  checkSessionRequest,
  onLogout,
}: UseSessionWatcherOptions) {
  const checkingRef = useRef(false);
  const lastCheckRef = useRef(0);

  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    let channel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel('csc_session_channel');
        channel.onmessage = (event) => {
          if (event.data?.type === 'USER_LOGGED_OUT') {
            onLogout();
            window.location.href = '/login';
            return;
          }
          if (
            event.data?.type === 'ACCOUNT_DEACTIVATED' &&
            Number(event.data?.userId) === Number(userId)
          ) {
            onLogout();
            window.location.href = '/login?reason=account_locked';
          }
        };
      } catch {}
    }

    const checkSession = async () => {
      if (checkingRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/login')) return;
      checkingRef.current = true;
      lastCheckRef.current = Date.now();
      try {
        await checkSessionRequest();
      } catch (err: any) {
        if (err?.response?.status === 401) {
          onLogout();
          if (typeof window !== 'undefined') {
            window.location.href = '/login?reason=account_locked';
          }
        }
      } finally {
        checkingRef.current = false;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastCheckRef.current > 60000) {
        checkSession();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    const interval = setInterval(checkSession, 180000);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (channel) channel.close();
    };
  }, [isAuthenticated, userId, checkSessionRequest, onLogout]);
}

export interface SharedOtpInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  length?: number;
  disabled?: boolean;
  variant?: 'customer' | 'internal';
}

export function SharedOtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  variant = 'internal',
}: SharedOtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, digit: string) => {
    if (!/^\d?$/.test(digit)) return;
    const newValue = [...value];
    newValue[index] = digit;
    onChange(newValue);
    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!value[index] && index > 0) {
        const newValue = [...value];
        newValue[index - 1] = '';
        onChange(newValue);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    const newValue = [...value];
    for (let i = 0; i < pasted.length; i++) {
      newValue[i] = pasted[i];
    }
    onChange(newValue);
    const lastIndex = Math.min(pasted.length, length - 1);
    inputRefs.current[lastIndex]?.focus();
  };

  return (
    <div className="flex gap-2 sm:gap-3 justify-center">
      {Array.from({ length }, (_, i) => {
        const baseCls =
          variant === 'customer'
            ? `w-11 h-12 sm:w-12 sm:h-14 text-center font-mono tabular-nums text-xl sm:text-2xl font-bold rounded-xl border transition-colors outline-none text-ink-primary ${
                value[i]
                  ? 'border-accent bg-accent-soft/40'
                  : 'border-hairline-strong bg-surface-elevated hover:border-ink-muted'
              } focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:bg-surface-subtle disabled:text-ink-muted disabled:cursor-not-allowed`
            : `w-10 h-12 sm:w-12 sm:h-14 text-center font-mono tabular-nums text-xl sm:text-2xl font-bold rounded-xl border-2 transition-colors outline-none bg-white text-slate-900 ${
                value[i]
                  ? 'border-[#0050cd] bg-blue-50/70'
                  : 'border-slate-200 hover:border-slate-300'
              } focus:border-[#0050cd] focus:ring-2 focus:ring-[#0050cd]/20 disabled:bg-slate-100 disabled:cursor-not-allowed`;

        return (
          <input
            key={i}
            ref={(el) => {
              inputRefs.current[i] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label={`Mã OTP chữ số thứ ${i + 1}`}
            maxLength={1}
            value={value[i] || ''}
            disabled={disabled}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            className={baseCls}
          />
        );
      })}
    </div>
  );
}

const VN_COMMON_LOCATIONS = [
  'Quận 1, TP. Hồ Chí Minh',
  'Quận 3, TP. Hồ Chí Minh',
  'Quận 5, TP. Hồ Chí Minh',
  'Quận 7, TP. Hồ Chí Minh',
  'Quận 10, TP. Hồ Chí Minh',
  'Quận Bình Thạnh, TP. Hồ Chí Minh',
  'Quận Gò Vấp, TP. Hồ Chí Minh',
  'Quận Phú Nhuận, TP. Hồ Chí Minh',
  'Quận Tân Bình, TP. Hồ Chí Minh',
  'Quận Tân Phú, TP. Hồ Chí Minh',
  'TP. Thủ Đức, TP. Hồ Chí Minh',
  'Khu Công Nghệ Cao, TP. Thủ Đức, TP. Hồ Chí Minh',
  'Quận Hoàn Kiếm, Hà Nội',
  'Quận Cầu Giấy, Hà Nội',
  'Quận Đống Đa, Hà Nội',
  'Quận Hai Bà Trưng, Hà Nội',
  'Quận Thanh Xuân, Hà Nội',
  'Quận Hải Châu, Đà Nẵng',
  'TP. Biên Hòa, Đồng Nai',
  'TP. Thủ Dầu Một, Bình Dương',
  'TP. Dĩ An, Bình Dương',
  'Quận Ninh Kiều, Cần Thơ',
];

function stripVnAccents(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export interface SharedAddressAutocompleteInputProps {
  id?: string;
  dataTestId?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  readOnly?: boolean;
  hasError?: boolean;
  className?: string;
  placeholder?: string;
  variant?: 'customer' | 'internal';
}

export function SharedAddressAutocompleteInput({
  id,
  dataTestId,
  value,
  onChange,
  onBlur,
  readOnly = false,
  hasError = false,
  className = '',
  placeholder = 'Nhập địa chỉ của bạn',
  variant = 'internal',
}: SharedAddressAutocompleteInputProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const localSuggestions = useMemo(() => {
    const q = stripVnAccents(value.trim());
    if (q.length < 2) return [];
    return VN_COMMON_LOCATIONS.filter((loc) => stripVnAccents(loc).includes(q)).slice(0, 4);
  }, [value]);

  const suggestions = useMemo(() => {
    const remote = value.trim().length >= 3 ? remoteSuggestions : [];
    const merged = [...remote];
    for (const loc of localSuggestions) {
      if (!merged.some((item) => item.toLowerCase() === loc.toLowerCase())) {
        merged.push(loc);
      }
    }
    return merged.slice(0, 6);
  }, [remoteSuggestions, localSuggestions, value]);

  useEffect(() => {
    if (readOnly || !open) return;
    const trimmed = value.trim();
    if (trimmed.length < 3) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          format: 'json',
          addressdetails: '1',
          countrycodes: 'vn',
          limit: '5',
          'accept-language': 'vi',
          q: trimmed,
        });
        const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) return;
        const data = (await res.json()) as Array<{ display_name?: string }>;
        if (!controller.signal.aborted && Array.isArray(data)) {
          const formatted = data
            .map((item) => (item.display_name || '').replace(/,\s*Việt Nam$/i, '').trim())
            .filter(Boolean);
          setRemoteSuggestions(Array.from(new Set(formatted)));
        }
      } catch {
        // Fallback silently to local suggestions if offline or aborted
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setLoading(false);
    };
  }, [value, open, readOnly]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const handleSelect = (selected: string) => {
    onChange(selected);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (readOnly || !open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const showDropdown = !readOnly && open && suggestions.length > 0;
  const isCustomer = variant === 'customer';

  return (
    <div ref={containerRef} className="relative">
      {!isCustomer && (
        <span
          className="absolute left-3.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-400 text-[18px] pointer-events-none"
          aria-hidden="true"
        >
          location_on
        </span>
      )}
      <input
        id={id}
        data-testid={dataTestId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-controls={`${id || 'address'}-listbox`}
        aria-expanded={showDropdown}
        aria-invalid={hasError}
        value={value}
        readOnly={readOnly}
        placeholder={placeholder}
        className={`${className}${isCustomer ? '' : ' pl-10'} ${loading ? 'pr-9' : ''}`}
        onFocus={() => {
          if (!readOnly && value.trim().length >= 2) setOpen(true);
        }}
        onChange={(e) => {
          const next = e.target.value;
          onChange(next);
          if (!readOnly) {
            setOpen(next.trim().length >= 2);
            setActiveIndex(-1);
          }
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setTimeout(() => setOpen(false), 120);
          onBlur?.();
        }}
      />
      {loading && !readOnly && (
        <span
          className={`absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 rounded-full animate-spin pointer-events-none ${
            isCustomer ? 'border-accent/30 border-t-accent' : 'border-[#0050cd]/30 border-t-[#0050cd]'
          }`}
          aria-hidden="true"
        />
      )}

      {showDropdown && (
        <ul
          id={`${id || 'address'}-listbox`}
          role="listbox"
          className={
            isCustomer
              ? 'absolute left-0 right-0 top-full mt-1.5 z-30 bg-surface-elevated border border-hairline-strong rounded-xl shadow-lg max-h-60 overflow-y-auto py-1'
              : 'absolute left-0 right-0 top-full mt-1.5 z-30 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto py-1'
          }
        >
          {suggestions.map((suggestion, idx) => {
            const isActive = idx === activeIndex;
            return (
              <li key={suggestion} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(suggestion);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 text-xs flex items-start gap-2.5 transition-colors cursor-pointer ${
                    isCustomer
                      ? isActive
                        ? 'bg-accent-soft text-accent font-medium'
                        : 'text-ink-primary hover:bg-surface-subtle'
                      : isActive
                      ? 'bg-blue-50 text-[#0050cd] font-medium'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[16px] shrink-0 mt-0.5 ${
                      isCustomer ? 'text-ink-muted' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  >
                    location_on
                  </span>
                  <span className="leading-snug">{suggestion}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function SharedAuthAlert({
  variant = 'error',
  theme = 'internal',
  children,
}: {
  variant?: 'error' | 'success' | 'lock';
  theme?: 'customer' | 'internal';
  children: React.ReactNode;
}) {
  const styles =
    theme === 'customer'
      ? variant === 'success'
        ? 'bg-status-success-soft text-on-secondary-container'
        : variant === 'lock'
        ? 'bg-bronze-soft text-bronze-ink'
        : 'bg-status-danger-soft text-on-error-container'
      : variant === 'success'
      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
      : variant === 'lock'
      ? 'bg-amber-50 border border-amber-200 text-amber-900'
      : 'bg-rose-50 border border-rose-200 text-rose-700';

  const icon = variant === 'success' ? 'check_circle' : variant === 'lock' ? 'lock_clock' : 'error';

  return (
    <div
      role="alert"
      className={`mb-5 px-4 py-3 rounded-xl text-xs sm:text-sm font-medium flex items-start gap-2.5 leading-relaxed ${styles}`}
    >
      <span className="material-symbols-outlined text-lg mt-0.5 shrink-0" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export interface SharedAuthFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon: string;
  requiredMark?: boolean;
  rightAdornment?: React.ReactNode;
  errorText?: string;
  theme?: 'customer' | 'internal';
}

export function SharedAuthField({
  id,
  label,
  icon,
  requiredMark,
  rightAdornment,
  errorText,
  theme = 'internal',
  className = '',
  ...props
}: SharedAuthFieldProps) {
  const isCust = theme === 'customer';
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className={`block text-xs font-semibold ${isCust ? 'text-ink-primary' : 'text-slate-800'}`}
      >
        {label} {requiredMark && <span className={isCust ? 'text-status-danger' : 'text-rose-600'}>*</span>}
      </label>
      <div className="relative">
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 ${
            isCust ? 'text-ink-muted' : 'text-slate-400'
          }`}
        >
          <span className="material-symbols-outlined text-lg leading-none" aria-hidden="true">
            {icon}
          </span>
        </div>
        <input
          suppressHydrationWarning
          id={id}
          aria-invalid={Boolean(errorText) || undefined}
          className={`w-full min-h-[44px] pl-11 ${
            rightAdornment ? (isCust ? 'pr-12' : 'pr-11') : 'pr-3.5'
          } rounded-xl border text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed ${
            isCust
              ? `bg-surface-elevated text-ink-primary placeholder:text-ink-muted focus:ring-accent/20 disabled:bg-surface-subtle disabled:text-ink-muted ${
                  errorText ? 'border-status-danger focus:border-status-danger' : 'border-hairline-strong focus:border-accent'
                }`
              : `bg-white text-slate-900 placeholder:text-slate-400 focus:ring-[#0050cd]/25 disabled:bg-slate-100 disabled:text-slate-500 ${
                  errorText ? 'border-rose-500 focus:border-rose-500' : 'border-slate-300 focus:border-[#0050cd]'
                }`
          } ${className}`}
          {...props}
        />
        {rightAdornment && (
          <div className="absolute inset-y-0 right-1 flex items-center">{rightAdornment}</div>
        )}
      </div>
      {errorText && (
        <p className={`text-xs font-medium ${isCust ? 'text-status-danger' : 'text-rose-600'}`}>{errorText}</p>
      )}
    </div>
  );
}

export function SharedAuthPasswordToggle({
  visible,
  onToggle,
  disabled,
  theme = 'internal',
}: {
  visible: boolean;
  onToggle: () => void;
  disabled?: boolean;
  theme?: 'customer' | 'internal';
}) {
  const isCust = theme === 'customer';
  return (
    <button
      suppressHydrationWarning
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
      className={`rounded-lg flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
        isCust
          ? 'w-10 h-10 text-ink-muted hover:text-ink-primary hover:bg-surface-subtle'
          : 'w-9 h-9 text-slate-500 hover:text-slate-900 hover:bg-slate-100'
      }`}
    >
      <span className="material-symbols-outlined text-lg leading-none" aria-hidden="true">
        {visible ? 'visibility_off' : 'visibility'}
      </span>
    </button>
  );
}

export function SharedAuthSubmitButton({
  loading,
  loadingText,
  disabled,
  icon = 'arrow_forward',
  children,
  id,
  theme = 'internal',
}: {
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  icon?: string;
  children: React.ReactNode;
  id?: string;
  theme?: 'customer' | 'internal';
}) {
  const isCust = theme === 'customer';
  return (
    <button
      suppressHydrationWarning
      id={id}
      type="submit"
      disabled={loading || disabled}
      className={`w-full min-h-[48px] px-5 rounded-xl active:scale-[0.99] disabled:cursor-not-allowed text-white text-sm flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
        isCust
          ? 'bg-accent hover:bg-accent-hover disabled:bg-surface-muted disabled:text-ink-muted font-semibold focus-visible:ring-accent/40'
          : 'bg-[#0050cd] hover:bg-[#0866ff] disabled:bg-slate-300 font-bold focus-visible:ring-[#0050cd]/40'
      }`}
    >
      {loading ? (
        <>
          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <span>{loadingText || 'Đang xử lý...'}</span>
        </>
      ) : (
        <>
          <span>{children}</span>
          {icon && (
            <span className="material-symbols-outlined text-lg" aria-hidden="true">
              {icon}
            </span>
          )}
        </>
      )}
    </button>
  );
}

export interface SharedAuthShellProps {
  topAction?: { href: string; label: string };
  children: React.ReactNode;
}

export function SharedResetPasswordView({
  theme = 'internal',
  Shell,
  onSubmitReset,
}: {
  theme?: 'customer' | 'internal';
  Shell: React.ComponentType<SharedAuthShellProps>;
  onSubmitReset: (payload: { email: string; otp: string; newPassword: string }) => Promise<unknown>;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    const storedEmail = sessionStorage.getItem('pendingEmail');
    const storedOtp = sessionStorage.getItem('verifiedOtp');
    const storedPurpose = sessionStorage.getItem('otpPurpose');

    if (!storedEmail || storedPurpose !== 'reset') {
      router.push('/forgot-password');
      return;
    }
    queueMicrotask(() => {
      setEmail(storedEmail);
      if (storedOtp) setOtp(storedOtp);
    });
  }, [router]);

  useEffect(() => {
    if (!success) return;
    if (countdown === 0) {
      router.push('/login');
      return;
    }
    const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [success, countdown, router]);

  const checks = useMemo(
    () => ({
      minLen: newPassword.length >= 8,
      matches: confirmPassword.length > 0 && newPassword === confirmPassword,
    }),
    [newPassword, confirmPassword]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setLoading(true);
    try {
      await onSubmitReset({ email, otp, newPassword });
      sessionStorage.removeItem('pendingEmail');
      sessionStorage.removeItem('otpPurpose');
      sessionStorage.removeItem('verifiedOtp');
      setSuccess(true);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr?.response?.data?.message || 'Đã xảy ra lỗi. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const isCust = theme === 'customer';

  return (
    <Shell topAction={{ href: '/login', label: 'Đăng nhập' }}>
      {success ? (
        <div className="text-center space-y-5 py-2">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto ${
              isCust ? 'bg-status-success-soft text-status-success' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            <span className="material-symbols-outlined text-3xl" aria-hidden="true">
              check_circle
            </span>
          </div>
          <div>
            <h1
              className={`text-2xl tracking-[-0.02em] ${
                isCust ? 'font-bold text-ink-primary' : 'font-extrabold text-slate-900'
              }`}
            >
              Đặt lại mật khẩu thành công
            </h1>
            <p className={`text-sm mt-2 leading-relaxed ${isCust ? 'text-ink-secondary' : 'text-slate-600'}`}>
              Mật khẩu mới đã được áp dụng. Tự động chuyển về trang đăng nhập sau{' '}
              <strong className={`font-mono tabular-nums ${isCust ? 'text-accent' : 'text-[#0050cd]'}`}>
                {countdown}s
              </strong>
              ...
            </p>
          </div>
          <Link
            href="/login"
            className={`w-full min-h-[48px] px-5 rounded-xl text-white text-sm inline-flex items-center justify-center gap-2 transition-colors ${
              isCust
                ? 'bg-accent hover:bg-accent-hover font-semibold'
                : 'bg-[#0050cd] hover:bg-[#0866ff] font-bold'
            }`}
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">
              login
            </span>
            <span>Đăng nhập ngay</span>
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-6 text-center">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center mx-auto mb-4 ${
                isCust ? 'bg-accent-soft text-accent' : 'bg-blue-50 text-[#0050cd]'
              }`}
            >
              <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                key
              </span>
            </div>
            <h1
              className={`text-2xl tracking-[-0.02em] ${
                isCust ? 'font-bold text-ink-primary' : 'font-extrabold text-slate-900'
              }`}
            >
              Đặt lại mật khẩu
            </h1>
            <p className={`text-sm mt-1.5 leading-relaxed ${isCust ? 'text-ink-secondary' : 'text-slate-600'}`}>
              Thiết lập mật khẩu mới cho tài khoản{' '}
              <strong className={`font-semibold break-words ${isCust ? 'text-ink-primary' : 'text-slate-900'}`}>
                {email}
              </strong>
              .
            </p>
          </div>

          {error && <SharedAuthAlert variant="error" theme={theme}>{error}</SharedAuthAlert>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <SharedAuthField
              id="newPassword"
              type={showPassword ? 'text' : 'password'}
              label="Mật khẩu mới"
              icon="lock"
              placeholder="Tối thiểu 8 ký tự"
              requiredMark
              theme={theme}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              rightAdornment={
                <SharedAuthPasswordToggle
                  visible={showPassword}
                  onToggle={() => setShowPassword((v) => !v)}
                  theme={theme}
                />
              }
            />

            <SharedAuthField
              id="confirmPassword"
              type={showConfirm ? 'text' : 'password'}
              label="Xác nhận mật khẩu mới"
              icon="lock_reset"
              placeholder="Nhập lại mật khẩu mới"
              requiredMark
              theme={theme}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              rightAdornment={
                <SharedAuthPasswordToggle
                  visible={showConfirm}
                  onToggle={() => setShowConfirm((v) => !v)}
                  theme={theme}
                />
              }
            />

            <div
              className={`rounded-xl px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs ${
                isCust ? 'bg-surface-subtle' : 'bg-slate-50'
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 ${
                  checks.minLen
                    ? isCust
                      ? 'text-on-secondary-container font-medium'
                      : 'text-emerald-700 font-medium'
                    : isCust
                    ? 'text-ink-muted'
                    : 'text-slate-500'
                }`}
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  {checks.minLen ? 'check_circle' : 'radio_button_unchecked'}
                </span>
                Tối thiểu 8 ký tự
              </span>
              <span
                className={`inline-flex items-center gap-1.5 ${
                  checks.matches
                    ? isCust
                      ? 'text-on-secondary-container font-medium'
                      : 'text-emerald-700 font-medium'
                    : isCust
                    ? 'text-ink-muted'
                    : 'text-slate-500'
                }`}
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  {checks.matches ? 'check_circle' : 'radio_button_unchecked'}
                </span>
                Khớp mật khẩu xác nhận
              </span>
            </div>

            <div className="pt-1">
              <SharedAuthSubmitButton
                id="btn-reset-submit"
                loading={loading}
                loadingText="Đang cập nhật..."
                icon="check_circle"
                theme={theme}
              >
                Cập nhật mật khẩu
              </SharedAuthSubmitButton>
            </div>
          </form>
        </>
      )}
    </Shell>
  );
}

export function SharedVerifyOtpView({
  theme = 'internal',
  Shell,
  apiPost,
  onSuccessCredentials,
  getRedirectPath,
  emptyEmailRedirect = '/login',
  defaultPurpose = 'reset',
}: {
  theme?: 'customer' | 'internal';
  Shell: React.ComponentType<SharedAuthShellProps>;
  apiPost: (url: string, body: Record<string, unknown>) => Promise<{ data?: any }>;
  onSuccessCredentials: (payload: { user: any; token: string; refreshToken?: string }) => void;
  getRedirectPath: (roles: string[]) => string;
  emptyEmailRedirect?: string;
  defaultPurpose?: 'register' | 'reset';
}) {
  const router = useRouter();
  const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [email, setEmail] = useState('');
  const [purpose, setPurpose] = useState<'register' | 'reset'>(defaultPurpose);

  useEffect(() => {
    const storedEmail = sessionStorage.getItem('pendingEmail');
    const storedPurpose = sessionStorage.getItem('otpPurpose') as 'register' | 'reset' | null;
    if (!storedEmail) {
      router.push(emptyEmailRedirect);
      return;
    }
    queueMicrotask(() => {
      setEmail(storedEmail);
      setPurpose(storedPurpose || defaultPurpose);
    });
  }, [router, emptyEmailRedirect, defaultPurpose]);

  useEffect(() => {
    if (countdown <= 0) {
      queueMicrotask(() => setCanResend(true));
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const otpString = otp.join('');
  const isCust = theme === 'customer';

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpString.length !== 6) {
      setError('Vui lòng nhập đủ 6 chữ số.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      if (purpose === 'register') {
        const res = await apiPost('/api/auth/verify-otp-register', { email, otp: otpString });
        const { user, token, refreshToken } = res.data.data;
        const successMsg =
          res.data?.message || 'Đăng ký tài khoản thành công! Chào mừng bạn đến với AutoCare Pro.';
        onSuccessCredentials({ user, token, refreshToken });
        sessionStorage.removeItem('pendingEmail');
        sessionStorage.removeItem('otpPurpose');
        const redirectPath = getRedirectPath(user.roles);

        if (isCust) {
          sessionStorage.setItem('auth_toast', successMsg);
          setSuccess(`${successMsg} Đang chuyển hướng đến trang chủ...`);
          setTimeout(() => {
            if (redirectPath.startsWith('http')) window.location.href = redirectPath;
            else router.push(redirectPath);
          }, 1200);
        } else {
          router.push(redirectPath);
        }
        return;
      }

      await apiPost('/api/auth/verify-otp-reset', { email, otp: otpString });
      sessionStorage.setItem('verifiedOtp', otpString);
      router.push('/reset-password');
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr?.response?.data?.message || 'Mã OTP không đúng. Vui lòng thử lại.');
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    setError('');
    try {
      const endpoint =
        purpose === 'register' ? '/api/auth/resend-otp-register' : '/api/auth/resend-otp-reset';
      await apiPost(endpoint, { email });
      setSuccess('Mã OTP mới đã được gửi về email của bạn.');
      setOtp(Array(6).fill(''));
      setCountdown(60);
      setCanResend(false);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr?.response?.data?.message || 'Không thể gửi lại OTP. Vui lòng thử lại.');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <Shell topAction={{ href: '/login', label: 'Đăng nhập' }}>
      <div className="mb-6 text-center">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center mx-auto mb-4 ${
            isCust ? 'bg-accent-soft text-accent' : 'bg-blue-50 text-[#0050cd]'
          }`}
        >
          <span className="material-symbols-outlined text-2xl" aria-hidden="true">
            mark_email_read
          </span>
        </div>
        <h1
          className={`text-2xl tracking-[-0.02em] ${
            isCust ? 'font-bold text-ink-primary' : 'font-extrabold text-slate-900'
          }`}
        >
          Xác thực mã OTP
        </h1>
        <p className={`text-sm mt-1.5 leading-relaxed ${isCust ? 'text-ink-secondary' : 'text-slate-600'}`}>
          Nhập mã 6 chữ số đã được gửi tới{' '}
          <strong className={`font-semibold break-words ${isCust ? 'text-ink-primary' : 'text-slate-900'}`}>
            {email}
          </strong>
          .
        </p>
      </div>

      {error && <SharedAuthAlert variant="error" theme={theme}>{error}</SharedAuthAlert>}
      {success && <SharedAuthAlert variant="success" theme={theme}>{success}</SharedAuthAlert>}

      <form onSubmit={handleVerify} className="space-y-6">
        <SharedOtpInput value={otp} onChange={setOtp} disabled={loading} variant={theme} />

        <div className={`text-center text-xs ${isCust ? 'text-ink-secondary' : 'text-slate-600'}`}>
          {canResend ? (
            <button
              type="button"
              onClick={handleResend}
              disabled={resendLoading}
              className={`hover:underline disabled:opacity-60 cursor-pointer px-3 ${
                isCust ? 'font-semibold text-accent hover:text-accent-hover min-h-[44px]' : 'font-bold text-[#0050cd] min-h-[36px]'
              }`}
            >
              {resendLoading ? 'Đang gửi lại...' : 'Gửi lại mã OTP'}
            </button>
          ) : (
            <span className="inline-flex items-center min-h-[36px]">
              Chưa nhận được mã?{' '}
              <strong className={`font-mono tabular-nums ml-1 ${isCust ? 'text-ink-primary' : 'text-slate-900'}`}>
                Gửi lại sau {countdown}s
              </strong>
            </span>
          )}
        </div>

        <SharedAuthSubmitButton
          id="btn-verify-otp"
          loading={loading}
          loadingText="Đang xác nhận..."
          disabled={otpString.length !== 6}
          icon="check_circle"
          theme={theme}
        >
          Xác nhận mã OTP
        </SharedAuthSubmitButton>
      </form>

      <div className={`mt-6 pt-5 border-t text-center ${isCust ? 'border-hairline' : 'border-slate-100'}`}>
        <Link
          href={purpose === 'register' ? '/register' : '/forgot-password'}
          className={`min-h-[44px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            isCust ? 'text-ink-secondary hover:text-ink-primary' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span className="material-symbols-outlined text-base" aria-hidden="true">
            arrow_back
          </span>
          <span>Quay lại bước trước</span>
        </Link>
      </div>
    </Shell>
  );
}

export function SharedRegisterView({
  theme = 'internal',
  Shell,
  isAuthenticated,
  userRoles,
  getRedirectPath,
  onSendOtpRegister,
  subtitle,
}: {
  theme?: 'customer' | 'internal';
  Shell: React.ComponentType<SharedAuthShellProps>;
  isAuthenticated: boolean;
  userRoles?: string[];
  getRedirectPath: (roles: string[]) => string;
  onSendOtpRegister: (payload: {
    fullName: string;
    phone: string;
    email: string;
    password: string;
  }) => Promise<unknown>;
  subtitle: string;
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  useEffect(() => {
    if (mounted && isAuthenticated && userRoles) {
      const target = getRedirectPath(userRoles);
      if (target.startsWith('http')) window.location.href = target;
      else router.push(target);
    }
  }, [mounted, isAuthenticated, userRoles, getRedirectPath, router]);

  const passwordChecks = useMemo(
    () => ({
      minLen: form.password.length >= 8,
      matches: form.confirmPassword.length > 0 && form.password === form.confirmPassword,
    }),
    [form.password, form.confirmPassword]
  );

  const isCust = theme === 'customer';

  if (mounted && isAuthenticated) {
    if (!isCust) return null;
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-ink-secondary font-medium">Đang chuyển hướng...</p>
        </div>
      </div>
    );
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = form.fullName.trim();
    if (!trimmedName) {
      setError('Vui lòng nhập họ và tên.');
      return;
    }
    if (!/^[\p{L}\s]+$/u.test(trimmedName)) {
      setError('Vui lòng nhập họ và tên hợp lệ, không nhập số hoặc ký tự đặc biệt.');
      return;
    }
    if (trimmedName.length < 2) {
      setError('Họ và tên phải có ít nhất 2 ký tự.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setLoading(true);
    try {
      await onSendOtpRegister({
        fullName: trimmedName,
        phone: form.phone,
        email: form.email,
        password: form.password,
      });

      sessionStorage.setItem('pendingEmail', form.email);
      sessionStorage.setItem('otpPurpose', 'register');
      router.push('/verify-otp');
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setError(apiErr?.response?.data?.message || 'Đã xảy ra lỗi. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell topAction={{ href: '/login', label: 'Đăng nhập' }}>
      <div className="mb-6 text-center">
        <h1
          className={`text-2xl tracking-[-0.02em] ${
            isCust ? 'font-bold text-ink-primary' : 'font-extrabold text-slate-900'
          }`}
        >
          Đăng ký tài khoản
        </h1>
        <p className={`text-sm mt-1.5 leading-relaxed ${isCust ? 'text-ink-secondary' : 'text-slate-600'}`}>
          {subtitle}
        </p>
      </div>

      {error && <SharedAuthAlert variant="error" theme={theme}>{error}</SharedAuthAlert>}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <SharedAuthField
          id="fullName"
          name="fullName"
          type="text"
          label="Họ và tên"
          icon="person"
          placeholder="Nguyễn Văn An"
          requiredMark
          theme={theme}
          value={form.fullName}
          onChange={handleChange}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SharedAuthField
            id="phone"
            name="phone"
            type="tel"
            label="Số điện thoại"
            icon="phone"
            placeholder="0901234567"
            requiredMark
            theme={theme}
            className="font-mono tabular-nums"
            value={form.phone}
            onChange={handleChange}
          />
          <SharedAuthField
            id="email"
            name="email"
            type="email"
            label="Email"
            icon="mail"
            placeholder="name@email.com"
            requiredMark
            theme={theme}
            value={form.email}
            onChange={handleChange}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SharedAuthField
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            label="Mật khẩu"
            icon="lock"
            placeholder="8+ ký tự"
            requiredMark
            theme={theme}
            value={form.password}
            onChange={handleChange}
            rightAdornment={
              <SharedAuthPasswordToggle
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
                theme={theme}
              />
            }
          />

          <SharedAuthField
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirm ? 'text' : 'password'}
            label="Xác nhận mật khẩu"
            icon="lock_reset"
            placeholder="Nhập lại"
            requiredMark
            theme={theme}
            value={form.confirmPassword}
            onChange={handleChange}
            rightAdornment={
              <SharedAuthPasswordToggle
                visible={showConfirm}
                onToggle={() => setShowConfirm((v) => !v)}
                theme={theme}
              />
            }
          />
        </div>

        <div
          className={`rounded-xl px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs ${
            isCust ? 'bg-surface-subtle' : 'bg-slate-50'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 ${
              passwordChecks.minLen
                ? isCust
                  ? 'text-on-secondary-container font-medium'
                  : 'text-emerald-700 font-medium'
                : isCust
                ? 'text-ink-muted'
                : 'text-slate-500'
            }`}
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">
              {passwordChecks.minLen ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            Tối thiểu 8 ký tự
          </span>
          <span
            className={`inline-flex items-center gap-1.5 ${
              passwordChecks.matches
                ? isCust
                  ? 'text-on-secondary-container font-medium'
                  : 'text-emerald-700 font-medium'
                : isCust
                ? 'text-ink-muted'
                : 'text-slate-500'
            }`}
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">
              {passwordChecks.matches ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            Khớp mật khẩu xác nhận
          </span>
        </div>

        <div className="pt-1">
          <SharedAuthSubmitButton id="btn-register" loading={loading} loadingText="Đang gửi mã OTP..." theme={theme}>
            Đăng ký &amp; Nhận mã OTP
          </SharedAuthSubmitButton>
        </div>
      </form>

      <div
        className={`mt-6 pt-5 border-t text-center text-xs ${
          isCust ? 'border-hairline text-ink-secondary' : 'border-slate-100 text-slate-600'
        }`}
      >
        Đã có tài khoản?{' '}
        <Link
          href="/login"
          className={`hover:underline ${
            isCust ? 'font-semibold text-accent hover:text-accent-hover' : 'font-bold text-[#0050cd]'
          }`}
        >
          Đăng nhập
        </Link>
      </div>
    </Shell>
  );
}

export interface BookingVehicleCardItem {
  id: number;
  licensePlate: string;
  make: string;
  model: string;
  color?: string | null;
  year?: number | null;
}

export function SharedBookingVehicleCard({
  vehicle,
  isSelected,
  onSelect,
}: {
  vehicle: BookingVehicleCardItem;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-3 ${
        isSelected
          ? 'border-blue-600 bg-blue-50/20 shadow-sm'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="px-2.5 py-0.5 bg-slate-100 rounded text-xs font-mono font-bold text-slate-800">
            {vehicle.licensePlate}
          </span>
          <div
            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
              isSelected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'
            }`}
          >
            {isSelected && <Icon name="check" className="text-[14px] font-bold" />}
          </div>
        </div>
        <h4 className="font-bold text-sm text-slate-900 leading-snug">
          {vehicle.make} {vehicle.model}
        </h4>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {vehicle.color ? `Màu: ${vehicle.color}` : 'Phương tiện'} {vehicle.year ? `• Đời: ${vehicle.year}` : ''}
        </p>
      </div>
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <span className="text-emerald-700 flex items-center gap-1 font-medium">
          <span className="material-symbols-outlined text-[14px]">check_circle</span>
          Hoạt động
        </span>
        <span className={isSelected ? 'text-blue-600 font-bold' : 'text-slate-400'}>
          {isSelected ? 'Đang chọn' : 'Chọn xe'}
        </span>
      </div>
    </div>
  );
}

export interface SharedLoginPayload {
  user: { roles?: string[]; [key: string]: unknown };
  token: string;
  refreshToken: string;
}

export interface SharedLoginViewProps {
  theme: 'customer' | 'internal';
  Shell: React.ComponentType<SharedAuthShellProps>;
  apiPost: (url: string, body: unknown) => Promise<{ data: { data: SharedLoginPayload } }>;
  onAuthenticated: (payload: SharedLoginPayload) => string | null;
  topAction?: { href: string; label: string };
  title: string;
  subtitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  submitId?: string;
  footer?: React.ReactNode;
  extraFormContent?: (helpers: {
    isLocked: boolean;
    setEmail: (value: string) => void;
    setPassword: (value: string) => void;
  }) => React.ReactNode;
}

export function SharedLoginView({
  theme,
  Shell,
  apiPost,
  onAuthenticated,
  topAction,
  title,
  subtitle,
  emailLabel,
  emailPlaceholder,
  submitId,
  footer,
  extraFormContent,
}: SharedLoginViewProps) {
  const isCust = theme === 'customer';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(0);
  const isLocked = lockSeconds > 0;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('reason') === 'account_locked') {
      queueMicrotask(() => {
        setError('Tài khoản của bạn đã bị khóa bởi quản trị viên.');
      });
    } else if (params.get('registered') === 'true') {
      queueMicrotask(() => {
        setSuccess('Đăng ký tài khoản thành công! Vui lòng đăng nhập.');
      });
    } else if (params.get('reset') === 'true' || params.get('reset') === 'success') {
      queueMicrotask(() => {
        setSuccess('Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.');
      });
    }
  }, []);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = setTimeout(() => {
      setLockSeconds((s) => {
        if (s <= 1) setError('');
        return s - 1;
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [lockSeconds]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    setError('');
    setLoading(true);

    try {
      const res = await apiPost('/api/auth/login', { email, password });
      const errMsg = onAuthenticated(res.data.data);
      if (errMsg) {
        setError(errMsg);
      }
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { status?: number; data?: { retryAfter?: number; message?: string } };
      };
      if (apiErr?.response?.status === 429) {
        setLockSeconds(Number(apiErr.response.data?.retryAfter) || 900);
        setPassword('');
      }
      setError(apiErr?.response?.data?.message || 'Đăng nhập thất bại. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell topAction={topAction}>
      <div className="mb-6 text-center">
        <h1
          className={`text-2xl tracking-[-0.02em] ${
            isCust ? 'font-bold text-ink-primary' : 'font-extrabold text-slate-900'
          }`}
        >
          {title}
        </h1>
        <p className={`text-sm mt-1.5 leading-relaxed ${isCust ? 'text-ink-secondary' : 'text-slate-600'}`}>
          {subtitle}
        </p>
      </div>

      {success && <SharedAuthAlert variant="success" theme={theme}>{success}</SharedAuthAlert>}

      {error && (
        <SharedAuthAlert variant={isLocked ? 'lock' : 'error'} theme={theme}>
          <div className="space-y-1">
            <span>{error}</span>
            {isLocked && (
              <p className="text-xs">
                Thử lại sau{' '}
                <strong className="font-mono tabular-nums">
                  {String(Math.floor(lockSeconds / 60)).padStart(2, '0')}:
                  {String(lockSeconds % 60).padStart(2, '0')}
                </strong>
                {' · '}
                <Link
                  href="/forgot-password"
                  className={`underline ${isCust ? 'font-semibold' : 'font-bold'}`}
                >
                  Quên mật khẩu?
                </Link>
              </p>
            )}
          </div>
        </SharedAuthAlert>
      )}

      <form suppressHydrationWarning className="space-y-4" onSubmit={handleLogin}>
        <SharedAuthField
          id="email"
          name="email"
          type="email"
          label={emailLabel}
          icon="mail"
          placeholder={emailPlaceholder}
          required
          disabled={isLocked}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          suppressHydrationWarning
          theme={theme}
        />

        <SharedAuthField
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          label="Mật khẩu"
          icon="lock"
          placeholder="Nhập mật khẩu"
          required
          disabled={isLocked}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          suppressHydrationWarning
          theme={theme}
          rightAdornment={
            <SharedAuthPasswordToggle
              visible={showPassword}
              disabled={isLocked}
              onToggle={() => setShowPassword((v) => !v)}
              theme={theme}
            />
          }
        />

        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[36px]">
            <input
              suppressHydrationWarning
              type="checkbox"
              className={`h-4 w-4 rounded cursor-pointer ${
                isCust
                  ? 'border-hairline text-accent focus:ring-accent/30'
                  : 'border-slate-300 text-[#0050cd] focus:ring-[#0050cd]/30'
              }`}
            />
            <span className={`text-xs font-medium ${isCust ? 'text-ink-secondary' : 'text-slate-600'}`}>
              Ghi nhớ đăng nhập
            </span>
          </label>
          <Link
            href="/forgot-password"
            className={`text-xs font-semibold hover:underline ${
              isCust ? 'text-accent hover:text-accent-hover' : 'text-[#0050cd] hover:text-[#0866ff]'
            }`}
          >
            Quên mật khẩu?
          </Link>
        </div>

        <div className="pt-1">
          <SharedAuthSubmitButton
            id={submitId}
            loading={loading}
            loadingText="Đang xác thực..."
            disabled={isLocked}
            theme={theme}
          >
            {isLocked ? 'Tạm khóa đăng nhập' : 'Đăng nhập'}
          </SharedAuthSubmitButton>
        </div>

        {extraFormContent?.({ isLocked, setEmail, setPassword })}
      </form>

      {footer}
    </Shell>
  );
}

export interface SharedBookingCalendarGridProps {
  year: number;
  month: number;
  firstDayOffset: number;
  daysInMonth: number;
  selectedDate: Date;
  openTime: string;
  closeTime: string;
  getDayState: (cellDate: Date, cellDateStr: string) => {
    isPastOrClosed: boolean;
    isDuplicateDay: boolean;
    title?: string;
  };
  onSelectDate: (newDate: Date) => void;
  warningBanner?: React.ReactNode;
}

export function SharedBookingCalendarGrid({
  year,
  month,
  firstDayOffset,
  daysInMonth,
  selectedDate,
  openTime,
  closeTime,
  getDayState,
  onSelectDate,
  warningBanner,
}: SharedBookingCalendarGridProps) {
  return (
    <>
      <div className="grid grid-cols-7 text-center text-[10px] font-bold text-slate-500 mb-2">
        <span>T2</span>
        <span>T3</span>
        <span>T4</span>
        <span>T5</span>
        <span>T6</span>
        <span>T7</span>
        <span className="text-red-500">CN</span>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {Array.from({ length: firstDayOffset }, (_, idx) => (
          <div key={`empty-${idx}`} className="h-7" />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const dayNum = i + 1;
          const cellDate = new Date(year, month, dayNum);
          const cellDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
          const { isPastOrClosed, isDuplicateDay, title } = getDayState(cellDate, cellDateStr);
          const isSelectedDay = selectedDate.getDate() === dayNum && selectedDate.getMonth() === month && selectedDate.getFullYear() === year;
          const isDisabled = isPastOrClosed || isDuplicateDay;

          return (
            <button
              key={dayNum}
              type="button"
              disabled={isDisabled}
              title={title}
              onClick={() => onSelectDate(cellDate)}
              className={`h-7 rounded-lg font-medium font-mono tabular-nums text-xs flex items-center justify-center transition-all ${
                isPastOrClosed
                  ? 'text-slate-300 cursor-not-allowed line-through'
                  : isDuplicateDay
                    ? 'bg-amber-50 text-amber-500 border border-amber-200 cursor-not-allowed'
                    : isSelectedDay
                      ? 'bg-blue-600 text-white font-bold shadow-sm cursor-pointer'
                      : 'hover:bg-slate-100 text-slate-700 cursor-pointer'
              }`}
            >
              {dayNum}
            </button>
          );
        })}
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
          <span>
            Ngày đang chọn:{' '}
            <strong className="text-slate-800 font-mono tabular-nums">
              {selectedDate.getDate()}/{selectedDate.getMonth() + 1}
            </strong>
          </span>
        </span>
        <span className="whitespace-nowrap">
          Giờ nhận xe ({openTime} - {closeTime})
        </span>
      </div>
      {warningBanner}
    </>
  );
}

export interface SharedBookingSlotGroupProps {
  title: string;
  icon: string;
  iconClassName: string;
  slots: string[];
  selectedSlot: string;
  maxBookingsPerSlot: number;
  slotCounts: Record<string, number>;
  isSlotUnavailable: (slot: string) => boolean;
  onSelectSlot: (slot: string) => void;
}

export function SharedBookingSlotGroup({
  title,
  icon,
  iconClassName,
  slots,
  selectedSlot,
  maxBookingsPerSlot,
  slotCounts,
  isSlotUnavailable,
  onSelectSlot,
}: SharedBookingSlotGroupProps) {
  const availableCount = slots.filter((s) => !isSlotUnavailable(s)).length;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-2">
        <span className="font-bold text-slate-800 flex items-center gap-1.5">
          <span className={`material-symbols-outlined text-base ${iconClassName}`}>{icon}</span>
          {title}
        </span>
        <span className="text-[11px] text-slate-500">
          {availableCount}/{slots.length} khung giờ sẵn sàng
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {slots.map((slot) => {
          const isSlotFull = maxBookingsPerSlot > 0 && (slotCounts[slot] || 0) >= maxBookingsPerSlot;
          const isDisabled = isSlotUnavailable(slot);
          const isSelected = selectedSlot === slot && !isDisabled;
          return (
            <button
              key={slot}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectSlot(slot)}
              className={`py-2 rounded-xl text-xs font-semibold font-mono tabular-nums transition-all border ${
                isDisabled
                  ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed line-through'
                  : isSelected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm cursor-pointer'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 cursor-pointer'
              }`}
            >
              {slot} {isSlotFull ? '(Đầy)' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SharedTableErrorRow({
  colSpan,
  message,
  onRetry,
}: {
  colSpan: number;
  message: string;
  onRetry: () => void;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-12 px-4 text-center">
        <div className="inline-flex flex-col items-center gap-2.5 max-w-md">
          <span className="material-symbols-outlined text-3xl text-rose-500" aria-hidden="true">error</span>
          <p className="text-xs font-semibold text-slate-800">{message}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-1 px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      </td>
    </tr>
  );
}

export function SharedTableEmptyRow({
  colSpan,
  icon = 'folder_off',
  message,
  hasFilter,
  onClearFilter,
  createLabel,
  onCreate,
}: {
  colSpan: number;
  icon?: string;
  message: string;
  hasFilter?: boolean;
  onClearFilter?: () => void;
  createLabel?: string;
  onCreate?: () => void;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-12 px-4 text-center">
        <div className="inline-flex flex-col items-center gap-2.5">
          <span className="material-symbols-outlined text-3xl text-slate-400" aria-hidden="true">{icon}</span>
          <p className="text-xs font-medium text-slate-600">{message}</p>
          <div className="flex items-center gap-2 mt-1">
            {hasFilter && onClearFilter && (
              <button
                type="button"
                onClick={onClearFilter}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
            {createLabel && onCreate && (
              <button
                type="button"
                onClick={onCreate}
                className="px-3.5 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/90 cursor-pointer"
              >
                {createLabel}
              </button>
            )}
          </div>
        </div>
      </td>
    </tr>
  );
}

export function SharedModalActions({
  onCancel,
  submitting,
  submitLabel,
  loadingLabel = 'Đang lưu...',
}: {
  onCancel: () => void;
  submitting: boolean;
  submitLabel: string;
  loadingLabel?: string;
}) {
  return (
    <div className="flex gap-2 justify-end pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
      >
        Hủy
      </button>
      <button
        type="submit"
        disabled={submitting}
        className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#0866ff] to-[#0050cd] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
      >
        {submitting ? loadingLabel : submitLabel}
      </button>
    </div>
  );
}

export function SharedCheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="w-3 h-3" aria-hidden="true">
      <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SharedBookingServiceCard({
  service,
  isChecked,
  onToggle,
}: {
  service: { id: number; title: string; badge?: string; desc: string; icon: string };
  isChecked: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onToggle}
      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
        isChecked ? 'border-blue-600 bg-blue-50/20 shadow-xs' : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div
        className={`w-5 h-5 mt-0.5 rounded-lg border flex items-center justify-center shrink-0 ${
          isChecked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'
        }`}
      >
        {isChecked && <SharedCheckIcon />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="material-symbols-outlined text-blue-600 text-[16px]">{service.icon}</span>
          <h4 className="font-bold text-xs text-slate-900">{service.title}</h4>
          {service.badge && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-600 text-white">{service.badge}</span>
          )}
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">{service.desc}</p>
      </div>
    </div>
  );
}

export function SharedBookingTimeSlotsSection({
  morningSlots,
  afternoonSlots,
  selectedSlot,
  maxBookingsPerSlot,
  slotCounts,
  isSlotUnavailable,
  onSelectSlot,
}: {
  morningSlots: string[];
  afternoonSlots: string[];
  selectedSlot: string;
  maxBookingsPerSlot: number;
  slotCounts: Record<string, number>;
  isSlotUnavailable: (slot: string) => boolean;
  onSelectSlot: (slot: string) => void;
}) {
  return (
    <>
      <SharedBookingSlotGroup
        title="Buổi sáng"
        icon="wb_sunny"
        iconClassName="text-amber-500"
        slots={morningSlots}
        selectedSlot={selectedSlot}
        maxBookingsPerSlot={maxBookingsPerSlot}
        slotCounts={slotCounts}
        isSlotUnavailable={isSlotUnavailable}
        onSelectSlot={onSelectSlot}
      />
      <SharedBookingSlotGroup
        title="Buổi chiều"
        icon="wb_twilight"
        iconClassName="text-blue-500"
        slots={afternoonSlots}
        selectedSlot={selectedSlot}
        maxBookingsPerSlot={maxBookingsPerSlot}
        slotCounts={slotCounts}
        isSlotUnavailable={isSlotUnavailable}
        onSelectSlot={onSelectSlot}
      />
    </>
  );
}

export function useBookingSlots(
  timeSlots: string[],
  minLeadMinutes: number,
  maxBookingsPerSlot: number,
  activeDateStr: string,
  slotCounts: Record<string, number>
) {
  const morningSlots = useMemo(
    () => timeSlots.filter((s) => (Number(s.split(':')[0]) || 0) < 12),
    [timeSlots]
  );
  const afternoonSlots = useMemo(
    () => timeSlots.filter((s) => (Number(s.split(':')[0]) || 0) >= 12),
    [timeSlots]
  );
  const isSlotUnavailable = React.useCallback(
    (date: Date, slot: string) => {
      const [hh, mm] = slot.split(':').map(Number);
      const slotDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh || 0, mm || 0, 0, 0);
      if (slotDate.getTime() < Date.now() + minLeadMinutes * 60_000) return true;
      const dStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      return maxBookingsPerSlot > 0 && dStr === activeDateStr && (slotCounts[slot] || 0) >= maxBookingsPerSlot;
    },
    [minLeadMinutes, maxBookingsPerSlot, activeDateStr, slotCounts]
  );
  return { morningSlots, afternoonSlots, isSlotUnavailable };
}

export function SharedAdminRowActions({
  itemName,
  onEdit,
  onDelete,
  onToggle,
  isActive,
  toggleIcon,
  deleteTitle = 'Xóa / Vô hiệu hóa',
  deleteAriaPrefix = 'Xóa hoặc vô hiệu hóa',
}: {
  itemName: string;
  onEdit: () => void;
  onDelete?: () => void;
  onToggle?: () => void;
  isActive?: boolean;
  toggleIcon?: React.ReactNode;
  deleteTitle?: string;
  deleteAriaPrefix?: string;
}) {
  return (
    <div className="flex items-center justify-end gap-2">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Chỉnh sửa ${itemName}`}
        className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200/80 text-[#0050cd] flex items-center justify-center transition-colors cursor-pointer"
        title="Chỉnh sửa"
      >
        <span className="material-symbols-outlined text-[17px]">edit</span>
      </button>
      {onToggle && (
        <button
          type="button"
          onClick={onToggle}
          aria-label={isActive ? `Vô hiệu hóa ${itemName}` : `Kích hoạt ${itemName}`}
          className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
            isActive
              ? 'bg-rose-50 hover:bg-rose-500 hover:text-white border-rose-200/80 text-rose-600'
              : 'bg-emerald-50 hover:bg-emerald-500 hover:text-white border-emerald-200/80 text-emerald-600'
          }`}
          title={isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
        >
          {toggleIcon}
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`${deleteAriaPrefix} ${itemName}`}
          className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-500 hover:text-white border border-rose-200/80 text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
          title={deleteTitle}
        >
          <span className="material-symbols-outlined text-[17px]">delete</span>
        </button>
      )}
    </div>
  );
}

export function SharedDetailModalShell({
  onClose,
  title,
  codeLabel,
  iconColorClass = 'text-[#0050cd]',
  backdropProps,
  error,
  children,
  footer,
}: {
  onClose: () => void;
  title: string;
  codeLabel: string;
  iconColorClass?: string;
  backdropProps?: React.HTMLAttributes<HTMLDivElement>;
  error?: string | null;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      {...backdropProps}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 border-b border-slate-200/80 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={`w-9 h-9 rounded-xl bg-blue-50 ${iconColorClass} flex items-center justify-center`}>
              <span className="material-symbols-outlined text-[20px]">badge</span>
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">{title}</h2>
              <p className="text-xs text-slate-500 font-mono tabular-nums">{codeLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer"
            title="Đóng"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex flex-col gap-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
              <span className="material-symbols-outlined text-rose-500 text-[18px]">error</span>
              <span>{error}</span>
            </div>
          )}
          {children}
        </div>
        {footer}
      </div>
    </div>
  );
}

export function SharedConfigLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-28 bg-slate-100 rounded-2xl border border-slate-200" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 h-96 bg-slate-100 rounded-2xl border border-slate-200" />
        <div className="lg:col-span-7 h-96 bg-slate-100 rounded-2xl border border-slate-200" />
      </div>
    </div>
  );
}

export function SharedConfigLoadError({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="p-6 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3 text-sm font-semibold text-rose-800">
        <span className="material-symbols-outlined text-rose-600">error</span>
        <span>{error}</span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
      >
        Tải lại cấu hình
      </button>
    </div>
  );
}
