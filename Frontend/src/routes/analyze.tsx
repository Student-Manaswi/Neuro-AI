import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  Brain,
  CheckCircle2,
  FileUp,
  FlaskConical,
  Loader2,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Radar,
  RadarChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  ResponsiveContainer,
  Legend,
  Tooltip as RTooltip,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  HEALTHY_CONTROLS,
  runDiagnostic,
  validateNiftiHeader,
  type DTIFiles,
  type DiagnosticResult,
  type Sex,
} from "@/lib/diagnostic";

export const Route = createFileRoute("/analyze")({
  head: () => ({
    meta: [
      { title: "Patient Analysis · Neuro-AI" },
      {
        name: "description",
        content:
          "Run an AI-driven ME/CFS biomarker analysis on a patient's DTI brain scans (AD, FA, MD, RD) and get a confidence score with treatment suggestions.",
      },
    ],
  }),
  component: AnalyzePage,
});

type MetricKey = "AD" | "FA" | "MD" | "RD";

const METRIC_INFO: Record<MetricKey, { full: string; description: string }> = {
  AD: { full: "Axial Diffusivity", description: "Diffusion along axonal tracts" },
  FA: { full: "Fractional Anisotropy", description: "Directional coherence of diffusion" },
  MD: { full: "Mean Diffusivity", description: "Overall water diffusion magnitude" },
  RD: { full: "Radial Diffusivity", description: "Diffusion perpendicular to axons" },
};

