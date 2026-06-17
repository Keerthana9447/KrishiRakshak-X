import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Mic, MicOff, Bot, User, Loader, Zap, Globe, Volume2 } from 'lucide-react'
import { chat } from '../utils/api'
import AICore from '../components/ui/AICore'

const LANG_OPTIONS = [
  { value:'en', label:'English',  flag:'🇬🇧' },
  { value:'hi', label:'हिंदी',    flag:'🇮🇳' },
  { value:'te', label:'తెలుగు',   flag:'🌿' },
]

const QUICK_CMDS = {
  en: ['Show critical sectors','Predict disease risk','Optimize irrigation','Generate farm report','What fertilizer for tomatoes?','Emergency protocol'],
  hi: ['खेत की रिपोर्ट दिखाएं','रोग जोखिम बताएं','टमाटर के लिए खाद'],
  te: ['క్రిటికల్ సెక్టార్లు చూపు','వ్యాధి ప్రమాదం అంచనా వేయి','ఎరువుల సలహా'],
}

const WELCOME = {
  en: `🌿 **Namaste! I'm KrishiRakshak X — AI Farm Intelligence.**\n\nI'm powered by **Groq AI (openai/gpt-oss-20b)** — ultra-fast inference for real-time farming decisions.\n\n**Voice Commands:** Click the 🎤 mic and speak naturally\n**Languages:** English · हिंदी · తెలుగు\n\nAsk me anything: disease outbreaks, irrigation, fertilizers, yield forecasting, or emergency farm decisions.`,
  hi: `🌿 **नमस्ते! मैं KrishiRakshak X AI हूं।**\n\n**Groq AI (openai/gpt-oss-20b)** से संचालित — रियल-टाइम कृषि निर्णयों के लिए।\n\nखेत, रोग, खाद, सिंचाई के बारे में पूछें!`,
  te: `🌿 **నమస్కారం! నేను KrishiRakshak X AI ని.**\n\n**Groq AI (openai/gpt-oss-20b)** ద్వారా — రియల్-టైమ్ వ్యవసాయ నిర్ణయాలు.\n\nపంట, వ్యాధి, ఎరువులు గురించి అడగండి!`,
}

