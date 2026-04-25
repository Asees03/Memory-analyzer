// ============================================================
//  App.js — Main application component
//  Manages all state, renders all tabs and views.
// ============================================================
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MemoryManager } from './MemoryEngine';
import { MemoryMap }     from './components/MemoryMap';
import { ProcessList }   from './components/ProcessList';
import { FragCharts }    from './components/FragCharts';
import { CompareView }   from './components/CompareView';
import { HeatmapView }   from './components/HeatmapView';
import { StepView }      from './components/StepView';
import './App.css';

// ── Initial memory manager ────────────────────────────────────
const createManager = (kb) => new MemoryManager(parseInt(kb) || 512);

export default function App() {
  // ── State ───────────────────────────────────────────────────
  const [mem,       setMem]       = useState(() => createManager(512));
  const [, forceUpdate]           = useState(0);   // trigger re-renders
  const [activeTab, setActiveTab] = useState('simulate');
  const [procName,  setProcName]  = useState('P1');
  const [procSize,  setProcSize]  = useState(64);
  const [algo,      setAlgo]      = useState('firstfit');
  const [memSize,   setMemSize]   = useState(512);
  const [toast,     setToast]     = useState('');
  const [stepIdx,   setStepIdx]   = useState(0);
  const toastTimer = useRef(null);

  // ── Show toast notification ──────────────────────────────────
  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2500);
  }, []);

  // ── Force re-render (mem object mutates in place) ────────────
  const refresh = useCallback(() => forceUpdate(n => n + 1), []);

  // ── Allocate process ─────────────────────────────────────────
  const handleAllocate = () => {
    const pid = mem.allocate(procName, procSize, algo);
    if (pid) {
      // Auto-increment process name number
      const match = procName.match(/^([A-Za-z_]*)(\d+)$/);
      if (match) {
        setProcName(match[1] + (parseInt(match[2]) + 1));
      }
      setStepIdx(mem.snapshots.length - 1);
      refresh();
    } else {
      showToast(mem.lastError || 'Allocation failed');
    }
  };

  // ── Free a process ───────────────────────────────────────────
  const handleFree = (pid) => {
    mem.free(pid);
    setStepIdx(mem.snapshots.length - 1);
    refresh();
  };

  // ── Compact memory ───────────────────────────────────────────
  const handleCompact = () => {
    mem.compact();
    setStepIdx(mem.snapshots.length - 1);
    showToast('Memory compacted — all holes merged!');
    refresh();
  };

  // ── Reset simulation ─────────────────────────────────────────
  const handleReset = () => {
    setMem(createManager(memSize));
    setStepIdx(0);
    setProcName('P1');
    showToast('Simulation reset');
  };

  // ── Auto-fill demo workload ──────────────────────────────────
  const handleAutoFill = () => {
    const m = createManager(memSize);
    const workload = [
      ['Alpha', 32],  ['Beta',  64],  ['Gamma',  16],
      ['Delta', 128], ['Epsilon', 48], ['Zeta', 80], ['Eta', 32],
    ];
    workload.forEach(([name, size]) => m.allocate(name, size, algo));
    // Free some to create holes
    m.free('pid3');   // Free Gamma
    m.free('pid5');   // Free Epsilon
    // Try to allocate a larger process into the gaps
    m.allocate('Theta', 96, algo);
    m.allocate('Iota',  20, algo);
    setMem(m);
    setStepIdx(m.snapshots.length - 1);
    showToast('Demo workload loaded!');
  };

  // ── Export JSON ──────────────────────────────────────────────
  const handleExport = () => {
    const data    = mem.exportData();
    const blob    = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url     = URL.createObjectURL(blob);
    const anchor  = document.createElement('a');
    anchor.href   = url;
    anchor.download = `memory_analysis_${Date.now()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    showToast('Exported to JSON!');
  };

  // ── Reset when memSize changes ───────────────────────────────
  useEffect(() => {
    setMem(createManager(memSize));
    setStepIdx(0);
    setProcName('P1');
  }, [memSize]);

  // ── Stats for display ────────────────────────────────────────
  const stats = mem.getStats();

  // ── Render ───────────────────────────────────────────────────
  return (
    <div className="app">

      {/* ── HEADER ─────────────────────────────────────────── */}
      <div className="header">
        <div className="header-left">
          <h1>⬛ Memory Fragmentation Analyzer</h1>
          <div className="subtitle">
            First Fit · Best Fit · Worst Fit · Next Fit — Dynamic Allocation Simulator
          </div>
        </div>
        <div className="tabs">
          {['simulate','compare','heatmap','step'].map(t => (
            <button
              key={t}
              className={`tab ${activeTab === t ? 'active' : ''}`}
              onClick={() => setActiveTab(t)}
            >
              {{ simulate: 'Simulate', compare: 'Compare', heatmap: 'Heatmap', step: 'Step Mode' }[t]}
            </button>
          ))}
        </div>
      </div>

      {/* ── STATS BAR ──────────────────────────────────────── */}
      <div className="stats-bar">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(79,156,249,0.15)' }}>📊</div>
          <div className="stat-info">
            <div className="val" style={{ color: 'var(--blue)' }}>
              {stats.utilization.toFixed(1)}%
            </div>
            <div className="lbl">Utilization</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(248,113,113,0.15)' }}>🔴</div>
          <div className="stat-info">
            <div className="val" style={{ color: 'var(--red)' }}>
              {stats.extFrag.toFixed(1)}%
            </div>
            <div className="lbl">External Frag</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(251,191,36,0.15)' }}>🟡</div>
          <div className="stat-info">
            <div className="val" style={{ color: 'var(--amber)' }}>
              {stats.intFragPct.toFixed(1)}%
            </div>
            <div className="lbl">Internal Frag</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(74,222,128,0.15)' }}>🟢</div>
          <div className="stat-info">
            <div className="val" style={{ color: 'var(--green)' }}>
              {stats.procCount}
            </div>
            <div className="lbl">Processes ({stats.holeCount} holes)</div>
          </div>
        </div>
      </div>

      {/* ── MAIN GRID ──────────────────────────────────────── */}
      <div className="main-grid">

        {/* ── SIDEBAR ──────────────────────────────────────── */}
        <div className="sidebar">

          {/* Config card */}
          <div className="card">
            <div className="card-title">Memory Config</div>
            <label>Total Memory (KB)</label>
            <select value={memSize} onChange={e => setMemSize(parseInt(e.target.value))}>
              {[128, 256, 512, 1024, 2048, 4096].map(v => (
                <option key={v} value={v}>{v} KB</option>
              ))}
            </select>

            <label>Allocation Algorithm</label>
            <select value={algo} onChange={e => setAlgo(e.target.value)}>
              <option value="firstfit">First Fit</option>
              <option value="bestfit">Best Fit</option>
              <option value="worstfit">Worst Fit</option>
              <option value="nextfit">Next Fit</option>
            </select>

            <div style={{ marginTop: 8 }}>
              <button className="btn btn-danger" onClick={handleReset}>Reset Simulation</button>
            </div>
          </div>

          {/* Allocate card */}
          <div className="card">
            <div className="card-title">Allocate Process</div>
            <label>Process Name</label>
            <input
              type="text"
              value={procName}
              onChange={e => setProcName(e.target.value)}
              placeholder="e.g. P1"
              onKeyDown={e => e.key === 'Enter' && handleAllocate()}
            />

            <label>Size: <span style={{ color: 'var(--blue)', fontFamily: 'var(--font-mono)' }}>{procSize} KB</span></label>
            <input
              type="range"
              min="4" max={Math.floor(mem.total / 2)} value={procSize}
              onChange={e => setProcSize(parseInt(e.target.value))}
            />
            <div className="range-row">
              <span>4 KB</span>
              <span>{Math.floor(mem.total / 2)} KB</span>
            </div>

            <button className="btn btn-primary" onClick={handleAllocate}>
              + Allocate Process
            </button>
            <button className="btn btn-success" onClick={handleCompact}>
              ⚡ Compact Memory
            </button>
            <button className="btn" onClick={handleAutoFill}>
              🎲 Load Demo
            </button>
            <button className="btn" onClick={handleExport}>
              ↓ Export JSON
            </button>

            {mem.lastError && (
              <div className="error-msg">{mem.lastError}</div>
            )}
          </div>

          {/* Fragmentation detail */}
          <div className="card">
            <div className="card-title">Frag Detail</div>
            <div className="frag-detail">
              <div className="frag-box">
                <div className="frag-lbl">External</div>
                <div className="frag-val" style={{ color: 'var(--red)' }}>
                  {stats.totalFree} KB
                </div>
                <div className="frag-desc">
                  Free memory in fragmented holes
                </div>
              </div>
              <div className="frag-box">
                <div className="frag-lbl">Internal</div>
                <div className="frag-val" style={{ color: 'var(--amber)' }}>
                  {stats.intFrag} KB
                </div>
                <div className="frag-desc">
                  Wasted inside allocated blocks
                </div>
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>
                <span>Largest free hole</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--green)' }}>
                  {stats.largestHole} KB
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>
                <span>Avg alloc time</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--blue)' }}>
                  {stats.avgAllocTime.toFixed(4)} ms
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── CONTENT AREA (tabs) ───────────────────────────── */}
        <div className="content-area">

          {/* ── SIMULATE TAB ─────────────────────────────────── */}
          {activeTab === 'simulate' && (
            <>
              {/* Memory map */}
              <MemoryMap mem={mem} />

              {/* Process list */}
              <div className="card">
                <div className="card-title">Active Processes</div>
                <ProcessList
                  processes={mem.processes}
                  onFree={handleFree}
                />
              </div>

              {/* Charts */}
              <FragCharts history={mem.history} />
            </>
          )}

          {/* ── COMPARE TAB ──────────────────────────────────── */}
          {activeTab === 'compare' && (
            <CompareView mem={mem} />
          )}

          {/* ── HEATMAP TAB ──────────────────────────────────── */}
          {activeTab === 'heatmap' && (
            <HeatmapView mem={mem} />
          )}

          {/* ── STEP MODE TAB ────────────────────────────────── */}
          {activeTab === 'step' && (
            <StepView
              mem={mem}
              stepIdx={stepIdx}
              onStepChange={setStepIdx}
            />
          )}
        </div>
      </div>

      {/* ── TOAST ──────────────────────────────────────────── */}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
