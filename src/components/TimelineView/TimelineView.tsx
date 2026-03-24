import React, { useMemo, useRef, useCallback, useEffect, useState } from 'react';
import { useStore } from '../../store/useStore';
import { PRIORITY_GANTT_COLOR, PRIORITY_LABEL, PRIORITY_COLOR } from '../../utils/constants';
import { formatDueDate, parseLocalDate, todayLocalDate } from '../../utils/date';
import { USERS } from '../../data/seed';

const LABEL_W = 220;  // fixed left label column width (px)
const DAY_W   = 44;   // width of each day column (px)
const ROW_H   = 48;   // height of each task row (px)
const HDR_H   = 52;   // height of the day header row (px)

/* ─── Build date axis ────────────────────────────────────────────────────── */
function buildAxis(offsetWeeks: number) {
  const t   = todayLocalDate();
  const now = new Date(t.year, t.month, t.day);
  // Shift anchor by offsetWeeks
  const anchor = new Date(now);
  anchor.setDate(anchor.getDate() + offsetWeeks * 7);

  const PRE  = 14;
  const POST = 46;
  const days: {
    date: Date; dayNum: string; weekday: string;
    isToday: boolean; isWeekend: boolean; monthStart: boolean; isoKey: string;
  }[] = [];

  for (let i = -PRE; i <= POST; i++) {
    const d = new Date(anchor);
    d.setDate(anchor.getDate() + i);
    const dow = d.getDay();
    days.push({
      date: d,
      dayNum:    String(d.getDate()),
      weekday:   d.toLocaleDateString('en-IN', { weekday: 'short' }),
      isToday:   d.getTime() === now.getTime(),
      isWeekend: dow === 0 || dow === 6,
      monthStart: d.getDate() === 1,
      isoKey: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,
    });
  }
  return { days, todayAbsIdx: PRE, axisStart: days[0].date, axisEnd: days[days.length-1].date };
}

/* ─── Tooltip ──────────────────────────────────────────────────────────────*/
const Tooltip: React.FC<{ text: string; x: number; y: number }> = ({ text, x, y }) => (
  <div style={{
    position: 'fixed', left: x + 14, top: y - 8, zIndex: 9999,
    background: 'rgba(15,15,30,0.97)', border: '1px solid rgba(99,102,241,0.4)',
    borderRadius: 7, padding: '6px 10px', fontSize: 11, color: '#e2e8f0',
    pointerEvents: 'none', whiteSpace: 'nowrap', boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
    maxWidth: 260,
  }}>
    {text}
  </div>
);

