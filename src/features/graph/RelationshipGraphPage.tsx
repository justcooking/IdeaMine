import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GitFork, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useToast } from '../../app/providers';
import {
  listGraphData,
  type GraphEdge,
  type GraphNode,
} from '../../services/relationships.service';
import { Badge, StatusBadge } from '../../components/ui/Badge';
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
  const skipNextClickRef = useRef(false);

  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectedOnly, setConnectedOnly] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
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

  const neighborsMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const e of edges) {
      if (!map.has(e.source)) map.set(e.source, new Set());
      if (!map.has(e.target)) map.set(e.target, new Set());
      map.get(e.source)!.add(e.target);
      map.get(e.target)!.add(e.source);
    }
    return map;
  }, [edges]);

  const activeId = hoveredId ?? selectedId;
  const activeNode = activeId ? posMap.get(activeId) ?? null : null;
  const activeNeighbors = activeId ? neighborsMap.get(activeId) ?? null : null;

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('g[data-node]')) return;
    if (selectedId) setSelectedId(null);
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

  const handleNodePointerDown = (e: React.PointerEvent<SVGGElement>, nodeId: string) => {
    e.stopPropagation();
    if (e.pointerType === 'touch') {
      if (selectedId !== nodeId) {
        // First touch tap selects & previews; suppress the synthetic click that follows
        skipNextClickRef.current = true;
        setSelectedId(nodeId);
      } else {
        skipNextClickRef.current = false;
      }
    }
  };

  const handleNodeClick = (e: React.MouseEvent<SVGGElement>, nodeId: string) => {
    e.stopPropagation();
    if (skipNextClickRef.current) {
      skipNextClickRef.current = false;
      return;
    }
    navigate(`/ideas/${nodeId}`);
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
              setSelectedId(null);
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
        <div className="relative rounded-[16px] border border-hairline bg-card overflow-hidden">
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
                  activeId !== null && (activeId === src.id || activeId === tgt.id);
                const dimmed = activeId !== null && !highlighted;
                return (
                  <line
                    key={edge.id}
                    x1={src.x}
                    y1={src.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke={highlighted ? 'var(--accent)' : 'currentColor'}
                    strokeOpacity={highlighted ? 0.85 : dimmed ? 0.05 : 0.16}
                    strokeWidth={highlighted ? 2 : 1.25}
                    className="transition-[stroke-opacity,stroke-width] duration-150"
                  />
                );
              })}

              {/* Nodes */}
              {positioned.map((node) => {
                const isActive = activeId === node.id;
                const isNeighbor = Boolean(activeNeighbors?.has(node.id));
                const isDimmed = activeId !== null && !isActive && !isNeighbor;
                const radius = Math.min(16, 8 + node.degree * 2);
                const fill = node.category?.color || 'var(--accent)';

                return (
                  <g
                    key={node.id}
                    data-node="true"
                    transform={`translate(${node.x}, ${node.y})`}
                    onPointerDown={(e) => handleNodePointerDown(e, node.id)}
                    onClick={(e) => handleNodeClick(e, node.id)}
                    onMouseEnter={() => setHoveredId(node.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{ opacity: isDimmed ? 0.2 : 1 }}
                    className="cursor-pointer transition-opacity duration-150"
                  >
                    {isActive && (
                      <circle
                        r={radius + 8}
                        fill={fill}
                        fillOpacity={0.18}
                        className="pointer-events-none"
                      />
                    )}
                    <circle
                      r={radius + (isActive ? 3 : 0)}
                      fill={fill}
                      fillOpacity={isActive || isNeighbor ? 1 : 0.85}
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

          {/* Focus Preview Card */}
          {activeNode && (
            <div
              className={`absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 rounded-[14px] border border-strong bg-surface/95 backdrop-blur-md p-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.12)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] space-y-2 ${
                selectedId ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-editorial text-base font-medium leading-snug text-ink line-clamp-2">
                  {activeNode.title}
                </h3>
                {selectedId && (
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="rounded-md p-1 text-ink-muted hover:bg-raised hover:text-ink cursor-pointer shrink-0"
                    aria-label="Close preview"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {activeNode.description && (
                <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                  {activeNode.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                {activeNode.category && (
                  <Badge colorDot={activeNode.category.color}>
                    {activeNode.category.name}
                  </Badge>
                )}
                {activeNode.status && <StatusBadge status={activeNode.status} />}
                {activeNode.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag.id}
                    className="rounded-md bg-raised px-1.5 py-0.5 text-[11px] text-ink-secondary"
                  >
                    #{tag.name}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-hairline text-[11px] text-ink-muted">
                <span className="font-mono-meta">
                  {activeNode.degree}{' '}
                  {activeNode.degree === 1 ? 'connection' : 'connections'}
                </span>
                {selectedId ? (
                  <Link
                    to={`/ideas/${activeNode.id}`}
                    className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                  >
                    <span>Open idea</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                ) : (
                  <span>Click node to open</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
