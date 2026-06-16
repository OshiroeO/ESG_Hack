"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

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

export default function VerdictDonut({ data }: VerdictDonutProps) {
  const chartData = data.map((d) => ({
    name: LABELS[d.verdict as keyof typeof LABELS] ?? d.verdict,
    value: d.count,
    color: COLORS[d.verdict as keyof typeof COLORS] ?? "#6b7280",
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={3}
          dataKey="value"
          stroke="none"
        >
          {chartData.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "#1e293b",
            border: "1px solid #334155",
            borderRadius: "10px",
            color: "#f1f5f9",
            fontSize: 12,
          }}
          formatter={(value, name) => [
            `${value ?? 0} claims`,
            name,
          ]}
        />
        <Legend
          iconType="circle"
          iconSize={8}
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
