import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'

const LANG_COLORS = {
  python:     '#3b82f6',
  javascript: '#f59e0b',
  typescript: '#06b6d4',
  unknown:    '#6b7280',
}

function safeId(id) {
  return String(id || '').replace(/[^a-zA-Z0-9]/g, '_')
}

export default function DependencyGraph({ graphData, onNodeClick, selectedNode }) {
  const svgRef       = useRef(null)
  const containerRef = useRef(null)
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 })
  const [tooltip, setTooltip]       = useState({ visible: false, x: 0, y: 0, content: null })
  const [zoom, setZoom]             = useState(1)

  // ── Resize observer ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      if (width > 0 && height > 0) setDimensions({ width, height })
    })
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  // ── Build D3 graph ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!svgRef.current) return
    if (!graphData?.nodes?.length) return

    const { width, height } = dimensions
    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    // Deep-clone nodes so D3 simulation doesn't mutate the React state
    const nodes = graphData.nodes.map((n) => ({ ...n }))
    // Build a lookup so we can resolve source/target IDs to node objects
    const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]))

    // Build links — always resolve to node objects (never strings)
    const links = (graphData.links || [])
      .map((l) => {
        const srcId = typeof l.source === 'object' ? l.source.id : l.source
        const tgtId = typeof l.target === 'object' ? l.target.id : l.target
        const source = nodeById[srcId]
        const target = nodeById[tgtId]
        if (!source || !target) return null
        return { ...l, source, target }
      })
      .filter(Boolean)

    // ── Defs ──────────────────────────────────────────────────────────────
    const defs = svg.append('defs')

    const mkArrow = (id, color) =>
      defs.append('marker')
        .attr('id', id)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 24).attr('refY', 0)
        .attr('markerWidth', 6).attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', color)

    mkArrow('arrow-normal',   'rgba(0,212,255,0.5)')
    mkArrow('arrow-circular', 'rgba(239,68,68,0.8)')

    nodes.forEach((n) => {
      const color = LANG_COLORS[n.language] || '#6b7280'
      const grad = defs.append('radialGradient')
        .attr('id', `grad-${safeId(n.id)}`)
        .attr('cx', '30%').attr('cy', '30%').attr('r', '70%')
      grad.append('stop').attr('offset', '0%').attr('stop-color', d3.color(color)?.brighter(0.5)?.formatHex() || color)
      grad.append('stop').attr('offset', '100%').attr('stop-color', d3.color(color)?.darker(0.5)?.formatHex() || color)
    })

    // ── Zoom / pan ────────────────────────────────────────────────────────
    const g = svg.append('g')
    const zoomBeh = d3.zoom()
      .scaleExtent([0.05, 5])
      .on('zoom', (event) => {
        g.attr('transform', event.transform)
        setZoom(Math.round(event.transform.k * 100))
      })
    svg.call(zoomBeh)

    // ── Force simulation ──────────────────────────────────────────────────
    const nodeCount = nodes.length
    const linkDistance = nodeCount > 50 ? 80 : nodeCount > 20 ? 120 : 160
    const chargeStrength = nodeCount > 50 ? -200 : -400

    const simulation = d3.forceSimulation(nodes)
      .force('link',    d3.forceLink(links).id((d) => d.id).distance(linkDistance).strength(0.4))
      .force('charge',  d3.forceManyBody().strength(chargeStrength))
      .force('center',  d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide(30))

    // ── Links ─────────────────────────────────────────────────────────────
    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke',       (d) => d.is_circular ? 'rgba(239,68,68,0.7)' : 'rgba(0,212,255,0.2)')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', (d) => d.is_circular ? '5,3' : null)
      .attr('marker-end',   (d) => d.is_circular ? 'url(#arrow-circular)' : 'url(#arrow-normal)')

    // ── Nodes ─────────────────────────────────────────────────────────────
    const nodeRadius = (d) => 14 + Math.min(8, ((d.in_degree || 0) + (d.out_degree || 0)) * 1.2)

    const node = g.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .style('cursor', 'pointer')
      .call(
        d3.drag()
          .on('start', (e, d) => { if (!e.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y })
          .on('drag',  (e, d) => { d.fx = e.x; d.fy = e.y })
          .on('end',   (e, d) => { if (!e.active) simulation.alphaTarget(0); d.fx = null; d.fy = null })
      )

    node.append('circle')
      .attr('r',            nodeRadius)
      .attr('fill',         (d) => `url(#grad-${safeId(d.id)})`)
      .attr('stroke',       (d) => {
        if (d.in_cycle)        return '#ef4444'
        if (d.tightly_coupled) return '#f59e0b'
        return 'rgba(0,212,255,0.5)'
      })
      .attr('stroke-width', (d) => (d.in_cycle || d.tightly_coupled) ? 2.5 : 1.5)
      .style('filter',      (d) =>
        d.in_cycle
          ? 'drop-shadow(0 0 8px rgba(239,68,68,0.8))'
          : 'drop-shadow(0 0 5px rgba(0,212,255,0.3))'
      )

    node.append('text')
      .text((d) => {
        const lbl = d.label || d.name || d.id || ''
        return lbl.length > 13 ? lbl.slice(0, 11) + '…' : lbl
      })
      .attr('text-anchor', 'middle')
      .attr('dy',          '0.35em')
      .attr('font-size',   '9px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('fill',        '#e2e8f0')
      .attr('pointer-events', 'none')

    // Language dot (top-right of circle)
    node.append('circle')
      .attr('r',    3)
      .attr('cx',   (d) => nodeRadius(d) - 4)
      .attr('cy',   (d) => -(nodeRadius(d) - 4))
      .attr('fill', (d) => LANG_COLORS[d.language] || '#6b7280')
      .attr('stroke', '#050811').attr('stroke-width', 1)
      .attr('pointer-events', 'none')

    // ── Interactions ──────────────────────────────────────────────────────
    node
      .on('click', (e, d) => { e.stopPropagation(); onNodeClick?.(d) })
      .on('mouseover', (e, d) => {
        d3.select(e.currentTarget).select('circle')
          .transition().duration(120)
          .attr('r', nodeRadius(d) * 1.3)
        setTooltip({ visible: true, x: e.offsetX + 14, y: e.offsetY - 14, content: d })
      })
      .on('mousemove', (e) => {
        setTooltip((t) => ({ ...t, x: e.offsetX + 14, y: e.offsetY - 14 }))
      })
      .on('mouseout', (e, d) => {
        d3.select(e.currentTarget).select('circle')
          .transition().duration(120)
          .attr('r', nodeRadius(d))
        setTooltip((t) => ({ ...t, visible: false }))
      })

    // ── Selected node highlight ───────────────────────────────────────────
    if (selectedNode?.id) {
      node.select('circle')
        .attr('stroke',       (d) => d.id === selectedNode.id ? '#00d4ff' : undefined)
        .attr('stroke-width', (d) => d.id === selectedNode.id ? 3.5 : undefined)
    }

    // ── Simulation tick ───────────────────────────────────────────────────
    simulation.on('tick', () => {
      link
        .attr('x1', (d) => d.source.x ?? 0)
        .attr('y1', (d) => d.source.y ?? 0)
        .attr('x2', (d) => d.target.x ?? 0)
        .attr('y2', (d) => d.target.y ?? 0)
      node.attr('transform', (d) => `translate(${d.x ?? 0},${d.y ?? 0})`)
    })

    return () => simulation.stop()
  }, [graphData, dimensions, selectedNode])

  const resetZoom = () => {
    const svg = d3.select(svgRef.current)
    svg.transition().duration(400).call(
      d3.zoom().transform,
      d3.zoomIdentity.translate(dimensions.width / 4, dimensions.height / 4).scale(0.8)
    )
  }

  if (!graphData?.nodes?.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-500">
        <div className="w-16 h-16 rounded-2xl bg-dark-700 flex items-center justify-center text-3xl">🔭</div>
        <p className="text-sm">Upload a project to see the dependency graph</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        className="w-full h-full"
        style={{ cursor: 'grab' }}
      />

      {/* Tooltip */}
      {tooltip.visible && tooltip.content && (
        <div
          className="tooltip absolute z-50 pointer-events-none"
          style={{ left: tooltip.x, top: tooltip.y, maxWidth: 220 }}
        >
          <div className="font-semibold text-xs mb-1" style={{ color: '#00d4ff' }}>
            {tooltip.content.label || tooltip.content.name || tooltip.content.id}
          </div>
          <div className="text-slate-400 text-xs space-y-0.5">
            <div>Language: <span className="text-slate-200">{tooltip.content.language || '—'}</span></div>
            <div>Lines: <span className="text-slate-200">{(tooltip.content.lines || 0).toLocaleString()}</span></div>
            <div>
              In: <span className="text-slate-200">{tooltip.content.in_degree ?? 0}</span>
              {' '}· Out: <span className="text-slate-200">{tooltip.content.out_degree ?? 0}</span>
            </div>
            {tooltip.content.in_cycle && (
              <div className="text-red-400 font-semibold mt-1">⚠ Circular dep</div>
            )}
            {tooltip.content.tightly_coupled && (
              <div className="text-amber-400 font-semibold">⚡ Tightly coupled</div>
            )}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2 items-end">
        <button onClick={resetZoom} className="btn-secondary text-xs px-3 py-1.5">⊙ Fit</button>
        <div className="text-xs text-slate-500">{zoom}%</div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 glass-card p-3 text-xs space-y-1.5">
        <div className="text-slate-400 font-semibold mb-2">Legend</div>
        {Object.entries(LANG_COLORS).filter(([k]) => k !== 'unknown').map(([lang, color]) => (
          <div key={lang} className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
            <span className="text-slate-300 capitalize">{lang}</span>
          </div>
        ))}
        <div className="border-t border-white/5 pt-1.5 mt-1 space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full border-2 border-red-400" />
            <span className="text-red-400">Circular dep</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full border-2 border-amber-400" />
            <span className="text-amber-400">Tightly coupled</span>
          </div>
        </div>
      </div>
    </div>
  )
}
