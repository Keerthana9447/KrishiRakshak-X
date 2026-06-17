import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const SEV_CONFIG = {
  healthy:  { fill:'rgba(0,255,136,0.15)',  stroke:'rgba(0,255,136,0.6)',  glow:'rgba(0,255,136,0.4)',  label:'HEALTHY',  dot:'#00ff88' },
  warning:  { fill:'rgba(255,170,0,0.15)',  stroke:'rgba(255,170,0,0.7)',  glow:'rgba(255,170,0,0.4)',  label:'WARNING',  dot:'#ffaa00' },
  infected: { fill:'rgba(255,107,0,0.15)',  stroke:'rgba(255,107,0,0.7)',  glow:'rgba(255,107,0,0.4)',  label:'INFECTED', dot:'#ff6b00' },
  critical: { fill:'rgba(255,34,68,0.20)',  stroke:'rgba(255,34,68,0.85)', glow:'rgba(255,34,68,0.5)',  label:'CRITICAL', dot:'#ff2244' },
}

const GRID = 4  // 4x4 = 16 sectors
const S    = 82 // sector size px
const GAP  = 6  // gap px

export default function FarmMap({ sectors = [], onSectorClick }) {
  const [hovered, setHovered]   = useState(null)
  const [selected, setSelected] = useState(null)
  const [tick, setTick]         = useState(0)
  const timerRef = useRef(null)

  // Animate ticker for pulse effects
  useEffect(() => {
    timerRef.current = setInterval(() => setTick(t => t + 1), 800)
    return () => clearInterval(timerRef.current)
  }, [])

  const W = GRID * (S + GAP) - GAP + 2
  const H = GRID * (S + GAP) - GAP + 2

  const getSector = (row, col) => sectors[row * GRID + col] || null

  const handleClick = (s) => {
    setSelected(s?.id === selected ? null : s?.id)
    onSectorClick?.(s)
  }

  return (
    <div className="relative select-none">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}
        style={{ display:'block', maxWidth:'100%', height:'auto' }}>
        <defs>
          <filter id="glow-green">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="glow-red">
            <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          {/* Grid pattern */}
          <pattern id="grid-pat" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M 8 0 L 0 0 0 8" fill="none" stroke="rgba(0,255,136,0.04)" strokeWidth="0.5"/>
          </pattern>
        </defs>

        {/* Background */}
        <rect width={W} height={H} fill="rgba(2,10,5,0.95)" rx="12"/>
        <rect width={W} height={H} fill="url(#grid-pat)" rx="12" opacity="0.5"/>

        {/* Border glow */}
        <rect width={W} height={H} fill="none" stroke="rgba(0,255,136,0.2)" strokeWidth="1" rx="12"/>

        {/* Sectors */}
        {Array.from({ length: GRID }, (_, row) =>
          Array.from({ length: GRID }, (_, col) => {
            const s   = getSector(row, col)
            const x   = col * (S + GAP) + 1
            const y   = row * (S + GAP) + 1
            const cfg = SEV_CONFIG[s?.status || 'healthy']
            const isSel = selected === s?.id
            const isHov = hovered === s?.id
            const isCrit= s?.status === 'critical'
            const isWarn= s?.status === 'warning' || s?.status === 'infected'
            const pulse = isCrit && tick % 2 === 0

            return (
              <g key={`${row}-${col}`}
                onClick={() => s && handleClick(s)}
                onMouseEnter={() => setHovered(s?.id)}
                onMouseLeave={() => setHovered(null)}
                style={{ cursor: s ? 'pointer' : 'default' }}>

                {/* Glow halo for critical */}
                {(isCrit || isSel) && (
                  <rect x={x-3} y={y-3} width={S+6} height={S+6} rx="12"
                    fill="none"
                    stroke={isCrit ? `rgba(255,34,68,${pulse?0.7:0.3})` : 'rgba(0,255,136,0.5)'}
                    strokeWidth="2"/>
                )}

                {/* Main sector */}
                <rect x={x} y={y} width={S} height={S} rx="10"
                  fill={cfg.fill}
                  stroke={isSel ? '#00ff88' : isHov ? 'rgba(255,255,255,0.4)' : cfg.stroke}
                  strokeWidth={isSel ? 2 : 1}
                  filter={isCrit ? 'url(#glow-red)' : (isSel ? 'url(#glow-green)' : undefined)}
                  style={{ transition:'all 0.2s' }}/>

                {/* Sector ID */}
                <text x={x+8} y={y+18} fill="rgba(255,255,255,0.5)"
                  fontSize="10" fontFamily="JetBrains Mono,monospace" fontWeight="700">
                  {s?.id || `${String.fromCharCode(65+row)}${col+1}`}
                </text>

                {/* Status dot */}
                <circle cx={x+S-10} cy={y+10} r={isCrit?4:3}
                  fill={cfg.dot} opacity={isCrit&&pulse?1:0.8}
                  filter={isCrit ? 'url(#glow-red)' : undefined}/>

                {s && (
                  <>
                    {/* Crop name */}
                    <text x={x+S/2} y={y+S/2-6} textAnchor="middle"
                      fill="rgba(255,255,255,0.7)" fontSize="11" fontWeight="600" fontFamily="Inter,sans-serif">
                      {s.crop}
                    </text>

                    {/* Health bar */}
                    <rect x={x+8} y={y+S-20} width={S-16} height={3} rx="2" fill="rgba(255,255,255,0.08)"/>
                    <rect x={x+8} y={y+S-20}
                      width={Math.max(0,(S-16)*(s.health/100))} height={3} rx="2"
                      fill={cfg.dot} opacity="0.9"/>

                    {/* Health % */}
                    <text x={x+S/2} y={y+S/2+10} textAnchor="middle"
                      fill={cfg.dot} fontSize="13" fontWeight="800" fontFamily="JetBrains Mono,monospace">
                      {s.health}%
                    </text>

                    {/* Disease prob if high */}
                    {s.disease_prob > 55 && (
                      <text x={x+S/2} y={y+S/2+24} textAnchor="middle"
                        fill="rgba(255,107,0,0.9)" fontSize="9" fontFamily="JetBrains Mono,monospace">
                        ⚠ {s.disease_prob}% risk
                      </text>
                    )}
                  </>
                )}
              </g>
            )
          })
        )}

        {/* Scan line overlay */}
        <rect width={W} height={H} fill="none" rx="12"
          stroke="rgba(0,255,136,0.08)" strokeWidth="8"/>
      </svg>

      {/* Tooltip */}
      <AnimatePresence>
        {hovered && sectors.find(s => s.id === hovered) && (() => {
          const s = sectors.find(x => x.id === hovered)
          return (
            <motion.div key={hovered}
              initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
              className="absolute z-10 hud-panel text-xs pointer-events-none"
              style={{ minWidth:160, bottom:'calc(100% + 8px)', left:'50%', transform:'translateX(-50%)' }}>
              <div className="font-bold text-white mb-1.5">{s.id} — {s.crop}</div>
              {[
                ['Health',    `${s.health}%`],
                ['Moisture',  `${s.moisture}%`],
                ['Temp',      `${s.temperature}°C`],
                ['Risk',      `${s.disease_prob}%`],
                ['NDVI',      s.ndvi],
              ].map(([k,v])=>(
                <div key={k} className="flex justify-between gap-4 text-[10px]">
                  <span className="text-white/35">{k}</span>
                  <span className="font-mono text-white/70">{v}</span>
                </div>
              ))}
            </motion.div>
          )
        })()}
      </AnimatePresence>
    </div>
  )
}
