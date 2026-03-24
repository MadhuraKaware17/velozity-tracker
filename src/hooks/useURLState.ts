import { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { FilterState, Status, Priority } from '../types';

function parseArray<T>(val: string | null): T[] {
  if (!val) return [];
  return val.split(',').filter(Boolean) as T[];
}

export function useURLState() {
  const { filters, setFilters, view, setView } = useStore();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlFilters: Partial<FilterState> = {};
    const statuses     = parseArray<Status>(params.get('statuses'));
    const priorities   = parseArray<Priority>(params.get('priorities'));
    const assigneeIds  = parseArray<string>(params.get('assignees'));
    const dueDateFrom  = params.get('from') || '';
    const dueDateTo    = params.get('to') || '';
    const search       = params.get('q') || '';

    if (statuses.length)    urlFilters.statuses    = statuses;
    if (priorities.length)  urlFilters.priorities  = priorities;
    if (assigneeIds.length) urlFilters.assigneeIds = assigneeIds;
    if (dueDateFrom)        urlFilters.dueDateFrom = dueDateFrom;
    if (dueDateTo)          urlFilters.dueDateTo   = dueDateTo;
    if (search)             urlFilters.search      = search;

    if (Object.keys(urlFilters).length > 0) setFilters(urlFilters);

    const viewParam = params.get('view');
    if (viewParam === 'list' || viewParam === 'kanban' || viewParam === 'timeline') setView(viewParam);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.statuses.length)    params.set('statuses',  filters.statuses.join(','));
    if (filters.priorities.length)  params.set('priorities',filters.priorities.join(','));
    if (filters.assigneeIds.length) params.set('assignees', filters.assigneeIds.join(','));
    if (filters.dueDateFrom)        params.set('from',      filters.dueDateFrom);
    if (filters.dueDateTo)          params.set('to',        filters.dueDateTo);
    if (filters.search)             params.set('q',         filters.search);
    params.set('view', view);
    const s = params.toString();
    window.history.replaceState(null, '', s ? `?${s}` : window.location.pathname);
  }, [filters, view]);

  const hasActiveFilters =
    filters.statuses.length > 0 || filters.priorities.length > 0 ||
    filters.assigneeIds.length > 0 || !!filters.dueDateFrom ||
    !!filters.dueDateTo || !!filters.search;

  return { hasActiveFilters };
}
