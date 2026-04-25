// ============================================================
//  FragCharts.jsx
//  Two time-series line charts:
//    1. Memory utilization over time
//    2. External + internal fragmentation over time
//  Uses Chart.js 4 via the chart.js npm package.
// ============================================================
import React, { useEffect, useRef } from 'react';
import {
  Chart,
  LineElement,
  PointElement,
  LineController,
  CategoryScale,
  LinearScale,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';

// Register required Chart.js components
Chart.register(
  LineElement, PointElement, LineController,
  CategoryScale, LinearScale, Filler, Tooltip, Legend
);

// ── Shared chart options ──────────────────────────────────────
const baseOptions = {
  responsive         : true,
  maintainAspectRatio: false,
  animation          : { duration: 200 },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#1e2336',
      borderColor    : 'rgba(255,255,255,0.1)',
      borderWidth    : 1,
      titleColor     : '#8891aa',
      bodyColor      : '#e8eaf0',
      titleFont      : { family: 'JetBrains Mono', size: 10 },
      bodyFont       : { family: 'JetBrains Mono', size: 11 },
    },
  },
  scales: {
    x: {
      ticks: { color: '#4a5268', font: { family: 'JetBrains Mono', size: 9 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
      grid : { color: 'rgba(255,255,255,0.04)' },
    },
    y: {
      min  : 0,
      max  : 100,
      ticks: { color: '#4a5268', font: { family: 'JetBrains Mono', size: 9 }, callback: v => v + '%' },
      grid : { color: 'rgba(255,255,255,0.04)' },
    },
  },
};

// ── Reusable single-chart hook ────────────────────────────────
function useLineChart(canvasRef, config) {
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    if (chartRef.current) {
      // Update existing chart data
      chartRef.current.data = config.data;
      chartRef.current.update('none');
      return;
    }

    // Create chart
    chartRef.current = new Chart(canvasRef.current, config);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });
}

// ── Utilization chart ─────────────────────────────────────────
function UtilChart({ history }) {
  const ref = useRef(null);

  const labels = history.map((_, i) => i.toString());
  const data   = history.map(h => h.util);

  useLineChart(ref, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label          : 'Utilization %',
        data,
        borderColor    : '#4f9cf9',
        backgroundColor: 'rgba(79,156,249,0.08)',
        borderWidth    : 2,
        pointRadius    : data.length > 20 ? 0 : 3,
        pointBackgroundColor: '#4f9cf9',
        tension        : 0.4,
        fill           : true,
      }],
    },
    options: { ...baseOptions },
  });

  return (
    <div className="chart-card">
      <h3>
        Memory Usage Over Time
        <span className="badge badge-blue" style={{ marginLeft: 8 }}>
          {data[data.length - 1]?.toFixed(1) ?? 0}%
        </span>
      </h3>
      <div style={{ position: 'relative', height: 160 }}>
        <canvas ref={ref} />
      </div>
    </div>
  );
}

// ── Fragmentation chart ───────────────────────────────────────
function FragLineChart({ history }) {
  const ref = useRef(null);

  const labels  = history.map((_, i) => i.toString());
  const extData = history.map(h => h.ext);
  const intData = history.map(h => h.int);

  useLineChart(ref, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label          : 'External Frag %',
          data           : extData,
          borderColor    : '#f87171',
          backgroundColor: 'rgba(248,113,113,0.07)',
          borderWidth    : 2,
          pointRadius    : extData.length > 20 ? 0 : 3,
          pointBackgroundColor: '#f87171',
          tension        : 0.4,
          fill           : true,
        },
        {
          label          : 'Internal Frag %',
          data           : intData,
          borderColor    : '#fbbf24',
          backgroundColor: 'rgba(251,191,36,0.05)',
          borderWidth    : 2,
          pointRadius    : intData.length > 20 ? 0 : 3,
          pointBackgroundColor: '#fbbf24',
          tension        : 0.4,
          fill           : true,
          borderDash     : [4, 2],
        },
      ],
    },
    options: { ...baseOptions },
  });

  return (
    <div className="chart-card">
      <h3>
        Fragmentation Over Time
      </h3>
      {/* Custom legend */}
      <div style={{ display: 'flex', gap: 14, marginBottom: 6, fontSize: 10 }}>
        <span style={{ color: '#f87171', fontFamily: 'var(--font-mono)' }}>
          ── External {extData[extData.length-1]?.toFixed(1) ?? 0}%
        </span>
        <span style={{ color: '#fbbf24', fontFamily: 'var(--font-mono)' }}>
          - - Internal {intData[intData.length-1]?.toFixed(1) ?? 0}%
        </span>
      </div>
      <div style={{ position: 'relative', height: 140 }}>
        <canvas ref={ref} />
      </div>
    </div>
  );
}

// ── Combined export ───────────────────────────────────────────
export function FragCharts({ history }) {
  return (
    <div className="charts-row">
      <UtilChart      history={history} />
      <FragLineChart  history={history} />
    </div>
  );
}
