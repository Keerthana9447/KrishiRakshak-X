import { useState, useCallback, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, ScanSearch, CheckCircle, X, RefreshCw, Camera,
         Ban, Clock, Droplets, FlaskConical, ShieldCheck, Brain } from 'lucide-react'
import toast from 'react-hot-toast'
import { detectDisease } from '../utils/api'

const SEV_COLOR = { none:'#00ff88', low:'#84cc16', medium:'#ffaa00', high:'#ff6b00', critical:'#ff2244' }
const TABS = [
  { key:'organic',    label:'🌿 Organic',    Icon:ShieldCheck },
  { key:'chemical',   label:'🧪 Chemical',   Icon:FlaskConical },
  { key:'prevention', label:'🛡️ Prevention', Icon:ShieldCheck },
]

function Ring({ value, color, label, size=72 }) {
  const r = size/2 - 8; const c = 2*Math.PI*r
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{width:size,height:size}}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6"/>
          <motion.circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="6"
            strokeLinecap="round" strokeDasharray={c}
            initial={{ strokeDashoffset:c }}
            animate={{ strokeDashoffset:c*(1-value/100) }}
            transition={{ duration:1.4, ease:'easeOut' }}
            style={{ filter:`drop-shadow(0 0 5px ${color}80)` }}/>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-black font-mono" style={{color}}>{value}%</span>
        </div>
      </div>
      <span className="text-[9px] text-white/30 font-mono uppercase">{label}</span>
    </div>
  )
}

