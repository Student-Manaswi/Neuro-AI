import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, ScrollText, ShieldAlert } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Project Documentation · Neuro-AI" },
      {
        name: "description",
        content:
          "Project overview, biomarker glossary, Bell scale reference, and ethics statement for the Neuro-AI ME/CFS Biomarker Analyst.",
      },
    ],
  }),
  component: DocsPage,
});

const glossary = [
  {
    abbr: "AD",
    name: "Axial Diffusivity",
    desc: "Magnitude of water diffusion parallel to axonal fibers. Elevated AD often marks acute inflammatory or early demyelinating processes around intact axons.",
  },
  {
    abbr: "FA",
    name: "Fractional Anisotropy",
    desc: "Normalized scalar (0-1) describing how directional water diffusion is. Lower FA suggests reduced white-matter integrity.",
  },
  {
    abbr: "MD",
    name: "Mean Diffusivity",
    desc: "Average diffusivity across all directions. Elevated MD is a non-specific marker of tissue microstructural disruption.",
  },
  {
    abbr: "RD",
    name: "Radial Diffusivity",
    desc: "Diffusion perpendicular to axonal fibers. Elevated RD is classically associated with demyelination.",
  },
];

const bellScale = [
  { range: "0–10", label: "Bedridden, severe symptoms at rest" },
  { range: "20–30", label: "Mostly bedridden, severe limitations" },
  { range: "40–50", label: "Moderately ill, ~50% of normal activity" },
  { range: "60–70", label: "Mild–moderate symptoms, can work part-time" },
  { range: "80–90", label: "Mild symptoms, mostly normal activity" },
  { range: "100", label: "No symptoms, full activity" },
];

function DocsPage() {
  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-primary">
          <BookOpen className="h-3.5 w-3.5" />
          Project Documentation
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Neuro-AI · ME/CFS Biomarker Analyst
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          A research interface that combines diffusion tensor imaging metrics with patient-reported
          functional capacity to estimate the probability of post-infectious Myalgic
          Encephalomyelitis / Chronic Fatigue Syndrome (ME/CFS).
        </p>
      </div>

      <div className="mt-6 space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ScrollText className="h-4 w-4 text-primary" />
              Project overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-foreground">
            <p>
              Post-infectious ME/CFS is increasingly understood as a neuroinflammatory condition.
              Diffusion Tensor Imaging (DTI) provides quantitative microstructural readouts of white
              matter that — combined with functional scoring — can surface a candidate inflammatory
              signature.
            </p>
            <p>
              This dashboard is a thin clinical-grade UI over a 3D CNN ensemble. Clinicians upload
              the four standard DTI scalar volumes for one patient, enter brief metadata, and
              receive a probability score, biomarker comparison, and pharmacogenomic suggestion
              targeting the dominant biomarker.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Biomarker glossary</CardTitle>
            <CardDescription>The four DTI scalar metrics used by the model.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {glossary.map((g) => (
              <div key={g.abbr} className="rounded-lg border border-border bg-muted/30 p-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-bold text-primary">{g.abbr}</span>
                  <span className="text-sm font-semibold text-foreground">{g.name}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{g.desc}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Bell&apos;s Disability Scale</CardTitle>
            <CardDescription>
              Patient-reported functional capacity, 0 (bedridden) → 100 (healthy).
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-hidden rounded-md border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="w-32 px-3 py-2 text-left">Score</th>
                  <th className="px-3 py-2 text-left">Functional level</th>
                </tr>
              </thead>
              <tbody>
                {bellScale.map((b) => (
                  <tr key={b.range} className="border-t border-border">
                    <td className="px-3 py-2 font-mono tabular text-foreground">{b.range}</td>
                    <td className="px-3 py-2 text-foreground">{b.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="border-warning/40 bg-warning/5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4 text-warning" />
              Ethics & disclaimer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-foreground">
            <p>
              Neuro-AI is an investigational research interface. It is{" "}
              <strong>not a regulated medical device</strong> and must not be used to make or
              modify clinical decisions. All inferences are illustrative outputs of a research
              model with known biases and limitations.
            </p>
            <p>
              Patient data should be fully de-identified before upload. The pharmacogenomic
              suggestions are hypothesis-generating only and require evaluation by a licensed
              clinician before any therapeutic action.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
