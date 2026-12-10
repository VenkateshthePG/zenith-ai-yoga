
import React from 'react';
import {
  Compass,
  Activity,
  Info
} from 'lucide-react';

/* ==========================================
   ANGLE METRIC CARD
========================================== */

function AngleMetricCard({
  label,
  value,
  ideal,
  max
}) {
  const isValid =
    typeof value === 'number' &&
    Number.isFinite(value);

  const displayValue = isValid
    ? `${Math.round(value)}°`
    : '—';

  const percentage = isValid
    ? Math.min(
        100,
        Math.max(0, (value / max) * 100)
      )
    : 0;

  return (
    <div className="rounded-lg border border-[#E3E8EF] bg-[#FAFBFD] p-3.5 transition-colors hover:border-[#C5D3E3]">

      {/* METRIC HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-2">

        <p className="text-xs font-medium text-[#64748B]">
          {label}
        </p>

        <span
          className={`font-mono text-base font-bold ${
            isValid
              ? 'text-[#243B60]'
              : 'text-[#A2ADBB]'
          }`}
        >
          {displayValue}
        </span>

      </div>

      {/* ANGLE PROGRESS */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EAF1]">

        <div
          className="h-full rounded-full bg-[#416B9C] transition-[width] duration-200"
          style={{
            width: `${percentage}%`
          }}
        />

      </div>

      {/* REFERENCE */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-1">

        <span className="text-[10px] text-[#8995A5]">
          Reference
        </span>

        <span className="text-[10px] font-medium text-[#758296]">
          {ideal}
        </span>

      </div>

    </div>
  );
}

/* ==========================================
   MAIN ANGLE INSPECTOR
========================================== */

export default function AngleInspector({ angles }) {
  const angleMetrics = [
    {
      label: 'Left Knee',
      value: angles?.leftKnee,
      ideal: '175° / 95°',
      max: 180
    },
    {
      label: 'Right Knee',
      value: angles?.rightKnee,
      ideal: '175° / 95°',
      max: 180
    },
    {
      label: 'Left Hip',
      value: angles?.leftHip,
      ideal: '175° / 100°',
      max: 180
    },
    {
      label: 'Right Hip',
      value: angles?.rightHip,
      ideal: '175° / 100°',
      max: 180
    },
    {
      label: 'Left Elbow',
      value: angles?.leftElbow,
      ideal: '175° / 90°',
      max: 180
    },
    {
      label: 'Right Elbow',
      value: angles?.rightElbow,
      ideal: '175° / 90°',
      max: 180
    },
    {
      label: 'Shoulder Tilt',
      value: angles?.shoulderTilt,
      ideal: '0° (Level)',
      max: 45
    },
    {
      label: 'Spine Lean',
      value: angles?.spineVertical,
      ideal: '0° (Vertical)',
      max: 45
    }
  ];

  const detectedCount = angleMetrics.filter(
    item =>
      typeof item.value === 'number' &&
      Number.isFinite(item.value)
  ).length;

  return (
    <div className="space-y-4">

      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex items-center gap-2.5">

          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EDF2F8] text-[#416B9C]">
            <Compass size={18} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#17263E]">
              Joint angle telemetry
            </h3>

            <p className="mt-1 text-xs text-[#758296]">
              Real-time joint measurements
            </p>
          </div>

        </div>

        {/* DETECTION STATUS */}
        <div className="flex items-center gap-2 rounded-md border border-[#E3E8EF] bg-[#F9FAFC] px-3 py-2">

          <span
            className={`h-2 w-2 rounded-full ${
              detectedCount > 0
                ? 'bg-[#28866D]'
                : 'bg-[#AAB4C2]'
            }`}
          />

          <span className="text-[11px] font-medium text-[#64748B]">
            {detectedCount > 0
              ? `${detectedCount}/8 detected`
              : 'Waiting for data'}
          </span>

        </div>

      </div>

      {/* METRICS GRID */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

        {angleMetrics.map(item => (
          <AngleMetricCard
            key={item.label}
            label={item.label}
            value={item.value}
            ideal={item.ideal}
            max={item.max}
          />
        ))}

      </div>

      {/* FOOTER */}
      <div className="flex items-start gap-2 border-t border-[#E3E8EF] pt-3">

        <Info
          size={14}
          className="mt-0.5 shrink-0 text-[#8995A5]"
        />

        <p className="text-[11px] leading-relaxed text-[#8995A5]">
          Measurements update as your posture is detected.
          Reference values are general examples; appropriate
          angles depend on the selected yoga pose.
        </p>

      </div>

    </div>
  );
}
