import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { useStore } from '../../store/useStore';
import { Status, Priority } from '../../types';
import { USERS } from '../../data/seed';
import { STATUS_LABEL, STATUS_COLOR, PRIORITY_LABEL, PRIORITY_COLOR, STATUSES, PRIORITIES } from '../../utils/constants';

/* ─────────────────────────────────────────────────────────────────────────
   Portal dropdown — rendered into document.body so it can never be clipped
   by any ancestor overflow:hidden or stacking context.
───────────────────────────────────────────────────────────────────────── */
interface DropdownPortalProps {
  anchorRef: React.RefObject<HTMLButtonElement>;
  onClose: () => void;
  children: React.ReactNode;
}

const DropdownPortal: React.FC<DropdownPortalProps> = ({ anchorRef, onClose, children }) => {
  const [pos, setPos] = useState<{ top: number; left: number; minWidth: number } | null>(null);

  // Calculate position based on anchor button
  useLayoutEffect(() => {
    if (!anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    setPos({
      top:      rect.bottom + window.scrollY + 4,
      left:     rect.left   + window.scrollX,
      minWidth: Math.max(rect.width, 170),
    });
  }, [anchorRef]);

  // Reposition on scroll / resize
  useEffect(() => {
    const update = () => {
      if (!anchorRef.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      setPos({
        top:      rect.bottom + window.scrollY + 4,
        left:     rect.left   + window.scrollX,
        minWidth: Math.max(rect.width, 170),
      });
    };
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [anchorRef]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      // Don't close if clicking the anchor itself (the button handles toggle)
      if (anchorRef.current?.contains(target)) return;
      onClose();
    };
    // Delay so the button's own onClick fires first
    const id = setTimeout(() => document.addEventListener('mousedown', handler), 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener('mousedown', handler);
    };
  }, [anchorRef, onClose]);

  if (!pos) return null;

  return ReactDOM.createPortal(
    <div
      style={{
        position: 'absolute',
        top:      pos.top,
        left:     pos.left,
        minWidth: pos.minWidth,
        zIndex:   99999,
        background: 'var(--bg-2)',
        border:   '1px solid var(--border-act)',
        borderRadius: 'var(--r-sm)',
        padding:  '5px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04)',
        animation: 'dropIn 0.14s ease',
      }}
    >
      {children}
    </div>,
    document.body
  );
};

/* ─────────────────────────────────────────────────────────────────────────
   MultiSelect component
───────────────────────────────────────────────────────────────────────── */
interface MultiSelectProps<T extends string> {
  label: string;
  options: { value: T; label: string; color?: string }[];
  selected: T[];
  onChange: (vals: T[]) => void;
}

function MultiSelect<T extends string>({ label, options, selected, onChange }: MultiSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  const toggle = useCallback((val: T) => {
    onChange(selected.includes(val) ? selected.filter(v => v !== val) : [...selected, val]);
  }, [selected, onChange]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        ref={btnRef}
        className={`multi-select-trigger${selected.length > 0 ? ' has-value' : ''}`}
        onClick={() => setOpen(o => !o)}
      >
        <span>{label}</span>
        {selected.length > 0 && (
          <span className="multi-select-badge">{selected.length}</span>
        )}
        <svg
          viewBox="0 0 10 6" fill="none"
          style={{
            width: 10, height: 6, marginLeft: 2, flexShrink: 0,
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s',
          }}
        >
          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>

      {open && (
        <DropdownPortal anchorRef={btnRef} onClose={close}>
          {/* Clear selection row if any selected */}
          {selected.length > 0 && (
            <div
              onClick={() => onChange([])}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '5px 10px 8px', borderRadius: 'var(--r-xs)',
                cursor: 'pointer', marginBottom: 5,
                fontSize: 11, color: 'var(--danger)',
                borderBottom: '1px solid var(--border)',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.08)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <svg viewBox="0 0 10 10" fill="none" style={{ width: 10, height: 10 }}>
                <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              Clear selection
            </div>
          )}

          {options.map(opt => {
            const isSelected = selected.includes(opt.value);
            return (
              <div
                key={opt.value}
                className={`multi-select-option${isSelected ? ' selected' : ''}`}
                onClick={() => toggle(opt.value)}
              >
                {/* Checkbox */}
                <div className={`checkbox${isSelected ? ' checked' : ''}`}>
                  {isSelected && (
                    <svg viewBox="0 0 10 8" fill="none">
                      <path d="M1 4l3 3 5-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  )}
                </div>

                {/* Colour dot */}
                {opt.color && (
                  <span style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: opt.color, flexShrink: 0,
                    boxShadow: isSelected ? `0 0 6px ${opt.color}` : 'none',
                  }} />
                )}

                <span style={{ color: isSelected ? 'var(--text)' : 'var(--text-dim)' }}>
                  {opt.label}
                </span>
              </div>
            );
          })}
        </DropdownPortal>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   FilterBar
───────────────────────────────────────────────────────────────────────── */
export const FilterBar: React.FC<{ hasActiveFilters: boolean }> = ({ hasActiveFilters }) => {
  const { filters, setFilters, clearFilters } = useStore();

  return (
    <div className="filter-bar">
      <span className="filter-label">Filter</span>

      <MultiSelect<Status>
        label="Status"
        options={STATUSES.map(s => ({ value: s, label: STATUS_LABEL[s], color: STATUS_COLOR[s] }))}
        selected={filters.statuses}
        onChange={statuses => setFilters({ statuses })}
      />

      <MultiSelect<Priority>
        label="Priority"
        options={PRIORITIES.map(p => ({ value: p, label: PRIORITY_LABEL[p], color: PRIORITY_COLOR[p].dot }))}
        selected={filters.priorities}
        onChange={priorities => setFilters({ priorities })}
      />

      <MultiSelect<string>
        label="Assignee"
        options={USERS.map(u => ({ value: u.id, label: u.name, color: u.color }))}
        selected={filters.assigneeIds}
        onChange={assigneeIds => setFilters({ assigneeIds })}
      />

      <div className="filter-sep" />
      <span className="filter-label">Due</span>

      <input
        type="date"
        className={`date-input${filters.dueDateFrom ? ' has-value' : ''}`}
        value={filters.dueDateFrom}
        onChange={e => setFilters({ dueDateFrom: e.target.value })}
      />
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>→</span>
      <input
        type="date"
        className={`date-input${filters.dueDateTo ? ' has-value' : ''}`}
        value={filters.dueDateTo}
        onChange={e => setFilters({ dueDateTo: e.target.value })}
      />

      {hasActiveFilters && (
        <button className="clear-btn" onClick={clearFilters}>
          <svg viewBox="0 0 12 12" fill="none" style={{ width: 12, height: 12 }}>
            <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          Clear all
        </button>
      )}
    </div>
  );
};
