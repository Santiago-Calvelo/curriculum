import type { FieldOptions } from './field-options';
import HeroField from './HeroField';

/** Decorative geometry; all destinations remain ordinary semantic HTML controls. */
export default function Field(options: FieldOptions & { composition: string }) {
  return <HeroField {...options} />;
}
