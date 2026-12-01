const mq = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches

export const prefersReducedMotion = () => mq('(prefers-reduced-motion: reduce)')

export const hasFinePointer = () => mq('(pointer: fine)') && mq('(hover: hover)')

export type Quality = 'high' | 'low'

/** One-time device tier: phones, small screens and low-core/low-memory machines get the light scene. */
export const quality: Quality = (() => {
  if (typeof window === 'undefined') return 'high'
  const coarse = mq('(pointer: coarse)')
  const small = window.innerWidth < 768
  const cores = navigator.hardwareConcurrency ?? 8
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  return coarse || small || cores <= 4 || memory <= 4 ? 'low' : 'high'
})()

/**
 * 'gpu': real hardware WebGL. 'software': WebGL works but runs on the CPU (SwiftShader, llvmpipe,
 * Microsoft Basic Render…), which stutters. 'none': no WebGL at all (or it's blocked).
 */
export type WebGLTier = 'gpu' | 'software' | 'none'

export const webglTier: WebGLTier = (() => {
  if (typeof document === 'undefined') return 'none'
  const free = (gl: WebGLRenderingContext | WebGL2RenderingContext | null) =>
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  try {
    const probe = document.createElement('canvas')
    const any = (probe.getContext('webgl2') || probe.getContext('webgl')) as WebGLRenderingContext | null
    if (!any) return 'none'
    const ext = any.getExtension('WEBGL_debug_renderer_info')
    const renderer = ext ? String(any.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''
    free(any)
    if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) return 'software'
    // browsers refuse this context when they'd fall back to CPU rendering
    const strict = document.createElement('canvas')
    const opts = { failIfMajorPerformanceCaveat: true }
    const gpu = (strict.getContext('webgl2', opts) || strict.getContext('webgl', opts)) as WebGLRenderingContext | null
    if (!gpu) return 'software'
    free(gpu)
    return 'gpu'
  } catch {
    return 'none'
  }
})()

export const hasWebGL = webglTier !== 'none'
