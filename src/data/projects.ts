export type ProjectKind = 'client' | 'personal'
export type ArtKey = 'post' | 'drinks' | 'ocean' | 'ayurveda' | 'daybook' | 'signal'

export interface Project {
  slug: string
  title: string
  subtitle: string
  kind: ProjectKind
  /** Shown under the title, e.g. where it was built. */
  context: string
  tagline: string
  accent: string
  art: ArtKey
  /** Drop a real screenshot in /public/projects and set its path here to replace the generative preview. */
  image?: string
  stack: string[]
  description: string[]
  features: string[]
  links: { live?: string; github?: string }
  /** Placeholder entries render as "coming soon" and cannot be opened. */
  placeholder?: boolean
}

export const projects: Project[] = [
  {
    slug: 'swiss-post',
    title: 'Swiss Post',
    subtitle: 'Digital Postal Platform',
    kind: 'client',
    context: 'Client work · built at AV Devs',
    tagline: 'A secure home for digital and physical mail.',
    accent: '#FFC83D',
    art: 'post',
    stack: ['Next.js', 'TypeScript', 'Redux Toolkit', 'Tailwind CSS'],
    description: [
      'A secure platform for delivering both digital and physical mail.',
      'I build interfaces for bulk communication, identity verification and compliance-focused workflows, where clarity and correctness matter as much as speed.',
    ],
    features: [
      'Bulk communication flows for sending at scale',
      'Identity-verification journeys',
      'Secure mail workflows with compliance-focused UX',
      'Responsive, user-friendly UI in Next.js and TypeScript',
    ],
    links: { live: 'https://www.epost.ch/' },
  },
  {
    slug: 'nb-drinks',
    title: 'NB Drinks',
    subtitle: 'Scan-to-Sip Platform',
    kind: 'client',
    context: 'Client work',
    tagline: 'Scan a QR code, discover your next drink.',
    accent: '#FF5FA2',
    art: 'drinks',
    stack: ['React.js', 'TypeScript', 'Python', 'REST APIs', 'Tailwind CSS'],
    description: [
      'A QR-based digital beverage menu with dynamic drink categories.',
      'I built the drink-discovery experience, including filtering and personalisation, as a responsive interface that works as well on a phone as on a big screen.',
    ],
    features: [
      'QR entry straight into a live digital menu',
      'Dynamic drink categories served over REST APIs',
      'Interactive discovery with filtering and personalisation',
      'Mobile-first responsive UI',
    ],
    links: { live: 'https://neuraproof.ai/demo' },
  },
  {
    slug: 'oceanaut',
    title: 'Oceanaut',
    subtitle: 'Marine Vessel Platform',
    kind: 'client',
    context: 'Client work',
    tagline: 'Operations software for the open sea.',
    accent: '#38BDF8',
    art: 'ocean',
    stack: ['React.js', 'Ant Design', 'Redux', 'REST APIs'],
    description: [
      'Frontend interfaces for marine and vessel-management operations.',
      'I built dynamic forms and dashboards, plus live vessel-location tracking, so operators can see the fleet and act on it from one place.',
    ],
    features: [
      'Live vessel-location tracking',
      'Operational dashboards',
      'Dynamic, data-driven forms',
      'Redux-managed state across modules',
    ],
    links: { live: 'https://oceanaut.ca/' },
  },
  {
    slug: 'nityam-ayurveda',
    title: 'Nityam Ayurveda',
    subtitle: 'Ayurvedic Clinic Website',
    kind: 'personal',
    context: 'Independent build',
    tagline: 'Calm, fast and found on search.',
    accent: '#7EE0A6',
    art: 'ayurveda',
    stack: ['React 19', 'TanStack Start', 'TypeScript', 'Tailwind CSS v4', 'Framer Motion', 'Radix UI'],
    description: [
      'A website for an Ayurvedic Panchakarma clinic covering personalised care, pulse diagnosis and Panchakarma therapies.',
      'It runs on TanStack Start with server-side rendering and pre-rendering for SEO and speed, and all the clinic content sits in one editable data file.',
    ],
    features: [
      'Server-side rendering and pre-rendering (TanStack Start)',
      'Conditions, therapies, practitioner and FAQ sections driven by one content file',
      'Responsive, accessible layout with smooth motion',
      'Routing tests in the repo',
    ],
    links: { live: 'https://nityam-ayurveda.netlify.app/' },
  },
  {
    slug: 'daybook',
    title: 'Daybook',
    subtitle: 'Daily Activity Tracker',
    kind: 'personal',
    context: 'Independent build',
    tagline: 'A calmer way to plan a day.',
    accent: '#A78BFA',
    art: 'daybook',
    stack: ['React', 'TypeScript', 'TanStack Start', 'Tailwind CSS', 'PWA'],
    description: [
      'A daily planner that groups tasks into themed activities (Focus, Learn, Habits and more), with a calendar for moving between days.',
      'Hourly reminders nudge you about anything still pending, and it installs as a PWA with persistent local storage so your data stays on your device.',
    ],
    features: [
      'Themed activity boards with nested tasks',
      'Day-by-day history with a calendar picker',
      'Hourly reminders with optional sound',
      'Installable PWA with persistent storage',
      'Unit tests for the tracker, reminders and security helpers',
    ],
    links: { live: 'https://daybook-todo.netlify.app/' },
  },
  {
    slug: 'dhun',
    title: 'Dhun',
    subtitle: 'Indian Vibe Music App',
    kind: 'personal',
    context: 'Independent build',
    tagline: 'Tune into the sound of everyday India.',
    accent: '#FF9F1C',
    art: 'signal',
    stack: ['React 19', 'TanStack Start', 'TypeScript', 'Tailwind CSS v4', 'Web Audio API', 'Leaflet', 'Cloudflare Workers'],
    description: [
      'Dhun (धुन) is a music app built around everyday Indian life: twelve vibe scenes, from a roadside chai tapri and a Mumbai auto ride to a late-night highway truck safar and a Sufi mehfil.',
      'Each scene pairs a curated playlist with its own interactive props and small local utilities, and you move between them on a vintage FM tuner. It runs at the edge on Cloudflare Workers, with KV keeping a live count of who is listening.',
    ],
    features: [
      'Vintage FM tuner (88.5–109.0 FM) for switching between scenes',
      'Twelve themed scenes, each with its own playlist and interactive props',
      'Truck and auto horns synthesised live with the Web Audio API',
      'Nearby salons, auto stands and famous places on Leaflet / OpenStreetMap maps',
      'Auto meter-down fare calculator',
      'Lock-screen playback controls through the MediaSession API',
      'Live listener counter on Cloudflare Workers KV',
    ],
    links: { live: 'https://dhun.abh-is-hek.workers.dev/' },
  },
]

export function findProject(slug: string | null | undefined) {
  return projects.find((p) => p.slug === slug && !p.placeholder) ?? null
}
