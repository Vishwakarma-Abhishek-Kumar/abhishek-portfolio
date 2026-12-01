"""Resume content: the single source for both the PDF and the DOCX.

Edit the text here, then run:  python build_resume.py

Plain text only (no markup). Keep characters plain ASCII where you can: hyphens rather
than en dashes, no typed bullet symbols. Some ATS text extractors turn other characters
into junk.
"""

NAME = "Abhishek Kumar"
HEADLINE = "Frontend Developer | React.js | Next.js | TypeScript"
LOCATION = "Daltonganj, Jharkhand, India"
PHONE = "+91 7352497076"
EMAIL = "abhi2k5u@gmail.com"
LINKS = [
    ("LinkedIn", "https://www.linkedin.com/in/abhishek-kumar-vishwakarma-586b67143/"),
    ("GitHub", "https://github.com/Vishwakarma-Abhishek-Kumar"),
]

SUMMARY = (
    "Frontend Developer with 3+ years of experience building responsive, scalable, and "
    "user-friendly web applications with React.js, Next.js, and TypeScript. Skilled in modern UI "
    "development, REST API integration, state management (Redux Toolkit, Recoil), reusable "
    "component design, and performance optimization. Currently building bulk communication, "
    "identity verification, and compliance workflows for a digital and physical mail platform. "
    "Uses AI tools (Claude, Cursor, GitHub Copilot) to speed up coding and design while keeping "
    "code clean and maintainable."
)

SKILLS = [
    ("Languages", "JavaScript (ES6+), TypeScript, HTML5, CSS3, Python"),
    ("Frameworks & Libraries", "React.js, Next.js, Redux, Redux Toolkit, Recoil"),
    ("UI, Styling & Design", "Tailwind CSS, Material UI, Ant Design, Bootstrap, Figma, "
                             "Responsive Web Design"),
    ("Testing", "Jest, Playwright"),
    ("Tools & Cloud", "Git, GitHub, Postman, Cloudflare, Google Cloud Platform (GCP - basic)"),
    ("AI Tools", "Claude, Cursor, GitHub Copilot, Kiro, Google Antigravity, OpenAI Codex"),
    ("Analytics", "Google Analytics, PostHog"),
    # Dashboards, reusable components and forms are named in the Groovy Techno Web bullets.
    ("Core Competencies", "REST API Integration, State Management, Performance Optimization, "
                          "AI-Assisted Development"),
]

EXPERIENCE = [
    {
        "title": "Software Engineer", "org": "AV Devs", "dates": "Nov 2024 - Present",
        "bullets": [
            "Develop responsive, user-friendly interfaces for ePost, a digital and physical mail "
            "platform, using Next.js and TypeScript.",
            "Implement frontend features for bulk communication, identity verification, and "
            "compliance-focused workflows.",
        ],
    },
    {
        "title": "Frontend Developer", "org": "Groovy Techno Web", "dates": "Sep 2023 - Sep 2024",
        "bullets": [
            "Developed responsive, user-friendly web interfaces using React.js.",
            "Built interactive dashboards, reusable components, and responsive forms with "
            "optimized performance.",
        ],
    },
    {
        "title": "Full-Stack Developer Trainee", "org": "Function Up", "dates": "Nov 2022 - Aug 2023",
        "bullets": [
            "Completed full-stack training in React.js, JavaScript, Redux, HTML, CSS, and Node.js.",
            "Built responsive web applications, working across frontend and backend development.",
        ],
    },
]

PROJECTS = [
    {
        "name": "Swiss Post - Digital Postal Platform",
        "stack": "Next.js, TypeScript, Redux Toolkit, Tailwind CSS",
        "bullets": [
            "Developed a secure platform for digital and physical mail delivery.",
            "Worked on bulk communication, identity verification, and secure mail workflows.",
        ],
    },
    {
        "name": "NB Drinks - Scan-to-Sip Platform",
        "stack": "React.js, TypeScript, Python, REST APIs, Tailwind CSS",
        "bullets": [
            "Built a QR-based digital beverage menu with dynamic drink categories.",
            "Developed interactive drink discovery, filtering, and personalization features "
            "with a responsive UI.",
        ],
    },
    {
        "name": "Oceanaut - Marine Vessel Platform",
        "stack": "React.js, Ant Design, Redux, REST APIs",
        "bullets": [
            "Developed frontend interfaces for marine and vessel-management operations.",
            "Built dynamic forms, dashboards, and live vessel-location tracking.",
        ],
    },
]

EDUCATION = [
    ("Master of Computer Applications (MCA)", "Nilamber Pitamber University", "2023 - 2025"),
    ("Bachelor of Computer Applications (BCA)", "Nilamber Pitamber University", "2018 - 2022"),
]

LANGUAGES = "English, Hindi"

DOC_TITLE = f"{NAME} - Frontend Developer Resume"
DOC_KEYWORDS = "Frontend Developer, React.js, Next.js, TypeScript, JavaScript"
FILE_STEM = "Abhishek_Kumar_Frontend_Developer_Resume"


def short_url(url):
    """'https://www.linkedin.com/in/x/' -> 'linkedin.com/in/x' (what's printed on the page)."""
    return url.split("://", 1)[1].removeprefix("www.").rstrip("/")
