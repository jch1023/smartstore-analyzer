'use client';
import type { CategoryScore } from '@/lib/types';

interface RadarChartProps {
    scores: CategoryScore[];
}

export default function RadarChart({ scores }: RadarChartProps) {
    const cx = 150, cy = 150, r = 100;
    const n = scores.length;

    const getPoint = (i: number, val: number) => {
        const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
        const dist = (val / 100) * r;
        return { x: cx + dist * Math.cos(angle), y: cy + dist * Math.sin(angle) };
    };

    const gridLevels = [25, 50, 75, 100];
    const dataPoints = scores.map((s, i) => getPoint(i, s.score));
    const polygon = dataPoints.map(p => `${p.x},${p.y}`).join(' ');

    return (
        <svg viewBox="0 0 300 300" style={{ width: '100%', maxWidth: 280, margin: '0 auto', display: 'block' }}>
            {/* Grid */}
            {gridLevels.map(level => {
                const pts = scores.map((_, i) => getPoint(i, level));
                return <polygon key={level} points={pts.map(p => `${p.x},${p.y}`).join(' ')} className="radar-grid" />;
            })}
            {/* Axis lines */}
            {scores.map((_, i) => {
                const p = getPoint(i, 100);
                return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="rgba(255,255,255,0.04)" />;
            })}
            {/* Data polygon */}
            <polygon points={polygon} className="radar-fill" />
            {/* Data dots + Labels */}
            {scores.map((s, i) => {
                const dp = dataPoints[i];
                const lp = getPoint(i, 125);
                return (
                    <g key={i}>
                        <circle cx={dp.x} cy={dp.y} r={4} fill="#818cf8" stroke="#fff" strokeWidth={1.5} />
                        <text x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="central" className="radar-label">
                            {s.icon} {s.category}
                        </text>
                        <text x={lp.x} y={lp.y + 14} textAnchor="middle" dominantBaseline="central"
                            fill={s.score >= 70 ? '#4ade80' : s.score >= 40 ? '#facc15' : '#f87171'}
                            fontSize="10" fontWeight="700">{s.score}%</text>
                    </g>
                );
            })}
        </svg>
    );
}
