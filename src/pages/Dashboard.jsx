import { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getDemographics, getDwell, getFootfall, getOccupancy } from '../api';
import { useSite } from '../components/Layout';
import KpiCard from '../components/KpiCard';
import { dayStartMs, fmtDwell, fmtTime, parseDemographics, parseOccupancy, pctChange } from '../utils';

const COLORS = { male: '#3b82f6', female: '#ec4899' };

export default function Dashboard() {
  const { siteId, tz, socket } = useSite();
  const [state, setState] = useState({ loading: true, error: '' });
  const [data, setData] = useState({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const now = Date.now();
      const t0 = dayStartMs(tz, 0, now);
      const y0 = dayStartMs(tz, -1, now);
      const yNow = now - 24 * 3600 * 1000;
      const results = await Promise.allSettled([
        getFootfall(siteId, t0, now),
        getFootfall(siteId, y0, yNow),
        getDwell(siteId, t0, now),
        getDwell(siteId, y0, yNow),
        getOccupancy(siteId, t0, now),
        getDemographics(siteId, t0, now),
      ]);
      if (cancelled) return;
      const [ff, ffY, dw, dwY, occ, demo] = results.map((r) => (r.status === 'fulfilled' ? r.value : null));
      const failed = results.filter((r) => r.status === 'rejected');
      setData({ ff, ffY, dw, dwY, occ: parseOccupancy(occ), demo: parseDemographics(demo) });
      setState({ loading: false, error: failed.length === results.length ? failed[0].reason.message : failed.length ? 'Some widgets could not be loaded.' : '' });
    };
    setState({ loading: true, error: '' });
    load();
    const id = setInterval(load, 60000); // light refresh for the charts; live count comes via Socket.IO
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [siteId, tz]);

  const latestOcc = data.occ?.length ? data.occ[data.occ.length - 1].occupancy : null;
  const liveCount = socket.live?.count ?? (latestOcc != null ? Math.round(latestOcc) : null);

  const totals = useMemo(() => {
    const m = (data.demo || []).reduce((a, r) => a + r.male, 0);
    const f = (data.demo || []).reduce((a, r) => a + r.female, 0);
    return [{ name: 'Male', value: m, key: 'male' }, { name: 'Female', value: f, key: 'female' }];
  }, [data.demo]);
  const totalPeople = totals[0].value + totals[1].value;

  const occSeries = (data.occ || []).map((r) => ({ ...r, label: fmtTime(r.t, tz) }));
  const demoSeries = (data.demo || []).map((r) => ({ ...r, label: fmtTime(r.t, tz) }));
  const L = state.loading;

  return (
    <>
      <h2>Overview</h2>
      {state.error && <div className="error banner">{state.error}</div>}
      <div className="kpis">
        <KpiCard title="Live Occupancy" live loading={L && liveCount == null} value={liveCount ?? '—'} sub="people inside now" />
        <KpiCard title="Today's Footfall" loading={L} value={data.ff?.footfall ?? '—'} change={pctChange(data.ff?.footfall, data.ffY?.footfall)} sub={pctChange(data.ff?.footfall, data.ffY?.footfall) == null ? 'no data for yesterday' : 'vs same time yesterday'} />
        <KpiCard title="Average Dwell Time" loading={L} value={fmtDwell(data.dw?.avgDwellMinutes)} change={pctChange(data.dw?.avgDwellMinutes, data.dwY?.avgDwellMinutes)} sub={pctChange(data.dw?.avgDwellMinutes, data.dwY?.avgDwellMinutes) == null ? 'no data for yesterday' : 'vs same time yesterday'} />
      </div>

      <div className="card chart">
        <h3>Occupancy over time (today)</h3>
        {!L && !occSeries.length ? <p className="muted pad">No occupancy data for today yet.</p> : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={occSeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <defs><linearGradient id="occ" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.5} /><stop offset="95%" stopColor="#6366f1" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="label" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Area type="monotone" dataKey="occupancy" name="Occupancy" stroke="#6366f1" fill="url(#occ)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid2">
        <div className="card chart">
          <h3>Demographics over time (today)</h3>
          {!L && !demoSeries.length ? <p className="muted pad">No demographic data for today yet.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={demoSeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="label" fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="male" name="Male" stroke={COLORS.male} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="female" name="Female" stroke={COLORS.female} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="card chart">
          <h3>Gender split</h3>
          {!L && !totalPeople ? <p className="muted pad">No data.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={totals} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                  {totals.map((t) => <Cell key={t.key} fill={COLORS[t.key]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </>
  );
}
