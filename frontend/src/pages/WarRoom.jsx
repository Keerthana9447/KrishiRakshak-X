import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertTriangle, Activity, Zap, RefreshCw, ChevronRight, Shield, Droplets, Thermometer, Wind } from 'lucide-react'
import { getFarm, getThreats } from '../utils/api'
import { fetchRealWeather, requestGPS } from '../utils/weather'
import FarmMap from '../components/ui/FarmMap'
import AICore  from '../components/ui/AICore'

const RISK_COLOR = { LOW:'#00ff88', MODERATE:'#ffaa00', HIGH:'#ff6b00', VERY_HIGH:'#ff2244', CRITICAL:'#ff2244' }
const SEV_LABEL  = { none:'NONE', low:'LOW', medium:'MED', high:'HIGH', critical:'CRIT' }

function StatPill({ label, value, color, unit='' }) {
  return (
    <div className="hud-panel flex-1 min-w-0">
      <div className="text-[10px] text-white/30 mb-1 font-mono uppercase tracking-wider">{label}</div>
      <div className="text-xl font-black font-mono" style={{ color }}>{value}<span className="text-sm font-normal opacity-60">{unit}</span></div>
    </div>
  )
}

function ThreatCard({ threat, index }) {
  const sevColor = { critical:'#ff2244', high:'#ff6b00', medium:'#ffaa00', low:'#00ff88' }[threat.severity] || '#ffaa00'
  return (
    <motion.div initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }} transition={{ delay:index*0.07 }}
      className="flex items-start gap-3 p-3 rounded-xl border"
      style={{ background:`rgba(255,34,68,0.06)`, borderColor:`${sevColor}30` }}>
      <span className="text-lg flex-shrink-0 mt-0.5">{threat.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-xs font-bold text-white truncate">{threat.name}</span>
          <span className="text-[10px] font-black font-mono flex-shrink-0" style={{ color:sevColor }}>{threat.probability}%</span>
        </div>
        <p className="text-[10px] text-white/40 leading-relaxed">{threat.message}</p>
        <div className="mt-1.5 h-1 bg-white/5 rounded-full overflow-hidden">
          <motion.div className="h-full rounded-full" style={{ background:sevColor }}
            initial={{ width:0 }} animate={{ width:`${threat.probability}%` }}
            transition={{ duration:1, delay:index*0.1 }}/>
        </div>
      </div>
    </motion.div>
  )
}

function SectorPanel({ sector, onClose }) {
  if (!sector) return null
  const col = sector.health >= 80 ? '#00ff88' : sector.health >= 60 ? '#ffaa00' : sector.health >= 40 ? '#ff6b00' : '#ff2244'
  return (
    <motion.div initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0 }}
      className="hud-panel">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-xs font-black text-white">{sector.id} — {sector.crop}</div>
          <div className="text-[10px] text-white/30">Sector Analysis</div>
        </div>
        <button onClick={onClose} className="text-white/30 hover:text-white text-xs">✕</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[
          ['Health',    `${sector.health}%`,       col],
          ['Moisture',  `${sector.moisture}%`,      '#00d4ff'],
          ['Temp',      `${sector.temperature}°C`,  '#ffaa00'],
          ['Risk',      `${sector.disease_prob}%`,  sector.disease_prob>60?'#ff6b00':'#00ff88'],
          ['NDVI',      sector.ndvi,                '#00ff88'],
          ['Area',      `${sector.area_ha}ha`,      '#9d4edd'],
        ].map(([k,v,c])=>(
          <div key={k} className="glass-dark p-2 rounded-lg">
            <div className="text-[9px] text-white/30 mb-0.5">{k}</div>
            <div className="text-sm font-black font-mono" style={{color:c}}>{v}</div>
          </div>
        ))}
      </div>
      {sector.threat_id && (
        <div className="mt-2 text-[10px] text-orange-400 bg-orange-500/10 border border-orange-500/20 rounded-lg p-2">
          ⚠ Active threat detected in this sector
        </div>
      )}
    </motion.div>
  )
}

