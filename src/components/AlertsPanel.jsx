import { fmtTime } from '../utils';

const sevClass = (s) => ({ critical: 'sev-high', high: 'sev-high', warning: 'sev-mid', medium: 'sev-mid' }[String(s || '').toLowerCase()] || 'sev-low');

export default function AlertsPanel({ alerts, tz, onClear, onClose }) {
  return (
    <section className="alerts" aria-label="Live alerts">
      <div className="alerts-head">
        <strong>Live alerts</strong>
        <span>
          <button className="ghost small" onClick={onClear} disabled={!alerts.length}>Clear</button>
          <button className="ghost small" onClick={onClose}>Close</button>
        </span>
      </div>
      {alerts.length === 0 ? (
        <p className="muted pad">No alerts yet. Entry/exit events will appear here in real time.</p>
      ) : (
        <ul>
          {alerts.map((a) => (
            <li key={a.id} className={sevClass(a.severity)}>
              <div>
                <b>{String(a.action || 'event').toUpperCase()}</b>{a.personName ? ` · ${a.personName}` : ''}
                {a.zoneName || a.zone || a.zoneId ? ` · ${a.zoneName || a.zone || a.zoneId}` : ''}
                {a.siteName || a.siteId ? ` · ${a.siteName || a.siteId}` : ''}
              </div>
              <div className="meta">
                {a.severity && <span className="tag">{a.severity}</span>}
                {a.message && <span>{a.message} </span>}
                <time>{fmtTime(a.receivedAt, tz, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
