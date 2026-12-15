import { createContext, useContext, useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth';
import { getSites } from '../api';
import { useSocket } from '../useSocket';
import { safeTz } from '../utils';
import AlertsPanel from './AlertsPanel';

const SiteCtx = createContext(null);
export const useSite = () => useContext(SiteCtx);

export default function Layout() {
  const { token, logout } = useAuth();
  const [sites, setSites] = useState([]);
  const [siteId, setSiteId] = useState(sessionStorage.getItem('cms_site') || '');
  const [err, setErr] = useState('');
  const [showAlerts, setShowAlerts] = useState(false);
  const socket = useSocket(token, siteId);

  useEffect(() => {
    getSites()
      .then((d) => {
        const list = Array.isArray(d) ? d : d?.sites || [];
        setSites(list);
        setSiteId((cur) => (list.some((s) => s.siteId === cur) ? cur : list[0]?.siteId || ''));
      })
      .catch((e) => setErr(e.message));
  }, []);

  useEffect(() => {
    if (siteId) sessionStorage.setItem('cms_site', siteId);
  }, [siteId]);

  const site = sites.find((s) => s.siteId === siteId);
  const tz = safeTz(site?.timezone || 'UTC');

  return (
    <SiteCtx.Provider value={{ sites, site, siteId, tz, socket }}>
      <div className="shell">
        <aside className="sidebar">
          <div className="brand">◎ <span>Crowd<br />Management</span></div>
          <nav>
            <NavLink to="/" end>Overview</NavLink>
            <NavLink to="/entries">Crowd Entries</NavLink>
          </nav>
          <button className="ghost logout" onClick={logout}>Sign out</button>
        </aside>
        <div className="main">
          <header className="topbar">
            <label className="site-select">
              <span>Site</span>
              <select value={siteId} onChange={(e) => setSiteId(e.target.value)} disabled={!sites.length}>
                {sites.map((s) => <option key={s.siteId} value={s.siteId}>{s.name || s.siteId}</option>)}
              </select>
            </label>
            <div className="topbar-right">
              <span className={`pill ${socket.connected ? 'ok' : 'off'}`}>{socket.connected ? '● Live' : '○ Offline'}</span>
              <button className="bell" onClick={() => setShowAlerts((v) => !v)} aria-label="Toggle alerts">
                🔔{socket.alerts.length > 0 && <span className="badge">{socket.alerts.length}</span>}
              </button>
            </div>
          </header>
          {err && <div className="error banner">Could not load sites: {err}</div>}
          {showAlerts && <AlertsPanel alerts={socket.alerts} tz={tz} onClear={socket.clearAlerts} onClose={() => setShowAlerts(false)} />}
          <main className="content">{siteId ? <Outlet /> : !err && <p className="muted">Loading sites…</p>}</main>
        </div>
      </div>
    </SiteCtx.Provider>
  );
}
