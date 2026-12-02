import type { DisciplineId, PipelineStage } from '@/types/portfolio';
import { DISCIPLINES } from '@/data/projects';

interface PipelineDiagramProps {
  projectName: string;
  discipline: DisciplineId;
  stages: PipelineStage[];
}

export function PipelineDiagram({ projectName, discipline, stages }: PipelineDiagramProps) {
  if (stages.length === 0) return null;

  const inkColor = `var(${DISCIPLINES[discipline].inkVar})`;
  const cols = stages.length <= 3 ? stages.length : 2;
  const rows = Math.ceil(stages.length / cols);
  const cellW = 166;
  const cellH = 44;
  const gapX = 18;
  const gapY = 16;
  const padX = 8;
  const padY = 8;

  const svgWidth = padX * 2 + cols * cellW + (cols - 1) * gapX;
  const svgHeight = padY * 2 + rows * cellH + (rows - 1) * gapY;

  const nodes = stages.map((stage, index) => {
    const row = Math.floor(index / cols);
    const col = index % cols;
    const x = padX + col * (cellW + gapX);
    const y = padY + row * (cellH + gapY);
    return { ...stage, index, row, col, x, y };
  });

  return (
    <div className="border border-[var(--border-line)] bg-[var(--bg-canvas)] p-3">
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border-line)]">
        <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
          Architecture Flow
        </span>
        <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
          {stages.length} stages
        </span>
      </div>

      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        role="img"
        aria-label={`${projectName} architecture pipeline`}
        className="w-full h-auto block"
      >
        {nodes.slice(0, -1).map((fromNode, idx) => {
          const toNode = nodes[idx + 1];
          if (!toNode) return null;

          if (fromNode.row === toNode.row) {
            const x1 = fromNode.x + cellW;
            const y1 = fromNode.y + cellH / 2;
            const x2 = toNode.x;
            const y2 = toNode.y + cellH / 2;
            return (
              <line
                key={`edge-${idx}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--border-strong)"
                strokeWidth="1.25"
              />
            );
          }

          const startX = fromNode.x + cellW / 2;
          const startY = fromNode.y + cellH;
          const midY = fromNode.y + cellH + gapY / 2;
          const endX = toNode.x + cellW / 2;
          const endY = toNode.y;

          return (
            <path
              key={`edge-${idx}`}
              d={`M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`}
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth="1.25"
            />
          );
        })}

        {nodes.map((node) => {
          const isTerminal = node.index === 0 || node.index === nodes.length - 1;
          return (
            <g key={`stage-${node.index}`}>
              <rect
                x={node.x}
                y={node.y}
                width={cellW}
                height={cellH}
                rx="1"
                fill="var(--bg-surface)"
                stroke={isTerminal ? inkColor : 'var(--border-line)'}
                strokeWidth={isTerminal ? '1.5' : '1'}
              />
              <rect
                x={node.x + 8}
                y={node.y + 10}
                width="6"
                height="6"
                fill={isTerminal ? inkColor : 'var(--border-strong)'}
              />
              <text
                x={node.x + 20}
                y={node.y + 17}
                fill="var(--text-primary)"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                {node.label}
              </text>
              <text
                x={node.x + 20}
                y={node.y + 32}
                fill="var(--text-muted)"
                fontSize="9.5"
                fontFamily="Space Grotesk, sans-serif"
              >
                {node.detail}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
