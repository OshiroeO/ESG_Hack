"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Label,
} from "recharts";

const COLORS = {
  contradicted: "#ef4444",
  no_evidence: "#f59e0b",
  supported: "#10b981",
};

const LABELS = {
  contradicted: "ขัดแย้ง",
  no_evidence: "ไม่มีหลักฐาน",
  supported: "สอดคล้อง",
};

interface VerdictDonutProps {
  data: { verdict: string; count: number }[];
}

interface CenterLabelProps {
  viewBox?: { cx: number; cy: number };
  topVerdict: { name: string; value: number; color: string } | null;
  total: number;
}

function CenterLabel({ viewBox, topVerdict, total }: CenterLabelProps) {
  const { cx = 0, cy = 0 } = viewBox ?? {};
  if (!topVerdict) return null;
  return (
    <text textAnchor="middle" dominantBaseline="middle">
      <tspan x={cx} y={cy - 10} fontSize="22" fontWeight="900" fill={topVerdict.color}>
        {topVerdict.value}
      </tspan>
      <tspan x={cx} y={cy + 10} fontSize="9.5" fill="#94a3b8" fontWeight="500">
        {topVerdict.name}
      </tspan>
      <tspan x={cx} y={cy + 23} fontSize="9" fill="#cbd5e1">
        จาก {total}
      </tspan>
    </text>
  );
}

export default function VerdictDonut({ data }: VerdictDonutProps) {
  const chartData = data.map((d) => ({
    name: LABELS[d.verdict as keyof typeof LABELS] ?? d.verdict,
    value: d.count,
    color: COLORS[d.verdict as keyof typeof COLORS] ?? "#6b7280",
  }));

  const total = data.reduce((s, d) => s + d.count, 0);
  const topVerdict = chartData.length > 0
    ? chartData.reduce((max, d) => (d.value > max.value ? d : max), chartData[0])
    : null;

  return (
    <ResponsiveContainer width="100%" height={230}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="45%"
          innerRadius={58}
          outerRadius={88}
          paddingAngle={3}
          dataKey="value"
          stroke="none"
        >
          {chartData.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
          ))}
          <Label
            content={
              <CenterLabel
                topVerdict={topVerdict}
                total={total}
              />
            }
            position="center"
          />
        </Pie>
        <Tooltip
          contentStyle={{
            background: "#1e293b",
            border: "1px solid #334155",
            borderRadius: "10px",
            color: "#f1f5f9",
            fontSize: 12,
          }}
          formatter={(value, name) => [`${value ?? 0} claims`, name]}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ paddingTop: 8 }}
          formatter={(value) => (
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 500 }}>
              {value}
            </span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
