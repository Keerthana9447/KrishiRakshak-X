import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Satellite as SatIcon, RefreshCw, Layers, Zap } from 'lucide-react'
import { getFarm } from '../utils/api'

const VIEWS = [
  { id:'ndvi',    label:'NDVI',         desc:'Normalized Difference Vegetation Index' },
  { id:'thermal', label:'Thermal',      desc:'Heat stress mapping' },
  { id:'moisture',label:'Moisture',     desc:'Soil water content' },
  { id:'nitrogen',label:'Nitrogen',     desc:'N deficiency detection' },
]

// NDVI color scale: brown→yellow→light green→dark green
function ndviColor(val) {
  if (val < 0.1) return [101, 67, 33]          // very low — bare soil brown
  if (val < 0.2) return [180, 130, 60]          // low — sparse vegetation
  if (val < 0.35)return [220, 200, 80]          // moderate — stressed
  if (val < 0.5) return [130, 200, 80]          // good — healthy
  if (val < 0.7) return [50,  170, 60]          // high — dense
  return               [20,  120, 40]            // very high — lush
}

function thermalColor(temp) {
  const t = Math.min(1, Math.max(0, (temp - 20) / 25))
  if (t < 0.3) return [50,  100, 220]   // cool — blue
  if (t < 0.5) return [80,  200, 120]   // moderate — green
  if (t < 0.7) return [255, 180, 50]    // warm — amber
  return               [255, 60,  30]   // hot — red
}

function moistureColor(pct) {
  const m = pct / 100
  if (m < 0.25) return [200, 150, 80]   // very dry — tan
  if (m < 0.45) return [150, 200, 220]  // dry — light blue
  if (m < 0.65) return [50,  150, 200]  // adequate — blue
  return               [20,  80,  180]  // wet — deep blue
}

function nitrogenColor(pct) {
  const n = pct / 100
  if (n < 0.3) return [200, 60,  60]   // deficient — red
  if (n < 0.5) return [220, 180, 50]   // low — yellow
  if (n < 0.7) return [120, 200, 80]   // adequate — light green
  return               [30,  140, 50]  // high — dark green
}

function renderSatellite(canvas, sectors, viewId) {
  if (!canvas || !sectors.length) return
  const ctx = canvas.getContext('2d')
  const W = canvas.width; const H = canvas.height
  const COLS = 4; const ROWS = 4
  const cellW = W / COLS; const cellH = H / ROWS

  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#020a05'
  ctx.fillRect(0, 0, W, H)

  sectors.forEach((s, idx) => {
    const row = Math.floor(idx / COLS)
    const col = idx % COLS
    const x = col * cellW; const y = row * cellH
    const PADDING = 3

    // Get color based on view
    let [r, g, b] = [50, 120, 50]
    if (viewId === 'ndvi')     [r,g,b] = ndviColor(s.ndvi)
    if (viewId === 'thermal')  [r,g,b] = thermalColor(s.temperature)
    if (viewId === 'moisture') [r,g,b] = moistureColor(s.moisture)
    if (viewId === 'nitrogen') [r,g,b] = nitrogenColor(s.nitrogen)

    // Base fill with noise texture
    const grad = ctx.createRadialGradient(
      x+cellW/2, y+cellH/2, 0,
      x+cellW/2, y+cellH/2, cellW*0.6
    )
    grad.addColorStop(0,   `rgba(${r+20},${g+15},${b+10},1)`)
    grad.addColorStop(0.6, `rgba(${r},${g},${b},1)`)
    grad.addColorStop(1,   `rgba(${Math.max(0,r-20)},${Math.max(0,g-20)},${Math.max(0,b-20)},1)`)

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(x+PADDING, y+PADDING, cellW-PADDING*2, cellH-PADDING*2, 6)
    ctx.fill()

    // Add subtle texture noise
    for (let i = 0; i < 60; i++) {
      const nx = x + PADDING + Math.random() * (cellW - PADDING*2)
      const ny = y + PADDING + Math.random() * (cellH - PADDING*2)
      const nr = Math.floor(Math.random() * 30 - 15)
      ctx.fillStyle = `rgba(${r+nr},${g+nr},${b+nr},0.4)`
      ctx.fillRect(nx, ny, 2, 2)
    }

    // Sector ID overlay
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.font = 'bold 10px JetBrains Mono, monospace'
    ctx.fillText(s.id, x+PADDING+5, y+PADDING+14)

    // Alert overlay for critical sectors
    if (s.status === 'critical') {
      ctx.strokeStyle = 'rgba(255,34,68,0.9)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(x+PADDING, y+PADDING, cellW-PADDING*2, cellH-PADDING*2, 6)
      ctx.stroke()
    }

    // Sector border
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'
    ctx.lineWidth = 0.5
    ctx.beginPath()
    ctx.roundRect(x+PADDING, y+PADDING, cellW-PADDING*2, cellH-PADDING*2, 6)
    ctx.stroke()
  })

  // Scan line effect
  const now = Date.now() / 1000
  const scanY = ((now * 0.3) % 1.0) * H
  const scanGrad = ctx.createLinearGradient(0, scanY - 20, 0, scanY + 20)
  scanGrad.addColorStop(0, 'transparent')
  scanGrad.addColorStop(0.5, 'rgba(0,255,136,0.12)')
  scanGrad.addColorStop(1, 'transparent')
  ctx.fillStyle = scanGrad
  ctx.fillRect(0, scanY - 20, W, 40)

  // Top-right satellite info
  ctx.fillStyle = 'rgba(0,255,136,0.8)'
  ctx.font = '9px JetBrains Mono, monospace'
  ctx.fillText('SAT-KRX · LIVE', W-90, 14)
  ctx.fillText(new Date().toUTCString().slice(17,25)+' UTC', W-90, 24)
}

