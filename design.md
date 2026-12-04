# Design: Office Inventory Management

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: modern-minimal
- Shape of the first page: app screen
- Theme: Console (deal 2/3, seed office-inventory-management-web-3d71·005f7b49·2026-12-04·r0)
- Axes: dark/grotesk-sans/chromatic-amber · posture: restrained · modes: light+dark (Console Graphite default + Console Paper light)

## Tokens
`src/styles/tokens.css` is the source of truth. The roles:
```css
/* Console Paper (light) */
:root {
  --color-paper: oklch(98% 0.006 85);      --color-paper-2: oklch(95.5% 0.008 85);  --color-paper-3: oklch(92.5% 0.009 85);
  --color-surface: oklch(99% 0.004 85);
  --color-ink: oklch(19% 0.01 60);         --color-ink-2: oklch(30% 0.01 60);       --color-muted: oklch(46% 0.012 65);
  --color-rule: oklch(86% 0.01 75);        --color-rule-2: oklch(72% 0.012 75);
  --color-accent: oklch(54% 0.14 70);      --color-accent-ink: oklch(99% 0.005 85); --color-focus: oklch(54% 0.14 70);
  --color-cool: oklch(48% 0.14 250);       --color-cool-soft: oklch(92% 0.035 250);
  --font-display: "Host Grotesk", ui-sans-serif, system-ui, sans-serif;
  --font-body: var(--font-display);
  --font-outlier: "Atkinson Hyperlegible Mono", ui-monospace, monospace;
  --radius-card: 10px; --radius-pill: 6px; --rule-hair: 1px; --shadow-card: none;
}

/* Console Graphite (dark, default) */
:root[data-mode="dark"] {
  --color-paper: oklch(17% 0.008 250);     --color-paper-2: oklch(21% 0.009 250);   --color-paper-3: oklch(13.5% 0.007 250);
  --color-surface: oklch(21% 0.009 250);
  --color-ink: oklch(95% 0.005 250);       --color-ink-2: oklch(83% 0.008 250);     --color-muted: oklch(71% 0.01 250);
  --color-rule: oklch(31% 0.01 250);       --color-rule-2: oklch(42% 0.012 250);
  --color-accent: oklch(82% 0.15 80);      --color-accent-ink: oklch(18% 0.04 75);  --color-focus: oklch(82% 0.15 80);
  --color-cool: oklch(77% 0.12 245);       --color-cool-soft: oklch(29% 0.05 245);
}
```
The spacing scale, the app type scale (ratio 1.18–1.2), the easings and the durations live in `src/styles/tokens.css`.

## Controls
- Primary: amber fill (`--color-accent` / `--color-accent-ink`) · `6px` radius (`--radius-pill`) · `38px` height (`44px` hit target)
- Secondary: `1px` `--color-rule-2` outline on `--color-paper-2` · same radius and height
- Amber marks a person or primary action; cool blue marks measured system/inventory state; ok and bad exist for status only.

## Motion
- Character: severe/crisp (`--dur-micro` 120ms, `--dur-short` 220ms, `--dur-long` 420ms, `--ease-out`); `transform` and `opacity` only; no hover lift, no glow; under `prefers-reduced-motion: reduce` every transition ends at once.

## Exports
`src/styles/tokens.css`, `src/styles/base.css`, and Angular Material M3 bridge `src/styles/material-bridge.scss`.
