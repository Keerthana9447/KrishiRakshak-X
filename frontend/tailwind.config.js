export default {
  content:['./index.html','./src/**/*.{js,jsx}'],
  theme:{ extend:{
    colors:{
      cyber:{ 50:'#f0fff4',400:'#4ade80',500:'#22c55e',600:'#16a34a',900:'#14532d',950:'#052e16' },
      neon:{ green:'#00ff88', blue:'#00d4ff', orange:'#ff6b00', red:'#ff2244', purple:'#9d4edd' },
    },
    fontFamily:{ display:['Inter','system-ui','sans-serif'], mono:['JetBrains Mono','monospace'] },
    animation:{
      'pulse-slow':'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
      'spin-slow':'spin 8s linear infinite',
      'gradient':'gradient 6s ease infinite',
      'scan':'scanLine 2s linear infinite',
      'float':'float 4s ease-in-out infinite',
      'glow':'glow 2s ease-in-out infinite',
    },
    keyframes:{
      gradient:{'0%,100%':{backgroundPosition:'0% 50%'},'50%':{backgroundPosition:'100% 50%'}},
      scanLine:{'0%':{top:'0%',opacity:0},'10%':{opacity:1},'90%':{opacity:1},'100%':{top:'100%',opacity:0}},
      float:{'0%,100%':{transform:'translateY(0px)'},'50%':{transform:'translateY(-8px)'}},
      glow:{'0%,100%':{boxShadow:'0 0 20px rgba(0,255,136,0.3)'},'50%':{boxShadow:'0 0 40px rgba(0,255,136,0.7)'}},
    },
  }},
  plugins:[],
}
