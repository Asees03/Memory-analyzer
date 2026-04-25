// ============================================================
//  CompareView.jsx
//  Side-by-side algorithm comparison — runs the same workload
//  through all 4 algorithms and shows metrics.
// ============================================================
import React, { useEffect, useRef } from 'react';
import {
  Chart, BarElement, BarController,
  CategoryScale, LinearScale, Tooltip, Legend,
} from 'chart.js';

Chart.register(BarElement, BarController, CategoryScale, LinearScale, Tooltip, Legend);

const ALGOS = [
  { key: 'firstfit',  label: 'First Fit',  short: 'FF'  },
  { key: 'bestfit',   label: 'Best Fit',   short: 'BF'  },
  { key: 'worstfit',  label: 'Worst Fit',  short: 'WF'  },
  { key: 'nextfit',   label: 'Next Fit',   short: 'NF'  },
];

export function CompareView({ mem }) {
  const chartRef = useRef(null);
  const chartObj = useRef(null);

  // Run simulation with each algorithm
  const results = ALGOS.map(a => ({
    ...a,
    stats: mem.simulateAlgo(a.key),
  }));

  // Bar chart
  useEffect(() => {
    if (!chartRef.current) return;

    const labels  = ALGOS.map(a => a.label);
    const utilD   = results.map(r => parseFloat(r.stats.utilization.toFixed(1)));
    const extD    = results.map(r => parseFloat(r.stats.extFrag.toFixed(1)));
    const intD    = results.map(r => parseFloat(r.stats.intFragPct.toFixed(1)));

    const cfg = {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Utilization %',  data: utilD, backgroundColor: 'rgba(79,156,249,0.7)',  borderColor: '#4f9cf9', borderWidth: 1 },
          { label: 'Ext Frag %',     data: extD,  backgroundColor: 'rgba(248,113,113,0.7)', borderColor: '#f87171', borderWidth: 1 },
          { label: 'Int Frag %',     data: intD,  backgroundColor: 'rgba(251,191,36,0.7)',  borderColor: '#fbbf24', borderWidth: 1 },
        ],
      },
      options: {
        responsive         : true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#8891aa', font: { family: 'JetBrains Mono', size: 10 }, boxWidth: 10, boxHeight: 10 },
          },
          tooltip: {
            backgroundColor: '#1e2336',
            borderColor    : 'rgba(255,255,255,0.1)',
            borderWidth    : 1,
            titleColor     : '#8891aa',
            bodyColor      : '#e8eaf0',
            bodyFont       : { family: 'JetBrains Mono', size: 11 },
          },
        },
        scales: {
          x: { ticks: { color: '#8891aa', font: { family: 'JetBrains Mono', size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { min: 0, max: 100, ticks: { color: '#8891aa', font: { family: 'JetBrains Mono', size: 10 }, callback: v => v+'%' }, grid: { color: 'rgba(255,255,255,0.04)' } },
        },
      },
    };

    if (chartObj.current) {
      chartObj.current.data = cfg.data;
      chartObj.current.update();
    } else {
      chartObj.current = new Chart(chartRef.current, cfg);
    }
    // eslint-disable-next-line
  }, [mem]);

  useEffect(() => {
    return () => { if (chartObj.current) { chartObj.current.destroy(); chartObj.current = null; } };
  }, []);

  const noData = Object.keys(mem.processes).length === 0;

  return (
    <>
      {noData && (
        <div className="card">
          <div className="empty-state">
            Load some processes first (try the 🎲 Demo button), then switch to this tab.
          </div>
        </div>
      )}

      {/* ── Algorithm cards ─────────────────────────────────── */}
      <div className="card">
        <div className="card-title">Algorithm Comparison — Same Workload</div>
        <div className="algo-grid">
          {results.map(r => (
            <div key={r.key} className="algo-card">
              <div className="algo-name">{r.label}</div>

              <div className="algo-metric-val" style={{ color: 'var(--blue)' }}>
                {r.stats.utilization.toFixed(1)}%
              </div>
              <div className="algo-metric-lbl">Utilization</div>
              <div className="algo-bar">
                <div className="algo-bar-fill" style={{ width: `${r.stats.utilization}%`, background: 'var(--blue)' }} />
              </div>

              <div className="algo-metric-val" style={{ color: 'var(--red)' }}>
                {r.stats.extFrag.toFixed(1)}%
              </div>
              <div className="algo-metric-lbl">External Frag</div>
              <div className="algo-bar">
                <div className="algo-bar-fill" style={{ width: `${r.stats.extFrag}%`, background: 'var(--red)' }} />
              </div>

              <div style={{ marginTop: 8, fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {r.stats.procCount} procs · {r.stats.holeCount} holes
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                Largest hole: {r.stats.largestHole} KB
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Bar chart ───────────────────────────────────────── */}
      <div className="chart-card">
        <h3>Fragmentation by Algorithm</h3>
        <div style={{ position: 'relative', height: 240 }}>
          <canvas ref={chartRef} />
        </div>
      </div>

      {/* ── Insight box ─────────────────────────────────────── */}
      <div className="card">
        <div className="card-title">Algorithm Insights</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[
            { label: 'Lowest Ext. Frag', algo: results.reduce((a,b) => a.stats.extFrag < b.stats.extFrag ? a : b), color: 'var(--green)', badge: 'Best' },
            { label: 'Highest Utilization', algo: results.reduce((a,b) => a.stats.utilization > b.stats.utilization ? a : b), color: 'var(--blue)', badge: 'Best' },
            { label: 'Most Holes Created', algo: results.reduce((a,b) => a.stats.holeCount > b.stats.holeCount ? a : b), color: 'var(--red)', badge: 'Worst' },
            { label: 'Largest Free Block', algo: results.reduce((a,b) => a.stats.largestHole > b.stats.largestHole ? a : b), color: 'var(--teal)', badge: 'Best' },
          ].map(({ label, algo, color, badge }) => (
            <div key={label} style={{ background: 'var(--bg-panel)', borderRadius: 8, padding: '10px 12px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color }}>
                {algo.label}
                <span className={`badge badge-${color === 'var(--red)' ? 'red' : 'green'}`} style={{ marginLeft: 6 }}>
                  {badge}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