export default function WarRoom() {
  const [farm,         setFarm]         = useState(null)
  const [threats,      setThreats]      = useState(null)
  const [weather,      setWeather]      = useState(null)
  const [loading,      setLoading]      = useState(true)
  const [selectedSec,  setSelectedSec]  = useState(null)
  const [lastRefresh,  setLastRefresh]  = useState(new Date())

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      // Get real GPS from browser for accurate location weather
      let lat = 17.385, lon = 78.4867
      try {
        const gps = await requestGPS()
        lat = gps.lat; lon = gps.lon
      } catch { /* use fallback if GPS denied - war room still works */ }

      // Fetch farm data + real weather in parallel (browser calls Open-Meteo directly)
      const [f, w] = await Promise.all([
        getFarm(),
        fetchRealWeather(lat, lon)
      ])
      setFarm(f)
      setWeather(w)
      const t = await getThreats(f.farm_health, w.humidity, w.temp)
      setThreats(t)
      setLastRefresh(new Date())
    } catch(e) {
      console.error('War room load error:', e)
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const timer = setInterval(loadAll, 30000)
    return () => clearInterval(timer)
  }, [loadAll])

  const farmHealth  = farm?.farm_health ?? 0
  const riskLevel   = threats?.risk_level ?? 'LOW'
  const riskColor   = RISK_COLOR[riskLevel] || '#00ff88'
  const isAlert     = farmHealth < 60 || riskLevel === 'CRITICAL' || riskLevel === 'VERY_HIGH'
  const threatCount = threats?.alerts_active ?? 0

  return (
    <div className="max-w-7xl space-y-4">
      {/* Header */}
      <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }}
        className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"/>
            <span className="text-[10px] font-mono text-white/30 uppercase tracking-widest">AI FARM WAR ROOM · LIVE</span>
          </div>
          <h1 className="font-black text-3xl text-white">
            KrishiRakshak <span className="neon-green">X</span>
          </h1>
          <p className="text-white/30 text-sm mt-0.5">The Operating System for Future Agriculture</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hud-panel text-center px-4 py-2">
            <div className="text-[10px] text-white/30 mb-0.5">THREAT LEVEL</div>
            <div className="text-lg font-black font-mono" style={{ color:riskColor }}>{riskLevel}</div>
          </div>
          <button onClick={loadAll}
            className="btn-ghost flex items-center gap-1.5 text-xs py-2">
            <RefreshCw className={`w-3.5 h-3.5 ${loading?'animate-spin':''}`}/> Refresh
          </button>
        </div>
      </motion.div>

      {/* Alert banner */}
      <AnimatePresence>
        {isAlert && !loading && (
          <motion.div initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl border border-red-500/30"
            style={{ background:'rgba(255,34,68,0.08)' }}>
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 animate-pulse"/>
            <div className="flex-1">
              <span className="text-sm font-bold text-red-400">⚡ AI THREAT ALERT — </span>
              <span className="text-xs text-white/50">{threats?.ai_prediction || 'Multiple sectors require immediate attention.'}</span>
            </div>
            <span className="text-xs font-black font-mono text-red-400">{threatCount} ACTIVE</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label:'Farm Health',    value:farmHealth,              unit:'%', color:farmHealth>70?'#00ff88':farmHealth>50?'#ffaa00':'#ff2244' },
          { label:'Active Threats', value:threatCount,             unit:'',  color:threatCount>0?'#ff6b00':'#00ff88' },
          { label:'Sectors',        value:`${farm?.total_sectors||16}`,unit:'',color:'#00d4ff' },
          { label:'Critical Zones', value:farm?.sectors?.filter(s=>s.status==='critical').length??0, unit:'', color:'#ff2244' },
        ].map((s,i)=>(
          <motion.div key={s.label} initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.06 }}>
            <StatPill {...s}/>
          </motion.div>
        ))}
      </div>

      {/* Main grid: AI Core + Farm Map + Threats */}
      <div className="grid lg:grid-cols-[auto_1fr_280px] gap-4 items-start">

        {/* AI Core */}
        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.2 }}
          className="hud-panel flex flex-col items-center gap-4 p-5">
          <div className="text-[10px] font-mono text-white/30 uppercase tracking-widest text-center">AI Core Engine</div>
          <AICore size={130} status={isAlert?'alert':'monitoring'} threatLevel={threats?.overall_risk??farmHealth}/>

          {/* Live stats */}
          <div className="w-full space-y-2">
            {[
              { label:'Neural Net',  val:'MLP Active', color:'#00ff88' },
              { label:'Groq Model',  val:'gpt-oss-20b',color:'#00d4ff' },
              { label:'Scan Mode',   val:'Continuous',  color:'#00ff88' },
              { label:'Last Update', val:lastRefresh.toLocaleTimeString(), color:'#9d4edd' },
            ].map(({label,val,color})=>(
              <div key={label} className="flex justify-between items-center text-[10px]">
                <span className="text-white/30 font-mono">{label}</span>
                <span className="font-mono font-bold" style={{color}}>{val}</span>
              </div>
            ))}
          </div>

          {/* Risk meter */}
          <div className="w-full">
            <div className="flex justify-between text-[10px] text-white/30 mb-1">
              <span className="font-mono">THREAT SCORE</span>
              <span className="font-mono" style={{color:riskColor}}>{threats?.overall_risk??0}%</span>
            </div>
            <div className="status-bar">
              <motion.div className="status-fill" style={{ background:riskColor }}
                initial={{width:0}} animate={{width:`${threats?.overall_risk??0}%`}}
                transition={{duration:1.5,ease:'easeOut'}}/>
            </div>
          </div>
        </motion.div>

        {/* Farm Digital Twin */}
        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.25 }}
          className="hud-panel">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-xs font-black text-white">🌍 Farm Digital Twin</div>
              <div className="text-[10px] text-white/30 font-mono">{farm?.season} · {farm?.total_sectors} Sectors · Click sector for details</div>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono">
              {['healthy','warning','infected','critical'].map(s=>(
                <div key={s} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full"
                    style={{background:s==='healthy'?'#00ff88':s==='warning'?'#ffaa00':s==='infected'?'#ff6b00':'#ff2244'}}/>
                  <span className="text-white/30 capitalize hidden md:inline">{s}</span>
                </div>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <RefreshCw className="w-8 h-8 text-green-400 animate-spin mx-auto mb-2"/>
                <p className="text-xs text-white/30 font-mono">Loading farm twin…</p>
              </div>
            </div>
          ) : (
            <FarmMap sectors={farm?.sectors??[]} onSectorClick={setSelectedSec}/>
          )}

          {/* Farm summary strip */}
          {farm && (
            <div className="grid grid-cols-4 gap-2 mt-3">
              {[
                { icon:Activity,    val:`${farm.farm_health}%`,        label:'Farm Health', color:'#00ff88' },
                { icon:Shield,      val:`${farm.threat_count}`,         label:'Infected',    color:'#ff6b00' },
                { icon:Droplets,    val:`${weather?.humidity??'--'}%`,  label:'Humidity',    color:'#00d4ff' },
                { icon:Thermometer, val:`${weather?.temp??'--'}°`,      label:'Temp',        color:'#ffaa00' },
              ].map(({icon:I,val,label,color})=>(
                <div key={label} className="glass-dark p-2 rounded-xl text-center">
                  <I className="w-3.5 h-3.5 mx-auto mb-1" style={{color}}/>
                  <div className="text-sm font-black font-mono" style={{color}}>{val}</div>
                  <div className="text-[9px] text-white/25">{label}</div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Right panel: Threats + Sector detail */}
        <div className="space-y-3">
          {/* Sector detail panel */}
          <AnimatePresence>
            {selectedSec && (
              <SectorPanel key={selectedSec.id} sector={selectedSec} onClose={()=>setSelectedSec(null)}/>
            )}
          </AnimatePresence>

          {/* Active threats */}
          <motion.div initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.3 }}
            className="hud-panel">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-red-400"/>
              <span className="text-xs font-black text-white">Active AI Threats</span>
              {threatCount > 0 && (
                <span className="ml-auto text-[10px] font-black font-mono text-red-400">{threatCount} LIVE</span>
              )}
            </div>

            {loading ? (
              <div className="text-center py-4 text-white/20 text-xs">Loading threats…</div>
            ) : (threats?.threats?.length > 0 ? (
              <div className="space-y-2">
                {threats.threats.map((t,i)=><ThreatCard key={t.id} threat={t} index={i}/>)}
              </div>
            ) : (
              <div className="text-center py-4 text-xs text-green-400">
                ✅ No active threats detected
              </div>
            ))}
          </motion.div>

          {/* Weather snapshot */}
          {weather && (
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.4 }}
              className="hud-panel">
              <div className="text-[10px] font-mono text-white/30 mb-2 uppercase tracking-wider">Climate Snapshot</div>
              <div className="text-sm font-bold text-white mb-2">{weather.condition}</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['Temp',     `${weather.temp}°C`,     '#ffaa00'],
                  ['Humidity', `${weather.humidity}%`,   '#00d4ff'],
                  ['Wind',     `${weather.wind_speed}km/h`,'#9d4edd'],
                  ['Rain',     `${weather.rain_chance}%`,'#00d4ff'],
                ].map(([k,v,c])=>(
                  <div key={k} className="glass-dark p-2 rounded-lg">
                    <div className="text-[9px] text-white/25">{k}</div>
                    <div className="text-xs font-bold font-mono" style={{color:c}}>{v}</div>
                  </div>
                ))}
              </div>
              <div className={`mt-2 text-[10px] p-2 rounded-lg font-mono border
                ${weather.farming_advice?.disease_risk==='VERY_HIGH'?'text-red-400 border-red-500/20 bg-red-500/8':
                  weather.farming_advice?.disease_risk==='HIGH'?'text-orange-400 border-orange-500/20 bg-orange-500/8':
                  'text-green-400 border-green-500/20 bg-green-500/8'}`}>
                {weather.farming_advice?.disease_risk} DISEASE RISK
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
