import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { History as HistoryIcon, Trash2, RefreshCw, CheckCircle, AlertTriangle } from 'lucide-react'
import { getHistory, clearHistory } from '../utils/api'
import toast from 'react-hot-toast'

const SEV_COL = { none:'#00ff88', low:'#84cc16', medium:'#ffaa00', high:'#ff6b00', critical:'#ff2244' }

export default function History() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try { setHistory(await getHistory()) } catch { toast.error('Could not load history') }
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  const clear = async () => {
    if (!confirm('Clear all scan history?')) return
    try { await clearHistory(); setHistory([]); toast.success('History cleared') }
    catch { toast.error('Could not clear history') }
  }

  return (
    <div className="max-w-4xl space-y-4">
      <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}}
        className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-black text-2xl text-white flex items-center gap-2">
            <HistoryIcon className="w-6 h-6 text-green-400"/> Scan Archive
          </h1>
          <p className="text-white/30 text-sm mt-0.5">{history.length} neural network scans · Sorted newest first</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn-ghost flex items-center gap-2 text-sm py-2">
            <RefreshCw className={`w-3.5 h-3.5 ${loading?'animate-spin':''}`}/> Refresh
          </button>
          {history.length > 0 && (
            <button onClick={clear}
              className="flex items-center gap-2 text-sm py-2 px-4 rounded-xl border border-red-800/40 text-red-400 hover:bg-red-900/15 transition">
              <Trash2 className="w-3.5 h-3.5"/> Clear All
            </button>
          )}
        </div>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <RefreshCw className="w-6 h-6 text-green-400 animate-spin"/>
        </div>
      ) : history.length === 0 ? (
        <motion.div initial={{opacity:0}} animate={{opacity:1}}
          className="hud-panel flex flex-col items-center justify-center py-16 text-center">
          <HistoryIcon className="w-12 h-12 text-green-900 mb-4"/>
          <p className="text-white/25 font-bold">No scans yet</p>
          <p className="text-white/15 text-sm mt-1">Use Disease Detection AI to scan your crops</p>
        </motion.div>
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence>
            {history.map((h, i) => {
              const col = SEV_COL[h.severity] || '#ffaa00'
              const isHealthy = h.severity === 'none'
              return (
                <motion.div key={h.id || i}
                  initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:i*0.03}}
                  className="hud-panel flex items-center gap-4 py-3"
                  style={{borderColor:`${col}18`}}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{background:`${col}12`,border:`1px solid ${col}25`}}>
                    {isHealthy
                      ? <CheckCircle className="w-5 h-5" style={{color:col}}/>
                      : <AlertTriangle className="w-5 h-5" style={{color:col}}/>
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white text-sm truncate">{h.disease}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-black uppercase"
                        style={{background:`${col}15`,color:col,border:`1px solid ${col}25`}}>
                        {h.severity}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap text-xs">
                      <span className="text-white/30">{h.crop}</span>
                      <span className="text-white/20 font-mono">{new Date(h.ts).toLocaleString()}</span>
                      <span className="text-white/20 text-[10px]">{h.file}</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-lg font-black font-mono" style={{color:col}}>{h.confidence}%</div>
                    <div className="text-[9px] text-white/20">confidence</div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