/* ─── Component ─────────────────────────────────────────────────────────── */
export const TimelineView: React.FC = () => {
  const { getFilteredTasks, selectTask } = useStore();
  const allTasks = getFilteredTasks();

  // Week offset allows navigating the axis forward/backward
  const [weekOffset, setWeekOffset] = useState(0);

  // Selected date range (isoKey strings)
  const [rangeStart, setRangeStart] = useState<string | null>(null);
  const [rangeEnd,   setRangeEnd]   = useState<string | null>(null);
  const [selecting,  setSelecting]  = useState(false);

  // Tooltip state
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  const { days, todayAbsIdx, axisStart, axisEnd } = useMemo(
    () => buildAxis(weekOffset),
    [weekOffset]
  );
  const totalWidth = days.length * DAY_W;

  /* ── tasks that overlap the current axis ── */
  const timelineTasks = useMemo(() => {
    return allTasks.filter(task => {
      const due   = parseLocalDate(task.dueDate);
      const start = task.startDate ? parseLocalDate(task.startDate) : due;
      return start <= axisEnd && due >= axisStart;
    });
  }, [allTasks, axisStart, axisEnd]);

  /* ── bar geometry ── */
  const getBar = useCallback((task: typeof timelineTasks[0]) => {
    const rawDue   = parseLocalDate(task.dueDate);
    const rawStart = task.startDate ? parseLocalDate(task.startDate) : null;

    if (!rawStart) {
      const clamped = rawDue < axisStart ? axisStart : rawDue > axisEnd ? axisEnd : rawDue;
      const idx     = Math.round((clamped.getTime() - axisStart.getTime()) / 86400000);
      return { left: idx * DAY_W + DAY_W / 2 - 6, width: 12, isMarker: true };
    }

    const cs = rawStart < axisStart ? axisStart : rawStart > axisEnd ? axisEnd : rawStart;
    const ce = rawDue   < axisStart ? axisStart : rawDue   > axisEnd ? axisEnd : rawDue;
    const si = Math.round((cs.getTime() - axisStart.getTime()) / 86400000);
    const ei = Math.round((ce.getTime() - axisStart.getTime()) / 86400000);
    return { left: si * DAY_W, width: Math.max(DAY_W * 0.6, (ei - si + 1) * DAY_W), isMarker: false };
  }, [axisStart, axisEnd]);

  /* ── Synchronized scroll ─────────────────────────────────────────────── */
  // Single scroll container for the whole grid (header + rows together)
  // Label column is a separate flex item — we sync its vertical scroll only
  const gridRef  = useRef<HTMLDivElement>(null);   // scrolls X+Y (header+rows together)
  const labelRef = useRef<HTMLDivElement>(null);   // scrolls Y only (task labels)
  const syncing  = useRef(false);

  const onGridScroll = useCallback(() => {
    if (syncing.current || !gridRef.current || !labelRef.current) return;
    syncing.current = true;
    requestAnimationFrame(() => {
      if (labelRef.current && gridRef.current) {
        labelRef.current.scrollTop = gridRef.current.scrollTop;
      }
      syncing.current = false;
    });
  }, []);

  const onLabelScroll = useCallback(() => {
    if (syncing.current || !gridRef.current || !labelRef.current) return;
    syncing.current = true;
    requestAnimationFrame(() => {
      if (gridRef.current && labelRef.current) {
        gridRef.current.scrollTop = labelRef.current.scrollTop;
      }
      syncing.current = false;
    });
  }, []);

  // Scroll to today on mount or when week offset changes
  useEffect(() => {
    if (!gridRef.current) return;
    const todayPx = todayAbsIdx * DAY_W - gridRef.current.clientWidth / 2 + DAY_W / 2;
    gridRef.current.scrollLeft = Math.max(0, todayPx);
  }, [todayAbsIdx, weekOffset]);

  /* ── Date range selection ─────────────────────────────────────────────── */
  const inRange = useCallback((isoKey: string) => {
    if (!rangeStart) return false;
    const end = rangeEnd ?? rangeStart;
    const [a, b] = rangeStart <= end ? [rangeStart, end] : [end, rangeStart];
    return isoKey >= a && isoKey <= b;
  }, [rangeStart, rangeEnd]);

  const isRangeEdge = useCallback((isoKey: string) => {
    if (!rangeStart) return false;
    const end = rangeEnd ?? rangeStart;
    const [a, b] = rangeStart <= end ? [rangeStart, end] : [end, rangeStart];
    return isoKey === a || isoKey === b;
  }, [rangeStart, rangeEnd]);

  const handleDayMouseDown = useCallback((isoKey: string) => {
    setRangeStart(isoKey);
    setRangeEnd(isoKey);
    setSelecting(true);
  }, []);

  const handleDayMouseEnter = useCallback((isoKey: string) => {
    if (selecting) setRangeEnd(isoKey);
  }, [selecting]);

  const handleDayMouseUp = useCallback(() => {
    setSelecting(false);
  }, []);

  const clearRange = useCallback(() => {
    setRangeStart(null);
    setRangeEnd(null);
    setSelecting(false);
  }, []);

  // Compute how many tasks fall in selected range
  const rangeTaskCount = useMemo(() => {
    if (!rangeStart) return 0;
    const end = rangeEnd ?? rangeStart;
    const [a, b] = rangeStart <= end ? [rangeStart, end] : [end, rangeStart];
    return timelineTasks.filter(task => {
      const due   = task.dueDate;
      const start = task.startDate ?? due;
      return start <= b && due >= a;
    }).length;
  }, [rangeStart, rangeEnd, timelineTasks]);

  // Release selection on mouseup anywhere
  useEffect(() => {
    const up = () => setSelecting(false);
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, []);

  /* ── Range label ── */
  const rangeLabel = useMemo(() => {
    if (!rangeStart) return null;
    const end   = rangeEnd ?? rangeStart;
    const [a, b] = rangeStart <= end ? [rangeStart, end] : [end, rangeStart];
    const fmt    = (s: string) => {
      const [y, m, d] = s.split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    };
    return a === b ? fmt(a) : `${fmt(a)} → ${fmt(b)}`;
  }, [rangeStart, rangeEnd]);

  /* ── Month grouping for header ── */
  const monthGroups = useMemo(() => {
    const groups: { label: string; startIdx: number; span: number }[] = [];
    let cur = '';
    let startIdx = 0;
    days.forEach((d, i) => {
      const mKey = d.date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      if (mKey !== cur) {
        if (cur !== '') groups.push({ label: cur, startIdx, span: i - startIdx });
        cur = mKey; startIdx = i;
      }
    });
    if (cur) groups.push({ label: cur, startIdx, span: days.length - startIdx });
    return groups;
  }, [days]);

  /* ── Rendering ─────────────────────────────────────────────────────────── */
  const t = todayLocalDate();
  const currentMonthLabel = new Date(t.year, t.month, t.day)
    .toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden',
      background: 'var(--bg)', userSelect: 'none',
    }}>

      {/* ── Toolbar ── */}
      <div style={{
        flexShrink: 0, height: 50, padding: '0 18px',
        display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: '1px solid var(--border)', background: 'var(--bg-1)',
      }}>
        {/* Nav arrows */}
        <button onClick={() => setWeekOffset(w => w - 2)} style={navBtnStyle} title="Back 2 weeks">
          ‹‹
        </button>
        <button onClick={() => setWeekOffset(w => w - 1)} style={navBtnStyle} title="Back 1 week">
          ‹
        </button>
        <button
          onClick={() => setWeekOffset(0)}
          style={{ ...navBtnStyle, color: weekOffset === 0 ? 'var(--accent)' : 'var(--text-muted)',
            borderColor: weekOffset === 0 ? 'rgba(99,102,241,0.4)' : undefined,
            background: weekOffset === 0 ? 'rgba(99,102,241,0.1)' : undefined,
          }}
          title="Jump to today"
        >
          Today
        </button>
        <button onClick={() => setWeekOffset(w => w + 1)} style={navBtnStyle} title="Forward 1 week">
          ›
        </button>
        <button onClick={() => setWeekOffset(w => w + 2)} style={navBtnStyle} title="Forward 2 weeks">
          ››
        </button>

        <span style={{
          fontFamily: 'var(--font-d)', fontWeight: 700, fontSize: 14,
          color: 'var(--text)', letterSpacing: '-0.3px', marginLeft: 4,
        }}>
          {currentMonthLabel}
        </span>

        <span style={{
          fontSize: 11, color: 'var(--text-muted)',
          background: 'var(--bg-2)', border: '1px solid var(--border)',
          borderRadius: 20, padding: '2px 10px',
        }}>
          {timelineTasks.length} tasks
        </span>

        {/* Range info */}
        {rangeStart ? (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 7, marginLeft: 'auto',
            background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)',
            borderRadius: 8, padding: '4px 10px',
          }}>
            <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>
              📅 {rangeLabel}
            </span>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
              · {rangeTaskCount} task{rangeTaskCount !== 1 ? 's' : ''}
            </span>
            <button onClick={clearRange} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', fontSize: 14, lineHeight: 1, padding: '0 2px',
            }} title="Clear selection">×</button>
          </div>
        ) : (
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto', opacity: 0.6 }}>
            Click + drag on dates to select a range
          </span>
        )}
      </div>

      {/* ── Main layout ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* ── Fixed label column ── */}
        <div style={{
          width: LABEL_W, flexShrink: 0, display: 'flex', flexDirection: 'column',
          borderRight: '1px solid var(--border)', background: 'var(--bg-1)', zIndex: 10,
        }}>
          {/* Label header cell (aligns with HDR_H) */}
          <div style={{
            height: HDR_H, flexShrink: 0,
            display: 'flex', alignItems: 'flex-end', padding: '0 14px 8px',
            borderBottom: '1px solid var(--border)', background: 'var(--bg-2)',
          }}>
            <span style={{
              fontSize: 10, fontWeight: 700, color: 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: '0.5px',
            }}>
              Task / Assignee
            </span>
          </div>

          {/* Label rows — synced vertical scroll */}
          <div
            ref={labelRef}
            className="timeline-label-scroll"
            style={{ flex: 1, overflowY: 'scroll', overflowX: 'hidden', scrollbarWidth: 'none' }}
            onScroll={onLabelScroll}
          >
            {timelineTasks.length === 0 ? (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', height: 200, gap: 8,
                color: 'var(--text-muted)', padding: 24, textAlign: 'center',
              }}>
                <span style={{ fontSize: 28 }}>📅</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-dim)' }}>
                  No tasks in this range
                </span>
                <span style={{ fontSize: 11 }}>
                  Try navigating with the arrows above
                </span>
              </div>
            ) : (
              timelineTasks.map(task => {
                const assignee = USERS.find(u => u.id === task.assigneeId);
                const pc = PRIORITY_COLOR[task.priority];
                return (
                  <div
                    key={task.id}
                    onClick={() => selectTask(task.id)}
                    style={{
                      height: ROW_H, display: 'flex', alignItems: 'center',
                      gap: 8, padding: '0 10px',
                      borderBottom: '1px solid var(--border)',
                      cursor: 'pointer', transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(99,102,241,0.05)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    {assignee && (
                      <div style={{
                        width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                        background: assignee.color,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 9, fontWeight: 700, color: 'white', fontFamily: 'var(--font-d)',
                        boxShadow: `0 0 0 2px var(--bg-1)`,
                      }}>
                        {assignee.initials}
                      </div>
                    )}
                    <div style={{ overflow: 'hidden', flex: 1 }}>
                      <div style={{
                        fontSize: 11, fontWeight: 500, color: 'var(--text)',
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                      }}>
                        {task.title}
                      </div>
                      <div style={{ fontSize: 9, color: pc.text, marginTop: 1, fontWeight: 600 }}>
                        {PRIORITY_LABEL[task.priority]}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            {/* Bottom padding row so last item isn't cut off */}
            <div style={{ height: 20 }} />
          </div>
        </div>

        {/* ── Scrollable grid (X + Y) — header + rows in ONE scroll container ── */}
        <div
          ref={gridRef}
          style={{ flex: 1, overflow: 'auto' }}
          onScroll={onGridScroll}
        >
          {/* Inner wide canvas */}
          <div style={{ width: totalWidth, minHeight: '100%', position: 'relative' }}>

            {/* ── Day header (sticky top inside grid scroll) ── */}
            <div style={{
              position: 'sticky', top: 0, zIndex: 8,
              height: HDR_H, width: totalWidth,
              background: 'var(--bg-2)', borderBottom: '1px solid var(--border)',
            }}>
              {/* Month labels row */}
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: 18,
                display: 'flex',
              }}>
                {monthGroups.map((mg, i) => (
                  <div key={i} style={{
                    position: 'absolute',
                    left: mg.startIdx * DAY_W,
                    width: mg.span * DAY_W,
                    height: 18,
                    display: 'flex', alignItems: 'center', paddingLeft: 6,
                    fontSize: 9, fontWeight: 700, color: 'var(--accent)',
                    textTransform: 'uppercase', letterSpacing: '0.4px',
                    borderRight: '1px solid var(--border)',
                    overflow: 'hidden', whiteSpace: 'nowrap',
                  }}>
                    {mg.span * DAY_W > 30 ? mg.label : ''}
                  </div>
                ))}
              </div>

              {/* Day cells row */}
              <div style={{
                position: 'absolute', top: 18, left: 0, right: 0,
                height: HDR_H - 18, display: 'flex',
              }}>
                {days.map((d, i) => {
                  const isInRange  = inRange(d.isoKey);
                  const isEdge     = isRangeEdge(d.isoKey);
                  return (
                    <div
                      key={i}
                      onMouseDown={() => handleDayMouseDown(d.isoKey)}
                      onMouseEnter={() => handleDayMouseEnter(d.isoKey)}
                      onMouseUp={handleDayMouseUp}
                      style={{
                        width: DAY_W, flexShrink: 0, height: '100%',
                        display: 'flex', flexDirection: 'column',
                        alignItems: 'center', justifyContent: 'center',
                        borderRight: '1px solid var(--border)',
                        cursor: 'pointer', position: 'relative',
                        background: isEdge
                          ? 'rgba(99,102,241,0.35)'
                          : isInRange
                          ? 'rgba(99,102,241,0.15)'
                          : d.isToday
                          ? 'rgba(99,102,241,0.1)'
                          : d.isWeekend
                          ? 'rgba(255,255,255,0.02)'
                          : 'transparent',
                        transition: 'background 0.08s',
                      }}
                    >
                      <span style={{
                        fontSize: d.isToday ? 12 : 11,
                        fontWeight: d.isToday ? 800 : isInRange ? 600 : 400,
                        color: isEdge ? 'white'
                             : d.isToday ? 'var(--accent)'
                             : isInRange ? 'var(--text)'
                             : d.isWeekend ? 'rgba(255,255,255,0.3)'
                             : 'var(--text-muted)',
                        lineHeight: 1,
                      }}>
                        {d.dayNum}
                      </span>
                      <span style={{
                        fontSize: 8, marginTop: 2, lineHeight: 1,
                        color: isEdge ? 'rgba(255,255,255,0.8)'
                             : d.isToday ? 'var(--accent)'
                             : isInRange ? 'var(--text-dim)'
                             : 'var(--text-muted)',
                        opacity: 0.8,
                      }}>
                        {d.weekday}
                      </span>
                      {d.isToday && (
                        <div style={{
                          position: 'absolute', bottom: 0, left: '50%',
                          transform: 'translateX(-50%)',
                          width: 4, height: 4, borderRadius: '50%',
                          background: 'var(--accent)',
                        }} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Task rows ── */}
            <div style={{ position: 'relative' }}>
              {/* Today vertical line */}
              <div style={{
                position: 'absolute',
                left: todayAbsIdx * DAY_W + DAY_W / 2 - 1,
                top: 0, bottom: 0, width: 2,
                background: 'linear-gradient(180deg, var(--accent) 0%, rgba(99,102,241,0.05) 100%)',
                zIndex: 4, pointerEvents: 'none',
              }} />

              {/* Selected range vertical overlay */}
              {rangeStart && (() => {
                const end   = rangeEnd ?? rangeStart;
                const [a, b] = rangeStart <= end ? [rangeStart, end] : [end, rangeStart];
                const si = days.findIndex(d => d.isoKey === a);
                const ei = days.findIndex(d => d.isoKey === b);
                if (si < 0 || ei < 0) return null;
                return (
                  <div style={{
                    position: 'absolute',
                    left: si * DAY_W, top: 0, bottom: 0,
                    width: (ei - si + 1) * DAY_W,
                    background: 'rgba(99,102,241,0.07)',
                    borderLeft:  '2px solid rgba(99,102,241,0.5)',
                    borderRight: '2px solid rgba(99,102,241,0.5)',
                    zIndex: 1, pointerEvents: 'none',
                  }} />
                );
              })()}

              {timelineTasks.length === 0 ? (
                <div style={{ height: 200 }} />
              ) : (
                timelineTasks.map((task, rowIdx) => {
                  const bar   = getBar(task);
                  const color = PRIORITY_GANTT_COLOR[task.priority];
                  const { label: dueLabel, isOverdue } = formatDueDate(task.dueDate);

                  return (
                    <div
                      key={task.id}
                      style={{
                        height: ROW_H, position: 'relative',
                        borderBottom: '1px solid var(--border)',
                        background: rowIdx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.008)',
                      }}
                    >
                      {/* Weekend column shading */}
                      {days.map((d, di) => !d.isWeekend ? null : (
                        <div key={di} style={{
                          position: 'absolute', top: 0, bottom: 0,
                          left: di * DAY_W, width: DAY_W,
                          background: 'rgba(255,255,255,0.012)',
                          pointerEvents: 'none',
                        }} />
                      ))}

                      {bar.isMarker ? (
                        <div
                          onMouseEnter={e => setTooltip({ text: `${task.title} — due ${dueLabel} (no start date)`, x: e.clientX, y: e.clientY })}
                          onMouseMove={e  => setTooltip(t => t ? { ...t, x: e.clientX, y: e.clientY } : null)}
                          onMouseLeave={() => setTooltip(null)}
                          onClick={() => selectTask(task.id)}
                          style={{
                            position: 'absolute',
                            left: bar.left, top: '50%',
                            transform: 'translateY(-50%)',
                            width: 12, height: 12, borderRadius: '50%',
                            background: color, border: '2px solid var(--bg)',
                            boxShadow: `0 0 8px ${color}80`,
                            zIndex: 3, cursor: 'pointer',
                            transition: 'transform 0.15s, box-shadow 0.15s',
                          }}
                          onMouseDown={e => {
                            e.currentTarget.style.transform = 'translateY(-50%) scale(1.5)';
                          }}
                        />
                      ) : (
                        <div
                          onMouseEnter={e => setTooltip({ text: `${task.title} — ${dueLabel}${isOverdue ? ' ⚠ overdue' : ''}`, x: e.clientX, y: e.clientY })}
                          onMouseMove={e  => setTooltip(t => t ? { ...t, x: e.clientX, y: e.clientY } : null)}
                          onMouseLeave={() => setTooltip(null)}
                          onClick={() => selectTask(task.id)}
                          style={{
                            position: 'absolute',
                            left: bar.left, top: '50%',
                            transform: 'translateY(-50%)',
                            width: bar.width, height: 24,
                            borderRadius: 5, zIndex: 3, cursor: 'pointer',
                            background: isOverdue
                              ? `repeating-linear-gradient(45deg, ${color}cc 0px, ${color}cc 4px, ${color}66 4px, ${color}66 8px)`
                              : `linear-gradient(90deg, ${color}ff, ${color}bb)`,
                            boxShadow: `0 2px 10px ${color}55`,
                            display: 'flex', alignItems: 'center',
                            padding: '0 8px', overflow: 'hidden',
                            fontSize: 9, fontWeight: 700, color: 'white',
                            whiteSpace: 'nowrap',
                            transition: 'filter 0.12s, box-shadow 0.12s',
                          }}
                          onMouseDown={e => {
                            e.currentTarget.style.filter = 'brightness(1.35)';
                            e.currentTarget.style.boxShadow = `0 4px 18px ${color}99`;
                          }}
                          onMouseUp={e => {
                            e.currentTarget.style.filter = '';
                            e.currentTarget.style.boxShadow = `0 2px 10px ${color}55`;
                          }}
                        >
                          {bar.width > 56 ? task.title : ''}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              {/* Bottom padding */}
              <div style={{ height: 16 }} />
            </div>
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && <Tooltip text={tooltip.text} x={tooltip.x} y={tooltip.y} />}
    </div>
  );
};

/* ── Nav button style ── */
const navBtnStyle: React.CSSProperties = {
  height: 28, padding: '0 10px',
  background: 'var(--bg-2)', border: '1px solid var(--border)',
  borderRadius: 6, color: 'var(--text-muted)',
  fontFamily: 'var(--font-b)', fontSize: 13, fontWeight: 600,
  cursor: 'pointer', transition: 'all 0.15s',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
};
