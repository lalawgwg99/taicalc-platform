import { useEffect, useMemo, useRef, useState } from "react";
import { formatCompactMoney, formatMoney } from "../lib/format";
import { useLocale } from "../i18n";

interface BalancePoint {
  age: number;
  assets: number;
}

interface BalanceMarker {
  age: number;
  label: string;
}

export function BalanceChart({ data, markers = [] }: { data: BalancePoint[]; markers?: BalanceMarker[] }) {
  const { t } = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const height = 280;
  const margin = { top: 18, right: 18, bottom: 36, left: width < 500 ? 64 : 80 };
  const innerWidth = Math.max(1, width - margin.left - margin.right);
  const innerHeight = height - margin.top - margin.bottom;
  const maxAssets = Math.max(1, ...data.map((point) => point.assets));
  const minAge = data[0]?.age ?? 0;
  const maxAge = data.at(-1)?.age ?? minAge + 1;
  // Y 軸整齊刻度：步距取 1/2/2.5/5/10 的整數倍
  const rawStep = maxAssets / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const yStep = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((step) => step >= rawStep) ?? 10 * magnitude;
  const niceMax = Math.ceil(maxAssets / yStep) * yStep;
  const x = (age: number) => margin.left + ((age - minAge) / Math.max(1, maxAge - minAge)) * innerWidth;
  const y = (assets: number) => margin.top + innerHeight - (assets / niceMax) * innerHeight;
  const path = data.map((point, index) => `${index === 0 ? "M" : "L"}${x(point.age).toFixed(2)},${y(point.assets).toFixed(2)}`).join(" ");
  const yTicks = Array.from({ length: Math.round(niceMax / yStep) + 1 }, (_, i) => i * yStep);
  // X 軸每 5 歲一個刻度，含終點（如 90 歲）
  const xTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let age = Math.ceil(minAge / 5) * 5; age <= maxAge; age += 5) ticks.push(age);
    if (!ticks.length || ticks[0] - minAge >= 3) ticks.unshift(Math.round(minAge));
    if (ticks.at(-1) !== Math.round(maxAge)) ticks.push(Math.round(maxAge));
    return [...new Set(ticks)];
  }, [maxAge, minAge]);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.floor(entry.contentRect.width))));
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="chart-wrap">
      <svg className="balance-chart" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby="balance-chart-title balance-chart-desc">
        <title id="balance-chart-title">{t.chart.title}</title>
        <desc id="balance-chart-desc">{t.chart.desc(t.chart.ageLabel(minAge), formatMoney(data[0]?.assets ?? 0), t.chart.ageLabel(maxAge), formatMoney(data.at(-1)?.assets ?? 0))}</desc>
        {yTicks.map((tick) => <g key={tick}><line className="chart-grid" x1={margin.left} x2={width - margin.right} y1={y(tick)} y2={y(tick)} /><text className="chart-label" x={margin.left - 8} y={y(tick) + 4} textAnchor="end">{formatCompactMoney(tick)}</text></g>)}
        {xTicks.map((tick) => <text key={tick} className="chart-label" x={x(tick)} y={height - 10} textAnchor={tick === minAge ? "start" : tick === maxAge ? "end" : "middle"}>{t.chart.ageLabel(tick)}</text>)}
        <path className="chart-line" d={path} />
        {markers.filter((marker) => marker.age >= minAge && marker.age <= maxAge).map((marker) => (
          <g key={marker.label}>
            <line className="chart-marker-line" x1={x(marker.age)} x2={x(marker.age)} y1={margin.top} y2={margin.top + innerHeight} />
            <text className="chart-marker-label" x={x(marker.age)} y={margin.top - 6} textAnchor="middle">{marker.label}</text>
          </g>
        ))}
        {data.filter((_, index) => index % Math.max(1, Math.floor(data.length / 8)) === 0 || index === data.length - 1).map((point) => (
          <circle key={point.age} className="chart-point" cx={x(point.age)} cy={y(point.assets)} r="4"><title>{t.chart.pointTip(t.chart.ageLabel(point.age), formatMoney(point.assets))}</title></circle>
        ))}
      </svg>
    </div>
  );
}
