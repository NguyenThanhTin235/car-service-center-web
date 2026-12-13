'use client';

type Highlight = 'navy' | 'blue' | 'silver' | 'obsidian';

const highlights: Record<Highlight, { card: string; label: string; value: string; detail: string; divider: string; icon: string; iconBox: string }> = {
  navy: {
    card: 'border-[#0c2340] bg-[#0c2340] text-white shadow-md',
    label: 'text-slate-300', value: 'text-white', detail: 'text-slate-300', divider: 'border-white/10', icon: 'text-slate-100', iconBox: 'border border-white/15 bg-white/10',
  },
  blue: {
    card: 'border-blue-800 bg-[#0050cd] text-white shadow-md shadow-blue-900/15',
    label: 'text-blue-100', value: 'text-white', detail: 'text-blue-100', divider: 'border-white/15', icon: 'text-blue-50', iconBox: 'border border-white/15 bg-white/15',
  },
  silver: {
    card: 'border-slate-300 bg-[#e4e7ec] text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white',
    label: 'text-slate-600 dark:text-slate-300', value: 'text-slate-950 dark:text-white', detail: 'text-slate-600 dark:text-slate-300', divider: 'border-black/10 dark:border-white/10', icon: 'text-slate-700 dark:text-slate-200', iconBox: 'border border-slate-300 bg-white/80 dark:border-slate-600 dark:bg-slate-700',
  },
  obsidian: {
    card: 'border-slate-800 bg-[#111827] text-white shadow-md',
    label: 'text-slate-300', value: 'text-white', detail: 'text-slate-300', divider: 'border-white/10', icon: 'text-amber-300', iconBox: 'border border-white/15 bg-white/10',
  },
};

const tones = {
  default: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  primary: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
};

export function ReportKpiCard({
  label,
  value,
  detail,
  icon,
  tone = 'default',
  highlight,
  size = 'default',
}: {
  label: string;
  value: string;
  detail?: string;
  icon: string;
  tone?: 'default' | 'primary' | 'success' | 'warning';
  highlight?: Highlight;
  size?: 'default' | 'lg';
}) {
  const theme = highlight ? highlights[highlight] : undefined;
  const isLarge = size === 'lg';

  return (
    <article
      className={`min-w-0 rounded-2xl border shadow-sm flex flex-col justify-between ${
        isLarge ? 'min-h-[188px] sm:min-h-[208px] p-5 sm:p-6' : 'p-4 sm:p-5'
      } ${theme?.card ?? 'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-white'}`}
    >
      <div className={`flex items-start justify-between gap-3 ${isLarge ? '' : 'min-h-[88px]'}`}>
        <div className="min-w-0">
          <p className={`${isLarge ? 'text-sm' : 'text-xs'} font-semibold ${theme?.label ?? 'text-slate-500 dark:text-slate-400'}`}>
            {label}
          </p>
          <p
            className={`mt-2 truncate font-mono font-bold tracking-tight tabular-nums ${
              isLarge ? 'mt-3 text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
            } ${theme?.value ?? 'text-slate-950 dark:text-white'}`}
          >
            {value}
          </p>
          {!isLarge && detail && (
            <p className={`mt-1.5 text-xs leading-5 ${theme?.detail ?? 'text-slate-500 dark:text-slate-400'}`}>
              {detail}
            </p>
          )}
        </div>
        <span
          className={`material-symbols-outlined flex shrink-0 items-center justify-center rounded-xl ${
            isLarge ? 'h-11 w-11' : 'h-10 w-10'
          } ${theme ? `${theme.iconBox} ${theme.icon}` : tones[tone]}`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>

      {isLarge && detail && (
        <div className={`mt-4 border-t pt-3 ${theme?.divider ?? 'border-slate-100 dark:border-slate-800'}`}>
          <p className={`truncate text-xs font-medium ${theme?.detail ?? 'text-slate-500 dark:text-slate-400'}`}>
            {detail}
          </p>
        </div>
      )}
    </article>
  );
}
