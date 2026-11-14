import { useEffect, useRef, useState } from 'react'
import { profile } from '../content/profile'
import Icon from './Icon'
import ProjectConstellation from './ProjectConstellation'
import ProjectDetails from './ProjectDetails'

export const destinations = [
  { id: 'sobre-mi', title: 'Sobre mí' },
  { id: 'capacidades', title: 'Capacidades' },
  { id: 'experiencia', title: 'Experiencia' },
  { id: 'formacion', title: 'Formación' },
  { id: 'creaciones', title: 'Creaciones' },
  { id: 'contacto', title: 'Contacto' },
] as const
export type SectionId = typeof destinations[number]['id']
export const cvUrl = `${import.meta.env.BASE_URL}cv-santiago-calvelo.pdf`

function Contact() {
  const [status, setStatus] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copyEmail() {
    clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(profile.email)
      setStatus('Correo copiado')
    } catch { setStatus('Seleccioná el correo para copiarlo manualmente.') }
    timer.current = setTimeout(() => setStatus(''), 4000)
  }
  return <div className="contact-content">
    <a className="email-link" href={`mailto:${profile.email}`}>{profile.email}<Icon name="arrow" /></a>
    <div className="contact-actions"><button className="text-control" onClick={copyEmail}><Icon name={status === 'Correo copiado' ? 'check' : 'copy'} />Copiar correo</button><a className="text-control" href={cvUrl} download><Icon name="download" />Descargar CV</a></div>
    <p className="copy-status" role="status">{status}</p>
    <p className="location">{profile.location}</p>
  </div>
}

function ProjectList({ expanded }: { expanded: boolean }) {
  return <div className="projects">{profile.projects.map((project) => <details className="project" key={project.id} open={expanded || undefined}>
    <summary><span><h3 className="project-title">{project.title}</h3><span className="project-subtitle">{project.subtitle}</span></span><span className="expand-mark" aria-hidden="true" /></summary>
    <div className="project-body"><ProjectDetails project={project} idPrefix="linear-project" /></div>
  </details>)}</div>
}

export default function SectionContent({ id, expanded = false }: { id: SectionId, expanded?: boolean }) {
  switch (id) {
    case 'sobre-mi': return <>
      <div className="about-narrative">{profile.intro.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
      <div className="about-signature"><span>Santiago Calvelo Falduti</span><small>{profile.location}</small></div>
      <a className="inline-link" href="#capacidades">Conocer mis capacidades <Icon name="arrow" /></a>
    </>
    case 'capacidades': return <>
      <div className="skill-groups">{profile.skills.map((group) => <section className="skill-group" key={group.title}><h2>{group.title}</h2><ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul></section>)}</div>
      <a className="inline-link" href="#creaciones">Ver estas capacidades en contexto <Icon name="arrow" /></a>
    </>
    case 'experiencia': return <>
      <div className="work-timeline">{profile.experience.map((job) => <section className="timeline-entry" key={job.company}><p className="entry-period">{job.period}</p><div className="entry-identity"><h2>{job.company}</h2><p className="entry-role">{job.role}</p><p className="entry-location">{job.location}</p></div><ul className="detail-list">{job.details.map((detail) => <li key={detail}>{detail}</li>)}</ul></section>)}</div>
      <a className="inline-link" href="#creaciones">Explorar proyectos y contribuciones <Icon name="arrow" /></a>
    </>
    case 'formacion': return <>
      <div className="education-timeline">{profile.education.map((item) => <section className="timeline-entry" key={item.title}><p className="entry-period">{item.period}</p><div className="entry-identity"><h2>{item.title}</h2><p className="entry-role">{item.institution}</p></div><div className="entry-description">{item.details.map((detail) => <p key={detail}>{detail}</p>)}</div></section>)}
      <section className="timeline-entry certification"><p className="entry-period">{profile.certification.date}<span>Certificación</span></p><div className="entry-identity"><h2>{profile.certification.title}</h2><p>{profile.certification.institution}</p></div></section></div>
    </>
    case 'creaciones': return <>
      {expanded && <p>Una selección de trabajos que conecta desarrollo, integración e investigación técnica.</p>}
      {expanded ? <ProjectList expanded /> : <><ProjectConstellation /><div className="projects-print"><ProjectList expanded /></div></>}
    </>
    case 'contacto': return <Contact />
  }
}
