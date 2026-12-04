"""
Responsabilidad: Carga creditcard.csv y elimina valores nulos y filas duplicadas
devolviendo el DataFrame limpio junto con los conteos de limpieza.
"""
import os
from typing import Dict, Tuple
import pandas as pd


def load_and_clean_data(csv_path: str = "creditcard.csv") -> Tuple[pd.DataFrame, Dict[str, int]]:
    """Carga el CSV, elimina nulos y duplicados y retorna (df_limpio, resumen_limpieza)."""
    if not os.path.exists(csv_path):
        raise FileNotFoundError(
            f"No se encontró el archivo {csv_path}. Descárgalo de Kaggle ejecutando: "
            "kaggle datasets download -d mlg-ulb/creditcardfraud --unzip -p backend/"
        )

    print(f"[DATA] Cargando {csv_path}...")
    df = pd.read_csv(csv_path)
    original_rows = int(len(df))
    print(f"[DATA] Dimensiones iniciales: {df.shape}")

    null_rows = int(df.isnull().any(axis=1).sum())
    if null_rows > 0:
        print(f"[DATA] Eliminando {null_rows} filas con valores nulos...")
        df = df.dropna().reset_index(drop=True)
    else:
        print("[DATA] Sin valores nulos detectados.")

    duplicates_removed = int(df.duplicated().sum())
    if duplicates_removed > 0:
        print(f"[DATA] Eliminando {duplicates_removed} filas duplicadas...")
        df = df.drop_duplicates().reset_index(drop=True)
    else:
        print("[DATA] Sin filas duplicadas.")

    cleaned_total_rows = int(len(df))
    print(f"[DATA] Dimensiones tras limpieza: {df.shape}")

    return df, {
        "original_rows": original_rows,
        "nulls_removed": null_rows,
        "duplicates_removed": duplicates_removed,
        "cleaned_total_rows": cleaned_total_rows,
    }
