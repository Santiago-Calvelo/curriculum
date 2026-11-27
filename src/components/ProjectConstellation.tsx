import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useLanguage, useProfile, useWords } from '../content/language';
import { signalField, signalSuture } from '../interaction/signals';
import ProjectDetails from './ProjectDetails';
import ProjectDependencies from './ProjectDependencies';
import type { DependencyDetail } from './ProjectDependencies';
import ProjectPresence from './ProjectPresence';
import './project-constellation.css';

const topics: Record<string, string[]> = {
  sage: ['Acceso', 'Sincronización', 'Seguridad', 'Operación'],
};
const corners = [{ x: 18, y: 20 }, { x: 82, y: 20 }, { x: 18, y: 82 }, { x: 82, y: 82 }];
const topicsEn: Record<string, string[]> = { sage: ['Access', 'Synchronization', 'Security', 'Operations'] };
const exploration: Record<string, string> = {
  sage: 'Elegí una órbita para explorar mi aporte al backend.',
  ceartrack: 'Ejemplo conceptual: elegí una orden o cambiá la materia prima.',
  navi: 'Muestra visual: llamá o desviá la presencia. Reposo restablece su estado.',
};
const introductions: Record<string, string> = {
  sage: 'Backend e integraciones para invitados, acreditación, seguridad y operación de eventos.',
  ceartrack: 'Propuestas de interfaz y navegación para órdenes, pedidos, materia prima y estados de máquinas.',
  navi: 'Desarrollo experimental de una presencia visual nativa para Windows, reactiva a acciones del usuario y eventos del entorno.',
};
const explorationEn: Record<string, string> = {
  sage: 'Choose an orbit to explore my backend contributions.',
  ceartrack: 'Conceptual example: choose an order or change raw material availability.',
  navi: 'Visual study: call or redirect the presence. Rest resets its state.',
};
const introductionsEn: Record<string, string> = {
  sage: 'Backend and integrations for guests, accreditation, security, and event operations.',
  ceartrack: 'Interface and navigation concepts for orders, sales, raw materials, and machine status.',
  navi: 'Experimental development of a native visual presence for Windows, responsive to user actions and environmental events.',
};

function initialProject() {
  try {
    const stored = sessionStorage.getItem('santiago-project-focus');
    if (['sage', 'ceartrack', 'navi'].includes(stored || '')) return stored!;
  } catch { /* Selection also works without storage. */ }
  return 'sage';
}

function bringIntoView(element: HTMLElement | null) {
  if (!element) return;
  const still = document.querySelector('.experience')?.getAttribute('data-motion') === 'still';
  element.focus({ preventScroll: true });
  const bounds = element.getBoundingClientRect();
  if (bounds.top >= 24 && bounds.bottom <= window.innerHeight - 24) return;
  const top = window.scrollY + bounds.top - 32;
  window.scrollTo({ top: Math.max(0, top), behavior: still ? 'instant' : 'smooth' });
}

