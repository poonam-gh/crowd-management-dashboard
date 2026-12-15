export default function KpiCard({ title, value, sub, change, loading, live }) {
  const up = change != null && change > 0;
  const down = change != null && change < 0;
  return (
    <div className="card kpi">
      <div className="kpi-title">{title}{live && <span className="dot" title="Updating in real time" />}</div>
      <div className="kpi-value">{loading ? <span className="skeleton" /> : value}</div>
      <div className="kpi-sub">
        {change != null && !loading && (
          <span className={up ? 'up' : down ? 'down' : 'flat'}>
            {up ? '▲' : down ? '▼' : '–'} {Math.abs(change).toFixed(0)}%
          </span>
        )}{' '}
        <span className="muted">{sub}</span>
      </div>
    </div>
  );
}
