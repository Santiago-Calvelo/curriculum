import { useState } from 'react';
import { signalField } from '../interaction/signals';
import './project-dependencies.css';

export interface ProjectDependenciesProps {
  onDetail: (index: number, element: HTMLElement, label?: string, detail?: DependencyDetail) => void;
}
export interface DependencyDetail { representation: string; relationship: string }
const descriptions: Record<string, DependencyDetail> = {
  order: { representation: 'La orden representa un trabajo de producción dentro de este esquema ilustrativo. A y B permiten alternar el contexto del ejemplo; no son órdenes reales.', relationship: 'Al elegir una orden se destacan su máquina, su pedido y el recurso asociado. Si la materia prima queda pendiente, el esquema señala esas dependencias como afectadas.' },
  machine: { representation: 'La máquina representa el equipo asociado a la orden del ejemplo. Su nombre sigue la orden elegida.', relationship: 'La conexión permite ver el equipo en el contexto de la orden y del pedido. Al marcar el recurso como pendiente, su estado pasa a «Por replanificar» en esta simulación.' },
  request: { representation: 'El pedido representa la demanda vinculada a la orden del ejemplo.', relationship: 'Comparte la relación con la orden, la máquina y la materia prima. El estado «Afectado» ilustra que un recurso pendiente repercute en esa cadena; no indica un pedido de producción real.' },
  resource: { representation: 'La materia prima representa el recurso del que depende la orden en este ejemplo. El control alterna entre disponible y pendiente.', relationship: 'El cambio actualiza las conexiones y los estados de la orden, su máquina y su pedido. Se trata de una relación conceptual para explorar dependencias, no de datos industriales reales.' },
};

/** A deliberately small illustration of relationships, not live production data. */
export default function ProjectDependencies({ onDetail }: ProjectDependenciesProps) {
  const [order, setOrder] = useState<number | null>(null);
  const [available, setAvailable] = useState(true);

  function chooseOrder(index: number, element: HTMLButtonElement) {
    setOrder(index);
    signalField('open', element, 'ceartrack');
    onDetail(1, element, `Orden ${index === 0 ? 'A' : 'B'}`, descriptions.order);
  }

  return <div className="project-dependencies" data-order={order} data-available={available}>
    <div className="dependency-caption"><span>Sistema de dependencias</span><span>Esquema interactivo</span></div>
    <div className="dependency-map" role="group" aria-label="Relaciones de una orden de producción: ejemplo interactivo">
      <svg className="dependency-traces" viewBox="0 0 600 220" preserveAspectRatio="none" aria-hidden="true">
        <path className="dependency-idle-trace" d="M85 69H201V159H85M201 114H288M288 44V183M288 44H348M288 183H348M288 114H515" />
        <path className="dependency-order-trace" d={order === null ? '' : order === 0 ? 'M85 69H201V114H288' : 'M85 159H201V114H288'} />
        <path className="dependency-linked-trace" d="M288 114V44H348M288 114H515" />
        <path className="dependency-resource-trace" d="M288 114V183H348" />
        <circle className="dependency-junction" cx="288" cy="114" r="3" />
      </svg>
      {[0, 1].map(index => <button className={`dependency-block dependency-order dependency-order-${index}`} key={index}
        type="button" aria-pressed={order === index} onFocus={event => signalField('focus', event.currentTarget, 'ceartrack')}
        onClick={event => chooseOrder(index, event.currentTarget)}>
        <span className="dependency-block-label">Orden {index === 0 ? 'A' : 'B'}</span>
        <span className="dependency-block-state">{order === index ? available ? 'Relacionada' : 'En espera' : 'Seleccionar'}</span>
      </button>)}
      <button type="button" className="dependency-block dependency-machine" data-linked={order !== null} onClick={event => onDetail(1, event.currentTarget, 'Máquina', descriptions.machine)}>
        <span className="dependency-block-label">Máquina {order === null ? '' : order === 0 ? 'A' : 'B'}</span>
        <span className="dependency-block-state">{available ? 'Planificación' : 'Por replanificar'}</span>
      </button>
      <button type="button" className="dependency-block dependency-request" data-linked={order !== null} onClick={event => onDetail(1, event.currentTarget, 'Pedido', descriptions.request)}>
        <span className="dependency-block-label">Pedido {order === null ? '' : order === 0 ? 'A' : 'B'}</span>
        <span className="dependency-block-state">{available ? 'Vinculado' : 'Afectado'}</span>
      </button>
      <button className="dependency-block dependency-resource" type="button" aria-pressed={available}
        aria-label={`Materia prima: ${available ? 'disponible, marcar como pendiente' : 'pendiente, marcar como disponible'}`}
        onFocus={event => signalField('focus', event.currentTarget, 'ceartrack')}
        onClick={event => { setAvailable(value => !value); onDetail(1, event.currentTarget, 'Materia prima', descriptions.resource); }}>
        <span className="dependency-block-label">Materia prima</span>
        <span className="dependency-block-state"><i aria-hidden="true" />{available ? 'Disponible' : 'Pendiente'}</span>
      </button>
    </div>
    <div className="dependency-summary"><p className="dependency-feedback" aria-live="polite" aria-atomic="true">
      {order === null ? available ? 'Elegí una orden para destacar sus relaciones.' : 'Recurso pendiente: elegí una orden para explorar qué relaciones afecta.' : available ? `Orden ${order === 0 ? 'A' : 'B'}: máquina, pedido y recurso conectados.` : `El recurso pendiente afecta a la orden ${order === 0 ? 'A' : 'B'}, su máquina y su pedido.`}
      <span>Seleccioná otra orden o cambiá la disponibilidad de la materia prima.</span>
    </p>
    <div className="dependency-contributions" aria-label="Aportes de CEARTrack">
      {['Interfaz', 'Integración'].map((label, index) => <button type="button" key={label}
        aria-controls="suture-reading" aria-label={`${label}: ver aporte de CEARTrack`}
        onFocus={event => signalField('focus', event.currentTarget, 'ceartrack')}
        onClick={event => onDetail(index, event.currentTarget, label)}>
        <span aria-hidden="true" />{label}<span aria-hidden="true">↗</span>
      </button>)}
    </div>
    </div>
  </div>;
}
