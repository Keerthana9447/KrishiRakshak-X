// Threats page
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, RefreshCw, Shield, Zap, TrendingUp } from 'lucide-react'
import { getThreats } from '../utils/api'

const RISK_COLOR = { LOW:'#00ff88', MODERATE:'#ffaa00', HIGH:'#ff6b00', VERY_HIGH:'#ff2244', CRITICAL:'#ff2244' }

export default function Threats() {
  const [data, setData]   = useState(null)
  const [loading, setLoad]= useState(true)

  const load = async () => {
    setLoad(true)
    try { setData(await getThreats(72, 68, 30)) } catch(e) { console.error(e) }
    setLoad(false)
  }
  useEffect(()=>{ load() },[])

  const riskColor = RISK_COLOR[data?.risk_level] || '#00ff88'

  return (
    <div className="max-w-5xl space-y-4">
      <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}} className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-black text-2xl text-white flex items-center gap-2"><AlertTriangle className="w-6 h-6 text-red-400"/>Threat Intelligence <span className="neon-red">AI</span></h1>
          <p className="text-white/30 text-sm mt-0.5">Predictive disease outbreak analysis · 72-hour forecast</p>
        </div>
        <button onClick={load} className="btn-ghost flex items-center gap-2 text-sm py-2"><RefreshCw className={`w-3.5 h-3.5 ${loading?'animate-spin':''}`}/>Refresh</button>
      </motion.div>

      {/* Overall risk */}
      {data && (
        <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}
          className="hud-panel flex flex-col md:flex-row items-center gap-6 p-6"
          style={{borderColor:`${riskColor}30`}}>
          <div className="text-center">
            <div className="text-[10px] font-mono text-white/30 mb-1">OVERALL THREAT SCORE</div>
            <div className="text-6xl font-black font-mono" style={{color:riskColor}}>{data.overall_risk}%</div>
            <div className="text-sm font-bold mt-1" style={{color:riskColor}}>{data.risk_level}</div>
          </div>
          <div className="flex-1 space-y-2">
            <div className="text-sm text-white/60">{data.ai_prediction}</div>
            <div className="h-3 bg-white/5 rounded-full overflow-hidden">
              <motion.div className="h-full rounded-full" style={{background:riskColor}}
                initial={{width:0}} animate={{width:`${data.overall_risk}%`}} transition={{duration:1.5}}/>
            </div>
            <div className="flex justify-between text-[10px] text-white/25 font-mono">
              <span>LOW</span><span>MODERATE</span><span>HIGH</span><span>CRITICAL</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Threat cards */}
      <div className="grid md:grid-cols-2 gap-3">
        {loading ? (
          Array.from({length:4},(_,i)=>(
            <div key={i} className="hud-panel h-36 animate-pulse" style={{background:'rgba(255,255,255,0.02)'}}/>
          ))
        ) : (data?.threats||[]).map((t,i) => {
          const c = {critical:'#ff2244',high:'#ff6b00',medium:'#ffaa00',low:'#00ff88'}[t.severity]||'#ffaa00'
          return (
            <motion.div key={t.id} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:i*0.08}}
              className="hud-panel" style={{borderColor:`${c}25`}}>
              <div className="flex items-start gap-3 mb-3">
                <span className="text-2xl">{t.icon}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-bold text-white text-sm">{t.name}</span>
                    <span className="text-xs font-black font-mono" style={{color:c}}>{t.probability}%</span>
                    <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full font-bold uppercase"
                      style={{background:`${c}15`,color:c,border:`1px solid ${c}30`}}>{t.severity}</span>
                  </div>
                  <p className="text-xs text-white/35">{t.desc}</p>
                </div>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden mb-3">
                <motion.div className="h-full rounded-full" style={{background:c}}
                  initial={{width:0}} animate={{width:`${t.probability}%`}} transition={{duration:1,delay:i*0.1}}/>
              </div>
              <div className="text-[10px] p-2.5 rounded-lg font-mono leading-relaxed"
                style={{background:`${c}08`,border:`1px solid ${c}20`,color:c}}>
                🎯 {t.action}
              </div>
              <div className="flex items-center gap-2 mt-2 text-[10px] text-white/25">
                <TrendingUp className="w-3 h-3"/>
                <span>Trend: {t.trend} · Sector: {t.sector}</span>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
