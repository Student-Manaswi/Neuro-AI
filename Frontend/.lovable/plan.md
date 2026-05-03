# Neuro-AI: ME/CFS Biomarker Analyst

A clinical-grade single-page diagnostic dashboard. Single-session (no persistence, no auth, no backend). The "Run AI Diagnostic" button uses a realistic deterministic mock that reads uploaded NIfTI headers for validity and derives results from patient metadata + file metrics.

## Design system

- Palette: Deep Teal primary (`oklch(0.45 0.08 195)`), Slate Gray neutrals, soft white surfaces, with a dark-mode variant in the same family. Accent amber for warnings, muted red for elevated biomarkers.
- Typography: Inter, tight tracking on headings; tabular numerals for metric values.
- Iconography: Lucide only — `Brain`, `Activity`, `FileUp`, `FlaskConical`, `Pill`, `Microscope`, `ShieldAlert`, `Stethoscope`, `BarChart3`, `BookOpen`.
- Layout: Persistent collapsible sidebar (shadcn `Sidebar`, `collapsible="icon"`), main content with generous padding, max-width container, fully responsive (sidebar collapses to icons under `md`).

## App structure

```text
/                        → redirects to /analyze
/analyze                 → Patient Analysis (main dashboard)
/insights                → Model Insights (static explainer page)
/docs                    → Project Documentation (static)
```

Sidebar items: Patient Analysis, Model Insights, Project Documentation. Active route highlighted.

## /analyze — Patient Analysis (the main screen)

Two-column responsive grid (stacks on mobile).

**Left column — Inputs**

1. *Patient Metadata* card
   - Age (number input, 1–120)
   - Sex (Select: Female / Male / Other)
   - Bell's Disability Scale (Slider 0–100, with live value badge and short scale legend: 0 = severe, 100 = healthy)

2. *DTI Scan Upload* card — four labeled drag-and-drop zones in a 2×2 grid:
   - DTI_AD (Axial Diffusivity)
   - DTI_FA (Fractional Anisotropy)
   - DTI_MD (Mean Diffusivity)
   - DTI_RD (Radial Diffusivity)
   
   Each zone: Lucide `Brain` + `FileUp` icon, accepts `.nii` / `.nii.gz`, shows filename + size + green check once dropped, allows replace/remove. Validates magic bytes for NIfTI-1 header (`n+1` signature) so invalid files are rejected with a toast.

3. *Run AI Diagnostic* — large primary button, disabled until all 4 files + metadata are present. Shows a 2-second analyzing state with a Lucide spinner ("Computing tractography differentials…") before results appear.

**Right column — Results (conditional, appears after Run)**

1. *Diagnosis Card* — large confidence percentage (e.g. "82%"), label "Probability of Post-Infectious ME/CFS", color-graded ring (teal → amber → red), Bell-scale-adjusted severity tag (Mild / Moderate / Severe), and a one-line clinical summary.

2. *Biomarker Radar Chart* (Recharts `RadarChart`) — four axes (AD, FA, MD, RD), two overlaid series: **Patient** (teal) vs **Healthy Control mean** (slate, dashed). Below the chart, a 4-row mini-table with patient value, control mean, and z-score per metric.

3. *Biological Lock* card — when the mocked AD value is elevated beyond threshold, this card lights up with a `ShieldAlert` icon highlighting **Axial Diffusivity (AD)** as the primary biomarker, with a short explanation tying elevated AD to neuroinflammation. When AD is normal, card shows a calm "no inflammatory signature detected" state.

4. *Proposed Chemical Key* (Pharmacogenomic Suggestion) — `FlaskConical` header. Renders 1–3 treatment cards based on which biomarkers are elevated:
   - Elevated AD → **Minocycline** (microglial modulator)
   - Elevated MD/RD → **Low-dose Naltrexone** (neuroinflammation)
   - Reduced FA → **CoQ10 + Mitochondrial support**
   Each card: drug name, mechanism one-liner, biomarker rationale, and a clear "Investigational — not a prescription" disclaimer footer.

## Mock diagnostic logic (deterministic)

A pure function `runDiagnostic(metadata, files)` that:
- Hashes filenames + age + Bell score to seed values reproducibly.
- Produces per-metric values within physiologically plausible ranges.
- Lower Bell score → higher probability + more elevated AD.
- Returns `{ confidence, severity, metrics: {AD,FA,MD,RD}, controlMeans, zScores, inflammationDetected, treatments[] }`.

Healthy control means are hardcoded literature-style constants displayed in the UI as "Reference: healthy adult cohort (n=240)".

## /insights — Model Insights

Static page describing (in plain language with diagrams built from divs):
- Input modality (DTI tensor metrics)
- Architecture overview (3D CNN ensemble — illustrative)
- Training cohort summary (illustrative)
- Feature importance bar chart (Recharts) showing AD as top feature

## /docs — Project Documentation

Static long-form page: project overview, biomarker glossary (AD/FA/MD/RD definitions), Bell scale reference table, ethics & disclaimer block.

## Global

- Persistent disclaimer banner footer: "Research prototype — not a medical device. Not for clinical use."
- Sonner toasts for upload validation errors and successful analysis completion.
- Fully responsive down to 375px; sidebar becomes icon-only then offcanvas on small screens.

## Technical notes

- TanStack Start route files: `analyze.tsx`, `insights.tsx`, `docs.tsx`; `index.tsx` redirects to `/analyze`.
- shadcn components: `sidebar`, `card`, `button`, `slider`, `select`, `input`, `label`, `badge`, `sonner`, `tooltip`.
- Charts via `recharts` (already typical in shadcn `chart.tsx`).
- NIfTI header validation done client-side by reading first 348 bytes via `File.slice().arrayBuffer()`; no parsing of voxel data.
- Color tokens added to `src/styles.css` in oklch (teal primary + slate neutrals), both light and dark.
- No database, no auth, no server functions.
