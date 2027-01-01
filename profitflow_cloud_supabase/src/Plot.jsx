import React from "react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
export default function Plot({ data, currency, money }) {
  return (
    <>
      <div className="legend">
        <span>Revenue</span>
        <span>Profit</span>
      </div>
      <ResponsiveContainer width="100%" height={210}>
        <AreaChart data={data} margin={{ left: 6, right: 16, top: 12 }}>
          <defs>
            <linearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3459db" stopOpacity=".23" />
              <stop offset="1" stopColor="#3459db" stopOpacity="0" />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            stroke="var(--line)"
            strokeDasharray="3 4"
          />
          <XAxis
            dataKey="date"
            fontSize={11}
            axisLine={false}
            tickLine={false}
            minTickGap={28}
            tickFormatter={(s) =>
              s.length === 10 ? s.slice(5).split("-").reverse().join("/") : s
            }
          />
          <YAxis
            width={45}
            fontSize={11}
            axisLine={false}
            tickLine={false}
            tickFormatter={(n) =>
              Intl.NumberFormat("en", { notation: "compact" }).format(n)
            }
          />
          <Tooltip
            contentStyle={{
              background: "var(--panel)",
              border: "1px solid var(--line)",
              borderRadius: 10,
            }}
            formatter={(n) => money(n, currency)}
          />
          {["revenue", "profit"].map((k, i) => (
            <Area
              key={k}
              type="linear"
              dataKey={k}
              name={i ? "Profit" : "Revenue"}
              stroke={i ? "#15a183" : "#3459db"}
              fill={i ? "transparent" : "url(#wash)"}
              isAnimationActive={false}
              strokeWidth={2.5}
              dot={data.length === 1}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </>
  );
}
