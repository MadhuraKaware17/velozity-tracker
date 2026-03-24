// Use local date string to avoid UTC offset issues
function localDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function today(): string {
  return localDateStr(new Date());
}

export function daysDiff(dateStr: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  // Parse as local date to avoid UTC shift
  const [y, mo, d] = dateStr.split('-').map(Number);
  const target = new Date(y, mo - 1, d);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDueDate(dateStr: string): {
  label: string; isOverdue: boolean; isDueToday: boolean;
} {
  const diff = daysDiff(dateStr);
  if (diff === 0) return { label: 'Due Today', isOverdue: false, isDueToday: true };
  if (diff < 0)  return { label: `${Math.abs(diff)}d overdue`, isOverdue: true, isDueToday: false };
  const [y, mo, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, mo - 1, d);
  const label = dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return { label, isOverdue: false, isDueToday: false };
}

export function dateOffsetStr(baseDateStr: string | null, offsetDays: number): string {
  const base = baseDateStr ? (() => { const [y,m,d] = baseDateStr.split('-').map(Number); return new Date(y, m-1, d); })() : new Date();
  base.setDate(base.getDate() + offsetDays);
  return localDateStr(base);
}

export function getCurrentMonthRange(): { start: Date; end: Date; days: number } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { start, end, days: end.getDate() };
}

export function todayLocalDate(): { year: number; month: number; day: number } {
  const n = new Date();
  return { year: n.getFullYear(), month: n.getMonth(), day: n.getDate() };
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDateShort(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
