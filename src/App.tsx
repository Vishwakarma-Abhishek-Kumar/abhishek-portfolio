import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { LazyMotion, MotionConfig } from 'framer-motion'
import { Cursor } from './components/layout/Cursor'
import { Footer } from './components/layout/Footer'
import { Hud } from './components/layout/Hud'
import { Loader } from './components/layout/Loader'
import { Nav } from './components/layout/Nav'
import { RenderNotice } from './components/layout/RenderNotice'
import { WarpOverlay } from './components/layout/WarpOverlay'
import { Weather } from './components/layout/Weather'
import { useSectionTracker } from './hooks/useSectionTracker'
import { attachPointer } from './lib/pointer'
import { fallbackTo2D } from './lib/renderMode'
import { initSmoothScroll } from './lib/scroll'
import { sound } from './lib/sound'
import { About } from './sections/About'
import { Contact } from './sections/Contact'
import { Experience } from './sections/Experience'
import { Hero } from './sections/Hero'
import { ProjectDetail } from './sections/projects/ProjectDetail'
import { Projects } from './sections/projects/Projects'
import { Skills } from './sections/Skills'
import { useUniverse } from './store/universe'

// three.js + R3F + shaders: a separate chunk, fetched in parallel while the hero text paints.
const CoreCanvas = lazy(() => import('./canvas/CoreCanvas'))
// The SVG core for browsers without (good) WebGL: tiny, and only downloaded when needed.
const Orb2D = lazy(() => import('./orb2d/Orb2D'))
const loadFeatures = () => import('./lib/motionFeatures').then((m) => m.default)

/** If the 3D layer throws (or its chunk fails to load), switch to the 2D core instead of a blank sky. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    fallbackTo2D('failed')
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function useGlobalEffects() {
  useEffect(() => attachPointer(), [])
  useEffect(() => initSmoothScroll(), [])
  useSectionTracker()
  // soft UI ticks on hover, only when the visitor has turned sound on
  useEffect(() => {
    const onOver = (e: PointerEvent) => {
      if (!sound.enabled) return
      if ((e.target as HTMLElement | null)?.closest('a, button')) sound.tick()
    }
    document.addEventListener('pointerover', onOver)
    return () => document.removeEventListener('pointerover', onOver)
  }, [])
}

export default function App() {
  useGlobalEffects()
  const renderMode = useUniverse((s) => s.renderMode)

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">
        <a href="#main" className="skip-link">
          Skip to content
        </a>

        {renderMode === '3d' ? (
          <SceneBoundary key="3d">
            <Suspense fallback={null}>
              <CoreCanvas />
            </Suspense>
          </SceneBoundary>
        ) : (
          <Suspense fallback={null}>
            <Orb2D />
          </Suspense>
        )}

        <Weather />
        <Nav />
        <main id="main" className="relative z-10">
          <Hero />
          <About />
          <Skills />
          <Projects />
          <Experience />
          <Contact />
        </main>
        <Footer />

        <Hud />
        <WarpOverlay />
        <ProjectDetail />
        <RenderNotice />
        <Cursor />
        <div aria-hidden="true" className="grain" />
        <Loader />
      </MotionConfig>
    </LazyMotion>
  )
}
