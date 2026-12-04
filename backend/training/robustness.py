"""
Responsabilidad: Evalúa la variabilidad del pipeline completo sobre 5 semillas
[42, 7, 123, 2024, 99] y preserva el análisis previo si se usa --skip-robustness.
"""
import json
import time
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

import numpy as np
import pandas as pd

from evaluation import compute_bootstrap_ci


def load_existing_robustness(
    artifacts_dir: Path,
    primary_seed: int,
    test_cm: Dict[str, int],
) -> Dict[str, Any]:
    """Lee artifacts/robustness.json previo si existe para no perderlo con --skip-robustness."""
    rob_path = artifacts_dir / "robustness.json"
    if rob_path.exists():
        try:
            with open(rob_path, "r", encoding="utf-8") as f:
                existing = json.load(f)
            if isinstance(existing, dict) and "summary_over_seeds" in existing:
                print(f"[ROBUSTEZ] Preservando análisis existente desde {rob_path}")
                return existing
        except Exception:
            pass

    return {
        "primary_seed": int(primary_seed),
        "seeds": [int(primary_seed)],
        "primary_seed_bootstrap_ci_95": compute_bootstrap_ci(
            test_cm, n_bootstrap=1000, random_state=primary_seed
        ),
        "note": "Análisis multi-semilla omitido mediante --skip-robustness",
    }


def run_multi_seed_robustness(
    df_clean: pd.DataFrame,
    primary_run: Dict[str, Any],
    seeds: List[int],
    pipeline_runner: Callable[..., Dict[str, Any]],
    eps: Optional[float] = None,
    min_samples: Optional[int] = None,
    n_components: int = 10,
    max_core_samples_export: int = 5000,
) -> Dict[str, Any]:
    """Repite el pipeline completo sobre las 5 semillas y resume media ± desviación en prueba."""
    t0 = time.perf_counter()
    print("\n" + "=" * 60)
    print(f"ANÁLISIS DE ROBUSTEZ CON {len(seeds)} SEMILLAS: {seeds}")
    print("=" * 60)

    per_seed_records: List[Dict[str, Any]] = []
    primary_seed = primary_run["seed"]

    for seed in seeds:
        t_seed = time.perf_counter()
        res = (
            primary_run
            if seed == primary_seed
            else pipeline_runner(
                df_clean=df_clean,
                seed=seed,
                eps=eps,
                min_samples=min_samples,
                n_components=n_components,
                max_core_samples_export=max_core_samples_export,
                verbose=False,
            )
        )
        tm = res["test_metrics"]
        dt = round(time.perf_counter() - t_seed, 2)
        rec = {
            "seed": int(seed),
            "selected_eps": res["chosen_eps"],
            "selected_min_samples": res["chosen_min_samples"],
            "test_precision": tm["precision"],
            "test_recall": tm["recall"],
            "test_f1": tm["f1_score"],
            "test_pr_auc": tm["pr_auc"],
            "test_pr_auc_trapezoid": tm["pr_auc_trapezoid"],
            "test_false_positive_rate": tm["false_positive_rate"],
            "test_false_alarms_per_100k": tm["estimated_false_alarms_per_100k_transactions"],
            "test_confusion_matrix": tm["confusion_matrix"],
            "duration_seconds": dt,
        }
        per_seed_records.append(rec)
        print(
            f"[ROBUSTEZ] seed={seed:<4} | eps={rec['selected_eps']} ms={rec['selected_min_samples']:<2} | "
            f"P={rec['test_precision']:.4f} R={rec['test_recall']:.4f} F1={rec['test_f1']:.4f} "
            f"AP={rec['test_pr_auc']:.4f} FA/100k={rec['test_false_alarms_per_100k']:.1f} ({dt:.1f}s)"
        )

    def _agg(key: str) -> Dict[str, float]:
        vals = np.array([r[key] for r in per_seed_records], dtype=np.float64)
        return {
            "mean": round(float(np.mean(vals)), 4),
            "std": round(float(np.std(vals, ddof=1)), 4) if len(vals) > 1 else 0.0,
            "min": round(float(np.min(vals)), 4),
            "max": round(float(np.max(vals)), 4),
        }

    bootstrap_ci = compute_bootstrap_ci(
        primary_run["test_metrics"]["confusion_matrix"],
        n_bootstrap=1000,
        random_state=primary_seed,
    )
    return {
        "primary_seed": int(primary_seed),
        "seeds": [int(s) for s in seeds],
        "per_seed_test_results": per_seed_records,
        "summary_over_seeds": {
            "precision": _agg("test_precision"),
            "recall": _agg("test_recall"),
            "f1_score": _agg("test_f1"),
            "pr_auc": _agg("test_pr_auc"),
            "false_alarms_per_100k": _agg("test_false_alarms_per_100k"),
        },
        "primary_seed_bootstrap_ci_95": bootstrap_ci,
        "total_duration_seconds": round(time.perf_counter() - t0, 2),
    }
