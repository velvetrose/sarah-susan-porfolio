// Copy comes from Sarah_Susan_Abraham_Resume_2026.pdf (plus updates from Sarah:
// 4 years of experience, Japanese, title Senior UI/UX Developer). Only spacing typos
// from the PDF text layer were fixed; nothing has been added.

export const profile = {
  name: 'Sarah Susan Abraham',
  title: 'Senior UI/UX Developer',
  summary:
    'Versatile tech professional with 4 years spanning frontend development, UI/UX design, WordPress & graphic design across multiple industries.',
  location: 'Chennai, Tamil Nadu',
  email: 'sarsusab@gmail.com',
  linkedin: 'https://www.linkedin.com/in/sarahsusanabraham/',
  linkedinHandle: 'sarahsusanabraham',
  resume: `${import.meta.env.BASE_URL}Sarah_Susan_Abraham_Resume_2026.pdf`,
}

export const phone = { display: '+91 73586 65467', tel: '+917358665467' }

export const stats = [
  { value: '4', unit: 'years', label: 'across frontend, UI/UX, WordPress & graphic design' },
  { value: '20+', unit: 'applications', label: 'designed end to end — web portals, mobile apps & dashboards' },
  { value: '6', unit: 'languages', label: 'English · Malayalam · Tamil · Hindi · French · Japanese' },
]

export const strengths = [
  'Mentorship',
  'Communication',
  'Design Thinking',
  'Problem Solving',
  'Attention to Detail',
  'Adaptability',
  'Team Collaboration',
  'Time Management',
]

export type Language = { name: string; flag: 'gb' | 'in' | 'fr' | 'jp'; country: string; level?: string }
export const languages: Language[] = [
  { name: 'English', flag: 'gb', country: 'United Kingdom' },
  { name: 'Malayalam', flag: 'in', country: 'India' },
  { name: 'Tamil', flag: 'in', country: 'India' },
  { name: 'Hindi', flag: 'in', country: 'India' },
  { name: 'French', flag: 'fr', country: 'France', level: 'A2' }, // DELF A2 (LinkedIn)
  { name: 'Japanese', flag: 'jp', country: 'Japan' },
]

export const skills = {
  design: [
    'Figma',
    'Adobe Photoshop',
    'Adobe Illustrator',
    'Adobe XD',
    'Adobe InDesign',
    'Adobe After Effects',
    'Adobe Premiere Pro',
    'Canva / Affinity',
  ],
  development: [
    'HTML',
    'CSS',
    'JavaScript',
    'Bootstrap CSS',
    'Tailwind CSS',
    'jQuery',
    'WordPress',
    'Angular',
    'PrimeNG',
    'React',
    'MongoDB',
    'SQL',
  ],
  // added by Sarah (not in the PDF resume)
  ai: ['AI-assisted workflows', 'MCP servers', 'Connectors', 'Plugins'],
}
export const skillsAiNote = 'I use AI in my work — MCPs, connectors and plugins — to speed things up when required.'

export type Role = {
  title: string
  company: string
  period: string
  points: string[]
}

export const experience: Role[] = [
  {
    title: 'Senior UI/UX Developer',
    company: 'Cetas Information Technology, Chennai',
    period: 'Jan 2025 – Present',
    points: [
      'Assumed a mentorship role, training multiple freshers and interns in frontend development fundamentals, best practices and hands-on project workflows.',
      'Developed and maintained multiple company business websites on WordPress, providing ongoing support, updates and performance improvements.',
      'Frontend development carried out in Angular and Microsoft Power Pages depending on project requirements.',
      'Simultaneously managed frontend development, UI/UX design and graphic design responsibilities — consistently multitasking across all three disciplines.',
      'Delivered full-cycle graphic design work including brochures, posters, banners, standees, ID cards, book covers and letterheads.',
    ],
  },
  {
    title: 'Frontend Developer',
    company: 'Cetas Information Technology, Chennai',
    period: '2023 – 2024',
    points: [
      'Designed & built responsive frontend interfaces across industries including electronics, jewelry, construction and medicine using Vanilla JS, Angular and Power Pages depending on project requirement.',
      'Independently designed and delivered UI/UX for 20+ applications spanning web portals, mobile apps and dashboards — including Ecommerce Websites, Delivery Assignment App, Fixed Asset Management, CRM Mobile App, Power BI Dashboards, Document Repository, Service Engineer App, Customer Service Portal, Product Selection Portal, Site App, Approval Workflow App, Jewelry Chit App, Jewelry ERP, Warehouse Management, Vendor Portal, Dynamic Queries App, Partner Portal and HRMS.',
      'Continued parallel involvement in graphic design work alongside frontend and UI/UX responsibilities.',
    ],
  },
  {
    title: 'Frontend Developer Trainee',
    company: 'Cetas Information Technology, Chennai',
    period: '2022 – 2023',
    points: [
      'Underwent structured training in HTML, CSS, JavaScript, jQuery, Bootstrap and Angular; completed multiple frontend development tasks as part of technical assessments.',
      'Independently handled all graphic design work including brand logo creation for products and design of event posters and PPT templates.',
      'Solely responsible for end-to-end UI/UX design of the Jewelry ERP application, from initial wireframes to final high-fidelity screens.',
    ],
  },
]

