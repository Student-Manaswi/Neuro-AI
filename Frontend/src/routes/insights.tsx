import { createFileRoute } from "@tanstack/react-router";
import { Microscope, Layers, Database, BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Model Insights · Neuro-AI" },
      {
        name: "description",
        content:
          "How the Neuro-AI ME/CFS biomarker model works: input modality, architecture overview, training cohort, and feature importance.",
      },
    ],
  }),
  component: InsightsPage,
});

const featureImportance = [
  { feature: "DTI_AD", importance: 0.41 },
  { feature: "DTI_RD", importance: 0.22 },
  { feature: "DTI_MD", importance: 0.18 },
  { feature: "DTI_FA", importance: 0.13 },
  { feature: "Bell score", importance: 0.06 },
];

function InsightsPage() {
  const max = Math.max(...featureImportance.map((f) => f.importance));
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-primary">
          <Microscope className="h-3.5 w-3.5" />
          Model Insights
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          How the model thinks
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          A high-level look at the architecture, training data, and which DTI metrics carry the most
          weight in the ME/CFS diagnostic decision.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="h-4 w-4 text-primary" />
              Architecture
            </CardTitle>
            <CardDescription>3D CNN ensemble with metadata fusion head.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm">
              {[
                "Per-metric 3D ResNet-18 encoder (×4 — one per DTI volume)",
                "Spatial attention pooling over white-matter mask",
                "Concatenation with patient metadata (age, sex, Bell)",
                "MLP fusion head → softmax over diagnostic class",
              ].map((step, i) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary tabular">
                    {i + 1}
                  </span>
                  <span className="text-foreground">{step}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4 w-4 text-primary" />
              Training cohort
            </CardTitle>
            <CardDescription>Illustrative — research prototype values.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <Stat label="Total subjects" value="612" />
              <Stat label="ME/CFS cases" value="284" />
              <Stat label="Healthy controls" value="240" />
              <Stat label="Long-COVID cohort" value="88" />
              <Stat label="Mean age" value="42 ± 11" />
              <Stat label="Sites" value="4" />
              <Stat label="Holdout AUC" value="0.87" />
              <Stat label="Sensitivity" value="0.81" />
            </dl>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-primary" />
              Feature importance
            </CardTitle>
            <CardDescription>
              Mean absolute SHAP contribution per input feature on the holdout set.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={featureImportance} layout="vertical" margin={{ left: 16, right: 24 }}>
                  <CartesianGrid stroke="var(--border)" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 0.5]}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    stroke="var(--border)"
                  />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    tick={{ fill: "var(--foreground)", fontSize: 12, fontWeight: 600 }}
                    stroke="var(--border)"
                    width={90}
                  />
                  <RTooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      fontSize: 12,
                      color: "var(--popover-foreground)",
                    }}
                    formatter={(v: number) => v.toFixed(2)}
                  />
                  <Bar dataKey="importance" radius={[0, 6, 6, 0]}>
                    {featureImportance.map((f) => (
                      <Cell
                        key={f.feature}
                        fill={f.importance === max ? "var(--primary)" : "var(--chart-2)"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Badge className="border-0 bg-primary/15 text-primary">Top feature</Badge>
              Axial Diffusivity (AD) consistently dominates the model — aligned with the
              neuroinflammatory hypothesis of post-infectious ME/CFS.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold tabular text-foreground">{value}</dd>
    </>
  );
}