function renderMd(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color:#e2f5eb;font-weight:700">$1</strong>')
    .replace(/^#{1,3}\s+(.+)$/gm, '<span style="color:#00ff88;font-weight:800;font-size:0.9rem;display:block;margin:8px 0 4px">$1</span>')
    .replace(/^[-*]\s(.+)$/gm, '<span style="display:block;padding-left:12px;color:rgba(226,245,235,0.6)">• $1</span>')
    .replace(/`([^`]+)`/g, '<code style="background:rgba(0,255,136,0.1);color:#00ff88;padding:1px 5px;border-radius:4px;font-family:JetBrains Mono,monospace;font-size:0.8em">$1</code>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>')
}

function Bubble({ msg }) {
  const isBot = msg.role === 'assistant'
  return (
    <motion.div initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
      className={`flex gap-3 ${isBot ? '' : 'flex-row-reverse'}`}>
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
        isBot ? 'border border-green-700/40' : 'border border-white/10'
      }`} style={{ background: isBot ? 'rgba(0,255,136,0.1)' : 'rgba(255,255,255,0.06)' }}>
        {isBot ? <Bot className="w-4 h-4 text-green-400"/> : <User className="w-4 h-4 text-white/50"/>}
      </div>
      <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        isBot
          ? 'rounded-tl-none border border-green-800/20'
          : 'rounded-tr-none border border-white/8'
      }`} style={{
        background: isBot ? 'rgba(0,20,10,0.8)' : 'rgba(255,255,255,0.05)',
        color: 'rgba(226,245,235,0.75)',
      }}>
        <div dangerouslySetInnerHTML={{ __html: renderMd(msg.content) }}/>
        {msg.model && (
          <div className="mt-1.5 text-[9px] font-mono text-white/20 flex items-center gap-1">
            <Zap className="w-2.5 h-2.5 text-green-600"/>
            {msg.model} · {msg.tokens || 0} tokens
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default function Assistant() {
  const [msgs,    setMsgs]    = useState([{ role:'assistant', content:WELCOME.en, model:'openai/gpt-oss-20b' }])
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)
  const [lang,    setLang]    = useState('en')
  const [isVoice, setIsVoice] = useState(false)
  const [voiceActive, setVoiceActive] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const bottomRef = useRef(null)
  const recognRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior:'smooth' })
  }, [msgs, loading])

  const changeLang = (l) => {
    setLang(l)
    setMsgs([{ role:'assistant', content:WELCOME[l] || WELCOME.en, model:'openai/gpt-oss-20b' }])
  }

  const sendMsg = useCallback(async (text) => {
    const msg = (text || input).trim()
    if (!msg) return
    setInput('')
    setMsgs(prev => [...prev, { role:'user', content:msg }])
    setLoading(true)
    try {
      const r = await chat(msg, lang)
      setMsgs(prev => [...prev, {
        role:'assistant',
        content: r.response,
        model: r.model || 'openai/gpt-oss-20b',
        tokens: r.tokens,
      }])
      // Text-to-speech
      if (isVoice && window.speechSynthesis) {
        const plain = r.response.replace(/\*\*/g,'').replace(/#{1,3}/g,'').replace(/\n/g,' ')
        const utt = new SpeechSynthesisUtterance(plain.slice(0, 300))
        utt.lang = lang === 'hi' ? 'hi-IN' : lang === 'te' ? 'te-IN' : 'en-US'
        utt.rate = 0.9; utt.pitch = 1.0
        setSpeaking(true)
        utt.onend = () => setSpeaking(false)
        window.speechSynthesis.speak(utt)
      }
    } catch(e) {
      setMsgs(prev => [...prev, {
        role:'assistant',
        content:'⚠️ Connection error. Make sure the backend is running.\n\n**Offline mode:** I can still help with basic farming questions.',
        model:'offline',
      }])
    }
    setLoading(false)
  }, [input, lang, isVoice])

  // Voice recognition
  const toggleVoice = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      alert('Voice recognition not supported in this browser. Use Chrome.')
      return
    }

    if (voiceActive) {
      recognRef.current?.stop()
      setVoiceActive(false)
      return
    }

    const recog = new SR()
    recog.lang = lang === 'hi' ? 'hi-IN' : lang === 'te' ? 'te-IN' : 'en-US'
    recog.continuous = false
    recog.interimResults = false

    recog.onstart  = () => setVoiceActive(true)
    recog.onend    = () => setVoiceActive(false)
    recog.onerror  = () => setVoiceActive(false)
    recog.onresult = (e) => {
      const t = e.results[0][0].transcript
      setInput(t)
      setTimeout(() => sendMsg(t), 200)
    }
    recog.start()
    recognRef.current = recog
  }, [voiceActive, lang, sendMsg])

  const isAlert = msgs.some(m => m.content.includes('CRITICAL') || m.content.includes('critical'))

  return (
    <div className="max-w-4xl flex flex-col" style={{ height:'calc(100vh - 8rem)' }}>
      {/* Header */}
      <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
        className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-4">
          <AICore size={70} status={isAlert?'alert':'monitoring'} threatLevel={30}/>
          <div>
            <h1 className="font-black text-2xl text-white">
              Jarvis <span className="neon-green">AI</span>
            </h1>
            <div className="text-[10px] font-mono text-white/30 mt-0.5">
              Model: <span className="text-green-400">openai/gpt-oss-20b</span> via Groq
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"/>
              <span className="text-[10px] text-white/25">Ultra-fast AI inference · Multilingual</span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Language */}
          <div className="flex gap-1 glass-dark rounded-xl p-1">
            {LANG_OPTIONS.map(l => (
              <button key={l.value} onClick={() => changeLang(l.value)}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  lang===l.value ? 'bg-green-500/20 text-green-400 border border-green-500/25' : 'text-white/30 hover:text-white/60'
                }`}>
                {l.flag} {l.label}
              </button>
            ))}
          </div>
          {/* Voice mode toggle */}
          <button onClick={() => setIsVoice(v => !v)}
            className={`btn-ghost flex items-center gap-1.5 text-xs py-2 px-3 ${isVoice ? 'border-green-500/40 text-green-400' : ''}`}>
            <Volume2 className="w-3.5 h-3.5"/> {isVoice ? 'Voice On' : 'Voice Off'}
          </button>
        </div>
      </motion.div>

      {/* Quick commands */}
      <div className="flex flex-wrap gap-2 mb-3">
        {(QUICK_CMDS[lang] || QUICK_CMDS.en).map((q, i) => (
          <button key={i} onClick={() => sendMsg(q)}
            className="text-xs px-3 py-1.5 rounded-full border border-green-800/40 text-green-600 hover:bg-green-900/30 hover:text-green-400 hover:border-green-500/40 transition-all font-mono">
            {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 hud-panel p-4 mb-3">
        <AnimatePresence initial={false}>
          {msgs.map((m, i) => <Bubble key={i} msg={m}/>)}
          {loading && (
            <motion.div key="typing" initial={{ opacity:0 }} animate={{ opacity:1 }}
              className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-green-500/10 border border-green-700/40 flex items-center justify-center">
                <Bot className="w-4 h-4 text-green-400"/>
              </div>
              <div className="glass-dark rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-2">
                <Loader className="w-4 h-4 text-green-400 animate-spin"/>
                <span className="text-xs text-white/40 font-mono">gpt-oss-20b thinking…</span>
                <div className="flex gap-1 ml-1">
                  {[0,1,2].map(i => (
                    <motion.div key={i} className="w-1 h-1 rounded-full bg-green-400"
                      animate={{ scale:[1,1.5,1] }}
                      transition={{ duration:0.6, repeat:Infinity, delay:i*0.15 }}/>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          {speaking && (
            <motion.div key="speaking" initial={{ opacity:0 }} animate={{ opacity:1 }}
              className="text-[10px] text-green-500/50 font-mono flex items-center gap-1.5 pl-11">
              <Volume2 className="w-3 h-3 animate-pulse"/> Speaking…
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={bottomRef}/>
      </div>

      {/* Input bar */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key==='Enter' && !e.shiftKey && sendMsg()}
            placeholder={
              lang==='te' ? 'మీ ప్రశ్న టైప్ చేయండి…' :
              lang==='hi' ? 'अपना सवाल टाइप करें…' :
              'Ask about diseases, irrigation, fertilizers, threats…'
            }
            className="w-full glass-dark rounded-xl px-4 py-3 pr-12 text-sm text-white placeholder:text-white/20 border border-white/6 focus:outline-none focus:border-green-600/50 transition font-mono"
          />
          {input && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-white/20 font-mono">
              ↵
            </div>
          )}
        </div>

        {/* Voice button */}
        <button onClick={toggleVoice}
          className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all border ${
            voiceActive
              ? 'bg-red-500/20 border-red-500/40 text-red-400 animate-pulse'
              : 'btn-ghost border-white/8'
          }`}>
          {voiceActive ? <MicOff className="w-4 h-4"/> : <Mic className="w-4 h-4"/>}
        </button>

        {/* Send */}
        <button onClick={() => sendMsg()} disabled={!input.trim() || loading}
          className="btn-primary w-12 h-12 flex items-center justify-center rounded-xl disabled:opacity-40 disabled:cursor-not-allowed">
          <Send className="w-4 h-4"/>
        </button>
      </div>

      {/* Voice status */}
      {voiceActive && (
        <motion.div initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }}
          className="text-center mt-2 text-xs text-red-400 font-mono flex items-center justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse"/>
          Listening… speak your command
        </motion.div>
      )}
    </div>
  )
}
