
import React, { useEffect, useState } from "react";

import {
  BrainCircuit,
  Trophy,
  Target,
  Database,
  Layers,
  Clock,
  Activity,
  AlertCircle,
  RefreshCw,
  BarChart3,
  CheckCircle2,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";

const formatName = (name) =>
  String(name)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const formatPercent = (value) =>
  `${Number(value).toFixed(2)}%`;

const panel =
  "bg-white border border-slate-200 rounded-xl p-5";

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className={panel}>
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-slate-500">
          {title}
        </span>

        <div className="p-2.5 rounded-lg bg-slate-100">
          <Icon size={20} className="text-slate-600" />
        </div>
      </div>

      <h2 className="text-2xl font-bold text-slate-900">
        {value}
      </h2>

      <p className="text-xs text-slate-500 mt-2">
        {subtitle}
      </p>
    </div>
  );
}

export default function ModelPerformance() {
  const [data, setData] = useState(null);
  const [selectedModel, setSelectedModel] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  // ==========================================
  // LOAD ACTUAL TRAINING RESULTS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadMetrics() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${import.meta.env.BASE_URL}model_metrics.json`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            "Unable to load model_metrics.json"
          );
        }

        const result = await response.json();

        if (
          !Array.isArray(result.models) ||
          result.models.length === 0 ||
          !Array.isArray(result.classes)
        ) {
          throw new Error("Invalid model metrics file.");
        }

        setData(result);

        setSelectedModel(
          result.best_model_id || result.models[0].id
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadMetrics();

    return () => controller.abort();
  }, [reload]);

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={30}
            className="animate-spin text-slate-500 mx-auto mb-4"
          />

          <p className="text-slate-500">
            Loading model performance...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // ERROR STATE
  // ==========================================

  if (error || !data) {
    return (
      <div className="p-6">
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center">
          <AlertCircle
            size={36}
            className="text-red-500 mx-auto mb-4"
          />

          <h2 className="text-xl font-semibold text-slate-900">
            Unable to load model results
          </h2>

          <p className="text-slate-500 mt-2">
            {error}
          </p>

          <p className="text-sm text-slate-500 mt-2">
            Make sure model_metrics.json exists inside
            the public folder.
          </p>

          <button
            onClick={() => setReload((value) => value + 1)}
            className="mt-5 px-5 py-2.5 bg-slate-900 text-white rounded-lg"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // PREPARE DASHBOARD DATA
  // ==========================================

  const models = [...data.models].sort(
    (a, b) => b.accuracy - a.accuracy
  );

  const currentModel =
    models.find((model) => model.id === selectedModel) ||
    models[0];

  const shortNames = {
    random_forest: "RF",
    svm: "SVM",
    knn: "KNN",
    decision_tree: "DT",
    logistic_regression: "LR",
    mlp: "MLP",
    xgboost: "XGB",
  };

  const chartData = models.map((model) => ({
    ...model,
    shortName: shortNames[model.id] || model.name,
  }));

  const trainingPercent =
    (data.training_samples / data.total_samples) * 100;

  const removedSamples =
    data.original_samples - data.total_samples;

  const matrix = currentModel.confusion_matrix || [];

  const matrixMax = Math.max(
    1,
    ...matrix.flat()
  );

  const correctPredictions = matrix.reduce(
    (sum, row, index) =>
      sum + Number(row[index] || 0),
    0
  );

  const totalPredictions = matrix
    .flat()
    .reduce((sum, value) => sum + Number(value), 0);

  const incorrectPredictions =
    totalPredictions - correctPredictions;

  const classReport =
    currentModel.classification_report || {};

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">

      {/* PAGE HEADER */}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">

        <div>
          <div className="flex items-center gap-3 mb-2">
            <BrainCircuit
              size={28}
              className="text-slate-700"
            />

            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
              Model Performance
            </h1>
          </div>

          <p className="text-sm text-slate-500">
            Comparative analysis of machine learning
            algorithms for yoga pose recognition.
          </p>
        </div>

        <button
          onClick={() => setReload((value) => value + 1)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw size={16} />
          Refresh Results
        </button>

      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">

        <StatCard
          title="Best Performing Model"
          value={data.best_model}
          subtitle="Highest measured test accuracy"
          icon={Trophy}
        />

        <StatCard
          title="Highest Accuracy"
          value={formatPercent(data.best_accuracy)}
          subtitle={`${data.testing_samples} held-out test samples`}
          icon={Target}
        />

        <StatCard
          title="Models Trained"
          value={data.total_models}
          subtitle="Machine learning classifiers"
          icon={BrainCircuit}
        />

        <StatCard
          title="Dataset Size"
          value={data.total_samples.toLocaleString()}
          subtitle={`${data.total_features} features per sample`}
          icon={Database}
        />

      </div>

      {/* DATASET INFORMATION */}

      <div className={`${panel} mb-6`}>

        <div className="flex items-center gap-2 mb-5">
          <Database size={20} className="text-slate-600" />

          <h2 className="text-lg font-semibold text-slate-900">
            Dataset Overview
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">

          {[
            ["Original Samples", data.original_samples],
            ["Cleaned Samples", data.total_samples],
            ["Removed Samples", removedSamples],
            ["Pose Classes", data.total_classes],
          ].map(([label, value]) => (
            <div
              key={label}
              className="bg-slate-50 rounded-lg p-4"
            >
              <p className="text-xs text-slate-500 mb-2">
                {label}
              </p>

              <p className="text-xl font-semibold text-slate-900">
                {value}
              </p>
            </div>
          ))}

        </div>

        <div className="flex justify-between text-sm mb-2">

          <span className="font-medium text-slate-700">
            Training: {data.training_samples}
          </span>

          <span className="font-medium text-slate-500">
            Testing: {data.testing_samples}
          </span>

        </div>

        <div className="flex h-4 rounded-full overflow-hidden bg-slate-200">

          <div
            className="bg-slate-700"
            style={{ width: `${trainingPercent}%` }}
          />

          <div
            className="bg-blue-300"
            style={{
              width: `${100 - trainingPercent}%`,
            }}
          />

        </div>

        <div className="flex justify-between text-xs text-slate-500 mt-2">
          <span>{data.train_split}% Training</span>
          <span>{data.test_split}% Testing</span>
        </div>

        <div className="mt-6">

          <p className="text-sm font-medium text-slate-700 mb-3">
            Recognized Yoga Poses
          </p>

          <div className="flex flex-wrap gap-2">

            {data.classes.map((pose) => (
              <span
                key={pose}
                className="px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-md text-sm text-slate-700"
              >
                {formatName(pose)}
              </span>
            ))}

          </div>

        </div>

      </div>

      {/* ACCURACY COMPARISON */}

      <div className={`${panel} mb-6`}>

        <h2 className="text-lg font-semibold text-slate-900">
          Model Accuracy Comparison
        </h2>

        <p className="text-sm text-slate-500 mt-1 mb-6">
          All models evaluated using the same test dataset.
        </p>

        <div className="h-[320px] w-full">

          <ResponsiveContainer width="100%" height="100%">

            <BarChart data={chartData}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="shortName"
                tick={{ fill: "#64748b", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
                tick={{ fill: "#64748b", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                formatter={(value) => [
                  formatPercent(value),
                  "Accuracy",
                ]}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.name || ""
                }
              />

              <Bar
                dataKey="accuracy"
                radius={[5, 5, 0, 0]}
                maxBarSize={65}
              >
                {chartData.map((model) => (
                  <Cell
                    key={model.id}
                    fill={
                      model.id === data.best_model_id
                        ? "#1e3a5f"
                        : "#94aeca"
                    }
                  />
                ))}
              </Bar>

            </BarChart>

          </ResponsiveContainer>

        </div>

      </div>

      {/* PRECISION, RECALL AND F1 CHART */}

      <div className={`${panel} mb-6`}>

        <h2 className="text-lg font-semibold text-slate-900">
          Detailed Metrics Comparison
        </h2>

        <p className="text-sm text-slate-500 mt-1 mb-6">
          Macro-averaged precision, recall and F1-score.
        </p>

        <div className="h-[320px] w-full">

          <ResponsiveContainer width="100%" height="100%">

            <BarChart data={chartData}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="shortName"
                tick={{ fontSize: 12 }}
              />

              <YAxis
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
              />

              <Tooltip
                formatter={(value) => formatPercent(value)}
              />

              <Legend />

              <Bar
                dataKey="precision"
                name="Precision"
                fill="#334155"
                radius={[3, 3, 0, 0]}
              />

              <Bar
                dataKey="recall"
                name="Recall"
                fill="#6489b5"
                radius={[3, 3, 0, 0]}
              />

              <Bar
                dataKey="f1_score"
                name="F1 Score"
                fill="#94b8a8"
                radius={[3, 3, 0, 0]}
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      </div>

      {/* MODEL RANKING TABLE */}

      <div className={`${panel} mb-6`}>

        <h2 className="text-lg font-semibold text-slate-900 mb-5">
          Model Rankings
        </h2>

        <div className="overflow-x-auto">

          <table className="w-full text-sm text-left whitespace-nowrap">

            <thead className="bg-slate-50 text-slate-500">

              <tr>
                {[
                  "Rank",
                  "Model",
                  "Accuracy",
                  "Precision",
                  "Recall",
                  "F1 Score",
                  "Training Time",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-4 py-3 font-medium"
                  >
                    {heading}
                  </th>
                ))}
              </tr>

            </thead>

            <tbody>

              {models.map((model, index) => (
                <tr
                  key={model.id}
                  className={`border-b border-slate-100 ${
                    index === 0
                      ? "bg-emerald-50/50"
                      : "hover:bg-slate-50"
                  }`}
                >

                  <td className="px-4 py-4 font-medium">
                    #{index + 1}
                  </td>

                  <td className="px-4 py-4 font-semibold text-slate-800">

                    <div className="flex items-center gap-2">
                      {index === 0 && (
                        <Trophy
                          size={16}
                          className="text-emerald-600"
                        />
                      )}

                      {model.name}
                    </div>

                  </td>

                  <td className="px-4 py-4 font-semibold">
                    {formatPercent(model.accuracy)}
                  </td>

                  <td className="px-4 py-4">
                    {formatPercent(model.precision)}
                  </td>

                  <td className="px-4 py-4">
                    {formatPercent(model.recall)}
                  </td>

                  <td className="px-4 py-4">
                    {formatPercent(model.f1_score)}
                  </td>

                  <td className="px-4 py-4 text-slate-500">
                    {model.training_time.toFixed(4)}s
                  </td>

                </tr>
              ))}

            </tbody>

          </table>

        </div>

      </div>

      {/* MODEL EXPLORER */}

      <div className={`${panel} mb-6`}>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">

          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Model Explorer
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Select a model to explore its evaluation results.
            </p>
          </div>

          <select
            value={currentModel.id}
            onChange={(event) =>
              setSelectedModel(event.target.value)
            }
            className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-700"
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>

        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

          {[
            ["Accuracy", currentModel.accuracy],
            ["Precision", currentModel.precision],
            ["Recall", currentModel.recall],
            ["F1 Score", currentModel.f1_score],
          ].map(([label, value]) => (
            <div
              key={label}
              className="bg-slate-50 rounded-lg p-4"
            >
              <p className="text-sm text-slate-500 mb-2">
                {label}
              </p>

              <p className="text-2xl font-bold text-slate-900">
                {formatPercent(value)}
              </p>
            </div>
          ))}

        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">

          <StatCard
            title="Training Time"
            value={`${currentModel.training_time.toFixed(4)}s`}
            subtitle="Total model fitting time"
            icon={Clock}
          />

          <StatCard
            title="Prediction Time"
            value={`${currentModel.prediction_time.toFixed(4)}s`}
            subtitle={`All ${data.testing_samples} test samples`}
            icon={Activity}
          />

          <StatCard
            title="Time Per Sample"
            value={`${currentModel.prediction_time_per_sample_ms.toFixed(4)}ms`}
            subtitle="Average batch inference time per sample"
            icon={Layers}
          />

        </div>

      </div>

      {/* CONFUSION MATRIX */}

      <div className={`${panel} mb-6`}>

        <div className="flex items-center gap-2">

          <BarChart3 size={20} className="text-slate-600" />

          <h2 className="text-lg font-semibold text-slate-900">
            Confusion Matrix
          </h2>

        </div>

        <p className="text-sm text-slate-500 mt-2 mb-6">
          Actual vs predicted poses — {currentModel.name}
        </p>

        <div className="grid grid-cols-2 gap-4 mb-6">

          <div className="bg-emerald-50 rounded-lg p-4">
            <p className="text-sm text-emerald-700">
              Correct Predictions
            </p>

            <p className="text-2xl font-bold text-emerald-800 mt-1">
              {correctPredictions}
            </p>
          </div>

          <div className="bg-red-50 rounded-lg p-4">
            <p className="text-sm text-red-700">
              Incorrect Predictions
            </p>

            <p className="text-2xl font-bold text-red-800 mt-1">
              {incorrectPredictions}
            </p>
          </div>

        </div>

        <div className="overflow-x-auto">

          <p className="text-center text-sm font-medium text-slate-500 mb-3">
            Predicted Pose
          </p>

          <table className="w-full text-sm border-separate border-spacing-1">

            <thead>
              <tr>
                <th className="p-2 text-left text-slate-500">
                  Actual Pose
                </th>

                {data.classes.map((pose) => (
                  <th
                    key={pose}
                    className="p-2 text-xs text-slate-600 font-medium"
                  >
                    {formatName(pose)}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>

              {matrix.map((row, rowIndex) => (
                <tr key={rowIndex}>

                  <th className="p-2 text-left text-xs font-medium text-slate-600 whitespace-nowrap">
                    {formatName(data.classes[rowIndex])}
                  </th>

                  {row.map((value, columnIndex) => {
                    const diagonal =
                      rowIndex === columnIndex;

                    const intensity =
                      Number(value) / matrixMax;

                    return (
                      <td
                        key={columnIndex}
                        title={`Actual: ${formatName(
                          data.classes[rowIndex]
                        )}, Predicted: ${formatName(
                          data.classes[columnIndex]
                        )}, Count: ${value}`}
                        className="p-4 min-w-[65px] text-center rounded-md font-semibold"
                        style={{
                          backgroundColor: diagonal
                            ? `rgba(30, 64, 110, ${
                                0.08 + intensity * 0.85
                              })`
                            : value > 0
                            ? "#fee2e2"
                            : "#f1f5f9",

                          color:
                            diagonal && intensity > 0.55
                              ? "#ffffff"
                              : "#334155",
                        }}
                      >
                        {value}
                      </td>
                    );
                  })}

                </tr>
              ))}

            </tbody>

          </table>

        </div>

        <p className="text-xs text-slate-500 mt-4">
          Diagonal cells represent correct classifications.
          Off-diagonal cells represent misclassifications.
        </p>

      </div>

      {/* PER-CLASS CLASSIFICATION REPORT */}

      <div className={`${panel} mb-6`}>

        <h2 className="text-lg font-semibold text-slate-900 mb-2">
          Pose-wise Classification Report
        </h2>

        <p className="text-sm text-slate-500 mb-5">
          Individual pose performance for {currentModel.name}.
        </p>

        <div className="overflow-x-auto">

          <table className="w-full text-sm text-left whitespace-nowrap">

            <thead className="bg-slate-50 text-slate-500">
              <tr>
                {[
                  "Yoga Pose",
                  "Precision",
                  "Recall",
                  "F1 Score",
                  "Test Samples",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-4 py-3 font-medium"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>

              {data.classes.map((pose) => {
                const report = classReport[pose];

                if (!report) return null;

                return (
                  <tr
                    key={pose}
                    className="border-b border-slate-100"
                  >

                    <td className="px-4 py-4 font-medium text-slate-800">
                      {formatName(pose)}
                    </td>

                    <td className="px-4 py-4">
                      {formatPercent(report.precision * 100)}
                    </td>

                    <td className="px-4 py-4">
                      {formatPercent(report.recall * 100)}
                    </td>

                    <td className="px-4 py-4">
                      {formatPercent(report["f1-score"] * 100)}
                    </td>

                    <td className="px-4 py-4">
                      {report.support}
                    </td>

                  </tr>
                );
              })}

            </tbody>

          </table>

        </div>

      </div>

      {/* BEST MODEL SUMMARY */}

      <div className={panel}>

        <div className="flex items-start gap-4">

          <div className="p-3 bg-emerald-50 rounded-lg">
            <CheckCircle2
              size={25}
              className="text-emerald-600"
            />
          </div>

          <div>

            <h2 className="text-lg font-semibold text-slate-900">
              Benchmark Conclusion
            </h2>

            <p className="text-sm text-slate-600 leading-relaxed mt-2">

              Among the {data.total_models} evaluated machine
              learning algorithms, {data.best_model} achieved
              the highest test accuracy of{" "}
              <strong>
                {formatPercent(data.best_accuracy)}
              </strong>
              .

              All models were evaluated using the same
              held-out test dataset.

            </p>

            <p className="text-xs text-slate-500 mt-3">
              These results represent offline classification
              performance, not guaranteed real-time posture
              accuracy. Further independent testing is required
              before selecting a final production model.
            </p>

          </div>

        </div>

      </div>

      <footer className="text-center text-xs text-slate-400 mt-8 pb-4">
        Zenith AI Yoga — Machine Learning Model Evaluation
      </footer>

    </div>
  );
}