export default function Satellite() {
  const canvasRef = useRef(null)
  const animRef   = useRef(null)
  const [sectors, setSectors] = useState([])
  const [view,    setView]    = useState('ndvi')
  const [loading, setLoading] = useState(true)
  const [selSec,  setSelSec]  = useState(null)

  useEffect(() => {
    getFarm().then(d => { setSectors(d.sectors); setLoading(false) }).catch(()=>setLoading(false))
  }, [])

  // Animate canvas
  useEffect(() => {
    if (!sectors.length) return
    const animate = () => {
      renderSatellite(canvasRef.current, sectors, view)
      animRef.current = requestAnimationFrame(animate)
    }
    animate()
    return () => cancelAnimationFrame(animRef.current)
  }, [sectors, view])

  // Click to select sector
  const handleClick = (e) => {
    const canvas = canvasRef.current
    if (!canvas || !sectors.length) return
    const rect  = canvas.getBoundingClientRect()
    const scaleX= canvas.width  / rect.width
    const scaleY= canvas.height / rect.height
    const x     = (e.clientX - rect.left) * scaleX
    const y     = (e.clientY - rect.top)  * scaleY
    const col   = Math.floor(x / (canvas.width  / 4))
    const row   = Math.floor(y / (canvas.height / 4))
    const idx   = row * 4 + col
    setSelSec(sectors[idx] || null)
  }

  const getViewValue = (s) => {
    if (!s) return null
    if (view==='ndvi')    return { label:'NDVI',     val:s.ndvi,        unit:'', desc:'Vegetation health index' }
    if (view==='thermal') return { label:'Temp',     val:`${s.temperature}°C`, unit:'', desc:'Surface temperature' }
    if (view==='moisture')return { label:'Moisture', val:`${s.moisture}%`,  unit:'', desc:'Soil water content' }
    if (view==='nitrogen')return { label:'Nitrogen', val:`${s.nitrogen}%`,  unit:'', desc:'N availability' }
    return null
  }

  const vInfo = getViewValue(selSec)

  const LEGEND = {
    ndvi:    [{c:'#654321',l:'< 0.1 Bare Soil'},{c:'#b48230',l:'0.1–0.2 Sparse'},{c:'#c8c850',l:'0.2–0.35 Stressed'},{c:'#82c850',l:'0.35–0.5 Good'},{c:'#32aa3c',l:'> 0.5 Dense'}],
    thermal: [{c:'#3264dc',l:'< 22°C Cool'},{c:'#50c878',l:'22–27°C Optimal'},{c:'#ffb432',l:'27–35°C Warm'},{c:'#ff3c1e',l:'> 35°C Heat Stress'}],
    moisture:[{c:'#c89650',l:'< 25% Very Dry'},{c:'#96c8dc',l:'25–45% Dry'},{c:'#3296c8',l:'45–65% Adequate'},{c:'#1450b4',l:'> 65% Wet'}],
    nitrogen:[{c:'#c83c3c',l:'< 30% Deficient'},{c:'#dcb432',l:'30–50% Low'},{c:'#78c850',l:'50–70% Good'},{c:'#1e8c32',l:'> 70% Rich'}],
  }

  return (
    <div className="max-w-5xl space-y-4">
      <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}}>
        <h1 className="font-black text-2xl text-white flex items-center gap-2">
          <SatIcon className="w-6 h-6 text-sky-400"/>
          Satellite <span className="neon-blue">AI Vision</span>
        </h1>
        <p className="text-white/30 text-sm mt-0.5">Multi-spectral farm intelligence · Click any sector for analysis</p>
      </motion.div>

      {/* View selector */}
      <div className="flex flex-wrap gap-2">
        {VIEWS.map(v => (
          <button key={v.id} onClick={() => setView(v.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
              view===v.id
                ? 'bg-sky-500/15 text-sky-400 border-sky-500/30'
                : 'btn-ghost border-white/8 text-white/40'
            }`}>
            <Layers className="w-3.5 h-3.5"/> {v.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1fr_260px] gap-4">
        {/* Satellite canvas */}
        <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:0.1}}
          className="hud-panel p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse"/>
            <span className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
              SAT-KRX LIVE · {VIEWS.find(v2=>v2.id===view)?.label} · {VIEWS.find(v2=>v2.id===view)?.desc}
            </span>
          </div>

          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <RefreshCw className="w-8 h-8 text-sky-400 animate-spin"/>
            </div>
          ) : (
            <canvas ref={canvasRef} width={480} height={380} onClick={handleClick}
              className="w-full rounded-xl cursor-crosshair border border-white/5"
              style={{ imageRendering:'pixelated' }}/>
          )}

          {/* Legend */}
          <div className="flex flex-wrap gap-3 mt-3">
            {(LEGEND[view]||[]).map(({c,l})=>(
              <div key={l} className="flex items-center gap-1.5 text-[9px] text-white/35">
                <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{background:c}}/>
                {l}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Side panel */}
        <div className="space-y-3">
          {/* Selected sector info */}
          {selSec && vInfo && (
            <motion.div initial={{opacity:0,scale:0.96}} animate={{opacity:1,scale:1}}
              className="hud-panel">
              <div className="text-xs font-black text-white mb-3">
                📍 Sector {selSec.id} — {selSec.crop}
              </div>
              <div className="space-y-2.5">
                {[
                  ['Health',    `${selSec.health}%`,       selSec.health>70?'#00ff88':selSec.health>50?'#ffaa00':'#ff2244'],
                  [vInfo.label, String(vInfo.val),          '#00d4ff'],
                  ['Risk',      `${selSec.disease_prob}%`,  selSec.disease_prob>60?'#ff6b00':'#00ff88'],
                  ['Status',    selSec.status.toUpperCase(),'#9d4edd'],
                  ['Area',      `${selSec.area_ha} ha`,     '#ffaa00'],
                ].map(([k,v,c])=>(
                  <div key={k} className="flex justify-between items-center">
                    <span className="text-[10px] text-white/30 font-mono">{k}</span>
                    <span className="text-xs font-black font-mono" style={{color:c}}>{v}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <div className="text-[10px] text-white/25 mb-1 font-mono">{vInfo.desc.toUpperCase()}</div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div className="h-full rounded-full bg-sky-400"
                    initial={{width:0}}
                    animate={{width:`${typeof selSec.ndvi==='number'&&view==='ndvi'?selSec.ndvi*100:
                      view==='moisture'?selSec.moisture:
                      view==='nitrogen'?selSec.nitrogen:
                      view==='thermal'?Math.min(100,(selSec.temperature-15)*4):50}%`}}
                    transition={{duration:0.8}}/>
                </div>
              </div>
            </motion.div>
          )}

          {/* Farm-wide spectral stats */}
          <motion.div initial={{opacity:0,x:16}} animate={{opacity:1,x:0}} transition={{delay:0.2}}
            className="hud-panel">
            <div className="text-xs font-black text-white mb-3">Farm Spectral Summary</div>
            <div className="space-y-2">
              {sectors.slice(0,8).map(s => {
                const val = view==='ndvi'?s.ndvi*100:view==='moisture'?s.moisture:view==='nitrogen'?s.nitrogen:Math.min(100,(s.temperature-15)*4)
                const col = s.health>70?'#00ff88':s.health>50?'#ffaa00':'#ff2244'
                return (
                  <div key={s.id} className="flex items-center gap-2 text-[10px]">
                    <span className="text-white/30 font-mono w-6">{s.id}</span>
                    <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <motion.div className="h-full rounded-full"
                        style={{background:col}}
                        initial={{width:0}} animate={{width:`${val}%`}}
                        transition={{duration:0.8}}/>
                    </div>
                    <span className="font-mono" style={{color:col}}>{Math.round(val)}%</span>
                  </div>
                )
              })}
            </div>
          </motion.div>

          {/* AI insight */}
          <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:0.35}}
            className="hud-panel" style={{borderColor:'rgba(0,212,255,0.2)'}}>
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-3.5 h-3.5 text-sky-400"/>
              <span className="text-xs font-black text-white">AI Spectral Insight</span>
            </div>
            <p className="text-xs text-white/40 leading-relaxed">
              {view==='ndvi'    && 'NDVI analysis shows vegetation health distribution. Sectors below 0.35 require immediate attention — likely disease stress or nutrient deficiency.'}
              {view==='thermal' && 'Thermal mapping identifies heat stress zones. Sectors above 35°C need immediate irrigation and shade management to prevent yield loss.'}
              {view==='moisture'&& 'Soil moisture radar shows irrigation uniformity. Sectors below 30% moisture are in water stress — activate drip irrigation immediately.'}
              {view==='nitrogen'&& 'Nitrogen spectral signature reveals deficiency patterns. Yellow zones need urea top-dressing (50 kg/ha) within 48 hours.'}
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
