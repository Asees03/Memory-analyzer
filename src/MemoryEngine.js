// ============================================================
//  MemoryEngine.js
//  Core simulation engine for dynamic memory allocation.
//  Contains: MemoryBlock class, MemoryManager class, helpers.
// ============================================================

// Alignment boundary — all allocations rounded up to this (KB)
export const ALIGN_BYTES = 8;

// Color palette for processes (cycles through these)
export const PROCESS_COLORS = [
  '#4f9cf9', '#4ade80', '#fbbf24', '#a78bfa',
  '#fb7185', '#2dd4bf', '#f97316', '#e879f9',
  '#38bdf8', '#a3e635', '#f472b6', '#34d399',
];

// ─────────────────────────────────────────────
//  MemoryBlock
//  Represents one contiguous segment of memory.
// ─────────────────────────────────────────────
export class MemoryBlock {
  /**
   * @param {number} start        - Start address in KB
   * @param {number} size         - Block size in KB (aligned)
   * @param {string|null} pid     - Process ID (null = free)
   * @param {string} pname        - Human-readable process name
   * @param {string} color        - Hex color for visualization
   * @param {number} internalFrag - Wasted KB inside this block
   */
  constructor(start, size, pid = null, pname = '', color = '', internalFrag = 0) {
    this.start        = start;
    this.size         = size;
    this.pid          = pid;
    this.pname        = pname;
    this.color        = color;
    this.internalFrag = internalFrag;
    this.allocated    = pid !== null;
  }

  /** Returns a plain-object shallow copy (for snapshots) */
  clone() {
    return { ...this };
  }
}

// ─────────────────────────────────────────────
//  MemoryManager
//  Main simulation engine.
//  Maintains block list, implements algorithms,
//  records history and snapshots.
// ─────────────────────────────────────────────
export class MemoryManager {
  /**
   * @param {number} totalKB - Total memory size in KB
   */
  constructor(totalKB = 512) {
    this.total       = totalKB;
    this.blocks      = [new MemoryBlock(0, totalKB)]; // One big free block
    this.processes   = {};        // pid → process info
    this.nextFitPtr  = 0;         // Pointer for Next Fit algorithm
    this.pidCounter  = 1;         // Auto-incrementing process ID
    this.colorIndex  = 0;         // Cycles through PROCESS_COLORS
    this.history     = [];        // [ { t, util, ext, int } ] for charts
    this.snapshots   = [];        // Full state snapshots for step mode
    this.allocTimes  = [];        // Allocation durations (ms) for perf metrics
    this.lastError   = '';        // Last error message (e.g., "No space")
  }

  // ── Private: round size up to ALIGN boundary ──────────────
  _align(size) {
    return Math.ceil(size / ALIGN_BYTES) * ALIGN_BYTES;
  }

