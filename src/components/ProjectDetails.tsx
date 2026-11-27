import { useLanguage } from '../content/language';
import { profile } from '../content/profile';

export type Project = typeof profile.projects[number];

/** Shared factual reading, used by the constellation and continuous CV. */
export default function ProjectDetails({ project, activeDetail = null, idPrefix = 'project', focused = false }: { project: Project; activeDetail?: number | null; idPrefix?: string; focused?: boolean }) {
  const language = useLanguage();
  return <div className="project-reading-body">
    {!focused && <><p className="project-role">{project.role}</p><p>{project.summary}</p></>}
    {project.details.length > 0 && <ul className="detail-list">{project.details.map((detail, index) =>
      (!focused || activeDetail === null || activeDetail === index) && <li className={`constellation-detail${activeDetail === index ? ' is-highlighted' : ''}`} key={detail} id={`${idPrefix}-${project.id}-detail-${index}`} tabIndex={-1}>{detail}</li>,
    )}</ul>}
    {!focused && 'scope' in project && project.scope && <p className="project-scope"><strong>{language === 'en' ? 'Scope.' : 'Alcance.'}</strong> {project.scope}</p>}
    {(!focused || activeDetail === null) && project.technologies.length > 0 && <p className="project-technologies">{project.technologies.join(' / ')}</p>}
  </div>;
}
