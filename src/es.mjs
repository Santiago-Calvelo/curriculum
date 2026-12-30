import { projectsFor } from './projects.mjs'

export default {
  lang: 'es', locale: 'es_AR', target: 'en', langLabel: 'Idioma', changeLang: 'Read in English',
  title: 'Santiago Calvelo Falduti — Backend Engineer | DevOps & Infrastructure',
  description: 'Backend Engineer en Buenos Aires. Diseño servicios con Node.js y TypeScript, integro sistemas y automatizo despliegues para entornos industriales y eventos.',
  nav: ['Inicio', 'Proyectos', 'Sobre mí', 'Contacto'],
  navName: 'Navegación principal', skip: 'Ir al contenido', home: 'Ir al inicio',
  menu: 'Menú', closeMenu: 'Cerrar menú', cv: 'Descargar CV', pdf: 'en español, PDF',
  here: 'Hora local en Buenos Aires', place: 'Buenos Aires, Argentina',
  explore: 'Recorrer la ciudad', sample: 'Ejemplo ilustrativo', detail: 'Ver caso',
  detailsEnd: 'Volver al recorrido', projectNav: 'Lugares de la ciudad', route: 'Recorrido de proyectos', theme: 'Modo oscuro', next: 'Siguiente',
  close: 'Cerrar', technologies: 'Tecnologías', view: 'Ver en 3D', index: 'Ciudad', map: 'Mapa', plaza: 'Plaza',
  modelAlt: 'Ciudad en miniatura con una fábrica, un escenario, un laboratorio de computación y una plaza con el Obelisco.',
  projects: projectsFor('es'),
  directory: 'Mapa de proyectos', allProjects: 'Ver los {} proyectos',
  profile: 'Sobre mí',
  bio: [
    'Soy Santiago, de Buenos Aires. Me gusta empezar por una pregunta que alguien necesita responder en su trabajo. En la planta, esa pregunta era tan concreta como saber qué faltaba para entregar un pedido.',
    'Desarrollo servicios con Node.js y TypeScript. También me ocupo de los datos y de la infraestructura para mantenerlos en producción. Hoy profundizo en DevOps y sistemas distribuidos.'
  ],
  sections: [
    ['Herramientas y prácticas', [
      ['Lenguajes', 'TypeScript, JavaScript, SQL y Rust. Formación académica en Java y C++.'],
      ['Desarrollo', 'Node.js, NestJS, TypeORM, Prisma, JWT, Auth0, React y Next.js.'],
      ['Datos', 'SQL Server, PostgreSQL y Redis. Modelado, migraciones y sincronización.'],
      ['Infraestructura', 'Docker, Podman, GitHub Actions, CI/CD, Linux, VPS y redes.'],
      ['Método', 'Git, revisión de código, pruebas automatizadas y desarrollo asistido por IA.']
    ]],
    ['Formación', [
      ['2025 – 2026', 'Tecnicatura Superior en Sistemas IT. Sistema dual AHK.'],
      ['2026', 'Técnicas de Automatización y Control Industrial. UTN FRBA.'],
      ['2019 – 2024', 'Técnico en Computación. Escuela Técnica N.º 35 Ing. Eduardo Latzina. Reconocimiento por proyecto destacado de Generación T, promoción 2024.']
    ]],
    ['Idiomas', [['Español', 'Nativo.'], ['Inglés', 'Lectura y comprensión fluidas. Expresión oral y escrita en desarrollo.']]]
  ],
  contact: 'Contacto', write: 'Escribirme por correo', top: 'Volver arriba',
  copy: 'Copiar correo', copied: 'Correo copiado', copyFail: 'Seleccioná el correo para copiarlo',
  viewer: {
    title: 'Ciudad en 3D', rotate: 'Elegí una manzana o arrastrá para girar la ciudad.', inspect: 'Arrastrá o usá las flechas para girar. Con + y − cambiás el zoom.',
    zoomIn: 'Acercar', zoomOut: 'Alejar', reset: 'Restablecer vista', left: 'Girar a la izquierda',
    right: 'Girar a la derecha', up: 'Ver desde arriba', down: 'Bajar la cámara', open: 'Ir a',
    loading: 'Preparando la vista 3D…', unavailable: 'Vista estática. Elegí un lugar para ver su imagen.',
    canvas: 'Ciudad interactiva. Usá las flechas para girar, más y menos para cambiar el zoom. También podés elegir un lugar con los botones.'
  }
}
