export type FieldAction = 'focus' | 'open' | 'detail' | 'save' | 'navigate' | 'leave';

export interface FieldReaction {
  action: FieldAction;
  clientX: number;
  clientY: number;
  project?: string;
}

/** Viewport bounds of the reading space opened by a project selection. */
export interface FieldSuture {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function signalSuture(region: FieldSuture | null) {
  window.dispatchEvent(new CustomEvent<FieldSuture | null>('field-suture', { detail: region }));
}

/** Acknowledges an actual interface action using the existing physical field. */
export function signalField(action: FieldAction, element?: Element | null, project?: string) {
  const bounds = element?.getBoundingClientRect();
  const detail: FieldReaction = {
    action,
    clientX: bounds ? bounds.left + bounds.width / 2 : window.innerWidth * .74,
    clientY: bounds ? bounds.top + bounds.height / 2 : window.innerHeight * .55,
    project,
  };
  window.dispatchEvent(new CustomEvent<FieldReaction>('field-reaction', { detail }));
}
