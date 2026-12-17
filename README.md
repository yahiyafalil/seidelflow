# SeidelFlow

**SeidelFlow** is an interactive, zero-dependency **Gauss-Seidel & SOR (Successive Over-Relaxation)** linear system calculator built with HTML, CSS, and JavaScript.

## Features

- **Dynamic $n \times n$ Systems** ($2 \times 2$ up to $10 \times 10$)
- **Diagonal Dominance Checker & Auto-Reorder** (attempts row permutation to achieve diagonal dominance)
- **Configurable Parameters**: Tolerance ($\varepsilon$), max iterations, stopping criterion (absolute error, relative error, or residual norm), decimal precision, and relaxation factor ($\omega$)
- **Step-by-Step Iteration Table** with CSV export
- **Log-Scale Convergence Chart** & $Ax \approx b$ verification
- **Light / Dark Theme**

## Running Locally

Open `index.html` directly in any modern browser, or serve it with any static file server.
