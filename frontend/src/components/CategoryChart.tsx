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
      <p className="muted">No expense transactions recorded for this month.</p>
    );
  }

  const chartData = data.map((item) => ({
    category: item.category,
    total: Number(item.total),
  }));

  return (
    <div className="chart-container" data-testid="category-chart">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 16, left: 16, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="category" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(value) => formatPKR(Number(value ?? 0))}
            labelStyle={{ fontWeight: 600 }}
          />
          <Bar dataKey="total" name="Spent" fill="#2563eb" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
