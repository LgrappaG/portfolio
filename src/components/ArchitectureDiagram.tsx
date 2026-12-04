import { useId } from 'react';
import {
  buildOrthogonalPath,
  getDiagramForProject,
  type DiagramTarget,
} from '@/lib/diagrams/specs';

interface ArchitectureDiagramProps {
  project: DiagramTarget;
  compact?: boolean;
  className?: string;
}

export function ArchitectureDiagram({
  project,
  compact = false,
  className = '',
}: ArchitectureDiagramProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const spec = getDiagramForProject(project);

  const legendExtraHeight = !compact && spec.legend.length > 0 ? 44 : 0;
  const totalHeight = spec.height + legendExtraHeight;

  const titleId = `${spec.slug}-${reactId}-title`;
  const descId = `${spec.slug}-${reactId}-desc`;
  const arrowId = `${spec.slug}-${reactId}-arrow`;
  const arrowAccentId = `${spec.slug}-${reactId}-arrow-accent`;

  return (
    <div className={`w-full overflow-hidden ${className}`}>
      <svg
        viewBox={`0 0 ${spec.width} ${totalHeight}`}
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
        className="w-full h-auto block select-none"
      >
        <title id={titleId}>{spec.title}</title>
        <desc id={descId}>{spec.description}</desc>

        <defs>
          <marker
            id={arrowId}
            markerWidth="8"
            markerHeight="6"
            refX="7"
            refY="3"
            orient="auto"
          >
            <polygon points="0 0, 8 3, 0 6" fill="var(--text-muted)" />
          </marker>
          <marker
            id={arrowAccentId}
            markerWidth="8"
            markerHeight="6"
            refX="7"
            refY="3"
            orient="auto"
          >
            <polygon points="0 0, 8 3, 0 6" fill="var(--accent)" />
          </marker>
        </defs>

        {/* Arrows drawn BEFORE node boxes */}
        <g>
          {spec.connectors.map((conn) => {
            const path = buildOrthogonalPath(conn.points, 8);
            const stroke = conn.accent ? 'var(--accent)' : 'var(--text-muted)';
            const markerEnd = conn.accent ? `url(#${arrowAccentId})` : `url(#${arrowId})`;
            return (
              <path
                key={conn.id}
                d={path}
                fill="none"
                stroke={stroke}
                strokeWidth="1.25"
                strokeDasharray={conn.dashed ? '5,4' : undefined}
                markerEnd={markerEnd}
                className={conn.accent ? 'schematic-flow-path' : undefined}
              />
            );
          })}
        </g>

        {/* Node boxes: 1px hairline border, max rx=6, zero shadows */}
        <g>
          {spec.nodes.map((node) => {
            const fill = node.focal ? 'var(--accent-soft)' : 'var(--surface-solid)';
            const stroke = node.focal ? 'var(--accent)' : 'var(--border-line)';
            const cx = node.x + node.width / 2;
            return (
              <g key={node.id}>
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.width}
                  height={node.height}
                  rx="6"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="1"
                />
                <text
                  x={cx}
                  y={node.y + 24}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                  fontSize="12.5"
                  fontWeight="500"
                  fontFamily="var(--font-sans)"
                >
                  {node.label}
                </text>
                <text
                  x={cx}
                  y={node.y + 42}
                  textAnchor="middle"
                  fill={node.focal ? 'var(--accent)' : 'var(--text-muted)'}
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {node.sublabel}
                </text>
              </g>
            );
          })}
        </g>

        {/* Crisp mono technical callout + dashed quadratic leader */}
        <g>
          {spec.callouts.map((callout, idx) => (
            <g key={idx}>
              <text
                x={callout.x}
                y={callout.y}
                textAnchor={callout.anchor}
                fill="var(--text-secondary)"
                fontSize="10.5"
                fontFamily="var(--font-mono)"
              >
                {callout.text}
              </text>
              <path
                d={callout.leaderPath}
                fill="none"
                stroke="var(--text-muted)"
                strokeWidth="1"
                strokeDasharray="4,3"
              />
              <circle cx={callout.dot.x} cy={callout.dot.y} r="2" fill="var(--accent)" />
            </g>
          ))}
        </g>

        {/* Horizontal legend strip below diagram area when non-compact */}
        {!compact && spec.legend.length > 0 && (
          <g transform={`translate(0, ${spec.height})`}>
            <line
              x1="20"
              y1="4"
              x2={spec.width - 20}
              y2="4"
              stroke="var(--border-line)"
              strokeWidth="1"
            />
            <text
              x="20"
              y="26"
              fill="var(--text-muted)"
              fontSize="9"
              letterSpacing="0.14em"
              fontFamily="var(--font-mono)"
            >
              LEGEND
            </text>
            {spec.legend.map((item, idx) => {
              const lx = 96 + idx * 196;
              return (
                <g key={item.label} transform={`translate(${lx}, 16)`}>
                  {item.kind === 'async' ? (
                    <line
                      x1="0"
                      y1="7"
                      x2="18"
                      y2="7"
                      stroke="var(--text-muted)"
                      strokeWidth="1.25"
                      strokeDasharray="4,3"
                    />
                  ) : (
                    <rect
                      x="0"
                      y="1"
                      width="14"
                      height="12"
                      rx="3"
                      fill={item.kind === 'focal' ? 'var(--accent-soft)' : 'var(--surface-solid)'}
                      stroke={item.kind === 'focal' ? 'var(--accent)' : 'var(--border-line)'}
                      strokeWidth="1"
                    />
                  )}
                  <text
                    x={item.kind === 'async' ? 24 : 20}
                    y="10"
                    fill="var(--text-secondary)"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    {item.label}
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
}
