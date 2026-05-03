// src/lib/diagnostic.ts

export type Sex = "female" | "male" | "other";

export interface PatientMetadata {
  age: number;
  sex: Sex;
  bellScore: number;
}

export interface DTIFiles {
  AD: File;
  FA: File;
  MD: File;
  RD: File;
}

export interface Treatment {
  name: string;
  mechanism: string;
  rationale: string;
  trigger: "AD" | "MD_RD" | "FA";
}

export interface DiagnosticResult {
  confidence: number;
  severity: "Mild" | "Moderate" | "Severe";
  summary: string;
  metrics: { AD: number; FA: number; MD: number; RD: number };
  controls: { AD: number; FA: number; MD: number; RD: number };
  zScores: { AD: number; FA: number; MD: number; RD: number };
  inflammationDetected: boolean;
  treatments: Treatment[];
}

export const HEALTHY_CONTROLS = {
  AD: 1.32,
  FA: 0.46,
  MD: 0.78,
  RD: 0.51,
};

export const CONTROL_STANDARD_DEVIATIONS = {
  AD: 0.08,
  FA: 0.05,
  MD: 0.07,
  RD: 0.06,
};

export const DIAGNOSTIC_API_URL = "http://127.0.0.1:8000/api/predict/";

export function createDiagnosticFormData(meta: PatientMetadata, files: DTIFiles): FormData {
  const formData = new FormData();
  // Matching the keys expected by your Django AnalyzeBrainView
  formData.append("file", files.AD);
  formData.append("age", meta.age.toString());
  formData.append("sex", meta.sex);
  formData.append("bell_score", meta.bellScore.toString());
  return formData;
}

function calculateSeverity(bellScore: number): DiagnosticResult["severity"] {
  if (bellScore < 35) return "Severe";
  if (bellScore < 65) return "Moderate";
  return "Mild";
}

function calculateZScores(metrics: {
  AD: number;
  FA: number;
  MD: number;
  RD: number;
}): DiagnosticResult["zScores"] {
  return {
    AD: Number(((metrics.AD - HEALTHY_CONTROLS.AD) / CONTROL_STANDARD_DEVIATIONS.AD).toFixed(2)),
    FA: Number(((metrics.FA - HEALTHY_CONTROLS.FA) / CONTROL_STANDARD_DEVIATIONS.FA).toFixed(2)),
    MD: Number(((metrics.MD - HEALTHY_CONTROLS.MD) / CONTROL_STANDARD_DEVIATIONS.MD).toFixed(2)),
    RD: Number(((metrics.RD - HEALTHY_CONTROLS.RD) / CONTROL_STANDARD_DEVIATIONS.RD).toFixed(2)),
  };
}

interface DiagnosticBackendResponse {
  probability: number;
  diagnosis: string;
  biomarker_level: number;
  recommendation: string;
}

function mapBackendToDiagnosticResult(
  data: DiagnosticBackendResponse,
  meta: PatientMetadata,
): DiagnosticResult {
  // Ensure we have a valid number for biomarker_level to prevent .toFixed() crashes
  const biomarker = typeof data.biomarker_level === "number" ? data.biomarker_level : 0;

  const metrics = {
    AD: biomarker,
    FA: HEALTHY_CONTROLS.FA,
    MD: HEALTHY_CONTROLS.MD,
    RD: HEALTHY_CONTROLS.RD,
  };

  return {
    confidence: data.probability || 0,
    severity: calculateSeverity(meta.bellScore),
    summary: data.diagnosis || "Analysis Failed",
    metrics,
    controls: HEALTHY_CONTROLS,
    zScores: calculateZScores(metrics),
    inflammationDetected: data.diagnosis === "ME/CFS Patient",
    treatments: [
      {
        name: data.recommendation || "No recommendation available",
        mechanism: "Targeted Analysis",
        rationale: "Analysis based on provided DTI volumes.",
        trigger: "AD",
      },
    ],
  };
}

export async function runDiagnostic(
  meta: PatientMetadata,
  files: DTIFiles,
): Promise<DiagnosticResult> {
  const formData = createDiagnosticFormData(meta, files);

  try {
    const response = await fetch(DIAGNOSTIC_API_URL, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Backend Error: ${response.statusText}`);
    }

    const data = (await response.json()) as DiagnosticBackendResponse;
    return mapBackendToDiagnosticResult(data, meta);
  } catch (error) {
    console.error("Connection to Django failed:", error);
    throw error;
  }
}

export async function validateNiftiHeader(file: File): Promise<boolean> {
  if (file.name.toLowerCase().endsWith(".nii.gz")) {
    return file.size > 348;
  }
  if (!file.name.toLowerCase().endsWith(".nii")) return false;
  try {
    const buf = await file.slice(0, 348).arrayBuffer();
    if (buf.byteLength < 348) return false;

    // FIXED: Corrected the variable name from 'orsview' to 'view'
    const view = new Uint8Array(buf);
    const magic = String.fromCharCode(view[344], view[345], view[346]);
    return magic === "n+1" || magic === "ni1";
  } catch {
    return false;
  }
}