// "Work" section: a general overview of the kind of work Sarah has done, by
// industry and type of application. Drawn from her Figma team folders and resume.
// Client and project names are deliberately left out (client work at Cetas).
export const industries = [
  'Jewellery & retail',
  'Electronics',
  'Construction',
  'Healthcare',
  'Automotive',
  'Financial services',
  'Real estate',
  'Industrial & engineering services',
]

/** The four disciplines Sarah works across. */
export type Discipline = { title: string; description: string; items: string[]; tools: string[] }
export const disciplines: Discipline[] = [
  {
    title: 'UI/UX design',
    description:
      'End-to-end product design, from first wireframes to final high-fidelity screens, for web portals, mobile apps and dashboards.',
    items: [
      'ERP & business systems',
      'HR management systems',
      'Customer, vendor & partner portals',
      'Field & mobile apps',
      'Workflows & approvals',
      'Dashboards & analytics',
      'eCommerce',
    ],
    tools: ['Figma', 'Adobe XD'],
  },
  {
    title: 'Frontend development',
    description: 'Responsive, pixel-faithful interfaces that turn those designs into working products.',
    items: ['Responsive web apps', 'Enterprise portals', 'Reusable UI components', 'Design-to-code handoff'],
    tools: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'Angular', 'React', 'jQuery', 'Bootstrap', 'Tailwind CSS'],
  },
  {
    title: 'Graphic design, video & animation',
    description: 'Print and brand work, from a single logo to a full brand kit, plus video editing and animation.',
    items: [
      'Logos',
      'Brand kits',
      'Brochures',
      'Pamphlets',
      'Flyers',
      'Posters & banners',
      'Standees',
      'ID cards',
      'Wall decals',
      'Letterheads',
      'Book covers',
      'Video editing',
      'Animation',
    ],
    tools: ['Illustrator', 'Photoshop', 'InDesign', 'Canva', 'Affinity', 'After Effects', 'Premiere Pro', 'Blender'],
  },
  {
    title: 'WordPress development',
    description:
      'Custom-designed WordPress sites with advanced features, plus ongoing support, updates and performance improvements.',
    items: ['Custom designs', 'Advanced features', 'Business websites', 'Landing pages', 'Ongoing support & updates'],
    tools: ['WordPress'],
  },
]

export type Education = { degree: string; school: string; year: string; score: string }

export const education: Education[] = [
  {
    degree: 'M.Tech — Computer Science & Engineering (Full Stack)',
    school: 'SRM Institute of Science and Technology, Kattankulathur',
    year: '2026',
    score: 'CGPA 9.85 / 10',
  },
  {
    degree: 'B.E — Computer Science & Engineering',
    school: 'Panimalar Institute of Science and Technology, Chennai',
    year: '2022',
    score: 'CGPA 8.85 / 10',
  },
  {
    degree: 'HSC (Class XII)',
    school: 'CSI Jessie Moses School, Chennai',
    year: '2017',
    score: 'Marks 1026 / 1200',
  },
  {
    degree: 'SSLC (Class X)',
    school: 'CSI Jessie Moses School, Chennai',
    year: '2015',
    score: 'Marks 491 / 500',
  },
]

// Certifications (from Sarah's LinkedIn)
export type Certification = { name: string; area: 'design' | 'language' | 'graphic'; issuer?: string; year?: string }
export const certifications: Certification[] = [
  { name: 'UI/UX Design', area: 'design', issuer: 'Internshala', year: 'May 2021' },
  { name: 'Graphic Design & Communication (C-Tech)', area: 'graphic', issuer: 'IMAGE Creative Education', year: 'Sep 2019' },
  { name: 'DELF A2 — French', area: 'language', issuer: 'Alliance Française of Madras', year: 'Apr 2019' },
]

export const sections = [
  { id: 'hero', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Work' },
  { id: 'education', label: 'Education' },
  { id: 'contact', label: 'Contact' },
] as const

export type SectionId = (typeof sections)[number]['id']
