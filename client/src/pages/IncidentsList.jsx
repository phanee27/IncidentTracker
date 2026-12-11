import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, SearchX, X } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import IncidentTable from '../components/IncidentTable';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import { PageLoader } from '../components/Loader';
import useAuth from '../hooks/useAuth';
import useToast from '../hooks/useToast';
import useDebounce from '../hooks/useDebounce';
import { deleteIncident, getIncidents } from '../services/incidentService';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/formatters';

const PAGE_SIZE = 10;

export default function IncidentsList() {
  const { user } = useAuth();
  const toast = useToast();

  // Filters live in the URL (e.g. /incidents?status=Open&page=2),
  // so links from the dashboard and the browser back button just work.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || '';
  const priority = searchParams.get('priority') || '';
  const category = searchParams.get('category') || '';
  const assigned = searchParams.get('assigned') || '';
  const urlSearch = searchParams.get('search') || '';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebounce(searchInput);

  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Changing any filter resets the list to page 1.
  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (!('page' in changes)) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  // Keep the search box in sync when the URL changes from outside (e.g. sidebar link).
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Push the typed search into the URL once the user stops typing.
  useEffect(() => {
    if (debouncedSearch.trim() !== urlSearch) updateParams({ search: debouncedSearch.trim() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const queryString = searchParams.toString();

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    getIncidents({ ...Object.fromEntries(new URLSearchParams(queryString)), limit: PAGE_SIZE })
      .then((data) => {
        if (ignore) return;
        setIncidents(data.incidents);
        setPagination(data.pagination);
      })
      .catch((error) => !ignore && toast.error(getErrorMessage(error)))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [queryString, reloadKey, toast]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteIncident(toDelete._id);
      toast.success('Incident deleted');
      setToDelete(null);
      // If we removed the last row of a page, go back one page.
      if (incidents.length === 1 && page > 1) updateParams({ page: String(page - 1) });
      else setReloadKey((key) => key + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(status || priority || category || urlSearch);
  const isReporter = user.role === 'reporter';
  const title = assigned === 'me' ? 'Assigned to Me' : isReporter ? 'My Incidents' : 'All Incidents';
  const description =
    assigned === 'me'
      ? 'Incidents currently assigned to you.'
      : isReporter
        ? 'Incidents you have reported and their current status.'
        : 'Every incident reported in the organisation.';

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <Link to="/incidents/new" className="btn btn-primary">
            <Plus className="h-4 w-4" /> Report Incident
          </Link>
        }
      />

      <div className="card">
        {/* Search and filters */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-9"
              placeholder="Search by title…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search incidents by title"
            />
          </div>
          <div className="grid grid-cols-3 gap-3 lg:flex">
            <select className="input lg:w-40" value={status} onChange={(e) => updateParams({ status: e.target.value })} aria-label="Filter by status">
              <option value="">All statuses</option>
              {STATUSES.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
            <select className="input lg:w-40" value={priority} onChange={(e) => updateParams({ priority: e.target.value })} aria-label="Filter by priority">
              <option value="">All priorities</option>
              {PRIORITIES.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
            <select className="input lg:w-40" value={category} onChange={(e) => updateParams({ category: e.target.value })} aria-label="Filter by category">
              <option value="">All categories</option>
              {CATEGORIES.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </div>
          {hasFilters && (
            <button
              type="button"
              className="btn btn-secondary shrink-0"
              onClick={() => {
                setSearchInput('');
                updateParams({ status: '', priority: '', category: '', search: '' });
              }}
            >
              <X className="h-4 w-4" /> Clear
            </button>
          )}
        </div>

        {loading ? (
          <PageLoader label="Loading incidents…" />
        ) : incidents.length === 0 ? (
          hasFilters ? (
            <EmptyState
              icon={SearchX}
              title="No incidents match your filters"
              description="Try a different search term or clear the filters."
            />
          ) : (
            <EmptyState
              title={assigned === 'me' ? 'Nothing assigned to you' : 'No incidents yet'}
              description={
                assigned === 'me'
                  ? 'Incidents an admin assigns to you will show up here.'
                  : 'When an IT issue is reported it will appear here.'
              }
              action={
                assigned !== 'me' && (
                  <Link to="/incidents/new" className="btn btn-primary">
                    <Plus className="h-4 w-4" /> Report Incident
                  </Link>
                )
              }
            />
          )
        ) : (
          <>
            <IncidentTable incidents={incidents} onDelete={setToDelete} />
            <Pagination
              {...pagination}
              onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
            />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete incident?"
        message={`"${toDelete?.title}" will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete incident"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
