import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Cloud, Droplets, Wind, Eye, Sun, CloudRain, CloudSnow, Zap,
  AlertTriangle, CheckCircle, XCircle, MapPin, RefreshCw,
  Thermometer, Calendar, Clock, Navigation, Lock, Wifi
} from 'lucide-react'
import { fetchRealWeather, requestGPS } from '../utils/weather'

const W_ICONS = { sun:Sun, cloud:Cloud, rain:CloudRain, snow:CloudSnow, storm:Zap }
const WI = ({ type, className }) => { const I = W_ICONS[type]||Cloud; return <I className={className}/> }

const RISK_CLS = {
  LOW:       'text-green-400  bg-green-500/10  border-green-500/20',
  MODERATE:  'text-amber-400  bg-amber-500/10  border-amber-500/20',
  HIGH:      'text-orange-400 bg-orange-500/10 border-orange-500/20',
  VERY_HIGH: 'text-red-400    bg-red-500/10    border-red-500/20',
}

export default function Climate() {
  const [w,       setW]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)
  const [status,  setStatus]  = useState('Requesting your location…')
  const [coords,  setCoords]  = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    setW(null)

    try {
      // Step 1: Get real GPS from browser
      setStatus('Getting your GPS coordinates…')
      const { lat, lon } = await requestGPS()
      setCoords({ lat, lon })

      // Step 2: Fetch real weather from Open-Meteo (browser → API directly)
      setStatus(`📍 Found you (${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E) — loading real weather…`)
      const data = await fetchRealWeather(lat, lon)
      setW(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const fa      = w?.farming_advice || {}
  const riskCls = RISK_CLS[fa.disease_risk] || RISK_CLS.LOW

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="flex items-center justify-center h-72">
      <div className="text-center max-w-sm">
        <motion.div animate={{ rotate:360 }} transition={{ duration:2, repeat:Infinity, ease:'linear' }}>
          <Navigation className="w-10 h-10 text-sky-400 mx-auto mb-4"/>
        </motion.div>
        <p className="text-white/60 font-semibold mb-2">Locating your farm…</p>
        <p className="text-white/30 text-sm leading-relaxed whitespace-pre-line">{status}</p>
        <p className="text-white/15 text-xs mt-3 font-telugu">మీ స్థానం గుర్తిస్తోంది…</p>
      </div>
    </div>
  )

  // ── Error / Permission denied ────────────────────────────────────────────
  if (error) return (
    <div className="flex items-center justify-center min-h-64">
      <div className="text-center max-w-sm px-4">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
          style={{ background:'rgba(255,107,0,0.12)', border:'1px solid rgba(255,107,0,0.3)' }}>
          <Lock className="w-7 h-7 text-orange-400"/>
        </div>
        <p className="text-white/80 font-bold mb-3 text-lg">Location Required</p>
        <p className="text-white/40 text-sm leading-relaxed whitespace-pre-line mb-5">{error}</p>
        <div className="hud-panel text-left mb-5 space-y-1.5">
          <p className="text-xs font-bold text-white/60 mb-2">📍 How to allow location:</p>
          <p className="text-xs text-white/35">🔒 <strong className="text-white/50">Chrome/Edge:</strong> Click lock icon in address bar → Location → Allow</p>
          <p className="text-xs text-white/35">🦊 <strong className="text-white/50">Firefox:</strong> Click shield icon → Permissions → Allow Location</p>
          <p className="text-xs text-white/35">🍎 <strong className="text-white/50">Safari:</strong> Settings → Websites → Location → Allow</p>
          <p className="text-xs text-white/35">📱 <strong className="text-white/50">Mobile:</strong> Settings → Browser → Location → Allow</p>
        </div>
        <button onClick={load}
          className="btn-primary flex items-center gap-2 mx-auto text-sm px-6 py-2.5">
          <RefreshCw className="w-4 h-4"/> Try Again
        </button>
        <p className="text-white/20 text-xs mt-4 font-telugu">
          వాతావరణ డేటా కోసం మీ స్థాన అనుమతి అవసరం
        </p>
      </div>
    </div>
  )

  // ── Weather display ──────────────────────────────────────────────────────
  return (
    <div className="max-w-5xl space-y-4">

      {/* Header */}
      <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }}
        className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-black text-2xl text-white">
            Climate Intelligence <span className="neon-blue">Engine</span>
          </h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <MapPin className="w-3.5 h-3.5 text-sky-400 flex-shrink-0"/>
            <span className="text-white/60 text-sm font-semibold">{w?.city}</span>
            <span className="text-white/20 text-xs">· {w?.season}</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold border text-green-400 bg-green-500/10 border-green-500/20 flex items-center gap-1">
              <Wifi className="w-2.5 h-2.5"/> LIVE · Open-Meteo
            </span>
          </div>
          {coords && (
            <p className="text-white/15 text-[10px] font-mono mt-0.5">
              {coords.lat.toFixed(5)}°N, {coords.lon.toFixed(5)}°E · Real GPS · Real weather data
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load}
            className="btn-ghost text-xs flex items-center gap-1.5 py-1.5 px-3">
            <RefreshCw className="w-3 h-3"/> Refresh
          </button>
        </div>
      </motion.div>

      {/* Hero weather card */}
      <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1 }}
        className="hud-panel p-6"
        style={{
          background: 'linear-gradient(135deg, rgba(0,212,255,0.07) 0%, rgba(2,10,5,0.92) 100%)',
          borderColor: 'rgba(0,212,255,0.2)',
        }}>
        <div className="flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-5">
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
              <WI type={w?.weekly?.[0]?.icon || 'cloud'} className="w-20 h-20 text-sky-400"/>
            </motion.div>
            <div>
              <div className="font-black text-6xl text-white font-mono leading-none">{w?.temp}°</div>
              <div className="text-sky-400 text-lg mt-1 font-semibold">{w?.condition}</div>
              <div className="text-white/30 text-sm">Feels like {w?.feels_like}°C</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {[
              { icon:Droplets,    label:'Humidity',    val:`${w?.humidity}%`,       col:'text-sky-400'    },
              { icon:Wind,        label:'Wind',        val:`${w?.wind_speed}km/h`,  col:'text-teal-400'   },
              { icon:Eye,         label:'Visibility',  val:`${w?.visibility}km`,    col:'text-purple-400' },
              { icon:Thermometer, label:'Dew Point',   val:`${w?.dew_point}°C`,     col:'text-amber-400'  },
              { icon:CloudRain,   label:'Rain Chance', val:`${w?.rain_chance}%`,    col:'text-blue-400'   },
              { icon:Sun,         label:'UV Index',    val:`${w?.uv_index}/10`,     col:'text-yellow-400' },
            ].map(({ icon:I, label, val, col }) => (
              <div key={label} className="text-center">
                <I className={`w-4 h-4 ${col} mx-auto mb-1`}/>
                <div className={`font-bold text-sm font-mono ${col}`}>{val}</div>
                <div className="text-white/20 text-xs">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Disease risk */}
      <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.18 }}
        className={`flex items-start gap-4 p-4 rounded-2xl border ${riskCls}`}>
        <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5"/>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold text-sm">Disease Risk Today:</span>
            <span className={`text-xs font-black px-2 py-0.5 rounded-full border ${riskCls}`}>
              {fa.disease_risk}
            </span>
          </div>
          <p className="text-sm text-white/55 leading-relaxed">{fa.disease_reason}</p>
          <p className="text-xs text-white/25 mt-1 font-telugu">
            {(w?.humidity || 0) > 75
              ? 'అధిక తేమ — వ్యాధి వ్యాప్తి ప్రమాదం ఎక్కువ'
              : 'తేమ సాధారణ స్థాయిలో ఉంది'}
          </p>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Farming Advice */}
        <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.24 }}
          className="hud-panel">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/5">
            <Zap className="w-4 h-4 text-amber-400"/>
            <span className="text-sm font-black text-white">AI Farming Advice</span>
            <span className="ml-auto text-[10px] text-white/20 font-telugu">వ్యవసాయ సలహా</span>
          </div>
          <div className="space-y-2.5">
            {[
              { key:'spray_window', label:'Pesticide Spray' },
              { key:'irrigation',   label:'Irrigation'      },
              { key:'harvest',      label:'Harvesting'      },
            ].map(({ key, label }) => {
              const a = fa[key]
              return (
                <div key={key}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border ${
                    a?.ok ? 'bg-green-500/6 border-green-500/15' : 'bg-red-500/6 border-red-500/15'
                  }`}>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    a?.ok ? 'bg-green-500/15' : 'bg-red-500/12'
                  }`}>
                    {a?.ok
                      ? <CheckCircle className="w-4 h-4 text-green-400"/>
                      : <XCircle    className="w-4 h-4 text-red-400"/>}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-semibold text-white/80">{label}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        a?.ok ? 'bg-green-500/15 text-green-400' : 'bg-red-500/12 text-red-400'
                      }`}>{a?.ok ? 'GO' : 'WAIT'}</span>
                    </div>
                    <p className="text-xs text-white/40 leading-relaxed">{a?.reason}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </motion.div>

        {/* Hourly Forecast */}
        <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.3 }}
          className="hud-panel">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/5">
            <Clock className="w-4 h-4 text-sky-400"/>
            <span className="text-sm font-black text-white">Today's Hourly Forecast</span>
          </div>
          {(w?.hourly?.length || 0) > 0 ? (
            <>
              <div className="grid grid-cols-6 gap-1.5">
                {w.hourly.map((h, i) => (
                  <div key={i} className="flex flex-col items-center gap-1.5 p-2 rounded-xl glass-dark hover:bg-white/4 transition">
                    <span className="text-[9px] text-white/30">{h.time}</span>
                    <WI type={h.icon} className="w-4 h-4 text-sky-400"/>
                    <span className="text-sm font-black text-white font-mono">{h.temp}°</span>
                    <span className="text-[9px] text-sky-400 font-mono">{h.rain}%</span>
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <p className="text-[9px] text-white/20 mb-2 font-mono uppercase tracking-wider">Rain probability today</p>
                <div className="flex items-end gap-1 h-10">
                  {w.hourly.map((h, i) => (
                    <div key={i} className="flex-1">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${(h.rain / 100) * 36}px` }}
                        transition={{ delay: 0.5 + i * 0.06 }}
                        className="w-full rounded-t-sm"
                        style={{
                          background: h.rain > 60
                            ? 'rgba(0,212,255,0.65)'
                            : h.rain > 30
                            ? 'rgba(0,212,255,0.35)'
                            : 'rgba(0,212,255,0.15)',
                        }}/>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-32 text-white/20 text-sm">
              Hourly data unavailable for this time zone
            </div>
          )}
        </motion.div>
      </div>

      {/* 7-day forecast */}
      {(w?.weekly?.length || 0) > 0 && (
        <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.38 }}
          className="hud-panel">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/5">
            <Calendar className="w-4 h-4 text-violet-400"/>
            <span className="text-sm font-black text-white">7-Day Forecast</span>
            <span className="ml-auto text-[10px] text-white/20">వారపు అంచనా</span>
          </div>
          <div className="grid grid-cols-7 divide-x divide-white/5">
            {w.weekly.map((d, i) => (
              <div key={i}
                className={`flex flex-col items-center gap-2 p-3 transition ${
                  i === 0 ? 'bg-sky-500/6' : 'hover:bg-white/3'
                }`}>
                <span className={`text-xs font-bold ${i === 0 ? 'text-sky-400' : 'text-white/35'}`}>
                  {d.day}
                </span>
                <WI type={d.icon} className={`w-5 h-5 ${i === 0 ? 'text-sky-400' : 'text-white/30'}`}/>
                <span className="text-xs font-black text-white font-mono">{d.high}°</span>
                <span className="text-[10px] text-white/25 font-mono">{d.low}°</span>
                <div className="flex items-center gap-0.5 text-[9px] text-sky-400/60 font-mono">
                  <Droplets className="w-2.5 h-2.5"/>
                  {d.rain}%
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
