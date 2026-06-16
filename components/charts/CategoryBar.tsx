"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface CategoryBarProps {
  data: { category: string; avgScore: number }[];
}

const CAT_COLORS: Record<string, string> = {
  Environmental: "#14b8a6",
  Social: "#8b5cf6",
  Governance: "#3b82f6",
};

export default function CategoryBar({ data }: CategoryBarProps) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} barSize={36} margin={{ top: 4, right: 4, bottom: 4, left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis
          dataKey="category"
          tick={{ fontSize: 12, fill: "#64748b", fontWeight: 500 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={[0, 100]}
          tick={{ fontSize: 11, fill: "#94a3b8" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{
            background: "#1e293b",
            border: "1px solid #334155",
            borderRadius: "10px",
            color: "#f1f5f9",
            fontSize: 12,
          }}
          formatter={(value) => [`${value ?? 0} / 100`, "Avg Score"]}
          cursor={{ fill: "#f8fafc" }}
        />
        <Bar dataKey="avgScore" radius={[6, 6, 0, 0]}>
          {data.map((entry, i) => (
            <Cell
              key={i}
              fill={CAT_COLORS[entry.category] ?? "#6366f1"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