function AnalyzePage() {
  const [age, setAge] = useState<string>("38");
  const [sex, setSex] = useState<Sex>("female");
  const [bell, setBell] = useState<number>(40);
  const [files, setFiles] = useState<Partial<Record<MetricKey, File>>>({});
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<DiagnosticResult | null>(null);

  const allFilesPresent = (["AD", "FA", "MD", "RD"] as MetricKey[]).every((k) => files[k]);
  const ageNum = Number(age);
  const ageValid = Number.isFinite(ageNum) && ageNum > 0 && ageNum < 121;
  const canRun = allFilesPresent && ageValid && !running;

  async function handleFile(metric: MetricKey, file: File | null) {
    if (!file) {
      setFiles((prev) => {
        const next = { ...prev };
        delete next[metric];
        return next;
      });
      return;
    }
    const ok = await validateNiftiHeader(file);
    if (!ok) {
      toast.error("Invalid NIfTI file", {
        description: `${file.name} does not appear to be a valid .nii or .nii.gz scan.`,
      });
      return;
    }
    setFiles((prev) => ({ ...prev, [metric]: file }));
    toast.success(`${metric} scan loaded`, { description: file.name });
  }

  async function handleRun() {
    if (!canRun) return;
    setRunning(true);
    setResult(null);

    try {
      // 1. Call the real Django backend
      // We no longer need the mock setTimeout because the network request provides the delay
      const res = await runDiagnostic({ age: ageNum, sex, bellScore: bell }, files as DTIFiles);

      // 2. Update the UI with real results
      setResult(res);
      toast.success("Diagnostic complete", {
        description: `Confidence ${res.confidence}% · ${res.severity} severity`,
      });
    } catch (error) {
      // 3. Handle connection errors (e.g., if Django is offline)
      console.error("Diagnostic failed:", error);
      toast.error("Analysis Failed", {
        description:
          "Could not connect to the AI Backend. Please ensure the Django server is running.",
      });
    } finally {
      setRunning(false);
    }
  }

  function handleReset() {
    setFiles({});
    setResult(null);
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader />

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* LEFT — Inputs */}
        <div className="space-y-6">
          <MetadataCard
            age={age}
            setAge={setAge}
            sex={sex}
            setSex={setSex}
            bell={bell}
            setBell={setBell}
          />

          <UploadCard files={files} onFile={handleFile} />

          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
            <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="rounded-md bg-primary/15 p-2 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="text-sm">
                  <p className="font-semibold text-foreground">Ready to analyze</p>
                  <p className="text-muted-foreground">
                    {allFilesPresent
                      ? "All four DTI volumes loaded · model will run on patient inputs."
                      : `Upload ${4 - Object.keys(files).length} more DTI scan${4 - Object.keys(files).length === 1 ? "" : "s"} to enable.`}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {(allFilesPresent || result) && (
                  <Button variant="outline" onClick={handleReset} disabled={running}>
                    <Trash2 className="mr-1.5 h-4 w-4" /> Reset
                  </Button>
                )}
                <Button
                  size="lg"
                  className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                  disabled={!canRun}
                  onClick={handleRun}
                >
                  {running ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Computing tractography…
                    </>
                  ) : (
                    <>
                      <Brain className="h-4 w-4" />
                      Run AI Diagnostic
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT — Results */}
        <div className="space-y-6">
          {!result && !running && <EmptyResults />}
          {running && <LoadingResults />}
          {result && (
            <>
              <DiagnosisCard result={result} />
              <BiomarkerChart result={result} />
              <BiologicalLockCard result={result} />
              <TreatmentsCard result={result} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PageHeader() {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-primary">
        <Stethoscope className="h-3.5 w-3.5" />
        Patient Analysis
      </div>
      <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        Neuroimaging biomarker workup
      </h1>
      <p className="max-w-2xl text-sm text-muted-foreground">
        Upload the four DTI tensor metric volumes for a single patient. The model returns a
        post-infectious ME/CFS confidence score, biomarker comparison against a healthy reference
        cohort, and pharmacogenomic suggestions.
      </p>
    </div>
  );
}

function MetadataCard({
  age,
  setAge,
  sex,
  setSex,
  bell,
  setBell,
}: {
  age: string;
  setAge: (v: string) => void;
  sex: Sex;
  setSex: (v: Sex) => void;
  bell: number;
  setBell: (v: number) => void;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <User className="h-4 w-4 text-primary" />
          Patient Metadata
        </CardTitle>
        <CardDescription>De-identified demographic and functional inputs.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="age">Age</Label>
            <Input
              id="age"
              type="number"
              min={1}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="years"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sex">Sex</Label>
            <Select value={sex} onValueChange={(v) => setSex(v as Sex)}>
              <SelectTrigger id="sex">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="other">Other / Unspecified</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="bell">Bell&apos;s Disability Scale</Label>
            <Badge variant="outline" className="tabular text-xs">
              {bell} / 100
            </Badge>
          </div>
          <Slider
            id="bell"
            min={0}
            max={100}
            step={5}
            value={[bell]}
            onValueChange={(v) => setBell(v[0]!)}
          />
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>0 · Severe (bedridden)</span>
            <span>50 · Moderate</span>
            <span>100 · Healthy</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function UploadCard({
  files,
  onFile,
}: {
  files: Partial<Record<MetricKey, File>>;
  onFile: (metric: MetricKey, file: File | null) => void;
}) {
  const metrics: MetricKey[] = ["AD", "FA", "MD", "RD"];
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Upload className="h-4 w-4 text-primary" />
          DTI Scan Upload
        </CardTitle>
        <CardDescription>
          Four 3D NIfTI volumes (.nii / .nii.gz), one per tensor metric.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {metrics.map((m) => (
            <DropZone key={m} metric={m} file={files[m]} onFile={(f) => onFile(m, f)} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function DropZone({
  metric,
  file,
  onFile,
}: {
  metric: MetricKey;
  file: File | undefined;
  onFile: (f: File | null) => void;
}) {
  const [drag, setDrag] = useState(false);
  const info = METRIC_INFO[metric];

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      className={cn(
        "group relative flex cursor-pointer flex-col gap-2 rounded-lg border-2 border-dashed p-4 transition-colors",
        file
          ? "border-success/40 bg-success/5"
          : drag
            ? "border-primary bg-primary/5"
            : "border-border bg-muted/30 hover:border-primary/40 hover:bg-primary/5",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
              file ? "bg-success/15 text-success" : "bg-primary/10 text-primary",
            )}
          >
            {file ? <CheckCircle2 className="h-4 w-4" /> : <Brain className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold text-foreground">DTI_{metric}</span>
              <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                NIfTI
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">{info.full}</p>
          </div>
        </div>
        {file && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onFile(null);
            }}
            className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Remove ${metric} file`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {file ? (
        <div className="rounded-md bg-background/60 p-2 text-[11px]">
          <div className="truncate font-mono text-foreground" title={file.name}>
            {file.name}
          </div>
          <div className="text-muted-foreground tabular">
            {(file.size / (1024 * 1024)).toFixed(2)} MB
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <FileUp className="h-3 w-3" />
          Drop file or click to browse
        </div>
      )}

      <input
        type="file"
        accept=".nii,.nii.gz,application/gzip,application/octet-stream"
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          onFile(f);
          e.currentTarget.value = "";
        }}
        aria-label={`Upload DTI ${metric} NIfTI file`}
      />
    </label>
  );
}

function EmptyResults() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex min-h-[420px] flex-col items-center justify-center gap-3 p-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Activity className="h-7 w-7" />
        </div>
        <h3 className="text-base font-semibold text-foreground">No analysis yet</h3>
        <p className="max-w-sm text-sm text-muted-foreground">
          Complete the patient metadata, upload all four DTI volumes, and run the diagnostic to see
          confidence scores, biomarker comparisons, and treatment suggestions.
        </p>
      </CardContent>
    </Card>
  );
}

function LoadingResults() {
  const steps = [
    "Reading NIfTI tensor headers",
    "Aligning to MNI152 template",
    "Computing tract-based statistics",
    "Comparing to healthy reference cohort",
    "Scoring inflammatory signature",
  ];
  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm font-semibold text-foreground">Running diagnostic…</span>
        </div>
        <ul className="space-y-2 text-sm">
          {steps.map((s, i) => (
            <li key={s} className={`flex items-center gap-2 text-muted-foreground pulse-item-${i}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-primary/60" />
              {s}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function DiagnosisCard({ result }: { result: DiagnosticResult }) {
  const { confidence, severity, summary } = result;
  const ringColor =
    confidence >= 75
      ? "var(--destructive)"
      : confidence >= 50
        ? "var(--warning)"
        : "var(--primary)";
  const sevColor =
    severity === "Severe"
      ? "bg-destructive/15 text-destructive"
      : severity === "Moderate"
        ? "bg-warning/20 text-warning-foreground"
        : "bg-success/15 text-success";

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="h-4 w-4 text-primary" />
          Diagnostic Result
        </CardTitle>
        <CardDescription>{summary}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <ConfidenceRing value={confidence} color={ringColor} />
          <div className="flex-1 space-y-3 text-center sm:text-left">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Probability</p>
              <p className="mt-1 text-lg font-semibold text-foreground">Post-Infectious ME/CFS</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <Badge className={cn("border-0", sevColor)}>Severity: {severity}</Badge>
              <Badge variant="outline">Bell-adjusted</Badge>
              <Badge variant="outline" className="tabular">
                z(AD) = {result.zScores.AD > 0 ? "+" : ""}
                {result.zScores.AD}
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ConfidenceRing({ value, color }: { value: number; color: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <div className="relative h-40 w-40 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--muted)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="stroke-transition"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tabular text-foreground">{value}%</span>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
          Confidence
        </span>
      </div>
    </div>
  );
}

function BiomarkerChart({ result }: { result: DiagnosticResult }) {
  const data = useMemo(() => {
    // Normalize each metric to its control mean = 100 so all four sit on one axis.
    const norm = (v: number, c: number) => Number(((v / c) * 100).toFixed(1));
    return (["AD", "FA", "MD", "RD"] as MetricKey[]).map((k) => ({
      metric: k,
      Patient: norm(result.metrics[k], result.controls[k]),
      Control: 100,
    }));
  }, [result]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Brain className="h-4 w-4 text-primary" />
          Biomarker Profile
        </CardTitle>
        <CardDescription>
          Patient DTI metrics vs. healthy reference (n=240, normalized to 100).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data} outerRadius="78%">
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis
                dataKey="metric"
                tick={{ fill: "var(--muted-foreground)", fontSize: 12, fontWeight: 600 }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[60, 140]}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                stroke="var(--border)"
              />
              <Radar
                name="Healthy control"
                dataKey="Control"
                stroke="var(--chart-2)"
                fill="var(--chart-2)"
                fillOpacity={0.12}
                strokeDasharray="4 4"
              />
              <Radar
                name="Patient"
                dataKey="Patient"
                stroke="var(--primary)"
                fill="var(--primary)"
                fillOpacity={0.35}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <RTooltip
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "var(--popover-foreground)",
                }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 overflow-hidden rounded-md border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">Metric</th>
                <th className="px-3 py-2 text-right">Patient</th>
                <th className="px-3 py-2 text-right">Control</th>
                <th className="px-3 py-2 text-right">z-score</th>
              </tr>
            </thead>
            <tbody>
              {(["AD", "FA", "MD", "RD"] as MetricKey[]).map((k) => {
                const z = result.zScores[k];
                const elevated = Math.abs(z) >= 1;
                return (
                  <tr key={k} className="border-t border-border">
                    <td className="px-3 py-2">
                      <div className="font-medium text-foreground">{k}</div>
                      <div className="text-[11px] text-muted-foreground">{METRIC_INFO[k].full}</div>
                    </td>
                    <td className="px-3 py-2 text-right tabular text-foreground">
                      {result.metrics[k].toFixed(3)}
                    </td>
                    <td className="px-3 py-2 text-right tabular text-muted-foreground">
                      {result.controls[k].toFixed(3)}
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2 text-right tabular font-semibold",
                        elevated ? "text-destructive" : "text-muted-foreground",
                      )}
                    >
                      {z > 0 ? "+" : ""}
                      {z}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Reference: healthy adult cohort (n=240). Units: ×10⁻³ mm²/s for AD/MD/RD; FA
          dimensionless.
        </p>
      </CardContent>
    </Card>
  );
}

function BiologicalLockCard({ result }: { result: DiagnosticResult }) {
  const flagged = result.inflammationDetected;
  return (
    <Card
      className={cn(
        "border-2",
        flagged
          ? "border-destructive/40 bg-gradient-to-br from-destructive/5 to-transparent"
          : "border-success/30 bg-gradient-to-br from-success/5 to-transparent",
      )}
    >
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          {flagged ? (
            <ShieldAlert className="h-4 w-4 text-destructive" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-success" />
          )}
          Biological Lock
        </CardTitle>
        <CardDescription>Primary biomarker driving the diagnostic decision.</CardDescription>
      </CardHeader>
      <CardContent>
        {flagged ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="rounded-md bg-destructive/15 px-3 py-2">
                <div className="text-[10px] uppercase tracking-wider text-destructive">
                  Primary biomarker
                </div>
                <div className="text-base font-bold text-foreground">Axial Diffusivity (AD)</div>
              </div>
              <Badge className="border-0 bg-destructive/15 text-destructive tabular">
                z = +{result.zScores.AD}
              </Badge>
            </div>
            <p className="text-sm text-foreground">
              Elevated AD along major white-matter tracts is consistent with{" "}
              <strong>active neuroinflammation</strong> — a hallmark of post-infectious ME/CFS in
              this model. AD reflects diffusion parallel to axons; its elevation suggests
              inflammatory cellular changes around intact axonal structure.
            </p>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No inflammatory signature detected. Axial Diffusivity is within the healthy reference
            range. Consider repeat imaging in 6 months if symptoms persist.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function TreatmentsCard({ result }: { result: DiagnosticResult }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <FlaskConical className="h-4 w-4 text-primary" />
          Proposed Chemical Key
        </CardTitle>
        <CardDescription>
          Pharmacogenomic suggestions targeting the elevated biomarkers.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {result.treatments.map((t) => (
          <div
            key={t.name}
            className="rounded-lg border border-border bg-muted/30 p-4 transition-colors hover:bg-muted/50"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-primary/10 p-2 text-primary">
                <Pill className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold text-foreground">{t.name}</h4>
                  <Badge variant="outline" className="text-[10px]">
                    Trigger: {t.trigger.replace("_", " / ")}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{t.mechanism}</p>
                <p className="mt-2 text-sm text-foreground">{t.rationale}</p>
              </div>
            </div>
          </div>
        ))}
        <p className="border-t border-border pt-3 text-[11px] italic text-muted-foreground">
          Investigational suggestions only. Not a prescription. All interventions require evaluation
          by a licensed clinician.
        </p>
      </CardContent>
    </Card>
  );
}
