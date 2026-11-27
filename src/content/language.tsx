import { createContext, useContext } from 'react'
import { profile as spanish } from './profile'
import { profile as english } from './profile.en'

export type Language = 'es' | 'en'
export const LanguageContext = createContext<Language>('es')
export const useLanguage = () => useContext(LanguageContext)
export const useProfile = () => useLanguage() === 'en' ? english : spanish

const words = {
  es: {
    about: 'Sobre mí', skills: 'Capacidades', experience: 'Experiencia', education: 'Formación', projects: 'Creaciones', contact: 'Contacto',
    fullCv: 'CV completo', home: 'Inicio', back: 'Volver al espacio', download: 'Descargar CV', skip: 'Ir al CV completo',
    appearance: 'Apariencia', light: 'Tema claro', dark: 'Tema oscuro', system: 'Tema del sistema', pause: 'Pausar movimiento', resume: 'Reanudar movimiento',
    reduced: 'Movimiento reducido según tu sistema', explore: 'Empezar a explorar', profession: 'Desarrollador de software',
    intro: <>Desarrollo backend, integración de servicios<br className="desktop-break" /> y curiosidad por nuevas formas de interacción.</>,
    continuous: 'Lectura continua', returnHome: 'Volver al inicio', nav: 'Explorar el CV', knowSkills: 'Conocer mis capacidades',
    contextSkills: 'Ver estas capacidades en contexto', exploreProjects: 'Explorar proyectos y contribuciones',
    selectedProjects: 'Una selección de trabajos que conecta desarrollo, integración e investigación técnica.',
    certificate: 'Certificación', copy: 'Copiar correo', copied: 'Correo copiado', copyManual: 'Seleccioná el correo para copiarlo manualmente.',
    title: 'Santiago Calvelo — Desarrollador de software',
  },
  en: {
    about: 'About', skills: 'Skills', experience: 'Experience', education: 'Education', projects: 'Projects', contact: 'Contact',
    fullCv: 'Full résumé', home: 'Home', back: 'Back to home', download: 'Download résumé', skip: 'Skip to full résumé',
    appearance: 'Appearance', light: 'Light theme', dark: 'Dark theme', system: 'System theme', pause: 'Pause animations', resume: 'Resume animations',
    reduced: 'Reduced motion is enabled in your system settings', explore: 'Explore the résumé', profession: 'Software developer',
    intro: <>Backend development, service integration<br className="desktop-break" /> and curiosity about new ways to interact.</>,
    continuous: 'Full résumé', returnHome: 'Back to home', nav: 'Explore the résumé', knowSkills: 'Explore my skills',
    contextSkills: 'See these skills in context', exploreProjects: 'Explore projects and contributions',
    selectedProjects: 'Selected work across software development, integration, and technical research.',
    certificate: 'Certification', copy: 'Copy email', copied: 'Email copied', copyManual: 'Select the email address to copy it manually.',
    title: 'Santiago Calvelo — Software Developer',
  },
}
export const getWords = (language: Language) => words[language]
export const useWords = () => getWords(useLanguage())
export const destinationIds = ['sobre-mi', 'capacidades', 'experiencia', 'formacion', 'creaciones', 'contacto'] as const
export const getDestinations = (language: Language) => {
  const w = words[language]
  return [w.about, w.skills, w.experience, w.education, w.projects, w.contact].map((title, i) => ({ id: destinationIds[i], title }))
}
