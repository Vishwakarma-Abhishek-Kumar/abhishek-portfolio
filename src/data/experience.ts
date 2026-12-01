export interface Role {
  id: string
  role: string
  company: string
  start: string
  end: string
  current?: boolean
  points: string[]
  tags: string[]
  /** Recognition at this job, shown as badges on the card. `times` > 1 adds a "×N" count. */
  awards?: { title: string; times?: number }[]
}

/** Chronological: oldest first, so the horizontal timeline reads left → right. */
export const roles: Role[] = [
  {
    id: 'function-up',
    role: 'Full-Stack Developer Trainee',
    company: 'Function Up',
    start: 'Nov 2022',
    end: 'Aug 2023',
    points: [
      'Trained in React.js, JavaScript, Redux, HTML, CSS and Node.js.',
      'Built responsive web applications and worked across frontend and backend development.',
    ],
    tags: ['React.js', 'Redux', 'Node.js', 'JavaScript'],
  },
  {
    id: 'groovy',
    role: 'Frontend Developer',
    company: 'Groovy Techno Web',
    start: 'Sep 2023',
    end: 'Sep 2024',
    points: [
      'Developed responsive, user-friendly web interfaces with React.js.',
      'Built interactive dashboards, reusable components and responsive forms with optimised performance.',
    ],
    tags: ['React.js', 'Dashboards', 'Components', 'Forms'],
  },
  {
    id: 'av-devs',
    role: 'Software Engineer',
    company: 'AV Devs',
    start: 'Nov 2024',
    end: 'Present',
    current: true,
    points: [
      'Develop responsive, user-friendly interfaces for ePost, a digital and physical mail platform, using Next.js.',
      'Implement frontend features for bulk communication, identity verification and compliance-focused workflows.',
    ],
    tags: ['Next.js', 'TypeScript', 'Redux Toolkit', 'Tailwind CSS'],
    awards: [{ title: 'Employee of the Quarter', times: 2 }],
  },
]

export interface JourneyStep {
  year: string
  title: string
  place: string
  detail: string
}

/** The learning arc shown in About. Jobs live in the Experience timeline. */
export const journey: JourneyStep[] = [
  {
    year: '2018',
    title: 'Bachelor of Computer Application',
    place: 'Nilamber Pitamber University',
    detail: '2018 – 2022. Where the fundamentals were laid.',
  },
  {
    year: '2022',
    title: 'Full-stack training',
    place: 'Function Up',
    detail: 'React.js, Redux, JavaScript, HTML, CSS and Node.js, learned by building real apps.',
  },
  {
    year: '2023',
    title: 'Master of Computer Application',
    place: 'Nilamber Pitamber University',
    detail: '2023 – 2025, studied alongside my first frontend role.',
  },
  {
    year: '2025',
    title: 'MCA complete',
    place: 'Nilamber Pitamber University',
    detail: 'Finished while shipping production Next.js at AV Devs.',
  },
  {
    year: 'Now',
    title: 'Exploring 3D & motion',
    place: 'This site',
    detail: 'WebGL, GLSL shaders and motion design: the newest layer in my stack.',
  },
]
