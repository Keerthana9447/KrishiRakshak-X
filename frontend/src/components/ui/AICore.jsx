import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'

export default function AICore({ size = 120, status = 'monitoring', threatLevel = 30 }) {
  const canvasRef = useRef(null)
  const animRef   = useRef(null)
  const tickRef   = useRef(0)

  const color = status === 'alert'
    ? { r:255, g:50,  b:80  }
    : { r:0,   g:255, b:136 }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const cx  = canvas.width  / 2
    const cy  = canvas.height / 2
    const R   = cx * 0.55

    const draw = () => {
      tickRef.current += 0.03
      const t = tickRef.current
      const { r, g, b } = color

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Outer rotating rings
      for (let ring = 0; ring < 3; ring++) {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(t * (ring % 2 === 0 ? 1 : -1) * (0.4 + ring * 0.2))
        ctx.beginPath()
        ctx.ellipse(0, 0, R + ring * 10, (R + ring * 10) * 0.3, 0, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${r},${g},${b},${0.3 - ring * 0.08})`
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.restore()
      }

      // Core glow
      const pulse = 0.7 + Math.sin(t * 2) * 0.3
      const grad  = ctx.createRadialGradient(cx, cy, 0, cx, cy, R)
      grad.addColorStop(0,   `rgba(${r},${g},${b},${0.9 * pulse})`)
      grad.addColorStop(0.4, `rgba(${r},${g},${b},${0.4 * pulse})`)
      grad.addColorStop(0.8, `rgba(${r},${g},${b},${0.15 * pulse})`)
      grad.addColorStop(1,   'transparent')
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.fillStyle = grad
      ctx.fill()

      // Outer halo
      const haloGrad = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 1.4)
      haloGrad.addColorStop(0,   `rgba(${r},${g},${b},${0.15 * pulse})`)
      haloGrad.addColorStop(1,   'transparent')
      ctx.beginPath()
      ctx.arc(cx, cy, R * 1.4, 0, Math.PI * 2)
      ctx.fillStyle = haloGrad
      ctx.fill()

      // Orbiting particles
      for (let i = 0; i < 8; i++) {
        const angle = t * 1.2 + (i * Math.PI * 2) / 8
        const orbitR = R * 1.15
        const px = cx + Math.cos(angle) * orbitR
        const py = cy + Math.sin(angle) * orbitR * 0.4
        const alpha = (Math.sin(angle * 2 + t) + 1) / 2

        ctx.beginPath()
        ctx.arc(px, py, 2.5, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.9})`
        ctx.fill()
      }

      // Data lines radiating out
      for (let i = 0; i < 6; i++) {
        const angle  = (i * Math.PI * 2) / 6 + t * 0.5
        const lineLen= R * 0.5 + Math.sin(t * 3 + i) * R * 0.2
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(angle) * R * 0.5, cy + Math.sin(angle) * R * 0.5 * 0.6)
        ctx.lineTo(cx + Math.cos(angle) * lineLen,  cy + Math.sin(angle) * lineLen * 0.6)
        ctx.strokeStyle = `rgba(${r},${g},${b},0.4)`
        ctx.lineWidth = 1
        ctx.stroke()
      }

      animRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => cancelAnimationFrame(animRef.current)
  }, [status])

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <canvas ref={canvasRef} width={size} height={size} style={{ display:'block' }}/>
        {/* Center label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div className="text-xs font-black font-mono" style={{ color: status==='alert'?'#ff2244':'#00ff88' }}>
            AI
          </div>
          <div className="text-[9px] font-mono text-white/40">CORE</div>
        </div>
      </div>
      <div className="text-center">
        <div className="text-[10px] font-mono font-bold"
          style={{ color: status==='alert'?'#ff2244':'#00ff88' }}>
          {status === 'alert' ? '⚠ ALERT MODE' : '● MONITORING'}
        </div>
        <div className="text-[9px] text-white/30 font-mono">Threat: {threatLevel}%</div>
      </div>
    </div>
  )
}
