import { useEffect, useRef, useState } from 'react';
import { AstralField } from './AstralField';
import type { FieldOptions } from './field-options';

/** One persistent scene, with measured quiet space for the hero or the CV. */
export default function HeroField(options: FieldOptions & { composition: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<AstralField | null>(null);
  const initial = useRef(options);
  const [forceCanvas, setForceCanvas] = useState(false);

  useEffect(() => {
    if (!canvas.current) return;
    const hero = () => {
      const rect = canvas.current!.getBoundingClientRect();
      const introduction = document.querySelector('.introduction');
      const reading = document.querySelector('.reading-region');
      if (reading) {
        if (document.querySelector('.is-creations')) {
          const heading = document.querySelector('.reading-heading')!.getBoundingClientRect();
          return { right: .48, bottom: (heading.bottom + 48) / rect.height, reading: false,
            portals: [{ x: .258, y: .527 }, { x: .732, y: .547 }] };
        }
        const section = document.querySelector('.experience')?.getAttribute('data-section');
        const anchors = section === 'capacidades' ? [{ x: .46, y: .38 }, { x: .77, y: .78 }]
          : section === 'experiencia' ? [{ x: .34, y: .72 }, { x: .82, y: .53 }]
          : section === 'formacion' ? [{ x: .24, y: .54 }, { x: .76, y: .84 }]
          : [{ x: .26, y: .72 }, { x: .78, y: .68 }];
        return {
          right: 0,
          bottom: 0,
          reading: false,
          portals: anchors,
        };
      }
      const intro = introduction!.getBoundingClientRect();
      return {
        right: (intro.right - rect.left) / rect.width,
        bottom: (intro.bottom - rect.top) / rect.height,
        reading: false,
        portals: [...document.querySelectorAll('.portal-orbit')].map(element => {
          const box = element.getBoundingClientRect();
          return { x: (box.left + box.width / 2 - rect.left) / rect.width, y: (box.top + box.height / 2 - rect.top) / rect.height };
        }),
      };
    };
    let instance: AstralField;
    try { instance = new AstralField(canvas.current, initial.current, hero, forceCanvas); }
    catch (error) {
      console.warn('El campo astral usa el renderizador de compatibilidad.', error);
      if (!forceCanvas) setForceCanvas(true);
      return;
    }
    engine.current = instance;
    let disposed = false;
    void document.fonts.ready.then(() => { if (!disposed) instance.reset(); });
    return () => { disposed = true; instance.dispose(); engine.current = null; };
  }, [forceCanvas]);

  useEffect(() => {
    engine.current?.update(options);
  }, [options.theme, options.reading, options.creations, options.paused, options.reducedMotion, forceCanvas]);

  useEffect(() => { engine.current?.reset(); }, [options.composition]);

  return <canvas key={forceCanvas ? 'canvas' : 'gpu'} ref={canvas} className="organic-field" aria-hidden="true" data-engine="astral" />;
}
