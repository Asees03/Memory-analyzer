// ============================================================
//  MemoryMap.jsx
//  Visual horizontal memory strip — color-coded blocks.
// ============================================================
import React, { useState } from 'react';

export function MemoryMap({ mem }) {
  const [tooltip, setTooltip] = useState(null);
  const stats = mem.getStats();

  return (
    <div className="mem-map-container">
      <div className="mem-map-header">
        <div className="card-title" style={{ margin: 0 }}>Memory Map</div>
        <div className="mem-map-meta">
          {mem.total} KB total &nbsp;·&nbsp;
          {mem.blocks.filter(b => b.allocated).length} blocks &nbsp;·&nbsp;
          {mem.blocks.filter(b => !b.allocated).length} holes
        </div>
      </div>

      {/* ── Address ruler ─────────────────────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginBottom: 4 }}>
        {[0, 0.25, 0.5, 0.75, 1].map(f => (
          <span key={f}>{Math.round(f * mem.total)} KB</span>
        ))}
      </div>

      {/* ── Memory strip ──────────────────────────────────────── */}
      <div
        className="mem-map"
        onMouseLeave={() => setTooltip(null)}
      >
        {mem.blocks.map((block, i) => {
          const pct = (block.size / mem.total) * 100;
          if (pct < 0.05) return null;

          // Build background style
          let bg;
          if (block.allocated) {
            if (block.internalFrag > 0) {
              const usedPct = ((block.size - block.internalFrag) / block.size * 100).toFixed(1);
              bg = `linear-gradient(90deg, ${block.color} ${usedPct}%, #9b7a1a ${usedPct}%)`;
            } else {
              bg = block.color;
            }
          } else {
            bg = 'rgba(255,255,255,0.04)';
          }

          return (
            <div
              key={i}
              className="mem-segment"
              style={{
                width      : `${pct}%`,
                background : bg,
                opacity    : block.allocated ? 0.9 : 1,
                borderRight: !block.allocated ? '1px dashed rgba(255,255,255,0.08)' : 'none',
              }}
              onMouseEnter={(e) => {
                setTooltip({
                  x    : e.currentTarget.getBoundingClientRect().left,
                  text : block.allocated
                    ? `${block.pname} · ${block.size}KB (${block.internalFrag}KB wasted)`
                    : `Free · ${block.size} KB`,
                });
              }}
            >
              {pct > 4 && (
                <span className="seg-label">
                  {block.allocated ? block.pname : block.size + 'KB'}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Utilization bar ───────────────────────────────────── */}
      <div style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginBottom: 3 }}>
          <span>Utilization</span>
          <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--blue)' }}>
            {stats.utilization.toFixed(1)}%
          </span>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width     : `${stats.utilization}%`,
              background: `linear-gradient(90deg, var(--blue), var(--teal))`,
            }}
          />
        </div>
      </div>

      {/* ── Legend ────────────────────────────────────────────── */}
      <div className="mem-legend">
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'rgba(255,255,255,0.08)', border: '1px dashed rgba(255,255,255,0.2)' }} />
          Free hole
        </div>
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'var(--blue)' }} />
          Allocated
        </div>
        <div className="legend-item">
          <div className="legend-dot" style={{ background: '#9b7a1a' }} />
          Internal frag
        </div>
      </div>
    </div>
  );
}