export default function ProjectConstellation() {
  const profile = useProfile();
  const words = useWords();
  const language = useLanguage();
  const [selected, setSelected] = useState(initialProject);
  const [activeDetail, setActiveDetail] = useState<number | null>(null);
  const [opened, setOpened] = useState(false);
  const [region, setRegion] = useState<'left' | 'right'>('right');
  const [selectionLabel, setSelectionLabel] = useState('');
  const [dependencyDetail, setDependencyDetail] = useState<DependencyDetail | null>(null);
  const selectionSource = useRef<HTMLElement | null>(null);
  const readingSpace = useRef<HTMLElement | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  const reader = useRef<HTMLHeadingElement>(null);
  const projectFocusFrame = useRef(0);
  const lens = useRef({ x: 0, y: 0, frame: 0, bounds: null as DOMRect | null });
  const project = profile.projects.find(item => item.id === selected) ?? profile.projects[0];
  const labels = (language === 'en' ? topicsEn : topics)[project.id] ?? [];
  const intro = (language === 'en' ? introductionsEn : introductions)[project.id];
  const exploring = (language === 'en' ? explorationEn : exploration)[project.id];
  const satellites = labels.map((label, index) => ({
    label, index,
    position: corners[index],
  }));

  useEffect(() => {
    const open = (event: Event) => {
      const id = (event as CustomEvent<{ projectId: string }>).detail?.projectId;
      if (!profile.projects.some(item => item.id === id)) return;
      setSelected(id);
      setActiveDetail(null);
      setOpened(true);
      setRegion('right');
      setSelectionLabel('');
      setDependencyDetail(null);
      selectionSource.current?.removeAttribute('data-suture-active');
      selectionSource.current?.setAttribute('aria-expanded', 'false');
      selectionSource.current = null;
      cancelAnimationFrame(projectFocusFrame.current);
      projectFocusFrame.current = requestAnimationFrame(() => bringIntoView(reader.current));
    };
    window.addEventListener('cv-open-project', open);
    return () => {
      window.removeEventListener('cv-open-project', open);
      cancelAnimationFrame(projectFocusFrame.current);
      cancelAnimationFrame(lens.current.frame);
      lens.current.frame = 0;
    };
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem('santiago-project-focus', project.id); } catch { /* Optional local convenience. */ }
    window.dispatchEvent(new CustomEvent('cv-project', { detail: { projectId: project.id, title: project.title } }));
  }, [project.id, project.title]);

  useEffect(() => {
    if (!opened || !readingSpace.current) { signalSuture(null); return; }
    const element = readingSpace.current;
    const measure = () => {
      const box = element.getBoundingClientRect();
      signalSuture({ left: box.left - 24, top: box.top - 16, right: box.right + 24, bottom: box.bottom + 20 });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      signalSuture(null);
    };
  }, [opened, region, project.id, activeDetail]);

  function chooseProject(index: number, element?: Element) {
    const next = profile.projects[index];
    setSelected(next.id);
    setActiveDetail(null);
    setOpened(false);
    setSelectionLabel('');
    selectionSource.current?.removeAttribute('data-suture-active');
    selectionSource.current?.setAttribute('aria-expanded', 'false');
    setDependencyDetail(null);
    signalField('open', element, next.id);
  }

  function navigateProjects(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const length = profile.projects.length;
    const next = event.key === 'ArrowRight' ? (index + 1) % length
      : event.key === 'ArrowLeft' ? (index + length - 1) % length
      : event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    chooseProject(next, buttons.current[next] ?? undefined);
    buttons.current[next]?.focus();
  }

  function openDetail(index: number | null, element: HTMLElement, label?: string, dependency?: DependencyDetail) {
    selectionSource.current?.removeAttribute('data-suture-active');
    selectionSource.current?.setAttribute('aria-expanded', 'false');
    selectionSource.current = element;
    element.setAttribute('data-suture-active', 'true');
    element.setAttribute('aria-expanded', 'true');
    element.setAttribute('aria-controls', 'suture-reading');
    setDependencyDetail(dependency ?? null);
    const bounds = stage.current!.getBoundingClientRect();
    const source = element.getBoundingClientRect();
    setRegion(source.left + source.width / 2 < bounds.left + bounds.width / 2 ? 'left' : 'right');
    setActiveDetail(index);
    setOpened(true);
    setSelectionLabel(label ?? labels[index ?? -1] ?? '');
    signalField('detail', element, project.id);
    if (window.innerWidth <= 1100) return;
    requestAnimationFrame(() => {
      reader.current?.focus({ preventScroll: true });
      const box = reader.current?.getBoundingClientRect();
      if (box && (box.top < 24 || box.bottom > window.innerHeight - 24)) {
        window.scrollTo({ top: Math.max(0, window.scrollY + box.top - 32), behavior: 'instant' });
      }
    });
  }

  function closeDetail(restoreFocus = true) {
    setOpened(false);
    setActiveDetail(null);
    selectionSource.current?.removeAttribute('data-suture-active');
    selectionSource.current?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) returnToSelection();
    signalField('leave');
  }

  function returnToSelection() {
    const source = selectionSource.current;
    if (!source?.isConnected) return;
    source.focus({ preventScroll: true });
    const box = source.getBoundingClientRect();
    if (box.top < 16 || box.bottom > window.innerHeight - 24) source.scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  function refract(clientX?: number, clientY?: number) {
    const current = lens.current;
    const still = document.querySelector('.experience')?.getAttribute('data-motion') === 'still';
    const bounds = current.bounds;
    const x = !still && bounds && clientX !== undefined ? Math.max(-1, Math.min(1, (clientX - bounds.left) / bounds.width * 2 - 1)) * 4 : 0;
    const y = !still && bounds && clientY !== undefined ? Math.max(-1, Math.min(1, (clientY - bounds.top) / bounds.height * 2 - 1)) * 3 : 0;
    if (current.x === x && current.y === y) return;
    current.x = x;
    current.y = y;
    if (current.frame) return;
    current.frame = requestAnimationFrame(() => {
      current.frame = 0;
      stage.current?.style.setProperty('--lens-x', `${current.x}px`);
      stage.current?.style.setProperty('--lens-y', `${current.y}px`);
    });
  }

  return <div className="project-constellation" data-project={project.id} data-suture={opened ? 'open' : 'closed'} data-region={region}
    onKeyDown={event => { if (event.key === 'Escape' && opened) { event.stopPropagation(); event.nativeEvent.stopImmediatePropagation(); closeDetail(); } }}>
    <div className="project-switcher" role="tablist" aria-label={words.projects}>{profile.projects.map((item, index) =>
      <button className="project-switch" type="button" role="tab" id={`project-tab-${item.id}`} key={item.id}
        ref={element => { buttons.current[index] = element; }} aria-selected={item.id === project.id}
        aria-controls="constellation-project-reading" tabIndex={item.id === project.id ? 0 : -1}
        onKeyDown={event => navigateProjects(event, index)} onFocus={event => signalField('focus', event.currentTarget, item.id)}
        onClick={event => chooseProject(index, event.currentTarget)}>
        <span className="project-switch-star" aria-hidden="true" /><span>{item.title}</span>
      </button>,
    )}</div>
    <div id="constellation-project-reading" role="tabpanel" aria-labelledby={`project-tab-${project.id}`}>
    <div className="project-context">
      <div className="project-identity">
      <h2>{project.title}<span>{project.subtitle}</span></h2>
      <p className="project-context-role">{project.role}</p>
      </div>
      <div className="project-brief"><p>{intro}</p>
      {'scope' in project && <p className="project-context-scope">{project.scope}</p>}</div>
    </div>
    <p className="project-exploration">{exploring}</p>
    <div className="suture-space">
    <div ref={stage} className="project-interaction" tabIndex={-1}>
    {project.id === 'sage' ? <><div className="constellation-stage" role="group" aria-label={language === 'en' ? 'SAGE feature orbits' : 'Órbitas funcionales de SAGE'}
      onPointerEnter={event => { lens.current.bounds = event.currentTarget.getBoundingClientRect(); }}
      onPointerMove={event => { if (event.pointerType === 'mouse') refract(event.clientX, event.clientY); }}
      onPointerLeave={() => refract()}>
      <svg className="constellation-lines" viewBox="0 0 640 260" preserveAspectRatio="none" aria-hidden="true">
        <ellipse className="orbit-guide" cx="320" cy="130" rx="215" ry="80" transform="rotate(-12 320 130)" />
        {satellites.map(({ index, position }) => {
          const x = position.x * 6.4, y = position.y * 2.6;
          return <path className="topic-thread" key={`${project.id}-${index}`} data-active={activeDetail === index}
            d={`M320 130 C${320 + (x - 320) * .45} ${130 + (index % 2 ? 35 : -35)}, ${x} ${y + (y < 130 ? 32 : -32)}, ${x} ${y}`} />;
        })}
      </svg>
      <button className={`project-core core-${project.id}`} type="button" aria-label={`${language === 'en' ? 'Read contribution for' : 'Leer la contribución en'} ${project.title}`}
        aria-controls="constellation-project-reading" onFocus={event => signalField('focus', event.currentTarget, project.id)}
        onClick={event => openDetail(null, event.currentTarget)}>
        <span className="project-core-sphere" key={project.id} aria-hidden="true"><i /><i /><i /></span><span>{project.title}</span>
      </button>
      {satellites.map(({ label, index, position }) => <button type="button" className="project-satellite" key={`${project.id}-${label}`}
        style={{ left: `${position.x}%`, top: `${position.y}%` }} aria-pressed={activeDetail === index}
        aria-controls="suture-reading" aria-label={`${label}: ${language === 'en' ? 'view contribution for' : 'ver aporte de'} ${project.title}`}
        onFocus={event => signalField('focus', event.currentTarget, project.id)} onClick={event => openDetail(index, event.currentTarget)}>
        <span className="satellite-dot" aria-hidden="true" /><span className="satellite-label">{label}</span>
      </button>)}
    </div>
    </>
    : project.id === 'ceartrack' ? <ProjectDependencies onDetail={openDetail} />
    : <ProjectPresence onDetail={openDetail} onRest={() => closeDetail(false)} />}
    {project.id !== 'sage' && <button type="button" className="suture-overview" aria-controls="suture-reading" onClick={event => openDetail(null, event.currentTarget)}>{language === 'en' ? 'Read contribution for' : 'Leer la contribución en'} {project.title}</button>}
    {opened && <div className="suture-selection" role="status">{selectionLabel || (language === 'en' ? 'Full contribution' : 'Contribución completa')}
      <button type="button" onClick={() => { reader.current?.focus({ preventScroll: true }); reader.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); }}>{language === 'en' ? 'Read details' : 'Leer detalle'}</button>
    </div>}
    </div>
    <section ref={readingSpace} hidden={!opened} className="constellation-reader" id="suture-reading" aria-labelledby="suture-heading">
      <div className="constellation-reader-header"><h2 ref={reader} tabIndex={-1}>{project.title}</h2>
        <button type="button" className="constellation-return" aria-label={language === 'en' ? 'Close details' : 'Cerrar detalle'} onClick={() => closeDetail()}>{language === 'en' ? 'Close' : 'Cerrar'} <span aria-hidden="true">×</span></button>
      </div>
      <h3 id="suture-heading" className="suture-topic">{selectionLabel || (language === 'en' ? 'Contribution' : 'Contribución')}</h3>
      {dependencyDetail ? <div className="project-reading-body dependency-reading">
        <p className="project-role">{language === 'en' ? 'Conceptual dependency example' : 'Ejemplo conceptual de dependencias'}</p>
        <p>{dependencyDetail.representation}</p><p>{dependencyDetail.relationship}</p>
      </div> : <ProjectDetails project={project} activeDetail={activeDetail} focused />}
      {activeDetail !== null && <button type="button" className="suture-back" onClick={() => {
        setActiveDetail(null); setDependencyDetail(null); setSelectionLabel('');
        selectionSource.current?.removeAttribute('data-suture-active');
        selectionSource.current?.setAttribute('aria-expanded', 'false');
        reader.current?.focus({ preventScroll: true });
      }}>{language === 'en' ? 'View full contribution' : 'Ver toda la contribución'}</button>}
    </section>
    </div>
    </div>
  </div>;
}
