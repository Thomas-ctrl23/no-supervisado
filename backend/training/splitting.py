"""
Responsabilidad: Divide el dataset limpio en entrenamiento, validación y prueba sin fuga de datos,
manteniendo 70/15/15 de fraudes y prevalencia real (~0.17%) en validación y prueba.
"""
from typing import Any, Dict
import pandas as pd
from sklearn.model_selection import train_test_split


def split_dataset_without_leakage(
    df: pd.DataFrame,
    n_legit_train: int = 20000,
    train_fraud_frac: float = 0.70,
    random_state: int = 42,
) -> Dict[str, Any]:
    """Separa fraudes (70/15/15) y legítimas disjuntas antes de escalar o ajustar PCA/DBSCAN."""
    fraudes = df[df["Class"] == 1].copy()
    normales = df[df["Class"] == 0].copy()

    n_fraudes_total = len(fraudes)
    n_normales_total = len(normales)
    real_prevalence = float(n_fraudes_total / len(df))

    fraudes_train, fraudes_temp = train_test_split(
        fraudes,
        train_size=train_fraud_frac,
        random_state=random_state,
        shuffle=True,
    )
    fraudes_val, fraudes_test = train_test_split(
        fraudes_temp,
        test_size=0.5,
        random_state=random_state,
        shuffle=True,
    )

    normales_shuffled = normales.sample(frac=1.0, random_state=random_state)
    actual_n_legit_train = min(n_legit_train, n_normales_total)
    normales_train = normales_shuffled.iloc[:actual_n_legit_train]
    normales_remaining = normales_shuffled.iloc[actual_n_legit_train:]

    ratio_legit_per_fraud = n_normales_total / n_fraudes_total
    n_legit_val = int(round(len(fraudes_val) * ratio_legit_per_fraud))
    n_legit_test = int(round(len(fraudes_test) * ratio_legit_per_fraud))

    if n_legit_val + n_legit_test > len(normales_remaining):
        half_rem = len(normales_remaining) // 2
        n_legit_val = half_rem
        n_legit_test = len(normales_remaining) - half_rem

    normales_val = normales_remaining.iloc[:n_legit_val]
    normales_test = normales_remaining.iloc[n_legit_val:n_legit_val + n_legit_test]

    idx_train = set(fraudes_train.index).union(set(normales_train.index))
    idx_val = set(fraudes_val.index).union(set(normales_val.index))
    idx_test = set(fraudes_test.index).union(set(normales_test.index))
    assert idx_train.isdisjoint(idx_val), "Fuga entre entrenamiento y validación"
    assert idx_train.isdisjoint(idx_test), "Fuga entre entrenamiento y prueba"
    assert idx_val.isdisjoint(idx_test), "Fuga entre validación y prueba"

    def _assemble(df_f: pd.DataFrame, df_l: pd.DataFrame, seed: int):
        combined = pd.concat([df_f, df_l], axis=0).sample(frac=1.0, random_state=seed).reset_index(drop=True)
        return combined.drop(columns=["Class"]), combined["Class"].astype(int)

    X_train, y_train = _assemble(fraudes_train, normales_train, random_state)
    X_val, y_val = _assemble(fraudes_val, normales_val, random_state + 1)
    X_test, y_test = _assemble(fraudes_test, normales_test, random_state + 2)

    print(f"[SPLIT] Prevalencia real: {real_prevalence * 100:.4f}% ({n_fraudes_total}/{len(df)})")
    print(f"[SPLIT] Train: {len(X_train)} ({int(y_train.sum())} fraudes) | Val: {len(X_val)} ({int(y_val.sum())} fraudes) | Test: {len(X_test)} ({int(y_test.sum())} fraudes)")

    return {
        "X_train": X_train,
        "y_train": y_train,
        "X_val": X_val,
        "y_val": y_val,
        "X_test": X_test,
        "y_test": y_test,
        "real_fraud_prevalence": real_prevalence,
        "unused_legit_count": int(len(normales_remaining) - n_legit_val - n_legit_test),
    }
