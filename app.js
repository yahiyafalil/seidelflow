(() => {
  const PRESETS = {
    dd3: {
      size: 3,
      A: [
        [10, -1, 2],
        [-1, 11, -1],
        [2, -1, 10],
      ],
      b: [6, 25, -11],
      x0: [0, 0, 0],
    },
    dd4: {
      size: 4,
      A: [
        [10, -1, 2, 0],
        [-1, 11, -1, 3],
        [2, -1, 10, -1],
        [0, 3, -1, 8],
      ],
      b: [6, 25, -11, 15],
      x0: [0, 0, 0, 0],
    },
    pivot3: {
      size: 3,
      A: [
        [1, 5, -1],
        [4, -1, 1],
        [1, 1, 6],
      ],
      b: [10, 7, 23],
      x0: [0, 0, 0],
    },
  };

  let state = {
    size: 3,
    A: PRESETS.dd3.A.map((r) => [...r]),
    b: [...PRESETS.dd3.b],
    x0: [...PRESETS.dd3.x0],
    lastIterations: null,
  };

  const els = {
    matrixSize: document.getElementById("matrixSize"),
    decSize: document.getElementById("decSize"),
    incSize: document.getElementById("incSize"),
    presetSelect: document.getElementById("presetSelect"),
    tolerance: document.getElementById("tolerance"),
    maxIter: document.getElementById("maxIter"),
    criterion: document.getElementById("criterion"),
    precision: document.getElementById("precision"),
    omega: document.getElementById("omega"),
    dominanceBanner: document.getElementById("dominanceBanner"),
    matrixContainer: document.getElementById("matrixContainer"),
    solveBtn: document.getElementById("solveBtn"),
    reorderBtn: document.getElementById("reorderBtn"),
    clearBtn: document.getElementById("clearBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    emptyState: document.getElementById("emptyState"),
    resultsContent: document.getElementById("resultsContent"),
    statusSummary: document.getElementById("statusSummary"),
    solutionVector: document.getElementById("solutionVector"),
    verificationList: document.getElementById("verificationList"),
    iterationTable: document.getElementById("iterationTable"),
    convergenceChart: document.getElementById("convergenceChart"),
    themeToggle: document.getElementById("themeToggle"),
    themeIcon: document.getElementById("themeIcon"),
  };

  function resizeState(newSize) {
    const n = Math.max(2, Math.min(10, newSize));
    const nextA = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) =>
        i < state.size && j < state.size ? state.A[i][j] : i === j ? 4 : 0
      )
    );
    const nextB = Array.from({ length: n }, (_, i) => (i < state.size ? state.b[i] : 1));
    const nextX0 = Array.from({ length: n }, (_, i) => (i < state.size ? state.x0[i] : 0));
    state.size = n;
    state.A = nextA;
    state.b = nextB;
    state.x0 = nextX0;
    els.matrixSize.value = n;
    renderMatrix();
    updateDominanceBanner();
  }

  function renderMatrix() {
    const n = state.size;
    // Columns: n for A, 1 separator '=', 1 for b, 1 separator '|', 1 for x0
    const totalCols = n + 4;
    const grid = document.createElement("div");
    grid.className = "matrix-grid";
    grid.style.gridTemplateColumns = `repeat(${n}, 68px) 22px 68px 22px 68px`;

    // Header row
    for (let j = 0; j < n; j++) {
      const h = document.createElement("div");
      h.className = "matrix-header";
      h.textContent = `x${j + 1}`;
      grid.appendChild(h);
    }
    grid.appendChild(document.createElement("div"));
    const hb = document.createElement("div");
    hb.className = "matrix-header";
    hb.textContent = "b";
    grid.appendChild(hb);
    grid.appendChild(document.createElement("div"));
    const hx = document.createElement("div");
    hx.className = "matrix-header";
    hx.textContent = "x⁽⁰⁾";
    grid.appendChild(hx);

    // Data rows
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const inp = document.createElement("input");
        inp.type = "number";
        inp.step = "any";
        inp.value = state.A[i][j];
        inp.className = `matrix-cell${i === j ? " diag" : ""}`;
        inp.setAttribute("aria-label", `A[${i + 1},${j + 1}]`);
        inp.addEventListener("input", () => {
          state.A[i][j] = parseFloat(inp.value) || 0;
          updateDominanceBanner();
        });
        grid.appendChild(inp);
      }

      const eq = document.createElement("div");
      eq.className = "matrix-sep";
      eq.textContent = "=";
      grid.appendChild(eq);

      const inpB = document.createElement("input");
      inpB.type = "number";
      inpB.step = "any";
      inpB.value = state.b[i];
      inpB.className = "matrix-cell";
      inpB.setAttribute("aria-label", `b[${i + 1}]`);
      inpB.addEventListener("input", () => {
        state.b[i] = parseFloat(inpB.value) || 0;
      });
      grid.appendChild(inpB);

      const sep = document.createElement("div");
      sep.className = "matrix-sep";
      sep.textContent = "|";
      grid.appendChild(sep);

      const inpX = document.createElement("input");
      inpX.type = "number";
      inpX.step = "any";
      inpX.value = state.x0[i];
      inpX.className = "matrix-cell";
      inpX.setAttribute("aria-label", `x0[${i + 1}]`);
      inpX.addEventListener("input", () => {
        state.x0[i] = parseFloat(inpX.value) || 0;
      });
      grid.appendChild(inpX);
    }

    els.matrixContainer.innerHTML = "";
    els.matrixContainer.appendChild(grid);
  }

  function checkDominance(A) {
    const n = A.length;
    let hasZeroDiag = false;
    let strict = true;
    let weak = true;

    for (let i = 0; i < n; i++) {
      const diag = Math.abs(A[i][i]);
      if (diag === 0) hasZeroDiag = true;
      let offSum = 0;
      for (let j = 0; j < n; j++) {
        if (i !== j) offSum += Math.abs(A[i][j]);
      }
      if (diag <= offSum) strict = false;
      if (diag < offSum) weak = false;
    }
    return { hasZeroDiag, strict, weak };
  }

  function updateDominanceBanner() {
    const { hasZeroDiag, strict, weak } = checkDominance(state.A);
    els.dominanceBanner.className = "banner";
    if (hasZeroDiag) {
      els.dominanceBanner.classList.add("err");
      els.dominanceBanner.textContent =
        "Zero on main diagonal detected. Gauss-Seidel cannot divide by zero — click 'Auto-Reorder Rows' or adjust entries.";
    } else if (strict) {
      els.dominanceBanner.classList.add("ok");
      els.dominanceBanner.textContent =
        "Matrix A is strictly diagonally dominant. Convergence is guaranteed.";
    } else if (weak) {
      els.dominanceBanner.classList.add("ok");
      els.dominanceBanner.textContent =
        "Matrix A is weakly diagonally dominant. Gauss-Seidel usually converges.";
    } else {
      els.dominanceBanner.classList.add("warn");
      els.dominanceBanner.textContent =
        "Matrix A is not diagonally dominant. Try 'Auto-Reorder Rows' — convergence is not guaranteed otherwise.";
    }
  }

  function reorderRowsForDominance() {
    const n = state.size;
    // Greedy / backtracking assignment to maximize diagonal dominance
    const used = new Array(n).fill(false);
    const perm = new Array(n).fill(-1);

    function isRowDomForCol(row, col) {
      const diag = Math.abs(state.A[row][col]);
      let off = 0;
      for (let j = 0; j < n; j++) {
        if (j !== col) off += Math.abs(state.A[row][j]);
      }
      return diag > off;
    }

    function backtrack(col) {
      if (col === n) return true;
      // Prefer strictly dominant rows first, then largest |A[row][col]|
      const candidates = [];
      for (let r = 0; r < n; r++) {
        if (!used[r] && state.A[r][col] !== 0) {
          candidates.push(r);
        }
      }
      candidates.sort((r1, r2) => {
        const d1 = isRowDomForCol(r1, col) ? 1 : 0;
        const d2 = isRowDomForCol(r2, col) ? 1 : 0;
        if (d1 !== d2) return d2 - d1;
        return Math.abs(state.A[r2][col]) - Math.abs(state.A[r1][col]);
      });

      for (const r of candidates) {
        used[r] = true;
        perm[col] = r;
        if (backtrack(col + 1)) return true;
        used[r] = false;
        perm[col] = -1;
      }
      return false;
    }

    if (backtrack(0)) {
      state.A = perm.map((r) => [...state.A[r]]);
      state.b = perm.map((r) => state.b[r]);
      renderMatrix();
      updateDominanceBanner();
    } else {
      els.dominanceBanner.className = "banner err";
      els.dominanceBanner.textContent =
        "Could not find a row permutation without zeros on the diagonal.";
    }
  }

  function computeResidualNorm(A, x, b) {
    let maxRes = 0;
    const n = A.length;
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) sum += A[i][j] * x[j];
      maxRes = Math.max(maxRes, Math.abs(sum - b[i]));
    }
    return maxRes;
  }

  function solveGaussSeidel() {
    const n = state.size;
    const tol = Math.max(1e-12, parseFloat(els.tolerance.value) || 1e-4);
    const maxIter = Math.max(1, Math.min(500, parseInt(els.maxIter.value, 10) || 50));
    const criterion = els.criterion.value;
    const prec = Math.max(2, Math.min(10, parseInt(els.precision.value, 10) || 6));
    const omega = Math.max(0.1, Math.min(1.95, parseFloat(els.omega.value) || 1));

    for (let i = 0; i < n; i++) {
      if (state.A[i][i] === 0) {
        updateDominanceBanner();
        return;
      }
    }

    let x = [...state.x0];
    const iterations = [];
    let converged = false;
    let diverged = false;

    for (let k = 1; k <= maxIter; k++) {
      const prev = [...x];
      for (let i = 0; i < n; i++) {
        let sum = state.b[i];
        for (let j = 0; j < n; j++) {
          if (j !== i) sum -= state.A[i][j] * x[j];
        }
        const gsVal = sum / state.A[i][i];
        x[i] = (1 - omega) * prev[i] + omega * gsVal;
      }

      if (x.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e15)) {
        diverged = true;
        break;
      }

      let maxAbsErr = 0;
      let maxRelErr = 0;
      for (let i = 0; i < n; i++) {
        const diff = Math.abs(x[i] - prev[i]);
        maxAbsErr = Math.max(maxAbsErr, diff);
        const denom = Math.abs(x[i]) > 1e-12 ? Math.abs(x[i]) : 1;
        maxRelErr = Math.max(maxRelErr, diff / denom);
      }
      const residual = computeResidualNorm(state.A, x, state.b);

      const metric =
        criterion === "abs" ? maxAbsErr : criterion === "rel" ? maxRelErr : residual;

      iterations.push({
        k,
        x: [...x],
        maxAbsErr,
        maxRelErr,
        residual,
        metric,
      });

      if (metric <= tol) {
        converged = true;
        break;
      }
    }

    state.lastIterations = iterations;
    renderResults(iterations, converged, diverged, tol, prec);
  }

  function renderResults(iterations, converged, diverged, tol, prec) {
    els.emptyState.classList.add("hidden");
    els.resultsContent.classList.remove("hidden");
    els.exportCsvBtn.disabled = iterations.length === 0;

    const last = iterations[iterations.length - 1];
    els.statusSummary.className = "status-summary";

    if (diverged) {
      els.statusSummary.classList.add("diverged");
      els.statusSummary.textContent =
        "Diverged: values grew unbounded. Reorder rows for diagonal dominance or reduce relaxation ω.";
    } else if (converged) {
      els.statusSummary.classList.add("converged");
      els.statusSummary.textContent = `Converged in ${last.k} iteration${
        last.k === 1 ? "" : "s"
      } (error = ${last.metric.toExponential(3)} ≤ ${tol}).`;
    } else {
      els.statusSummary.classList.add("diverged");
      els.statusSummary.textContent = `Stopped after ${
        last ? last.k : 0
      } iterations without reaching tolerance ${tol} (last error = ${
        last ? last.metric.toExponential(3) : "N/A"
      }).`;
    }

    // Solution Vector & Verification
    els.solutionVector.innerHTML = "";
    els.verificationList.innerHTML = "";
    if (last) {
      last.x.forEach((val, i) => {
        const row = document.createElement("div");
        row.className = "vector-item";
        row.innerHTML = `<span>x<sub>${i + 1}</sub></span><strong>${val.toFixed(prec)}</strong>`;
        els.solutionVector.appendChild(row);

        let ax = 0;
        for (let j = 0; j < state.size; j++) ax += state.A[i][j] * last.x[j];
        const vRow = document.createElement("div");
        vRow.className = "vector-item";
        vRow.innerHTML = `<span>Row ${i + 1}</span><span>${ax.toFixed(prec)} ≈ ${state.b[i]}</span>`;
        els.verificationList.appendChild(vRow);
      });
    }

    // Iteration Table
    const thead = els.iterationTable.querySelector("thead");
    const tbody = els.iterationTable.querySelector("tbody");
    thead.innerHTML = "";
    tbody.innerHTML = "";

    const hRow = document.createElement("tr");
    hRow.innerHTML =
      `<th>k</th>` +
      Array.from({ length: state.size }, (_, i) => `<th>x${i + 1}</th>`).join("") +
      `<th>‖Δx‖∞</th><th>‖Ax−b‖∞</th>`;
    thead.appendChild(hRow);

    iterations.forEach((it) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        `<td>${it.k}</td>` +
        it.x.map((v) => `<td>${v.toFixed(prec)}</td>`).join("") +
        `<td>${it.maxAbsErr.toExponential(2)}</td>` +
        `<td>${it.residual.toExponential(2)}</td>`;
      tbody.appendChild(tr);
    });

    drawChart(iterations);
  }

  function drawChart(iterations) {
    const canvas = els.convergenceChart;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (iterations.length === 0) return;

    const pad = { top: 18, right: 20, bottom: 32, left: 58 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    const logs = iterations.map((it) => Math.log10(Math.max(it.metric, 1e-16)));
    const minLog = Math.floor(Math.min(...logs));
    const maxLog = Math.ceil(Math.max(...logs, minLog + 1));

    const styles = getComputedStyle(document.documentElement);
    const borderCol = styles.getPropertyValue("--border").trim() || "#334155";
    const mutedCol = styles.getPropertyValue("--muted").trim() || "#94a3b8";
    const accentCol = styles.getPropertyValue("--accent").trim() || "#6366f1";

    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, h - pad.bottom);
    ctx.lineTo(w - pad.right, h - pad.bottom);
    ctx.stroke();

    ctx.fillStyle = mutedCol;
    ctx.font = "11px monospace";
    ctx.textAlign = "right";
    ctx.fillText(`1e${maxLog}`, pad.left - 6, pad.top + 8);
    ctx.fillText(`1e${minLog}`, pad.left - 6, h - pad.bottom);

    ctx.textAlign = "center";
    ctx.fillText("Iteration 1", pad.left + 28, h - 10);
    if (iterations.length > 1) {
      ctx.fillText(`Iteration ${iterations.length}`, w - pad.right - 28, h - 10);
    }

    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    iterations.forEach((it, idx) => {
      const xPos =
        iterations.length === 1
          ? pad.left + plotW / 2
          : pad.left + (idx / (iterations.length - 1)) * plotW;
      const logVal = Math.log10(Math.max(it.metric, 1e-16));
      const yPos =
        pad.top + ((maxLog - logVal) / (maxLog - minLog || 1)) * plotH;
      if (idx === 0) ctx.moveTo(xPos, yPos);
      else ctx.lineTo(xPos, yPos);
    });
    ctx.stroke();

    ctx.fillStyle = accentCol;
    iterations.forEach((it, idx) => {
      const xPos =
        iterations.length === 1
          ? pad.left + plotW / 2
          : pad.left + (idx / (iterations.length - 1)) * plotW;
      const logVal = Math.log10(Math.max(it.metric, 1e-16));
      const yPos =
        pad.top + ((maxLog - logVal) / (maxLog - minLog || 1)) * plotH;
      ctx.beginPath();
      ctx.arc(xPos, yPos, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function exportCsv() {
    if (!state.lastIterations || state.lastIterations.length === 0) return;
    const headers = [
      "k",
      ...Array.from({ length: state.size }, (_, i) => `x${i + 1}`),
      "max_abs_err",
      "residual_norm",
    ];
    const rows = state.lastIterations.map((it) => [
      it.k,
      ...it.x,
      it.maxAbsErr,
      it.residual,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "seidelflow_iterations.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  // Event Listeners
  els.decSize.addEventListener("click", () => resizeState(state.size - 1));
  els.incSize.addEventListener("click", () => resizeState(state.size + 1));
  els.matrixSize.addEventListener("change", () =>
    resizeState(parseInt(els.matrixSize.value, 10) || 3)
  );

  els.presetSelect.addEventListener("change", () => {
    const p = PRESETS[els.presetSelect.value];
    if (!p) return;
    state.size = p.size;
    state.A = p.A.map((r) => [...r]);
    state.b = [...p.b];
    state.x0 = [...p.x0];
    els.matrixSize.value = p.size;
    renderMatrix();
    updateDominanceBanner();
    els.presetSelect.value = "";
  });

  els.solveBtn.addEventListener("click", solveGaussSeidel);
  els.reorderBtn.addEventListener("click", reorderRowsForDominance);
  els.clearBtn.addEventListener("click", () => {
    state.A = Array.from({ length: state.size }, (_, i) =>
      Array.from({ length: state.size }, (_, j) => (i === j ? 1 : 0))
    );
    state.b = new Array(state.size).fill(0);
    state.x0 = new Array(state.size).fill(0);
    renderMatrix();
    updateDominanceBanner();
    els.emptyState.classList.remove("hidden");
    els.resultsContent.classList.add("hidden");
    els.exportCsvBtn.disabled = true;
  });

  els.exportCsvBtn.addEventListener("click", exportCsv);

  els.themeToggle.addEventListener("click", () => {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    document.documentElement.setAttribute("data-theme", isLight ? "dark" : "light");
    els.themeIcon.textContent = isLight ? "☀️" : "🌙";
    if (state.lastIterations) drawChart(state.lastIterations);
  });

  // Initial render
  renderMatrix();
  updateDominanceBanner();
})();
