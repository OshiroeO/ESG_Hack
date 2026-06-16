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

export default function ScoreBadge({ score, size = "md" }: ScoreBadgeProps) {
  const cfg = getScoreConfig(score);

  if (size === "lg") {
    return (
      <div className="flex flex-col items-center gap-3">
        <div
          className={`text-7xl font-black tabular-nums tracking-tight ${cfg.color}`}
        >
          {score}
        </div>
        <div
          className={`text-sm font-semibold px-3 py-1 rounded-full border ${cfg.bg} ${cfg.border} ${cfg.color}`}
        >
          {cfg.label}
        </div>
        <div className="w-48 h-2.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${cfg.bar}`}
            style={{ width: `${score}%` }}
          />
        </div>
        <div className="flex justify-between w-48 text-xs text-gray-400 font-medium">
          <span>สอดคล้อง</span>
          <span>ขัดแย้ง</span>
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