  // ── Private: merge adjacent free blocks (coalescing) ──────
  _coalesce() {
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < this.blocks.length - 1; i++) {
        const a = this.blocks[i];
        const b = this.blocks[i + 1];
        if (!a.allocated && !b.allocated) {
          // Merge b into a
          this.blocks[i] = new MemoryBlock(a.start, a.size + b.size);
          this.blocks.splice(i + 1, 1);
          changed = true;
          break;
        }
      }
    }
  }

  // ── Private: save a snapshot of current state ─────────────
  _snapshot(actionLabel) {
    this.snapshots.push({
      action : actionLabel,
      blocks : this.blocks.map(b => b.clone()),
      stats  : this.getStats(),
      time   : new Date().toISOString(),
    });
  }

  // ── Private: record one history data point ────────────────
  _recordHistory() {
    const s = this.getStats();
    this.history.push({
      t    : this.history.length,
      util : parseFloat(s.utilization.toFixed(2)),
      ext  : parseFloat(s.extFrag.toFixed(2)),
      int  : parseFloat(s.intFragPct.toFixed(2)),
    });
  }

  // ─────────────────────────────────────────────────────────
  //  ALLOCATE
  //  Allocates memory for a process using the chosen algorithm.
  //  Returns pid string on success, null on failure.
  // ─────────────────────────────────────────────────────────
  allocate(name, sizeKB, algo = 'firstfit') {
    const aligned = this._align(sizeKB);

    // Gather all free blocks that are large enough
    const candidates = this.blocks
      .map((b, idx) => ({ b, idx }))
      .filter(({ b }) => !b.allocated && b.size >= aligned);

    if (candidates.length === 0) {
      this.lastError = `No free block large enough for ${name} (${sizeKB} KB). Try compacting first.`;
      return null;
    }

    // ── Algorithm selection ─────────────────────────────────
    const t0 = performance.now();
    let chosen;

    if (algo === 'firstfit') {
      // First Fit: pick the first candidate
      chosen = candidates[0];

    } else if (algo === 'bestfit') {
      // Best Fit: pick the smallest sufficient block
      chosen = candidates.reduce((best, cur) =>
        cur.b.size < best.b.size ? cur : best
      );

    } else if (algo === 'worstfit') {
      // Worst Fit: pick the largest available block
      chosen = candidates.reduce((best, cur) =>
        cur.b.size > best.b.size ? cur : best
      );

    } else if (algo === 'nextfit') {
      // Next Fit: start search from the last allocation pointer
      const fromPtr = candidates.find(({ b }) => b.start >= this.nextFitPtr);
      chosen = fromPtr || candidates[0];
    }

    const dt = performance.now() - t0;
    this.allocTimes.push(dt);

    // ── Perform allocation ──────────────────────────────────
    const { b, idx } = chosen;
    const pid          = 'pid' + this.pidCounter++;
    const color        = PROCESS_COLORS[this.colorIndex++ % PROCESS_COLORS.length];
    const internalFrag = aligned - sizeKB;

    const newBlock = new MemoryBlock(b.start, aligned, pid, name, color, internalFrag);

    if (b.size > aligned) {
      // Split: insert allocated block + remaining free block
      const remainder = new MemoryBlock(b.start + aligned, b.size - aligned);
      this.blocks.splice(idx, 1, newBlock, remainder);
    } else {
      // Exact fit: replace the free block
      this.blocks[idx] = newBlock;
    }

    // Update state
    this.processes[pid] = { name, size: sizeKB, aligned, color, pid };
    this.nextFitPtr     = b.start + aligned;
    this.lastError      = '';

    // Record this event
    this._snapshot(`Allocate "${name}" (${sizeKB} KB) — ${algo}`);
    this._recordHistory();

    return pid;
  }

  // ─────────────────────────────────────────────────────────
  //  FREE
  //  Deallocates the block associated with the given pid.
  // ─────────────────────────────────────────────────────────
  free(pid) {
    const idx = this.blocks.findIndex(b => b.pid === pid);
    if (idx < 0) return;

    const b = this.blocks[idx];
    const pname = b.pname;

    // Replace with a free block of the same size
    this.blocks[idx] = new MemoryBlock(b.start, b.size);

    // Remove from process registry
    delete this.processes[pid];

    // Merge adjacent free blocks
    this._coalesce();

    this._snapshot(`Free "${pname}"`);
    this._recordHistory();
  }

  // ─────────────────────────────────────────────────────────
  //  COMPACT
  //  Simulates OS-level memory compaction: moves all
  //  allocated blocks to low memory, creating one large
  //  contiguous free block at the top.
  // ─────────────────────────────────────────────────────────
  compact() {
    let pos = 0;
    const newBlocks = [];

    this.blocks
      .filter(b => b.allocated)
      .forEach(b => {
        newBlocks.push(new MemoryBlock(b.start !== pos
          ? pos : b.start,   // shift to new position
          b.size, b.pid, b.pname, b.color, b.internalFrag
        ));
        // Update block start address
        newBlocks[newBlocks.length - 1].start = pos;
        pos += b.size;
      });

    if (pos < this.total) {
      newBlocks.push(new MemoryBlock(pos, this.total - pos));
    }

    this.blocks      = newBlocks;
    this.nextFitPtr  = 0;

    this._snapshot('Memory Compaction');
    this._recordHistory();
  }

  // ─────────────────────────────────────────────────────────
  //  GET STATS
  //  Computes all fragmentation and utilization metrics.
  // ─────────────────────────────────────────────────────────
  getStats() {
    const freeBlocks  = this.blocks.filter(b => !b.allocated);
    const allocBlocks = this.blocks.filter(b =>  b.allocated);

    const totalFree   = freeBlocks.reduce((s, b) => s + b.size, 0);
    const totalAlloc  = allocBlocks.reduce((s, b) => s + b.size, 0);
    const intFrag     = allocBlocks.reduce((s, b) => s + b.internalFrag, 0);

    const largestHole = freeBlocks.length
      ? Math.max(...freeBlocks.map(b => b.size))
      : 0;

    // External fragmentation: what fraction of free memory is NOT in the largest hole
    const extFrag = totalFree > 0
      ? ((totalFree - largestHole) / totalFree) * 100
      : 0;

    return {
      totalFree,
      totalAlloc,
      intFrag,
      extFrag,
      utilization  : (totalAlloc / this.total) * 100,
      intFragPct   : (intFrag / this.total) * 100,
      procCount    : Object.keys(this.processes).length,
      holeCount    : freeBlocks.length,
      largestHole,
      avgAllocTime : this.allocTimes.length
        ? (this.allocTimes.reduce((a, b) => a + b, 0) / this.allocTimes.length)
        : 0,
    };
  }

  // ─────────────────────────────────────────────────────────
  //  SIMULATE ALGO (for comparison view)
  //  Runs the current workload through a different algorithm
  //  without modifying the real simulation state.
  // ─────────────────────────────────────────────────────────
  simulateAlgo(algo) {
    const sim = new MemoryManager(this.total);
    Object.values(this.processes).forEach(p => {
      sim.allocate(p.name, p.size, algo);
    });
    return sim.getStats();
  }

  // ─────────────────────────────────────────────────────────
  //  EXPORT DATA
  //  Returns a complete JSON-serializable snapshot.
  // ─────────────────────────────────────────────────────────
  exportData() {
    return {
      meta: {
        exportedAt  : new Date().toISOString(),
        totalMemory : this.total,
        algorithm   : 'mixed',
      },
      stats     : this.getStats(),
      processes : this.processes,
      blocks    : this.blocks.map(b => b.clone()),
      history   : this.history,
      snapshots : this.snapshots.map(s => ({
        action : s.action,
        time   : s.time,
        stats  : s.stats,
      })),
    };
  }
}
