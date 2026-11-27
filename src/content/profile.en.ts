import { profile as spanish } from './profile'

// English version of the same CV facts. Project scope and attribution are kept precise.
export const profile = {
  ...spanish,
  location: 'Ciudad Autónoma de Buenos Aires, Argentina',
  intro: [
    'I’m a software developer and IT technician focused on backend systems, service integrations, databases, and infrastructure. I build software to solve day-to-day operational problems.',
    'I enjoy exploring interface design, native software, and new ways for people to interact with technology. I bring that curiosity to problem-solving, teamwork, and continuous learning.',
  ],
  skills: [
    { title: 'Development', items: spanish.skills[0].items },
    { title: 'Data and infrastructure', items: spanish.skills[1].items },
    { title: 'Systems and interaction', items: ['Win32', 'Direct2D / DirectWrite', 'Industrial automation', 'PLC', 'IT support'] },
    { title: 'Professional skills', items: ['Problem-solving', 'Teamwork', 'Communication', 'Adaptability', 'Continuous learning', 'Organization', 'English (intermediate, technical)'] },
  ],
  experience: [{
    company: 'CEARCA S.A.', role: 'IT Technician', period: 'April 2025 — Present', location: 'La Tablada, Buenos Aires',
    details: [
      'Diagnose and resolve network connectivity issues, provide user support, and troubleshoot hardware, software, and business system incidents.',
      'Assist with maintaining and expanding the company network infrastructure.',
      'Build and maintain internal applications. Independently designed and developed CEARTrack end to end, from its Next.js frontend and NestJS backend to its integration with company systems.',
    ],
  }],
  education: [
    { title: 'Higher Technical Degree in IT Systems', originalTitle: 'Tecnicatura superior en Sistemas IT', institution: 'Sistema dual AHK', period: '2025 — Present', details: ['Coursework includes programming, databases, networking, operating systems, PLCs, and industrial automation.'] },
    { title: 'Computer Technician', originalTitle: 'Técnico en Computación', institution: 'Escuela Técnica N.º 35 Ing. Eduardo Latzina', period: '2019 — 2024', details: ['Training in programming, IT support, and infrastructure.', 'Recognized for an outstanding project in the 2024 Generación T program. Final average: 7.91/10.'] },
  ],
  certification: { title: 'Industrial Automation and Control Techniques', originalTitle: 'Técnicas de Automatización y Control Industrial', institution: 'Centro de e-Learning UTN FRBA', date: 'May 20, 2026' },
  projects: [
    {
      ...spanish.projects[0], subtitle: 'Event management platform', role: 'Backend development lead',
      summary: 'Led backend development for an event management platform, with a focus on integrations, security, operational workflows, and infrastructure.',
      details: [
        'Guest access and accreditation workflows, including CSV imports, email invitations, QR codes, and scheduled emails through Resend.',
        'Built synchronization endpoints for sage-agent, movement logs, and backend features for maps, points of interest, and routes.',
        'Implemented Auth0 authentication, permission checks, schema changes, migrations, data integrity safeguards, and global search with access filtering.',
        'Worked on analytics, reports, automated tests, and documentation, as well as Docker and GitHub Actions deployment workflows and Redis caching.',
      ],
      scope: 'My contributions included sage-agent integrations and targeted changes to frontend-backend contracts. I did not build the production frontend or AI system.',
    },
    {
      ...spanish.projects[1], subtitle: 'Industrial production management', role: 'Sole author and full-stack developer',
      summary: 'Designed and built a web platform now used by the Production team. It brings existing systems together to track production orders and products from planning through manufacturing and delivery.',
      details: [
        'Tracks production orders by finished product and links them to customer orders, manufacturing stages, machines, customers, and progress.',
        'Production planning covers raw material requirements and availability, stock coverage, and machine status.',
        'Truck-level production reports allocate shared production orders across customer orders, making it possible to trace each product through delivery. Excel exports cover operator and machine times, as well as coil inventory.',
        'Integrated and synchronized SQL Server with external systems. Server-Sent Events (SSE) report sync progress and completion, then trigger order and maintenance updates. The platform also includes machine maintenance and laboratory modules.',
        'Role-based permissions, custom folders for organizing orders, and containerized deployment.',
      ],
      scope: 'Sole author and developer of the complete product, from requirements gathering and design through frontend, backend, operational data integration, and rollout.',
    },
    {
      ...spanish.projects[2], subtitle: 'Native Windows desktop assistant', role: 'Personal project · Native Windows application',
      summary: 'An experiment in giving the Windows desktop a visual presence that responds to user actions and system events without relying on a conventional app window.',
      details: [
        'Built transparent layered windows and native rendering with Rust, Win32, Direct2D, and DirectWrite.',
        'Explored contextual visual responses and organic behavior while keeping idle resource use in mind.',
        'Focused on systems programming, human-computer interaction, and visual experimentation.',
      ],
    },
  ],
}
