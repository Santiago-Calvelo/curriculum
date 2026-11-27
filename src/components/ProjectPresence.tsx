import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { signalField } from '../interaction/signals';
import { useLanguage } from '../content/language';
import './project-presence.css';

interface ProjectPresenceProps {
  onDetail: (index: number, element: HTMLElement, label?: string) => void;
  onRest: () => void;
}

type Manifestation = 'rest' | 'gathered' | 'displaced';

const fragments = [
  { x: -55, y: 8, height: 24, lean: -20 },
  { x: -37, y: -14, height: 56, lean: 17 },
  { x: -24, y: 6, height: 85, lean: -8 },
  { x: -10, y: -8, height: 116, lean: 11 },
  { x: 3, y: 5, height: 99, lean: -13 },
  { x: 19, y: -14, height: 70, lean: 14 },
  { x: 34, y: 10, height: 44, lean: -16 },
  { x: 49, y: -4, height: 22, lean: 9 },
];

/** A local, bounded visual response; it does not impersonate the desktop assistant. */
export default function ProjectPresence({ onDetail, onRest }: ProjectPresenceProps) {
  const language = useLanguage();
  const [manifestation, setManifestation] = useState<Manifestation>('rest');
  const [attended, setAttended] = useState(false);
  const [response, setResponse] = useState(0);
  const surface = useRef<HTMLButtonElement>(null);
  const pointer = useRef({ x: 0, y: 0, frame: 0, bounds: null as DOMRect | null });

  useEffect(() => () => cancelAnimationFrame(pointer.current.frame), []);

  function follow(clientX?: number, clientY?: number) {
    const current = pointer.current;
    const still = document.querySelector('.experience')?.getAttribute('data-motion') === 'still'
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const bounds = current.bounds;
    const x = !still && bounds && clientX !== undefined
      ? Math.max(-1, Math.min(1, (clientX - bounds.left) / bounds.width * 2 - 1)) * 19 : 0;
    const y = !still && bounds && clientY !== undefined
      ? Math.max(-1, Math.min(1, (clientY - bounds.top) / bounds.height * 2 - 1)) * 9 : 0;
    if (current.x === x && current.y === y) return;
    current.x = x;
    current.y = y;
    if (current.frame) return;
    current.frame = requestAnimationFrame(() => {
      current.frame = 0;
      surface.current?.style.setProperty('--presence-x', `${current.x}px`);
      surface.current?.style.setProperty('--presence-y', `${current.y}px`);
    });
  }

  function manifest(next: Manifestation, element: HTMLElement) {
    setManifestation(next);
    setResponse(previous => next === 'rest' ? 0 : previous + 1);
    signalField(next === 'rest' ? 'leave' : 'open', element, 'navi');
    if (next === 'rest') onRest();
    else onDetail(1, element, next === 'gathered' ? (language === 'en' ? 'Reactions · Call' : 'Reacciones · Llamar') : (language === 'en' ? 'Reactions · Redirect' : 'Reacciones · Desviar'));
  }

  const status = language === 'en'
    ? manifestation === 'gathered' ? 'The signal gathers.' : manifestation === 'displaced' ? 'The signal unfolds.' : attended ? 'The presence is attentive.' : 'The presence is waiting.'
    : manifestation === 'gathered' ? 'La señal se reúne.' : manifestation === 'displaced' ? 'La señal se desdobla.' : attended ? 'La presencia atiende.' : 'La presencia espera.';

  return <div className="project-presence" data-manifestation={manifestation} data-attended={attended}
    onFocusCapture={() => setAttended(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setAttended(false); }}>
    <button className="presence-surface" ref={surface} type="button" aria-label={language === 'en' ? 'Call NAVI presence' : 'Llamar a la presencia de NAVI'}
      onPointerEnter={event => {
        pointer.current.bounds = event.currentTarget.getBoundingClientRect();
        setAttended(true);
      }}
      onPointerMove={event => { if (event.pointerType === 'mouse') follow(event.clientX, event.clientY); }}
      onPointerLeave={event => {
        follow();
        if (!event.currentTarget.parentElement?.contains(document.activeElement)) setAttended(false);
      }}
      onFocus={event => signalField('focus', event.currentTarget, 'navi')}
      onClick={event => manifest('gathered', event.currentTarget)}>
      <span className="presence-apparition" aria-hidden="true">
        <span className="presence-afterimage" />
        {fragments.map((fragment, index) => <i className="presence-fragment" key={index}
          style={{ '--fragment-x': `${fragment.x}px`, '--fragment-y': `${fragment.y}px`,
            '--fragment-height': `${fragment.height}px`, '--fragment-lean': `${fragment.lean}deg` } as CSSProperties} />)}
        {response > 0 && <span key={response} className="presence-acknowledgement" />}
      </span>
    </button>
    <div className="presence-response">
      <p role="status" aria-live="polite" aria-atomic="true">{status}</p>
      <div className="presence-actions" aria-label={language === 'en' ? 'Interact with the presence' : 'Interactuar con la presencia'}>
        <button type="button" aria-pressed={manifestation === 'gathered'} onClick={event => manifest('gathered', event.currentTarget)}>{language === 'en' ? 'Call' : 'Llamar'}</button>
        <button type="button" aria-pressed={manifestation === 'displaced'} onClick={event => manifest('displaced', event.currentTarget)}>{language === 'en' ? 'Redirect' : 'Desviar'}</button>
        <button type="button" aria-pressed={manifestation === 'rest'} onClick={event => manifest('rest', event.currentTarget)}>{language === 'en' ? 'Rest' : 'Reposo'}</button>
      </div>
    </div>
    <div className="presence-contributions" role="group" aria-label={language === 'en' ? 'Explore NAVI contributions' : 'Explorar aportes de NAVI'}>
      {(language === 'en' ? ['Rendering', 'Reactions', 'Systems'] : ['Renderizado', 'Reacciones', 'Sistemas']).map((label, index) =>
        <button type="button" key={label} aria-controls="suture-reading"
          aria-label={`${label}: ${language === 'en' ? 'view NAVI contribution' : 'ver aporte de NAVI'}`}
          onFocus={event => signalField('focus', event.currentTarget, 'navi')}
          onClick={event => onDetail(index, event.currentTarget, label)}>{label}</button>)}
    </div>
  </div>;
}
