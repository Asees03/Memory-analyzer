// ============================================================
//  ProcessList.jsx
//  Renders the list of active processes with Free buttons.
// ============================================================
import React from 'react';

export function ProcessList({ processes, onFree }) {
  const procs = Object.values(processes);

  if (procs.length === 0) {
    return (
      <div className="empty-state">
        No processes allocated yet. Use the sidebar to add one.
      </div>
    );
  }

  return (
    <div className="proc-list">
      {procs.map(p => (
        <div key={p.pid} className="proc-item">

          {/* Color indicator */}
          <div
            className="proc-color-dot"
            style={{ background: p.color }}
          />

          {/* Info */}
          <div className="proc-info">
            <div className="proc-name">
              {p.name}
              <span className="badge badge-blue">{p.size} KB</span>
            </div>
            <div className="proc-meta">
              Aligned: {p.aligned} KB
              &nbsp;·&nbsp;
              Frag: {p.aligned - p.size} KB
              &nbsp;·&nbsp;
              {p.pid}
            </div>
          </div>

          {/* Free button */}
          <button
            className="btn btn-danger btn-sm"
            onClick={() => onFree(p.pid)}
            title={`Free ${p.name}`}
          >
            Free
          </button>
        </div>
      ))}
    </div>
  );
}
