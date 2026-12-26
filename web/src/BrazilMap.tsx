import type { Paint } from './color.ts';
import brazil from './generated/brazil.json';

interface Props {
  label: string;
  paints: Paint[];
  values: string[];
  chosen: string | null;
  onChoose: (id: string) => void;
}

/** States too small for a label inside: where the label goes, from the middle of the state. */
const OUTSIDE: Record<string, [number, number]> = {
  RN: [70, -30],
  PB: [80, -4],
  PE: [112, 14],
  AL: [82, 32],
  SE: [66, 44],
  ES: [62, 10],
  RJ: [70, 30],
  SC: [84, 14],
};

/** Room at the right for the labels outside. */
const LABELS = 85;

/** The Federal District is a dot inside Goiás: a label would hide both. */
const SURROUNDED = 'DF';

export default function BrazilMap({ label, paints, values, chosen, onChoose }: Props) {
  const selected = brazil.states.find((state) => state.id === chosen);
  return (
    <svg className="map" viewBox={`0 0 ${brazil.width + LABELS} ${brazil.height}`} role="group" aria-label={label}>
      {brazil.states.map((state, i) => (
        <path
          key={state.id}
          d={state.path}
          fill={paints[i]!.fill}
          role="button"
          tabIndex={0}
          aria-pressed={state.id === chosen}
          aria-label={`${state.name}: ${values[i]}`}
          onClick={() => onChoose(state.id)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            onChoose(state.id);
          }}
        />
      ))}
      {selected && <path className="map-chosen" d={selected.path} aria-hidden="true" />}
      <g className="map-labels" aria-hidden="true">
        {brazil.states.map((state, i) => {
          const away = OUTSIDE[state.id];
          if (state.id === SURROUNDED) return null;
          const [x, y] = state.center as [number, number];
          const [dx, dy] = away ?? [state.id === 'GO' ? -20 : 0, state.id === 'GO' ? 22 : 0];
          return (
            <text key={state.id} x={x + dx} y={y + dy} fill={away ? '#10272f' : paints[i]!.ink}>
              {state.id}
            </text>
          );
        })}
      </g>
    </svg>
  );
}
