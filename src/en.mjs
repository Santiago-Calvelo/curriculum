import { projectsFor } from './projects.mjs'

export default {
  lang: 'en', locale: 'en_US', target: 'es', langLabel: 'Language', changeLang: 'Leer en español',
  title: 'Santiago Calvelo Falduti — Backend Engineer | DevOps & Infrastructure',
  description: 'Backend engineer in Buenos Aires. I build Node.js and TypeScript services, integrate systems and automate deployments for industrial teams and events.',
  nav: ['Home', 'Projects', 'About', 'Contact'],
  navName: 'Main navigation', skip: 'Skip to content', home: 'Back to the start',
  menu: 'Menu', closeMenu: 'Close menu', cv: 'Download CV', pdf: 'in English, PDF',
  here: 'Local time in Buenos Aires', place: 'Buenos Aires, Argentina',
  explore: 'Tour the city', sample: 'Illustrative example', detail: 'View case',
  detailsEnd: 'Back to the tour', projectNav: 'Places in the city', route: 'Project route', theme: 'Dark mode', next: 'Next',
  close: 'Close', technologies: 'Technologies', view: 'View in 3D', index: 'City', map: 'Map', plaza: 'Plaza',
  modelAlt: 'A miniature city with a factory, a concert venue, a computer lab and a plaza with the Buenos Aires Obelisk.',
  projects: projectsFor('en'),
  directory: 'Project map', allProjects: 'View all {} projects',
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
    title: 'City in 3D', rotate: 'Select a block or drag to rotate the city.', inspect: 'Drag or use the arrow keys to rotate. Press + or − to zoom.',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Reset view', left: 'Rotate left',
    right: 'Rotate right', up: 'View from above', down: 'Lower camera', open: 'Go to',
    loading: 'Preparing the 3D view…', unavailable: 'Static view. Choose a place to see its image.',
    canvas: 'Interactive city. Use arrow keys to rotate, plus and minus to zoom, or the buttons to choose a place.'
  }
}
