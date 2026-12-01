/**
 * Everything personal lives here. Edit this file to update the site's copy.
 * Source of truth: Abhishek_Kumar_Frontend.pdf + public GitHub profile.
 */
export const profile = {
  name: 'Abhishek Kumar',
  first: 'Abhishek',
  last: 'Kumar',
  initials: 'AK',
  eyebrow: "Hello, I'm a frontend developer",
  tagline: { lead: 'Building digital experiences', accent: 'beyond imagination.' },
  roles: ['React.js Developer', 'Next.js Developer', 'Creative Coder'],
  location: 'Daltonganj, Jharkhand, India',
  coordinates: '24.03° N, 84.07° E',
  timezone: 'Asia/Kolkata',
  current: { role: 'Software Engineer', company: 'AV Devs' },
  email: 'abhi2k5u@gmail.com',
  links: {
    linkedin: 'https://www.linkedin.com/in/abhishek-kumar-vishwakarma-586b67143/',
    github: 'https://github.com/Vishwakarma-Abhishek-Kumar',
  },
  /** ATS-friendly resume. resume/build_resume.py builds it and copies it into public/. */
  resume: {
    href: `${import.meta.env.BASE_URL}Abhishek_Kumar_Frontend_Developer_Resume.pdf`,
    fileName: 'Abhishek_Kumar_Frontend_Developer_Resume.pdf',
  },
  summary:
    "I'm a frontend developer who builds responsive, scalable and user-friendly web applications. I work mostly in React.js, Next.js and TypeScript, from API integration and state management to performance tuning, and I care about clean, maintainable code and interfaces that feel effortless to use.",
  languages: ['English', 'Hindi'],
  education: 'MCA, Nilamber Pitamber University',
  /** First professional role (Groovy Techno Web). Years-of-experience counter is computed from this. */
  careerStart: '2023-09-01',
  featuredProjects: 6,
  roleCount: 3,
  publicRepos: 40,
} as const

export function yearsSince(isoDate: string, now = new Date()): number {
  const start = new Date(isoDate)
  let years = now.getFullYear() - start.getFullYear()
  const beforeAnniversary =
    now.getMonth() < start.getMonth() ||
    (now.getMonth() === start.getMonth() && now.getDate() < start.getDate())
  if (beforeAnniversary) years -= 1
  return Math.max(0, years)
}
