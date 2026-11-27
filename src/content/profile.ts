/** Hechos profesionales: CV proporcionado por Santiago, sin atribuciones añadidas. */
export const profile = {
  name: 'Santiago Calvelo Falduti',
  email: 'scalvelo15@gmail.com',
  location: 'Ciudad Autónoma de Buenos Aires, Argentina',
  intro: [
    'Soy desarrollador de software y técnico IT. Trabajo con backend, integración de servicios, bases de datos e infraestructura para resolver problemas operativos mediante software.',
    'Me interesa explorar interfaces, sistemas nativos y nuevas formas de interacción entre las personas y la tecnología. Combino esa curiosidad con la resolución de problemas, el trabajo en equipo y el aprendizaje continuo.',
  ],
  skills: [
    {
      title: 'Desarrollo',
      items: ['Java', 'JavaScript', 'SQL', 'Node.js', 'NestJS', 'React', 'Next.js', 'Rust', 'C/C++'],
    },
    {
      title: 'Datos e infraestructura',
      items: ['PostgreSQL', 'SQL Server', 'Prisma', 'Git', 'Docker', 'Redis', 'Linux', 'Redes', 'Hardware'],
    },
    {
      title: 'Sistemas e interacción',
      items: ['Win32', 'Direct2D / DirectWrite', 'Automatización industrial', 'PLC', 'Soporte técnico'],
    },
    {
      title: 'Trabajo y comunicación',
      items: ['Resolución de problemas', 'Trabajo en equipo', 'Comunicación', 'Adaptabilidad', 'Aprendizaje continuo', 'Organización', 'Inglés técnico intermedio'],
    },
  ],
  experience: [
    {
      company: 'CEARCA S.A.',
      role: 'Técnico IT',
      period: 'Abril de 2025 — Actualidad',
      location: 'La Tablada, Buenos Aires',
      details: [
        'Diagnóstico y resolución de problemas de conectividad, soporte técnico a usuarios y atención de incidencias de hardware, software y sistemas empresariales.',
        'Colaboración en el mantenimiento y la expansión de la infraestructura de red empresarial.',
        'Desarrollo y mantenimiento de aplicaciones internas. Diseñé y desarrollé CEARTrack de forma integral, desde el frontend en Next.js y el backend en NestJS hasta su integración con los sistemas de la empresa.',
      ],
    },
  ],
  education: [
    {
      title: 'Tecnicatura superior en Sistemas IT',
      institution: 'Sistema dual AHK',
      period: '2025 — Actualidad',
      details: ['Programación, bases de datos, redes, sistemas operativos, PLC y automatización industrial.'],
    },
    {
      title: 'Técnico en Computación',
      institution: 'Escuela Técnica N.º 35 Ing. Eduardo Latzina',
      period: '2019 — 2024',
      details: [
        'Programación, soporte IT e infraestructura.',
        'Reconocimiento por proyecto destacado en la promoción 2024 de Generación T. Promedio: 7,91/10.',
      ],
    },
  ],
  certification: {
    title: 'Técnicas de Automatización y Control Industrial',
    institution: 'Centro de e-Learning UTN FRBA',
    date: '20 de mayo de 2026',
  },
  projects: [
    {
      id: 'sage',
      title: 'SAGE',
      subtitle: 'Plataforma de gestión de eventos',
      role: 'Líder de desarrollo backend',
      summary: 'Liderazgo del desarrollo backend y evolución de una plataforma de gestión de eventos, con foco en integraciones, seguridad, procesos operativos e infraestructura.',
      details: [
        'Invitados y acreditación: lógica de acceso, importación CSV, invitaciones por correo, códigos QR y envíos programados con Resend.',
        'Endpoints de sincronización con sage-agent, registro de movimientos y funcionalidades backend de mapas, puntos de interés y recorridos.',
        'Autenticación con Auth0, controles de permisos, cambios de esquema, migraciones, integridad de datos y búsqueda global con filtros de acceso.',
        'Estadísticas, reportes, pruebas, documentación, automatización de despliegues con Docker y GitHub Actions, y caché Redis.',
      ],
      scope: 'Participación en integraciones con sage-agent y ajustes puntuales de contratos frontend-backend. El frontend de producción y el sistema de IA no forman parte de mi autoría.',
      technologies: ['NestJS', 'Prisma', 'PostgreSQL', 'Docker', 'Redis', 'Auth0', 'GitHub Actions', 'Resend'],
    },
    {
      id: 'ceartrack',
      title: 'CEARTrack',
      subtitle: 'Gestión de producción industrial',
      role: 'Autor y desarrollador full-stack',
      summary: 'Diseñé y desarrollé una plataforma web, hoy utilizada por Producción, que integra información de los sistemas existentes para seguir órdenes, productos y pedidos desde la planificación hasta la fabricación y entrega.',
      details: [
        'Trazabilidad de órdenes agrupadas por producto final, vinculadas con pedidos, etapas de fabricación, máquinas, clientes y avance.',
        'Planificación de pedidos y producción: necesidades y disponibilidad de materia prima, cobertura con stock y estado de máquinas.',
        'Informe de producción por camión con asignación de órdenes compartidas entre pedidos para reconstruir el recorrido de cada producto; reportes exportables a Excel de tiempos por operario y máquina, y stock de bobinas.',
        'Integración y sincronización con SQL Server y sistemas externos; eventos SSE notifican el estado y fin de las sincronizaciones y disparan la actualización de órdenes y mantenimiento. Incluye módulos de mantenimiento de máquinas y laboratorio.',
        'Permisos por usuario y rol, carpetas personalizadas para organizar órdenes y despliegue con contenedores.',
      ],
      scope: 'Autoría y desarrollo individual de punta a punta, desde el relevamiento de necesidades y el diseño hasta el frontend, backend, integración con datos operativos y puesta en funcionamiento.',
      technologies: ['Next.js', 'React', 'TypeScript', 'NestJS', 'TypeORM', 'SQL Server', 'React Query', 'Podman Compose'],
    },
    {
      id: 'navi',
      title: 'NAVI',
      subtitle: 'Asistente computacional',
      role: 'Proyecto personal · Software nativo para Windows',
      summary: 'Desarrollo experimental de una presencia visual no convencional para el escritorio de Windows, que reacciona a acciones del usuario y eventos del entorno sin depender de una interfaz de aplicación tradicional.',
      details: [
        'Ventanas superpuestas transparentes y renderizado nativo mediante Rust, Win32, Direct2D y DirectWrite.',
        'Reacciones visuales contextuales, comportamiento orgánico y atención al consumo de recursos en reposo.',
        'Enfoque en programación de sistemas, interacción humano-computadora y experimentación visual.',
      ],
      technologies: ['Rust', 'Win32', 'Direct2D', 'DirectWrite'],
    },
  ],
};
