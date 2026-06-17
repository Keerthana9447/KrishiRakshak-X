import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { TrendingUp, RefreshCw, BarChart2 } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'
import { getYield, getCrops } from '../utils/api'
import toast from 'react-hot-toast'

const TOOLTIP_STYLE = { background:'#051a0d', border:'1px solid rgba(0,255,136,0.2)', color:'#e2f5eb', fontSize:11, fontFamily:'JetBrains Mono' }

export default function Yield() {
  const [result,  setResult]  = useState(null)
  const [crops,   setCrops]   = useState([])
  const [loading, setLoading] = useState(false)
  const [form,    setForm]    = useState({ crop:'Tomato', area_ha:1, health_score:80, disease_pressure:20 })

  useEffect(()=>{ getCrops().then(d=>setCrops(d.crops||[])).catch(()=>{}) },[])

  const run = async () => {
    setLoading(true)
    try {
      const r = await getYield(form.crop, form.area_ha, form.health_score, form.disease_pressure)
      setResult(r)
    } catch(e) { toast.error('Yield prediction failed') }
    setLoading(false)
  }

  useEffect(() => { run() }, [])

  const fmtCurrency = (v) => v >= 100000 ? `₹${(v/100000).toFixed(1)}L` : `₹${(v/1000).toFixed(0)}K`

  return (
    <div className="max-w-5xl space-y-4">
      <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}}>
        <h1 className="font-black text-2xl text-white">AI Yield <span className="neon-green">Forecaster</span></h1>
        <p className="text-white/30 text-sm mt-0.5">ML-powered yield prediction · Profit analysis · 6-month forecast</p>
      </motion.div>

      {/* Config form */}
      <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:0.1}}
        className="hud-panel">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Crop */}
          <div>
            <label className="text-[10px] font-mono text-white/30 uppercase mb-1.5 block">Crop</label>
            <select value={form.crop} onChange={e=>setForm(f=>({...f,crop:e.target.value}))}
              className="w-full glass-dark rounded-xl px-3 py-2.5 text-sm text-white border-white/8 focus:outline-none focus:border-green-500/50 bg-transparent">
              {(crops.length?crops:['Tomato','Rice','Corn','Potato','Wheat','Cotton','Chilli','Groundnut']).map(c=>(
                <option key={c} value={c} style={{background:'#051a0d'}}>{c}</option>
              ))}
            </select>
          </div>
          {/* Area */}
          <div>
            <label className="text-[10px] font-mono text-white/30 uppercase mb-1.5 block">Area (ha)</label>
            <input type="number" min="0.1" max="100" step="0.5" value={form.area_ha}
              onChange={e=>setForm(f=>({...f,area_ha:parseFloat(e.target.value)||1}))}
              className="w-full glass-dark rounded-xl px-3 py-2.5 text-sm text-white border border-white/8 focus:outline-none focus:border-green-500/50 bg-transparent font-mono"/>
          </div>
          {/* Health */}
          <div>
            <label className="text-[10px] font-mono text-white/30 uppercase mb-1.5 block">Health Score: {form.health_score}%</label>
            <input type="range" min="10" max="100" value={form.health_score}
              onChange={e=>setForm(f=>({...f,health_score:parseInt(e.target.value)}))}
              className="w-full accent-green-400"/>
          </div>
          {/* Disease pressure */}
          <div>
            <label className="text-[10px] font-mono text-white/30 uppercase mb-1.5 block">Disease Pressure: {form.disease_pressure}%</label>
            <input type="range" min="0" max="90" value={form.disease_pressure}
              onChange={e=>setForm(f=>({...f,disease_pressure:parseInt(e.target.value)}))}
              className="w-full accent-orange-400"/>
          </div>
        </div>
        <button onClick={run} disabled={loading}
          className="btn-primary mt-4 flex items-center gap-2 text-sm px-6 py-2.5 disabled:opacity-50">
          {loading?<RefreshCw className="w-4 h-4 animate-spin"/>:<TrendingUp className="w-4 h-4"/>}
          {loading?'Predicting…':'Run AI Forecast'}
        </button>
      </motion.div>

      {result && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label:'Predicted Yield',  val:`${result.yield_t_ha} t/ha`,  color:'#00ff88' },
              { label:'Est. Revenue',     val:fmtCurrency(result.revenue),   color:'#00d4ff' },
              { label:'Est. Profit',      val:fmtCurrency(result.profit),    color:result.profit>0?'#00ff88':'#ff2244' },
              { label:'ROI',              val:`${result.roi_pct}%`,           color:result.roi_pct>20?'#00ff88':'#ffaa00' },
            ].map(({label,val,color},i)=>(
              <motion.div key={label} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*0.06}}
                className="hud-panel text-center py-4">
                <div className="text-xs text-white/30 font-mono mb-1">{label}</div>
                <div className="text-2xl font-black font-mono" style={{color}}>{val}</div>
              </motion.div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid md:grid-cols-2 gap-4">
            {/* Revenue forecast */}
            <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:0.2}} className="hud-panel">
              <div className="text-sm font-black text-white mb-4">📈 6-Month Revenue Forecast</div>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={result.forecast}>
                  <XAxis dataKey="month" tickFormatter={v=>`M${v}`} tick={{fill:'rgba(255,255,255,0.25)',fontSize:10,fontFamily:'JetBrains Mono'}}/>
                  <YAxis tickFormatter={v=>`₹${v/1000}K`} tick={{fill:'rgba(255,255,255,0.25)',fontSize:10,fontFamily:'JetBrains Mono'}}/>
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={v=>[`₹${v.toLocaleString()}`,'Revenue']}/>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00ff88" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#00ff88" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="revenue" stroke="#00ff88" strokeWidth={2}
                    fill="url(#revenueGrad)" dot={{fill:'#00ff88',r:3}}/>
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Yield by month */}
            <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:0.25}} className="hud-panel">
              <div className="text-sm font-black text-white mb-4">🌾 Yield Trend (t/ha)</div>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={result.forecast}>
                  <XAxis dataKey="month" tickFormatter={v=>`M${v}`} tick={{fill:'rgba(255,255,255,0.25)',fontSize:10,fontFamily:'JetBrains Mono'}}/>
                  <YAxis tick={{fill:'rgba(255,255,255,0.25)',fontSize:10,fontFamily:'JetBrains Mono'}}/>
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={v=>[`${v} t/ha`,'Yield']}/>
                  <Bar dataKey="yield" fill="#00d4ff" radius={[4,4,0,0]} opacity={0.8}/>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          </div>

          {/* AI Recommendation */}
          <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:0.3}}
            className="hud-panel" style={{borderColor:'rgba(0,255,136,0.2)'}}>
            <div className="flex items-center gap-2 mb-2">
              <BarChart2 className="w-4 h-4 text-green-400"/>
              <span className="text-sm font-black text-white">AI Recommendation</span>
            </div>
            <p className="text-white/60 text-sm leading-relaxed">{result.recommendation}</p>
            <div className="mt-3 grid grid-cols-3 gap-3 text-xs text-center">
              {[
                ['Market Price',  `₹${result.market_price}/kg`,   '#00ff88'],
                ['Days to Harvest',`${result.days_to_harvest}d`,  '#ffaa00'],
                ['Risk Level',    `${result.risk_pct}%`,          result.risk_pct>60?'#ff2244':'#ffaa00'],
              ].map(([k,v,c])=>(
                <div key={k} className="glass-dark p-2 rounded-xl">
                  <div className="text-white/25 mb-0.5">{k}</div>
                  <div className="font-black font-mono" style={{color:c}}>{v}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </div>
  )
}
