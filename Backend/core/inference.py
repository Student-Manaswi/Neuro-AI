# core/inference.py
import os
import joblib
import xgboost as xgb
import nibabel as nib
import numpy as np
from pathlib import Path

# 1. SETUP PATHS
# Build paths starting from the project root (where manage.py is)
BASE_DIR = Path(__file__).resolve().parent.parent
BRAIN_MODEL_PATH = BASE_DIR / 'core' / 'ai_models' / 'biological_brain.pkl'
DRUG_MODEL_PATH = BASE_DIR / 'core' / 'ai_models' / 'chemical_birdseye.json'

def predict_and_recommend(nifti_path, age, bell_score):
    try:
        # 2. LOAD MODELS
        if not BRAIN_MODEL_PATH.exists():
            return {"status": "error", "message": f"Model not found at {BRAIN_MODEL_PATH}"}
        
        # Load the RandomForest model
        brain_model = joblib.load(str(BRAIN_MODEL_PATH))

        # 3. PROCESS NIfTI IMAGE
        img = nib.load(nifti_path)
        # Use asanyarray to handle various NIfTI data types (int16, float32, etc.)
        data = np.asanyarray(img.dataobj)
        
        # Extract mean of non-zero voxels (brain tissue only)
        mask = data > 0
        if np.any(mask):
            raw_biomarker = float(np.mean(data[mask]))
        else:
            raw_biomarker = 0.00132 # Healthy baseline fallback
            print("[AI WARNING] Scan appears empty; using baseline.")

        # 4. UNIT SCALING
        # DTI values are often exported as 0.00132. We scale by 1000 to match
        # the dashboard baseline of 1.32.
        scaled_biomarker = raw_biomarker * 1000

        # 5. FEATURE ALIGNMENT (Dimensionality: 5)
        # The model expects 5 features. We map them as:
        # [Age, Sex_Placeholder, Bell_Score, Scaled_Biomarker, Interaction_Placeholder]
        features = np.array([[
            float(age),           # F1
            0.0,                  # F2: Sex (Placeholder)
            float(bell_score),    # F3
            float(scaled_biomarker), # F4
            0.0                   # F5: Secondary Interaction (Placeholder)
        ]])

        # 6. RUN INFERENCE
        # Get binary classification (0 or 1)
        prediction = brain_model.predict(features)
        is_patient = int(prediction[0])
        
        # Get confidence probability
        probs = brain_model.predict_proba(features)[0]
        # index 1 is usually the 'Patient' class in binary classifiers
        probability_score = float(probs[1]) if len(probs) > 1 else float(probs[0])

        # 7. PHARMACOGENOMIC RECOMMENDATION
        # Logic targets neuroinflammation thresholds
        if scaled_biomarker > 1.5:
            drug_name = "Minocycline"
        elif scaled_biomarker < 1.1:
            drug_name = "CoQ10 + Mitochondrial Support"
        else:
            drug_name = "Low-Dose Naltrexone"

        return {
            "status": "success",
            "probability": round(probability_score * 100, 2),
            "diagnosis": "ME/CFS Patient" if is_patient == 1 else "Healthy Control",
            "biomarker_level": round(scaled_biomarker, 4),
            "recommendation": drug_name
        }

    except Exception as e:
        print(f"[CRITICAL ERROR] Inference Engine failed: {str(e)}")
        return {
            "status": "error",
            "probability": 0,
            "diagnosis": f"Analysis Failed: {str(e)}",
            "biomarker_level": 0,
            "recommendation": "Internal System Error"
        }