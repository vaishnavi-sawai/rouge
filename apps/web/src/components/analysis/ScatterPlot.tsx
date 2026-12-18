"use client";

type Point = { x: number; y: number; label?: string };

type Props = {
  title: string;
  xLabel: string;
  yLabel: string;
  points: Point[];
  width?: number;
  height?: number;
};

export function ScatterPlot({
  title,
  xLabel,
  yLabel,
  points,
  width = 320,
  height = 220,
}: Props) {
  const pad = 36;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = xs.length ? Math.min(...xs) : 0;
  const maxX = xs.length ? Math.max(...xs) : 1;
  const minY = ys.length ? Math.min(...ys) : 0;
  const maxY = ys.length ? Math.max(...ys) : 10;
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;

  function sx(x: number) {
    return pad + ((x - minX) / spanX) * (width - pad * 2);
  }
  function sy(y: number) {
    return height - pad - ((y - minY) / spanY) * (height - pad * 2);
  }

  return (
    <figure style={{ margin: "0 0 1.5rem" }}>
      <figcaption style={{ fontWeight: 600, marginBottom: "0.25rem" }}>
        {title}
      </figcaption>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`${title}: ${yLabel} vs ${xLabel}`}
        style={{ border: "1px solid #ddd", background: "#fafafa" }}
      >
        <line
          x1={pad}
          y1={height - pad}
          x2={width - pad / 2}
          y2={height - pad}
          stroke="#333"
        />
        <line
          x1={pad}
          y1={height - pad}
          x2={pad}
          y2={pad / 2}
          stroke="#333"
        />
        <text x={width / 2} y={height - 8} textAnchor="middle" fontSize={11}>
          {xLabel}
        </text>
        <text
          x={12}
          y={height / 2}
          textAnchor="middle"
          fontSize={11}
          transform={`rotate(-90 12 ${height / 2})`}
        >
          {yLabel}
        </text>
        {points.map((p, i) => (
          <circle
            key={`${p.x}-${p.y}-${i}`}
            cx={sx(p.x)}
            cy={sy(p.y)}
            r={4}
            fill="#222"
          >
            {p.label ? <title>{p.label}</title> : null}
          </circle>
        ))}
      </svg>
    </figure>
  );
}
