// ============================================================
//  HeatmapView.jsx
//  Renders memory as a grid of 8 KB cells.
//  Color = heat (cold blue = free, warm red = busy block).
// ============================================================
import React, { useState } from 'react';

const CELL_KB = 8;  // Each cell represents 8 KB

export function HeatmapView({ mem }) {
  const [hovered, setHovered] = useState(null);
  const totalCells = Math.floor(mem.total / CELL_KB);

  // Build cell data
  const cells = [];
  for (let i = 0; i < totalCells; i++) {
    const addr  = i * CELL_KB;
    const block = mem.blocks.find(b => addr >= b.start && addr < b.start + b.size);

    let color, info;
    if (block && block.allocated) {
      // Heat intensity based on block utilization (size relative to total)
      const heat  = Math.min(1, block.size / (mem.total * 0.25));
      const r     = Math.round(30  + heat * 218);
      const g     = Math.round(100 - heat * 50);
      const b     = Math.round(180 - heat * 130);
      color = `rgb(${r},${g},${b})`;
      info  = `${addr} KB: ${block.pname} (${block.size} KB, ${block.internalFrag} KB wasted)`;
    } else {
      color = 'rgba(255,255,255,0.04)';
      info  = `${addr} KB: Free`;
    }

    cells.push({ idx: i, addr, color, block, info });
  }

  // Group into rows of 32
  const rows = [];
  for (let i = 0; i < cells.length; i += 32) {
    rows.push(cells.slice(i, i + 32));
  }

  const stats = mem.getStats();

  return (
    <>
      <div className="card">
        <div className="card-title">Fragmentation Heatmap</div>
        <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 10 }}>
          Each cell = {CELL_KB} KB &nbsp;·&nbsp;
          {totalCells} cells total &nbsp;·&nbsp;
          Warm = heavily loaded, cool = free
        </div>

        {/* ── Grid ──────────────────────────────────────────── */}
        <div
          style={{
            display              : 'grid',
            gridTemplateColumns  : `repeat(32, 1fr)`,
            gap                  : 2,
          }}
        >
          {cells.map(cell => (
            <div
              key={cell.idx}
              className="hm-cell"
              style={{
                background   : cell.color,
                border       : hovered === cell.idx
                  ? '1px solid rgba(255,255,255,0.5)'
                  : '1px solid rgba(255,255,255,0.04)',
                aspectRatio  : '1',
                borderRadius : 2,
                transition   : 'background 0.3s ease, border-color 0.15s',
                cursor       : 'crosshair',
              }}
              onMouseEnter={() => setHovered(cell.idx)}
              onMouseLeave={() => setHovered(null)}
              title={cell.info}
            />
          ))}
        </div>

        {/* ── Row address labels ──────────────────────────────── */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          <span>0 KB</span>
          <span>{Math.round(mem.total * 0.25)} KB</span>
          <span>{Math.round(mem.total * 0.5)} KB</span>
          <span>{Math.round(mem.total * 0.75)} KB</span>
          <span>{mem.total} KB</span>
        </div>

        {/* ── Legend ─────────────────────────────────────────── */}
        <div className="heat-legend">
          <span>Free</span>
          <div className="heat-gradient" />
          <span>Heavy load</span>
        </div>

        {/* Tooltip info */}
        {hovered !== null && (
          <div style={{ marginTop: 8, padding: '6px 10px', background: 'var(--bg-panel)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
            {cells[hovered]?.info}
          </div>
        )}
      </div>

      {/* ── Fragmentation analysis ───────────────────────────── */}
      <div className="card">
        <div className="card-title">Spatial Analysis</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {[
            { label: 'Free Cells',    val: cells.filter(c => !c.block?.allocated).length, color: 'var(--text-secondary)' },
            { label: 'Used Cells',    val: cells.filter(c =>  c.block?.allocated).length, color: 'var(--blue)'  },
            { label: 'Frag Cells',    val: Math.round(stats.intFrag / CELL_KB),           color: 'var(--amber)' },
            { label: 'Total Holes',   val: stats.holeCount,                                color: 'var(--red)'   },
            { label: 'Largest Hole',  val: `${stats.largestHole} KB`,                     color: 'var(--green)' },
            { label: 'Ext Frag',      val: `${stats.extFrag.toFixed(1)}%`,                color: 'var(--red)'   },
          ].map(({ label, val, color }) => (
            <div key={label} style={{ background: 'var(--bg-panel)', borderRadius: 8, padding: '10px 12px', border: '1px solid var(--border)', textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 600, color, fontFamily: 'var(--font-mono)' }}>{val}</div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
