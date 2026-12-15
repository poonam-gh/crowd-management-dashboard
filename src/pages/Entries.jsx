import { useEffect, useState } from 'react';
import { getEntries } from '../api';
import { useSite } from '../components/Layout';
import { dayStartMs, fmtDateTime, fmtDwell } from '../utils';

const SIZES = [10, 25, 50];
const RANGES = [
  { id: 'today', label: 'Today', days: 0 },
  { id: '7d', label: 'Last 7 days', days: -6 },
  { id: '30d', label: 'Last 30 days', days: -29 },
];

export default function Entries() {
  const { siteId, tz } = useSite();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [range, setRange] = useState('today');
  const [res, setRes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => setPage(1), [siteId, pageSize, range]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    const from = dayStartMs(tz, RANGES.find((r) => r.id === range).days);
    getEntries(siteId, from, Date.now(), page, pageSize)
      .then((d) => !cancelled && setRes(d))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [siteId, tz, page, pageSize, range]);

  const records = res?.records || [];
  const totalPages = res?.totalPages || 1;

  return (
    <>
      <div className="row-between">
        <h2>Crowd Entries</h2>
        <div className="filters">
          <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range">
            {RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} aria-label="Rows per page">
            {SIZES.map((s) => <option key={s} value={s}>{s} / page</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error banner">{error}</div>}
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Visitor</th><th>Gender</th><th>Zone</th><th>Entry</th><th>Exit</th><th>Dwell time</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan="6" className="muted pad">Loading…</td></tr>}
            {!loading && !records.length && !error && <tr><td colSpan="6" className="muted pad">No entries in this period.</td></tr>}
            {!loading && records.map((r, i) => (
              <tr key={`${r.personId}-${r.entryUtc}-${i}`}>
                <td>{r.personName || r.personId || 'Unknown'}</td>
                <td>{r.gender || '—'}</td>
                <td>{r.zoneName || '—'}</td>
                <td>{fmtDateTime(r.entryUtc, tz)}</td>
                <td>{r.exitUtc ? fmtDateTime(r.exitUtc, tz) : <span className="tag">Still inside</span>}</td>
                <td>{fmtDwell(r.dwellMinutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="pager">
        <span className="muted">{res?.totalRecords ?? 0} records · Page {res?.pageNumber ?? page} of {totalPages}</span>
        <span>
          <button className="ghost" disabled={page <= 1 || loading} onClick={() => setPage(1)}>« First</button>
          <button className="ghost" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>‹ Prev</button>
          <button className="ghost" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>Next ›</button>
          <button className="ghost" disabled={page >= totalPages || loading} onClick={() => setPage(totalPages)}>Last »</button>
        </span>
      </div>
    </>
  );
}