export default function Detect() {
  const [preview,  setPreview]  = useState(null)
  const [file,     setFile]     = useState(null)
  const [loading,  setLoading]  = useState(false)
  const [result,   setResult]   = useState(null)
  const [notLeaf,  setNotLeaf]  = useState(null)
  const [tab,      setTab]      = useState('organic')
  const [cam,      setCam]      = useState(false)
  const videoRef   = useRef(null)
  const streamRef  = useRef(null)

  const analyse = useCallback(async (f) => {
    setLoading(true); setResult(null); setNotLeaf(null)
    try {
      const r = await detectDisease(f)
      if (r.is_leaf === false) {
        setNotLeaf(r.error || 'Not a plant leaf.')
        toast.error('❌ Not a plant leaf')
      } else {
        setResult(r)
        const sev = r.severity
        if (sev==='critical'||sev==='high') toast.error(`⚠️ ${r.disease} detected!`,{duration:5000})
        else if (sev==='none')              toast.success(`✅ Healthy crop detected`)
        else                               toast(`🔬 ${r.disease} — ${r.confidence}% confidence`)
      }
    } catch(e) {
      toast.error(e?.response?.data?.detail || e.message || 'Detection failed')
    }
    setLoading(false)
  }, [])

  const onDrop = useCallback((files) => {
    const f = files[0]; if (!f) return
    setFile(f); setPreview(URL.createObjectURL(f))
    setResult(null); setNotLeaf(null); analyse(f)
  }, [analyse])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept:{'image/*':['.jpg','.jpeg','.png','.webp']}, maxFiles:1
  })

  const startCam = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})
      streamRef.current=s; setCam(true)
      setTimeout(()=>{ if(videoRef.current) videoRef.current.srcObject=s },100)
    } catch { toast.error('Camera access denied') }
  }
  const capture = () => {
    const cv=document.createElement('canvas')
    cv.width=videoRef.current.videoWidth; cv.height=videoRef.current.videoHeight
    cv.getContext('2d').drawImage(videoRef.current,0,0)
    cv.toBlob(blob=>{
      const f=new File([blob],'capture.jpg',{type:'image/jpeg'})
      setFile(f); setPreview(cv.toDataURL()); setCam(false)
      streamRef.current?.getTracks().forEach(t=>t.stop()); analyse(f)
    })
  }
  const reset = () => {
    setFile(null); setPreview(null); setResult(null); setNotLeaf(null)
    streamRef.current?.getTracks().forEach(t=>t.stop()); setCam(false)
  }

  const col = result ? (SEV_COLOR[result.severity]||'#ffaa00') : '#00ff88'

  return (
    <div className="max-w-5xl space-y-4">
      <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}}>
        <div className="flex items-center gap-2 mb-1">
          <Brain className="w-5 h-5 text-green-400"/>
          <span className="text-[10px] font-mono text-white/30 uppercase tracking-widest">NEURAL NETWORK DISEASE SCANNER</span>
        </div>
        <h1 className="font-black text-2xl text-white">Disease Detection <span className="neon-green">AI</span></h1>
        <p className="text-white/30 text-sm mt-0.5 font-telugu">MLP 63→256→128→64→15 · Real neural network · Trained on PlantVillage</p>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Upload */}
        <div className="space-y-3">
          {!cam ? (
            <>
              {!preview ? (
                <div {...getRootProps()} className={`upload-zone min-h-60 flex flex-col items-center justify-center ${isDragActive?'active':''}`}>
                  <input {...getInputProps()}/>
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 border border-green-500/30"
                    style={{background:'rgba(0,255,136,0.08)'}}>
                    <Upload className="w-6 h-6 text-green-400"/>
                  </div>
                  <p className="text-white font-bold mb-1">{isDragActive?'Drop leaf image!':'Upload Leaf Photo'}</p>
                  <p className="text-white/30 text-sm">Drag & drop or click to browse</p>
                  <p className="text-green-600 text-xs mt-2 font-mono">JPG · PNG · WEBP · MAX 10MB</p>
                </div>
              ) : (
                <div className="relative rounded-2xl overflow-hidden border border-white/8">
                  <img src={preview} alt="Leaf" className="w-full h-60 object-cover"/>
                  {loading && (
                    <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-3">
                      <div className="relative">
                        <div className="w-14 h-14 border-2 border-green-800 rounded-full"/>
                        <motion.div className="absolute inset-0 border-2 border-green-400 rounded-full border-t-transparent"
                          animate={{rotate:360}} transition={{duration:0.8,repeat:Infinity,ease:'linear'}}/>
                        <ScanSearch className="absolute inset-0 m-auto w-5 h-5 text-green-400"/>
                      </div>
                      <div className="text-center">
                        <p className="text-white text-sm font-bold">Neural Network Analyzing…</p>
                        <p className="text-green-500/60 text-xs font-mono mt-0.5">MLP · 63 features · 15 classes</p>
                      </div>
                      <div className="scan-line"/>
                    </div>
                  )}
                  <button onClick={reset} className="absolute top-2 right-2 w-7 h-7 bg-black/70 rounded-full flex items-center justify-center text-white/60 hover:text-white">
                    <X className="w-3.5 h-3.5"/>
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <button onClick={startCam} className="btn-ghost flex-1 flex items-center justify-center gap-2 py-2.5 text-sm">
                  <Camera className="w-4 h-4"/> Live Camera
                </button>
                {file && !loading && (
                  <button onClick={()=>analyse(file)} className="btn-primary flex-1 flex items-center justify-center gap-2 py-2.5">
                    <RefreshCw className="w-4 h-4"/> Re-scan
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-2xl overflow-hidden border border-white/8">
              <video ref={videoRef} autoPlay playsInline className="w-full h-60 object-cover"/>
              <div className="p-3 flex gap-2" style={{background:'rgba(0,0,0,0.6)'}}>
                <button onClick={capture} className="btn-primary flex-1 py-2.5 flex items-center justify-center gap-2 text-sm">
                  <Camera className="w-4 h-4"/> Capture
                </button>
                <button onClick={()=>{setCam(false);streamRef.current?.getTracks().forEach(t=>t.stop())}}
                  className="btn-ghost px-4 text-sm">Cancel</button>
              </div>
            </div>
          )}

          {/* Tips */}
          <div className="hud-panel text-xs space-y-1">
            <p className="font-bold text-white/50 mb-1.5">📸 Scanning Tips</p>
            {['Clear close-up of single leaf with symptoms','Good natural lighting — avoid flash','Focus on affected area','Walls, people, objects will be rejected'].map((t,i)=>(
              <p key={i} className="text-white/25">• {t}</p>
            ))}
          </div>
        </div>

        {/* Results */}
        <AnimatePresence mode="wait">

          {!result && !loading && !notLeaf && (
            <motion.div key="empty" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
              className="hud-panel flex flex-col items-center justify-center text-center min-h-60 gap-3">
              <ScanSearch className="w-12 h-12 text-green-900"/>
              <p className="text-white/20 font-bold">Upload a leaf image</p>
              <p className="text-white/15 text-sm">Neural network results appear here</p>
              <p className="text-[10px] font-mono text-green-800">MLP 256→128→64 READY</p>
            </motion.div>
          )}

          {notLeaf && !loading && (
            <motion.div key="notleaf" initial={{opacity:0,scale:0.96}} animate={{opacity:1,scale:1}} exit={{opacity:0}}
              className="hud-panel flex flex-col items-center justify-center text-center gap-4 min-h-60"
              style={{borderColor:'rgba(255,34,68,0.3)'}}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{background:'rgba(255,34,68,0.12)',border:'1px solid rgba(255,34,68,0.3)'}}>
                <Ban className="w-7 h-7 text-red-400"/>
              </div>
              <div>
                <h3 className="font-black text-xl neon-red mb-1">Not a Plant Leaf</h3>
                <p className="text-white/40 text-sm max-w-xs">{notLeaf}</p>
              </div>
              <button onClick={reset} className="btn-primary flex items-center gap-2 text-sm">
                <RefreshCw className="w-4 h-4"/> Try Again
              </button>
            </motion.div>
          )}

          {result && (
            <motion.div key="result" initial={{opacity:0,x:12}} animate={{opacity:1,x:0}} className="space-y-3">
              {/* Main result */}
              <div className="hud-panel" style={{borderColor:`${col}30`, boxShadow:`0 0 30px ${col}10`}}>
                <div className="flex items-start gap-3 mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2 h-2 rounded-full" style={{background:col}}/>
                      <span className="text-[10px] text-white/30 font-mono">{result.crop?.toUpperCase()}</span>
                      {result.severity==='critical' && (
                        <span className="text-[9px] bg-red-500/20 text-red-400 border border-red-500/25 px-2 py-0.5 rounded-full font-black animate-pulse">CRITICAL</span>
                      )}
                    </div>
                    <h2 className="font-black text-xl text-white mb-0.5">{result.disease}</h2>
                    <p className="text-xs font-mono mb-2" style={{color:col}}>{result.disease_te}</p>
                    {result.description && <p className="text-white/35 text-xs leading-relaxed">{result.description}</p>}
                  </div>
                </div>

                <div className="flex gap-4 justify-center mb-4">
                  <Ring value={result.spread_risk}  color={col}       label="Spread" size={70}/>
                  <Ring value={result.severity_pct} color={col}       label="Severity" size={70}/>
                  <Ring value={result.confidence}   color="#00ff88"   label="Confidence" size={70}/>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="glass-dark p-2 rounded-xl">
                    <p className="text-white/25 mb-0.5">Pathogen</p>
                    <p className="text-white/60 italic text-[11px]">{result.pathogen}</p>
                  </div>
                  <div className="glass-dark p-2 rounded-xl">
                    <p className="text-white/25 mb-0.5 flex items-center gap-1"><Clock className="w-3 h-3"/> Recovery</p>
                    <p className="text-white/60 font-mono">{result.recovery_days}</p>
                  </div>
                </div>

                {result.ai_risk && (
                  <div className="mt-2 text-[10px] font-mono p-2 rounded-lg text-center font-bold"
                    style={{background:`${col}10`,color:col,border:`1px solid ${col}20`}}>
                    AI RISK LEVEL: {result.ai_risk}
                  </div>
                )}
              </div>

              {/* Healthy */}
              {result.severity==='none' && (
                <motion.div initial={{scale:0.96}} animate={{scale:1}}
                  className="hud-panel text-center py-5"
                  style={{borderColor:'rgba(0,255,136,0.3)',boxShadow:'0 0 30px rgba(0,255,136,0.1)'}}>
                  <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-2"/>
                  <h3 className="font-black text-lg neon-green">Crop is Healthy! 🌱</h3>
                  <p className="text-white/30 text-sm mt-1">No disease detected. Re-scan in 7–10 days.</p>
                </motion.div>
              )}

              {/* Treatment tabs */}
              {result.severity!=='none' && (
                <div className="hud-panel">
                  <div className="flex gap-1 mb-3 p-1 bg-white/3 rounded-xl">
                    {TABS.map(t=>(
                      <button key={t.key} onClick={()=>setTab(t.key)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${tab===t.key?'bg-green-500/20 text-green-400 border border-green-500/25':'text-white/30 hover:text-white/60'}`}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.div key={tab} initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} exit={{opacity:0}} className="space-y-2">
                      {(result[tab]||[]).map((item,i)=>(
                        <motion.div key={i} initial={{opacity:0,x:-6}} animate={{opacity:1,x:0}} transition={{delay:i*0.05}}
                          className="flex items-start gap-2.5 text-sm">
                          <div className="w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-black flex-shrink-0 mt-0.5"
                            style={{background:'rgba(0,255,136,0.1)',border:'1px solid rgba(0,255,136,0.2)',color:'#00ff88'}}>
                            {i+1}
                          </div>
                          <span className="text-white/55 leading-relaxed text-xs">{item}</span>
                        </motion.div>
                      ))}
                      {!(result[tab]?.length) && <p className="text-white/20 text-xs italic">No {tab} treatment needed.</p>}
                    </motion.div>
                  </AnimatePresence>
                  {(result.fertilizer||result.irrigation) && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {result.fertilizer && <div className="glass-dark p-2 rounded-xl"><p className="text-[9px] text-white/25 mb-0.5">🌱 Fertilizer</p><p className="text-xs text-white/50">{result.fertilizer}</p></div>}
                      {result.irrigation && <div className="glass-dark p-2 rounded-xl"><p className="text-[9px] text-white/25 mb-0.5"><Droplets className="w-3 h-3 inline"/> Irrigation</p><p className="text-xs text-white/50">{result.irrigation}</p></div>}
                    </div>
                  )}
                </div>
              )}

              <button onClick={reset} className="w-full btn-ghost text-sm flex items-center justify-center gap-2 py-2.5">
                <RefreshCw className="w-4 h-4"/> Scan Another Leaf
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
