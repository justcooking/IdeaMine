import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GitFork, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { useToast } from '../../app/providers';
import {
  listGraphData,
  type GraphEdge,
  type GraphNode,
} from '../../services/relationships.service';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';

interface PositionedNode extends GraphNode {
  x: number;
  y: number;
  degree: number;
}

const WIDTH = 900;
const HEIGHT = 560;

function computeLayout(nodes: GraphNode[], edges: GraphEdge[]): PositionedNode[] {
  if (nodes.length === 0) return [];

  const degreeMap = new Map<string, number>();
  for (const e of edges) {
    degreeMap.set(e.source, (degreeMap.get(e.source) ?? 0) + 1);
    degreeMap.set(e.target, (degreeMap.get(e.target) ?? 0) + 1);
  }

  // Deterministic initial circle placement
  const pos = nodes.map((n, idx) => {
    const angle = (2 * Math.PI * idx) / nodes.length;
    const radius = Math.min(WIDTH, HEIGHT) * 0.34;
    return {
      ...n,
      x: WIDTH / 2 + radius * Math.cos(angle),
      y: HEIGHT / 2 + radius * Math.sin(angle),
      vx: 0,
      vy: 0,
      degree: degreeMap.get(n.id) ?? 0,
    };
  });

  const byId = new Map(pos.map((p) => [p.id, p]));

  // Simple 90-iteration force-directed relaxation
  for (let iter = 0; iter < 90; iter++) {
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const a = pos[i];
        const b = pos[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = Math.max(dx * dx + dy * dy, 400);
        const force = 2600 / distSq;
        const fx = (dx / Math.sqrt(distSq)) * force;
        const fy = (dy / Math.sqrt(distSq)) * force;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }

    for (const e of edges) {
      const a = byId.get(e.source);
      const b = byId.get(e.target);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
      const spring = (dist - 140) * 0.04;
      const fx = (dx / dist) * spring;
      const fy = (dy / dist) * spring;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    for (const p of pos) {
      // Gentle center gravity
      p.vx += (WIDTH / 2 - p.x) * 0.008;
      p.vy += (HEIGHT / 2 - p.y) * 0.008;
      p.x = Math.max(60, Math.min(WIDTH - 60, p.x + p.vx * 0.65));
      p.y = Math.max(50, Math.min(HEIGHT - 50, p.y + p.vy * 0.65));
      p.vx *= 0.7;
      p.vy *= 0.7;
    }
  }

  return pos;
}

export function RelationshipGraphPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectedOnly, setConnectedOnly] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ pointerId: number; x: number; y: number } | null>(
    null
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listGraphData();
      setNodes(data.nodes);
      setEdges(data.edges);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load graph.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleNodes = useMemo(() => {
    if (!connectedOnly || edges.length === 0) return nodes;
    const connectedSet = new Set<string>();
    for (const e of edges) {
      connectedSet.add(e.source);
      connectedSet.add(e.target);
    }
    return nodes.filter((n) => connectedSet.has(n.id));
  }, [nodes, edges, connectedOnly]);

  const positioned = useMemo(
    () => computeLayout(visibleNodes, edges),
    [visibleNodes, edges]
  );

  const posMap = useMemo(
    () => new Map(positioned.map((p) => [p.id, p])),
    [positioned]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('g[data-node]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging({ pointerId: e.pointerId, x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || dragging.pointerId !== e.pointerId) return;
    setPan({ x: e.clientX - dragging.x, y: e.clientY - dragging.y });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragging && dragging.pointerId === e.pointerId) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      setDragging(null);
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((z) => Math.max(0.5, Math.min(2.4, Number((z + delta).toFixed(2)))));
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="font-editorial text-[26px] sm:text-[28px] leading-[1.15] font-normal text-ink">
            Idea Graph
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-ink-secondary">
            Explore how your ideas connect across domains
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setConnectedOnly((v) => !v)}
          >
            {connectedOnly ? 'Showing Connected' : 'Showing All'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setZoom((z) => Math.min(2.4, z + 0.2))}
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" strokeWidth={1.5} />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" strokeWidth={1.5} />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Reset view"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="h-[60dvh] min-h-[360px] sm:h-[520px] rounded-[16px] border border-hairline bg-card" />
      ) : edges.length === 0 && connectedOnly ? (
        <EmptyState
          icon={GitFork}
          title="No connected ideas yet"
          description="Open any idea and connect it to another to see your knowledge network take shape"
          action={
            nodes.length > 0 ? (
              <Button variant="secondary" onClick={() => setConnectedOnly(false)}>
                Show All {nodes.length} Unconnected Ideas
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-[16px] border border-hairline bg-card overflow-hidden">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="w-full h-[60dvh] min-h-[360px] sm:h-[540px] cursor-grab active:cursor-grabbing select-none touch-none"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
          >
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Edges */}
              {edges.map((edge) => {
                const src = posMap.get(edge.source);
                const tgt = posMap.get(edge.target);
                if (!src || !tgt) return null;
                const highlighted =
                  hoveredId === src.id || hoveredId === tgt.id;
                return (
                  <line
                    key={edge.id}
                    x1={src.x}
                    y1={src.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke={highlighted ? 'var(--accent)' : 'currentColor'}
                    strokeOpacity={highlighted ? 0.85 : 0.16}
                    strokeWidth={highlighted ? 2 : 1.25}
                  />
                );
              })}

              {/* Nodes */}
              {positioned.map((node) => {
                const isHovered = hoveredId === node.id;
                const radius = Math.min(16, 8 + node.degree * 2);
                const fill = node.category?.color || 'var(--accent)';

                return (
                  <g
                    key={node.id}
                    data-node="true"
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => navigate(`/ideas/${node.id}`)}
                    onMouseEnter={() => setHoveredId(node.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      r={radius + (isHovered ? 3 : 0)}
                      fill={fill}
                      fillOpacity={isHovered ? 1 : 0.85}
                      stroke="var(--bg-card)"
                      strokeWidth={2}
                    />
                    <text
                      y={radius + 14}
                      textAnchor="middle"
                      className="fill-ink text-[11px] font-medium pointer-events-none"
                    >
                      {node.title.length > 26
                        ? `${node.title.slice(0, 24)}…`
                        : node.title}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      )}
    </div>
  );
}
