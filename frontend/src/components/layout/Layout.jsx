import { useState } from 'react'
import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Leaf, ScanSearch, AlertTriangle, CloudLightning, TrendingUp,
         MessageSquare, Satellite, History, Menu, X, Zap, Wifi } from 'lucide-react'

const NAV = [
  { to:'/',          icon:Leaf,           label:'War Room',   sub:'Farm AI Hub' },
  { to:'/detect',    icon:ScanSearch,     label:'Disease AI', sub:'Neural Scanner' },
  { to:'/threats',   icon:AlertTriangle,  label:'Threats',    sub:'AI Intelligence' },
  { to:'/satellite', icon:Satellite,      label:'Satellite',  sub:'NDVI Vision' },
  { to:'/climate',   icon:CloudLightning, label:'Climate',    sub:'Simulation Engine' },
  { to:'/yield',     icon:TrendingUp,     label:'Yield AI',   sub:'Forecaster' },
  { to:'/assistant', icon:MessageSquare,  label:'Jarvis AI',  sub:'Voice Assistant' },
  { to:'/history',   icon:History,        label:'History',    sub:'Scan Archive' },
]

export default function Layout() {
  const [open, setOpen] = useState(false)
  const location        = useLocation()

  return (
    <div className="flex h-screen cyber-bg overflow-hidden">

      {/* Sidebar — desktop */}
      <aside className="hidden lg:flex flex-col w-56 flex-shrink-0 border-r border-white/5 p-4 gap-1"
        style={{ background:'rgba(2,10,5,0.8)', backdropFilter:'blur(20px)' }}>
        <Logo />
        <div className="h-px bg-white/5 my-3"/>
        <nav className="flex-1 flex flex-col gap-0.5">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to==='/'} onClick={()=>setOpen(false)}
              className={({isActive})=>`nav-item ${isActive?'active':''}`}>
              <n.icon className="w-4 h-4 flex-shrink-0"/>
              <div>
                <div className="text-xs font-semibold leading-tight">{n.label}</div>
                <div className="text-[10px] opacity-40 leading-tight">{n.sub}</div>
              </div>
            </NavLink>
          ))}
        </nav>
        <SystemStatus/>
      </aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 bg-black/70 z-40 lg:hidden"
              initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
              onClick={()=>setOpen(false)}/>
            <motion.aside className="fixed left-0 top-0 bottom-0 w-60 z-50 border-r border-white/5 p-4 flex flex-col gap-1 lg:hidden"
              style={{background:'rgba(2,10,5,0.95)',backdropFilter:'blur(20px)'}}
              initial={{x:-260}} animate={{x:0}} exit={{x:-260}}
              transition={{type:'spring',damping:28}}>
              <div className="flex items-center justify-between mb-3">
                <Logo/>
                <button onClick={()=>setOpen(false)} className="text-white/40 hover:text-white p-1">
                  <X className="w-5 h-5"/>
                </button>
              </div>
              <nav className="flex-1 flex flex-col gap-0.5">
                {NAV.map(n=>(
                  <NavLink key={n.to} to={n.to} end={n.to==='/'} onClick={()=>setOpen(false)}
                    className={({isActive})=>`nav-item ${isActive?'active':''}`}>
                    <n.icon className="w-4 h-4"/><span className="text-xs font-medium">{n.label}</span>
                  </NavLink>
                ))}
              </nav>
              <SystemStatus/>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile topbar */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-white/5"
          style={{background:'rgba(2,10,5,0.9)'}}>
          <button onClick={()=>setOpen(true)} className="text-white/50 hover:text-white">
            <Menu className="w-5 h-5"/>
          </button>
          <Logo compact/>
        </header>

        <div className="flex-1 overflow-y-auto p-4 lg:p-6">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname}
              initial={{opacity:0,y:6}} animate={{opacity:1,y:0}}
              exit={{opacity:0}} transition={{duration:0.15}}>
              <Outlet/>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}

function Logo({ compact }) {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 relative"
        style={{background:'linear-gradient(135deg,#00ff88,#00c96e)'}}>
        <Leaf className="w-4 h-4 text-black"/>
        <div className="absolute inset-0 rounded-xl animate-glow opacity-50"/>
      </div>
      {!compact && (
        <div>
          <div className="text-sm font-black text-white leading-tight tracking-tight">
            KrishiRakshak <span className="neon-green">X</span>
          </div>
          <div className="text-[10px] text-white/30 leading-tight">AI Farm War Room</div>
        </div>
      )}
    </div>
  )
}

function SystemStatus() {
  return (
    <div className="hud-panel mt-2">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"/>
        <span className="text-[10px] text-white/40 font-mono">SYSTEM ONLINE</span>
      </div>
      <div className="space-y-1.5">
        {[
          {label:'Neural Net',  val:'MLP 256→128→64', color:'#00ff88'},
          {label:'Groq AI',     val:'gpt-oss-20b',    color:'#00d4ff'},
          {label:'Farm Twin',   val:'16 Sectors',     color:'#00ff88'},
        ].map(({label,val,color})=>(
          <div key={label} className="flex items-center justify-between">
            <span className="text-[9px] text-white/30">{label}</span>
            <span className="text-[9px] font-mono" style={{color}}>{val}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
