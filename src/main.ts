import './style.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

document.addEventListener('DOMContentLoaded', () => {
  // Smooth scrolling (Lenis) and syncing with ScrollTrigger
  const lenis = new Lenis({
    wheelMultiplier: 1,
    smoothWheel: true,
  })

  function raf(time: number) {
    lenis.raf(time)
    requestAnimationFrame(raf)
  }
  requestAnimationFrame(raf)

  lenis.on('scroll', () => ScrollTrigger.update())

  // Elements
  const nav = document.querySelector<HTMLElement>('.nav')!
  const header = document.querySelector<HTMLElement>('.hero .header')!
  const heroImg = document.querySelector<HTMLElement>('.hero-image')!
  const heroSection = document.querySelector<HTMLElement>('#hero')!
  const canvas = document.querySelector<HTMLCanvasElement>('#hero-canvas')!
  const ctx = canvas.getContext('2d')!

  // Canvas size for HiDPI displays
  const resizeCanvas = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    // Map CSS pixel units to device pixels once
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  resizeCanvas()

  // Image sequence setup
  const frameCount = 250 // adjust to your images count
  const framePath = (i: number) => `/frames/${String(i + 1).padStart(4, '0')}.jpeg`
  const images: HTMLImageElement[] = new Array(frameCount)
  const state = { frame: 0 }
  let remaining = frameCount

  const onImageReady = () => {
    remaining -= 1
    if (remaining <= 0) {
      // Start from the last frame
      state.frame = frameCount - 1
      render()
      setupScroll()
    }
  }

  for (let i = 0; i < frameCount; i++) {
    const img = new Image()
    img.decoding = 'async'
    img.loading = 'eager'
    img.onload = onImageReady
    img.onerror = onImageReady
    img.src = framePath(i)
    images[i] = img
  }

  function render() {
    // Use CSS pixel space because of ctx.setTransform
    const cw = canvas.clientWidth
    const ch = canvas.clientHeight

    // Clear the full canvas (in CSS px units)
    ctx.clearRect(0, 0, cw, ch)

    const img = images[state.frame]
    if (!img || !img.naturalWidth || !img.naturalHeight) return

    // cover-fit rendering (preserve aspect ratio, no stretching)
    const canvasRatio = cw / ch
    const imgRatio = img.naturalWidth / img.naturalHeight

    let drawW: number, drawH: number, dx: number, dy: number
    if (imgRatio > canvasRatio) {
      // image is wider
      drawH = ch
      drawW = drawH * imgRatio
      dx = (cw - drawW) / 2
      dy = 0
    } else {
      // image is taller
      drawW = cw
      drawH = drawW / imgRatio
      dx = 0
      dy = (ch - drawH) / 2
    }

    ctx.drawImage(img, dx, dy, drawW, drawH)
  }

  function setupScroll() {
    // Pin the hero and scrub progress
    ScrollTrigger.create({
      trigger: heroSection,
      start: 'top top',
      end: () => `+=${window.innerHeight * 7}`,
      pin: true,
      pinSpacing: true,
      scrub: true,
      onUpdate: (self: ScrollTrigger) => {
        const p = self.progress
        // Frame playback over first 90%
        const pFrames = Math.min(p / 0.9, 1)
        const idxFwd = Math.floor(pFrames * (frameCount - 1))
        const idx = (frameCount - 1) - idxFwd // reverse order
        if (idx !== state.frame) {
          state.frame = idx
          render()
        }

        // Nav fade out 0-10%
        const navT = Math.min(p / 0.1, 1)
        gsap.to(nav, { opacity: 1 - navT, overwrite: 'auto', duration: 0 })

        // Header push back and fade 0-25%, fade starts at 20%
        const headT = Math.min(p / 0.25, 1)
        const headZ = gsap.utils.mapRange(0, 1, 0, -600, headT)
        const headOpacity = headT < 0.8 ? 1 : gsap.utils.mapRange(0.8, 1, 1, 0, headT)
        gsap.set(header, { transform: `translateX(-50%) translateZ(${headZ}px)`, opacity: headOpacity, transformStyle: 'preserve-3d' })

        // Dashboard image enter 60-90%
        if (p >= 0.6) {
          const t = Math.min((p - 0.6) / 0.3, 1) // 0..1 between 60-90
          const z = gsap.utils.mapRange(0, 1, 320, 0, t)
          const o = t < 0.666 ? gsap.utils.mapRange(0, 0.666, 0, 1, t) : 1
          gsap.set(heroImg, { transform: `translateZ(${z}px)`, opacity: o, transformStyle: 'preserve-3d' })
        } else {
          gsap.set(heroImg, { transform: 'translateZ(320px)', opacity: 0 })
        }
      },
    })
  }

  // Resize handling
  window.addEventListener('resize', () => {
    resizeCanvas()
    render()
    ScrollTrigger.refresh()
  })
})
