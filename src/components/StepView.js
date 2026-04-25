// ============================================================
//  StepView.jsx
//  Step-by-step playback of all allocation events.
//  Lets you navigate forward/backward through snapshots.
// ============================================================
import React from 'react';

export function StepView({ mem, stepIdx, onStepChange }) {
  const snapshots = mem.snapshots;
  const total     = snapshots.length;

  if (total === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          No steps recorded yet. Allocate some processes on the Simulate tab first.
        </div>
      </div>
    );
  }

  const snap  = snapshots[stepIdx];
  const stats = snap.stats;

  return (
    <>
      <div className="card">
        <div className="card-title">Step-by-Step Playback</div>

        {/* ── Controls ──────────────────────────────────────── */}
        <div className="step-controls">
          <button
            className="step-btn"
            onClick={() => onStepChange(0)}
            disabled={stepIdx === 0}
          >
            ⏮ First
          </button>
          <button
            className="step-btn"
            onClick={() => onStepChange(stepIdx - 1)}
            disabled={stepIdx === 0}
          >
            ← Prev
          </button>

          <div className="step-info">
            Step {stepIdx + 1} / {total}
            <br />
            <span style={{ color: 'var(--blue)' }}>{snap.action}</span>
          </div>

          <button
            className="step-btn"
            onClick={() => onStepChange(stepIdx + 1)}
            disabled={stepIdx === total - 1}
          >
            Next →
          </button>
          <button
            className="step-btn"
            onClick={() => onStepChange(total - 1)}
            disabled={stepIdx === total - 1}
          >
            Last ⏭
          </button>
        </div>

        {/* ── Progress bar ─────────────────────────────────── */}
        <div className="progress-bar" style={{ marginBottom: 12 }}>
          <div
            className="progress-fill"
            style={{
              width     : `${((stepIdx + 1) / total) * 100}%`,
              background: 'var(--blue)',
            }}
          />
        </div>

        {/* ── Memory map at this step ───────────────────────── */}
        <div style={{ height: 56, display: 'flex', borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)' }}>
          {snap.blocks.map((b, i) => {
            const pct = (b.size / mem.total) * 100;
            if (pct < 0.05) return null;
            return (
              <div
                key={i}
                style={{
                  width     : `${pct}%`,
                  height    : '100%',
                  background: b.allocated
                    ? b.color
                    : 'rgba(255,255,255,0.04)',
                  borderRight: !b.allocated ? '1px dashed rgba(255,255,255,0.08)' : 'none',
                  display   : 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow  : 'hidden',
                  transition: 'all 0.3s ease',
                }}
                title={b.allocated ? `${b.pname} — ${b.size} KB` : `Free — ${b.size} KB`}
              >
                {pct > 4 && b.allocated && (
                  <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.9)', fontFamily: 'var(--font-mono)', fontWeight: 600, pointerEvents: 'none' }}>
                    {b.pname}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Stats at this step ───────────────────────────── */}
        <div className="step-detail">
          Util: <strong style={{ color: 'var(--blue)'  }}>{stats.utilization.toFixed(1)}%</strong>
          &nbsp;·&nbsp;
          Ext Frag: <strong style={{ color: 'var(--red)'   }}>{stats.extFrag.toFixed(1)}%</strong>
          &nbsp;·&nbsp;
          Int Frag: <strong style={{ color: 'var(--amber)' }}>{stats.intFragPct.toFixed(1)}%</strong>
          &nbsp;·&nbsp;
          Processes: <strong>{stats.procCount}</strong>
          &nbsp;·&nbsp;
          Holes: <strong>{stats.holeCount}</strong>
        </div>
      </div>

      {/* ── Full history list ────────────────────────────────── */}
      <div className="card">
        <div className="card-title">Event Log</div>
        <div style={{ maxHeight: 260, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
          {snapshots.map((s, i) => (
            <div
              key={i}
              onClick={() => onStepChange(i)}
              style={{
                display     : 'flex',
                alignItems  : 'center',
                gap         : 10,
                padding     : '6px 10px',
                borderRadius: 6,
                cursor      : 'pointer',
                background  : i === stepIdx ? 'var(--blue-dim)' : 'transparent',
                border      : `1px solid ${i === stepIdx ? 'rgba(79,156,249,0.3)' : 'transparent'}`,
                transition  : 'all 0.1s',
              }}
            >
              <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', minWidth: 28 }}>
                #{i + 1}
              </span>
              <span style={{ fontSize: 12, color: i === stepIdx ? 'var(--blue)' : 'var(--text-secondary)', flex: 1 }}>
                {s.action}
              </span>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {s.stats.utilization.toFixed(0)}% util
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
