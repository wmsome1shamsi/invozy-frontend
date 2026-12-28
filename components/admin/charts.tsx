"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import type { MetricPoint } from "@/types";
import { Card } from "@/components/common/ui";

const chartColors = ["var(--primary)", "var(--accent)", "var(--info)", "var(--success)"];
const axisTick = { fill: "var(--muted-foreground)", fontSize: 12 };
const tooltipStyle = { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "var(--shadow-pop)", fontSize: 13 };

function ChartTitle({ title, description, legend }: { title: string; description?: string; legend?: Array<{ label: string; color: string }> }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold text-foreground">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {legend ? (
        <div className="flex gap-4 text-xs text-muted-foreground">
          {legend.map((item) => <span key={item.label} className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: item.color }} />{item.label}</span>)}
        </div>
      ) : null}
    </div>
  );
}

export function RevenueChart({ data }: { data: MetricPoint[] }) {
  const hasPrevious = data.some((point) => point.previous !== undefined);
  return (
    <Card>
      <ChartTitle title="Monthly revenue" description={hasPrevious ? "Compared with the previous period" : undefined} legend={hasPrevious ? [{ label: "This period", color: "var(--primary)" }, { label: "Previous", color: "var(--muted-foreground)" }] : undefined} />
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ left: -8, right: 4 }}>
          <defs>
            <linearGradient id="adminRevenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} tickMargin={8} />
          <YAxis tickLine={false} axisLine={false} tick={axisTick} width={48} />
          <Tooltip contentStyle={tooltipStyle} />
          {hasPrevious ? <Area type="monotone" dataKey="previous" name="Previous" stroke="var(--muted-foreground)" strokeDasharray="4 4" fill="transparent" strokeWidth={1.5} /> : null}
          <Area type="monotone" dataKey="value" name="Revenue" stroke="var(--primary)" fill="url(#adminRevenueFill)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function SimpleBarChart({ title, data }: { title: string; data: MetricPoint[] }) {
  return (
    <Card>
      <ChartTitle title={title} />
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ left: -16, right: 4 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} tickMargin={8} />
          <YAxis tickLine={false} axisLine={false} tick={axisTick} width={40} />
          <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.6 }} contentStyle={tooltipStyle} />
          <Bar dataKey="value" name={title} fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={32} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function SimpleLineChart({ title, data }: { title: string; data: MetricPoint[] }) {
  return (
    <Card>
      <ChartTitle title={title} />
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ left: -16, right: 4 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} tickMargin={8} />
          <YAxis tickLine={false} axisLine={false} tick={axisTick} width={40} />
          <Tooltip contentStyle={tooltipStyle} />
          <Line dataKey="value" name={title} stroke="var(--accent)" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function UsagePieChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <Card>
      <ChartTitle title="Usage by plan" />
      <div className="grid items-center gap-4 sm:grid-cols-[200px_1fr]">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} stroke="var(--card)" strokeWidth={3}>
              {data.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <dl className="grid gap-2 text-sm">
          {data.map((entry, index) => (
            <div key={entry.name} className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-muted-foreground"><span className="size-2 rounded-full" style={{ background: chartColors[index % chartColors.length] }} />{entry.name}</dt>
              <dd className="tabular font-medium">{entry.value.toLocaleString()}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
