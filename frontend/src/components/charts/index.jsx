import { useId } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export const CHART_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#6366f1', '#14b8a6', '#f43f5e', '#64748b'];

const axisProps = {
  stroke: '#94a3b8',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
};

const tooltipStyle = {
  contentStyle: {
    borderRadius: 10,
    border: '1px solid #e2e8f0',
    boxShadow: '0 8px 24px -8px rgba(15,23,42,0.14)',
    fontSize: 12,
  },
  labelStyle: { fontWeight: 600, color: '#0f172a' },
};

export const LineTrend = ({ data, xKey = 'date', yKey = 'value', color = CHART_COLORS[0], height = 260, formatter, name }) => (
  <div className="w-full min-w-0">
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
        <XAxis dataKey={xKey} {...axisProps} minTickGap={20} />
        <YAxis {...axisProps} tickFormatter={formatter} />
        <Tooltip {...tooltipStyle} formatter={formatter ? (v) => formatter(v) : undefined} />
        <Line type="monotone" dataKey={yKey} name={name || yKey} stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

export const AreaTrend = ({ data, xKey = 'date', yKey = 'value', color = CHART_COLORS[0], height = 260, formatter }) => {
  const gradId = useId();
  return (
    <div className="w-full min-w-0">
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -10 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.24} />
              <stop offset="100%" stopColor={color} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
          <XAxis dataKey={xKey} {...axisProps} minTickGap={24} />
          <YAxis {...axisProps} tickFormatter={formatter} />
          <Tooltip {...tooltipStyle} formatter={formatter ? (v) => formatter(v) : undefined} />
          <Area type="monotone" dataKey={yKey} stroke={color} strokeWidth={2} fill={`url(#${gradId})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const BarsChart = ({ data, xKey = 'name', yKey = 'value', height = 260, color = CHART_COLORS[0], formatter, vertical = false }) => (
  <div className="w-full min-w-0">
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout={vertical ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 16, bottom: 0, left: vertical ? 24 : -10 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={vertical} horizontal={!vertical} stroke="#f1f5f9" />
        {vertical ? <XAxis type="number" {...axisProps} tickFormatter={formatter} /> : <XAxis dataKey={xKey} {...axisProps} />}
        {vertical ? <YAxis type="category" dataKey={xKey} {...axisProps} width={100} /> : <YAxis {...axisProps} tickFormatter={formatter} />}
        <Tooltip {...tooltipStyle} formatter={formatter ? (v) => formatter(v) : undefined} cursor={{ fill: 'rgba(79,70,229,0.05)' }} />
        <Bar dataKey={yKey} fill={color} radius={vertical ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export const MultiBarsChart = ({ data, xKey = 'name', bars = [], height = 260, formatter }) => (
  <div className="w-full min-w-0">
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
        <XAxis dataKey={xKey} {...axisProps} />
        <YAxis {...axisProps} tickFormatter={formatter} />
        <Tooltip {...tooltipStyle} formatter={formatter ? (v) => formatter(v) : undefined} cursor={{ fill: 'rgba(79,70,229,0.05)' }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {bars.map((b, i) => (
          <Bar key={b.key} dataKey={b.key} name={b.name || b.key} fill={b.color || CHART_COLORS[i % CHART_COLORS.length]} radius={[6, 6, 0, 0]} maxBarSize={32} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export const DonutChart = ({ data, nameKey = 'name', valueKey = 'value', height = 240, colors = CHART_COLORS, formatter }) => (
  <div className="w-full min-w-0">
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={data} dataKey={valueKey} nameKey={nameKey} cx="50%" cy="46%" innerRadius={50} outerRadius={78} paddingAngle={2}>
          {data.map((entry, i) => (
            <Cell key={entry[nameKey] || i} fill={colors[i % colors.length]} stroke="#fff" strokeWidth={2} />
          ))}
        </Pie>
        <Tooltip {...tooltipStyle} formatter={formatter ? (v) => formatter(v) : undefined} />
        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
      </PieChart>
    </ResponsiveContainer>
  </div>
);

export default { LineTrend, AreaTrend, BarsChart, MultiBarsChart, DonutChart, CHART_COLORS };
