"use client";

interface ScoreBadgeProps {
  score: number;
  size?: "sm" | "md" | "lg";
}

function getScoreConfig(score: number) {
  if (score >= 65)
    return {
      label: "ความเสี่ยงสูง",
      color: "text-red-600",
      bg: "bg-red-50",
      border: "border-red-200",
      bar: "bg-red-500",
    };
  if (score >= 35)
    return {
      label: "ควรตรวจสอบ",
      color: "text-amber-600",
      bg: "bg-amber-50",
      border: "border-amber-200",
      bar: "bg-amber-400",
    };
  return {
    label: "สอดคล้องดี",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    bar: "bg-emerald-500",
  };
}

const GAUGE_WIDTH = 208; // px

export default function ScoreBadge({ score, size = "md" }: ScoreBadgeProps) {
  const cfg = getScoreConfig(score);

  if (size === "lg") {
    const indicatorLeft = Math.min(Math.max((score / 100) * GAUGE_WIDTH - 3, 0), GAUGE_WIDTH - 6);

    return (
      <div className="flex flex-col items-center gap-3">
        {/* Main score number */}
        <div className="flex items-end gap-1">
          <span className={`text-7xl font-black tabular-nums tracking-tight leading-none ${cfg.color}`}>
            {score}
          </span>
          <span className="text-base text-gray-400 font-medium mb-2 ml-0.5">/ 100</span>
        </div>

        {/* Risk label pill */}
        <div className={`text-sm font-bold px-4 py-1.5 rounded-full border ${cfg.bg} ${cfg.border} ${cfg.color}`}>
          {cfg.label}
        </div>

        {/* Tricolor risk gauge */}
        <div className="flex flex-col items-center gap-1" style={{ width: GAUGE_WIDTH }}>
          <div className="relative w-full">
            {/* Gradient bar: green → yellow → red */}
            <div
              className="h-3 rounded-full w-full"
              style={{
                background:
                  "linear-gradient(to right, #10b981 0%, #10b981 35%, #f59e0b 35%, #f59e0b 65%, #ef4444 65%, #ef4444 100%)",
              }}
            />
            {/* Zone dividers */}
            <div className="absolute top-0 h-full w-0.5 bg-white/70 rounded" style={{ left: "35%" }} />
            <div className="absolute top-0 h-full w-0.5 bg-white/70 rounded" style={{ left: "65%" }} />
            {/* Score indicator pin */}
            <div
              className="absolute -top-1.5 w-2 h-6 rounded-sm shadow-lg border border-white transition-all duration-700 ease-out"
              style={{
                left: indicatorLeft,
                background: "#1e293b",
              }}
            />
          </div>

          {/* Zone labels */}
          <div className="flex w-full text-xs text-gray-400 font-medium mt-0.5">
            <span style={{ width: "35%", textAlign: "left" }}>ต่ำ</span>
            <span style={{ width: "30%", textAlign: "center" }}>กลาง</span>
            <span style={{ width: "35%", textAlign: "right" }}>สูง</span>
          </div>

          {/* Hint */}
          <p className="text-xs text-gray-400 mt-0.5">
            ยิ่งสูง = ความเสี่ยง Greenwashing มากกว่า
          </p>
        </div>
      </div>
    );
  }

  if (size === "sm") {
    return (
      <span
        className={`text-xs font-bold px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.border} ${cfg.color}`}
      >
        {score}
      </span>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border ${cfg.bg} ${cfg.border}`}
    >
      <span className={`text-xl font-black tabular-nums ${cfg.color}`}>
        {score}
      </span>
      <span className={`text-xs font-semibold ${cfg.color}`}>{cfg.label}</span>
    </div>
  );
}

export { getScoreConfig };
