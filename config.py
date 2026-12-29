
from pathlib import Path

# ==========================================
# DIREKTORI UTAMA PROYEK
# ==========================================

BASE_DIR = Path(__file__).resolve().parent


# ==========================================
# KONFIGURASI FLASK
# ==========================================

SECRET_KEY = "faceshape-local-development-key"

MAX_CONTENT_LENGTH = 8 * 1024 * 1024


# ==========================================
# LOKASI MODEL MACHINE LEARNING
# ==========================================

MODEL_PATH = BASE_DIR / "models" / "E17_SVM_model.joblib"

LANDMARKER_PATH = BASE_DIR / "models" / "face_landmarker.task"


# ==========================================
# FRONTEND SPA BUILD DIRECTORY (REACT + VITE)
# ==========================================

FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"
