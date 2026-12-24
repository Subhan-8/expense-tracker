import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryBreakdown } from "../types/finance";
import { formatPKR } from "../utils/format";

interface CategoryChartProps {
  data: CategoryBreakdown[];
}

export function CategoryChart({ data }: CategoryChartProps) {
  if (data.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-slate-500">
        No expense transactions recorded for this month.
      </p>
    );
  }

  const chartData = data.map((item) => ({
    category: item.category,
    total: Number(item.total),
  }));

  return (
    <div className="mb-4 w-full" data-testid="category-chart">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 16, left: 16, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="category"
            tick={{ fontSize: 12, fill: "#475569" }}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "#475569" }}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <Tooltip
            formatter={(value) => formatPKR(Number(value ?? 0))}
            labelStyle={{ fontWeight: 600, color: "#0f172a" }}
            contentStyle={{
              borderRadius: "0.5rem",
              borderColor: "#e2e8f0",
              boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.08)",
            }}
          />
          <Bar
            dataKey="total"
            name="Spent"
            fill="#059669"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
