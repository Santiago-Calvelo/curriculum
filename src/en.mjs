import { projectsFor } from './projects.mjs'

export default {
  lang: 'en', locale: 'en_US', target: 'es', langLabel: 'Language', changeLang: 'Leer en español',
  title: 'Santiago Calvelo Falduti — Backend Engineer | DevOps & Infrastructure',
  description: 'Backend engineer in Buenos Aires. I build Node.js and TypeScript services, integrate systems and automate deployments for industrial teams and events.',
  nav: ['Home', 'Projects', 'About', 'Contact'],
  navName: 'Main navigation', skip: 'Skip to content', home: 'Back to the start',
  menu: 'Menu', closeMenu: 'Close menu', cv: 'Download CV', pdf: 'in English, PDF',
  here: 'Local time in Buenos Aires', place: 'Buenos Aires, Argentina',
  explore: 'Explore projects', sample: 'Illustrative example', detail: 'View case',
  detailsEnd: 'Back to the tour', projectNav: 'Model levels', floorNav: 'Go to a project', theme: 'Dark mode', next: 'Next',
  close: 'Close', technologies: 'Technologies', view: 'View in 3D', index: 'Overview',
  modelAlt: 'An architectural model of a factory floor, an event entrance and a computer board joined by orange cables.',
  projects: projectsFor('en'),
  directory: 'Project index',
  profile: 'About me',
  bio: [
    'I’m Santiago, a backend engineer based in Buenos Aires. I like to start with a question someone needs to answer at work. On the factory floor it was as concrete as finding out what stood between an order and its delivery.',
    'I build services with Node.js and TypeScript. I also work on data integration and the infrastructure that keeps those services running. I’m currently studying DevOps and distributed systems.'
  ],
  sections: [
    ['Tools and practices', [
      ['Languages', 'TypeScript, JavaScript, SQL and Rust. Academic training in Java and C++.'],
      ['Development', 'Node.js, NestJS, TypeORM, Prisma, JWT, Auth0, React and Next.js.'],
      ['Data', 'SQL Server, PostgreSQL and Redis. Data modeling, migrations and synchronization.'],
      ['Infrastructure', 'Docker, Podman, GitHub Actions, CI/CD, Linux, VPS and networking.'],
      ['Practices', 'Git, code review, automated testing and AI-assisted development.']
    ]],
    ['Education', [
      ['2025 – 2026', 'Tecnicatura Superior en Sistemas IT. Post-secondary IT Systems program in the AHK dual education system.'],
      ['2026', 'Industrial Automation and Control Techniques. UTN FRBA.'],
      ['2019 – 2024', 'Técnico en Computación. Computing diploma from Escuela Técnica No. 35 Ing. Eduardo Latzina. Recognized for an outstanding project in the 2024 Generación T cohort.']
    ]],
    ['Languages', [['Spanish', 'Native.'], ['English', 'Fluent reading comprehension. Speaking and writing in development.']]]
  ],
  contact: 'Contact', write: 'Email me', top: 'Back to top',
  copy: 'Copy email', copied: 'Email copied', copyFail: 'Select the address to copy it',
  viewer: {
    title: 'Explore the model', rotate: 'Drag to rotate or use the arrow keys.',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Reset view', left: 'Rotate left',
    right: 'Rotate right', up: 'View from above', down: 'Lower camera', open: 'Go to project',
    loading: 'Preparing the 3D view…', unavailable: 'Static view. Choose a level to see it in detail.',
    canvas: 'Interactive model. Use the arrow keys to rotate and the plus and minus keys to zoom.'
  }
}
