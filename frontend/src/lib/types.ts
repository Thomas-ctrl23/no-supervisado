// Responsabilidad: Define todos los tipos e interfaces TypeScript compartidos del frontend.

export type MainTabId = "analyzer" | "metrics" | "about";

export type MetricsSubTabId =
  | "summary"
  | "performance"
  | "distances"
  | "hyperparameters"
  | "robustness"
  | "dataset";

export interface FeatureMeta {
  code: string;
  label: string;
  category: "Crítico" | "Alto Riesgo" | "Normal";
  hint: string;
}

export interface TransactionForm {
  Time: number;
  Amount: number;
  [key: string]: number;
}

export interface SampleTransaction {
  Time: number;
  Amount: number;
  _true_label?: "LEGÍTIMA" | "FRAUDE";
  _is_fraud_ground_truth?: 0 | 1;
  _split?: string;
  [key: string]: number | string | undefined;
}

export interface PredictionResult {
  is_fraud: boolean;
  label: "FRAUDE" | "LEGÍTIMA";
  anomaly_score: number;
  distance_to_nearest_core: number;
  eps: number;
}

export interface HistoryItem extends PredictionResult {
  id: number;
  amount: number;
  time: number;
}

export interface HealthResponse {
  status: string;
  message: string;
  model_loaded: boolean;
  num_core_samples: number;
  eps: number;
}

export interface ConfusionMatrix {
  true_negatives: number;
  false_positives: number;
  false_negatives: number;
  true_positives: number;
}

export interface SplitMetrics {
  total_transactions: number;
  actual_fraud_count: number;
  actual_legit_count: number;
  prevalence: number;
  precision: number;
  recall: number;
  f1_score: number;
  pr_auc: number;
  false_positive_rate: number;
  estimated_false_alarms_per_100k_transactions: number;
  confusion_matrix: ConfusionMatrix;
}

export interface RobustnessSeedStat {
  mean: number;
  std: number;
  min: number;
  max: number;
}

export interface RobustnessBootstrapCI {
  n_bootstrap: number;
  precision: {
    point_estimate: number;
    ci_95_lower: number;
    ci_95_upper: number;
    bootstrap_std: number;
  };
  recall: {
    point_estimate: number;
    ci_95_lower: number;
    ci_95_upper: number;
    bootstrap_std: number;
  };
}

export interface RobustnessSeedRow {
  seed: number;
  selected_eps: number;
  selected_min_samples: number;
  test_precision: number;
  test_recall: number;
  test_f1: number;
  test_pr_auc: number;
  test_false_positive_rate: number;
  test_false_alarms_per_100k: number;
}

export interface DatasetSummary {
  source_file: string;
  original_rows: number;
  nulls_removed: number;
  duplicates_removed: number;
  cleaned_total_rows: number;
  real_fraud_prevalence: number;
  train_size: number;
  train_legit: number;
  train_fraud: number;
  validation_size: number;
  validation_legit: number;
  validation_fraud: number;
  test_size: number;
  test_legit: number;
  test_fraud: number;
  unused_legit_rows?: number;
  scaling_method: string;
  dimensionality_reduction: string;
  pca_explained_variance_pct?: number;
  n_clusters_discovered?: number;
  n_noise_train?: number;
  core_samples_total: number;
  core_samples_count: number;
}

export interface MetricsData {
  algorithm: string;
  evaluation_note?: string;
  pr_auc_baseline_note?: string;
  selection_mode?: string;
  selection_criterion?: string;
  eps: number;
  min_samples: number;
  n_pca_components?: number;
  real_fraud_prevalence?: number;
  train: SplitMetrics;
  validation: SplitMetrics;
  test: SplitMetrics;
  robustness?: {
    primary_seed: number;
    seeds: number[];
    per_seed_test_results?: RobustnessSeedRow[];
    summary_over_seeds?: Record<string, RobustnessSeedStat>;
    primary_seed_bootstrap_ci_95?: RobustnessBootstrapCI;
  };
  dataset_summary?: DatasetSummary;
}

export interface CompactConfusionMatrix {
  tn: number;
  fp: number;
  fn: number;
  tp: number;
}

export interface CompactSplitMetrics {
  precision: number;
  recall: number;
  f1: number;
  pr_auc: number;
  fpr: number;
  prevalence: number;
  false_alarms_per_100k: number;
}

export interface GridSearchRow {
  eps: number;
  min_samples: number;
  val_f1: number;
  val_precision: number;
  val_recall: number;
  val_fpr: number;
  noise_pct: number;
  n_core_samples: number;
}

export interface ChartsData {
  confusion_matrices: {
    train: CompactConfusionMatrix;
    validation: CompactConfusionMatrix;
    test: CompactConfusionMatrix;
  };
  split_metrics: {
    train: CompactSplitMetrics;
    validation: CompactSplitMetrics;
    test: CompactSplitMetrics;
  };
  pr_curve: {
    precision: number[];
    recall: number[];
    average_precision: number;
    baseline: number;
  };
  distance_histogram: {
    bin_edges: number[];
    legit_counts: number[];
    fraud_counts: number[];
    eps: number;
  };
  grid_search: GridSearchRow[];
  k_distance: {
    k: number;
    distances: number[];
    eps: number;
  };
  robustness: {
    per_seed: RobustnessSeedRow[];
    summary_over_seeds: Record<string, RobustnessSeedStat>;
    bootstrap_ci_95: RobustnessBootstrapCI;
  };
  dataset_summary: DatasetSummary;
}
