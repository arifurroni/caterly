"use client";

/**
 * Dashboard analytics charts - thin recharts wrappers for the
 * aggregation data from GET /api/manager/overview and
 * GET /api/admin/overview. All numbers are computed by the backend
 * (MongoDB pipelines); these components only render them and show a
 * friendly empty message when a dataset has nothing to plot yet.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "@/lib/booking-utils";
import type {
  ManagerBookingsStat,
  MonthlyRevenueRow,
  PopularPackage,
  StatusCount,
} from "@/lib/manager-api";

/** Matches the badge colors in status-badge.tsx. */
const STATUS_COLORS: Record<string, string> = {
  Pending: "#f59e0b",
  Confirmed: "#10b981",
  Cancelled: "#f43f5e",
};
const FALLBACK_COLOR = "#94a3b8";
const BOOKED_COLOR = "#db2777"; // brand (chart-1)
const COLLECTED_COLOR = "#10b981"; // emerald, matches the "Collected" tile

const truncateTick = (max: number) => (value: string) =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

/** Inline empty state used inside a chart panel. */
function ChartEmpty({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex h-56 items-center justify-center px-6 text-center text-sm text-muted-foreground"
    >
      {message}
    </div>
  );
}

/**
 * Monthly revenue - grouped bars for booked value vs collected
 * revenue over the server's rolling 12-month window.
 */
export function MonthlyRevenueChart({ data }: { data: MonthlyRevenueRow[] }) {
  const hasData = data.some((row) => row.revenue > 0 || row.booked > 0);
  if (!hasData) {
    return (
      <ChartEmpty message="No revenue in the last 12 months yet - booked and collected amounts will appear here month by month." />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border/60" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            interval={0}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            width={48}
            tickFormatter={(value) => {
              const n = Number(value);
              return n >= 1000 ? `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : `$${n}`;
            }}
          />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.05)" }}
            formatter={(value) => formatMoney(Number(value))}
          />
          <Legend />
          <Bar dataKey="booked" name="Booked" fill={BOOKED_COLOR} radius={[4, 4, 0, 0]} />
          <Bar dataKey="revenue" name="Collected" fill={COLLECTED_COLOR} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Booking status distribution - donut (Pending / Confirmed / Cancelled). */
export function StatusDistributionChart({ data }: { data: StatusCount[] }) {
  const total = data.reduce((sum, row) => sum + row.count, 0);
  if (total === 0) {
    return (
      <ChartEmpty message="No bookings yet - the status split will appear as soon as customers start booking." />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="status"
            innerRadius={52}
            outerRadius={84}
            paddingAngle={2}
          >
            {data.map((row) => (
              <Cell
                key={row.status}
                fill={STATUS_COLORS[row.status] || FALLBACK_COLOR}
              />
            ))}
          </Pie>
          <Tooltip formatter={(value, name) => `${name}: ${value}`} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Most popular packages - horizontal bars by booking count. */
export function PopularPackagesChart({ data }: { data: PopularPackage[] }) {
  if (data.length === 0) {
    return (
      <ChartEmpty message="No bookings yet - packages will be ranked here by popularity." />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
        >
          <CartesianGrid horizontal={false} strokeDasharray="3 3" className="stroke-border/60" />
          <XAxis
            type="number"
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            tickFormatter={truncateTick(22)}
            width={150}
          />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.05)" }}
            formatter={(value) =>
              `${value} booking${Number(value) === 1 ? "" : "s"}`
            }
          />
          <Bar dataKey="bookings" fill={BOOKED_COLOR} radius={[0, 4, 4, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Total bookings per manager - horizontal bars (admin platform view). */
export function BookingsPerManagerChart({ data }: { data: ManagerBookingsStat[] }) {
  if (data.length === 0) {
    return (
      <ChartEmpty message="No managers yet - booking totals per manager will appear here." />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
        >
          <CartesianGrid horizontal={false} strokeDasharray="3 3" className="stroke-border/60" />
          <XAxis
            type="number"
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11 }}
            tickFormatter={truncateTick(22)}
            width={150}
          />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.05)" }}
            formatter={(value) =>
              `${value} booking${Number(value) === 1 ? "" : "s"}`
            }
          />
          <Bar dataKey="totalBookings" fill={BOOKED_COLOR} radius={[0, 4, 4, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
