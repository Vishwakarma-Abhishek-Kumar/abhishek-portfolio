import {
  siCss,
  siFramer,
  siGit,
  siHtml5,
  siJavascript,
  siNextdotjs,
  siReact,
  siRedux,
  siTailwindcss,
  siThreedotjs,
  siTypescript,
  type SimpleIcon,
} from 'simple-icons'

export type Signal = 'Core' | 'Production' | 'Exploring'

export interface Skill {
  id: string
  name: string
  icon: SimpleIcon
  /** Display colour on a dark background (brand colour, lifted where the brand is black). */
  color: string
  ring: 'inner' | 'outer'
  category: string
  signal: Signal
  blurb: string
  usedIn: string[]
}

export const skills: Skill[] = [
  {
    id: 'react',
    name: 'React.js',
    icon: siReact,
    color: '#61DAFB',
    ring: 'inner',
    category: 'UI library',
    signal: 'Core',
    blurb:
      'My daily driver since my Function Up training in 2022: dashboards, reusable component libraries and responsive forms.',
    usedIn: ['NB Drinks', 'Oceanaut', 'Nityam Ayurveda', 'Daybook'],
  },
  {
    id: 'next',
    name: 'Next.js',
    icon: siNextdotjs,
    color: '#F4F4F8',
    ring: 'inner',
    category: 'Framework',
    signal: 'Core',
    blurb:
      'Production work at AV Devs on ePost, a digital and physical mail platform: bulk communication, identity verification and compliance flows.',
    usedIn: ['Swiss Post'],
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    icon: siTypescript,
    color: '#4B9BFF',
    ring: 'inner',
    category: 'Language',
    signal: 'Core',
    blurb: 'Typed contracts across components, API layers and state. My default for anything new.',
    usedIn: ['Swiss Post', 'NB Drinks', 'Nityam Ayurveda', 'Daybook'],
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    icon: siJavascript,
    color: '#F7DF1E',
    ring: 'inner',
    category: 'Language',
    signal: 'Core',
    blurb: 'The foundation under everything: modern ES, the DOM and async patterns. Most of my 40+ public repos are written in it.',
    usedIn: ['Oceanaut', 'Public GitHub'],
  },
  {
    id: 'redux',
    name: 'Redux Toolkit',
    icon: siRedux,
    color: '#A27BE0',
    ring: 'inner',
    category: 'State',
    signal: 'Core',
    blurb: 'Global state for large, workflow-heavy apps. Also fluent in classic Redux and Recoil.',
    usedIn: ['Swiss Post', 'Oceanaut'],
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS',
    icon: siTailwindcss,
    color: '#38D7F0',
    ring: 'outer',
    category: 'Styling',
    signal: 'Production',
    blurb: 'Utility-first styling with design tokens. My default for fast, consistent UI.',
    usedIn: ['Swiss Post', 'NB Drinks', 'Nityam Ayurveda', 'Daybook'],
  },
  {
    id: 'html',
    name: 'HTML5',
    icon: siHtml5,
    color: '#FF6A3D',
    ring: 'outer',
    category: 'Markup',
    signal: 'Production',
    blurb: 'Semantic, accessible markup: the layer everything else stands on.',
    usedIn: ['Every project'],
  },
  {
    id: 'css',
    name: 'CSS3',
    icon: siCss,
    color: '#B57BFF',
    ring: 'outer',
    category: 'Styling',
    signal: 'Production',
    blurb:
      'Layout systems, responsive design and motion. Plus Ant Design, Material UI and Bootstrap when a project calls for them.',
    usedIn: ['Oceanaut', 'Every project'],
  },
  {
    id: 'framer',
    name: 'Framer Motion',
    icon: siFramer,
    color: '#3D7BFF',
    ring: 'outer',
    category: 'Motion',
    signal: 'Production',
    blurb: 'Interaction and layout animation: reveals, transitions and shared-element effects. It drives the motion on this site.',
    usedIn: ['Nityam Ayurveda', 'This portfolio'],
  },
  {
    id: 'three',
    name: 'Three.js',
    icon: siThreedotjs,
    color: '#EDEBFF',
    ring: 'outer',
    category: '3D / WebGL',
    signal: 'Exploring',
    blurb: "Real-time 3D in the browser. This portfolio's morphing core is custom GLSL running in React Three Fiber.",
    usedIn: ['This portfolio'],
  },
  {
    id: 'git',
    name: 'Git & GitHub',
    icon: siGit,
    color: '#FF5A47',
    ring: 'outer',
    category: 'Tooling',
    signal: 'Production',
    blurb: 'Branching, reviews and pull-request workflows every day, plus 40+ public repositories.',
    usedIn: ['Every project'],
  },
]

/** Resume skills outside the main orbit. Rendered as a slow text ring + a screen-reader list. */
export const outerSkills = [
  'Redux',
  'Recoil',
  'Ant Design',
  'Material UI',
  'Bootstrap',
  'REST APIs',
  'Python',
  'Jest',
  'Playwright',
  'Postman',
  'Cloudflare',
  'GCP (basics)',
  'Google Analytics',
  'PostHog',
]

export const signalCopy: Record<Signal, string> = {
  Core: 'Used every day, in production',
  Production: 'Shipped in real projects',
  Exploring: 'Actively levelling up',
}
