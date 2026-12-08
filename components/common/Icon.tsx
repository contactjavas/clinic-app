import { For, Switch, Match } from 'solid-js';
import type { IconNode } from 'lucide';

interface IconProps {
  icon: IconNode;
  size?: number;
  class?: string;
  fill?: string;
  strokeWidth?: number;
}

export function Icon(props: IconProps) {
  return (
    <svg
      data-component="Icon"
      xmlns="http://www.w3.org/2000/svg"
      width={props.size ?? 20}
      height={props.size ?? 20}
      viewBox="0 0 24 24"
      fill={props.fill ?? 'none'}
      stroke="currentColor"
      stroke-width={props.strokeWidth ?? 2}
      stroke-linecap="round"
      stroke-linejoin="round"
      class={props.class}
      aria-hidden="true"
    >
      <For each={props.icon}>
        {([tag, attrs]) => (
          <Switch>
            <Match when={tag === 'path'}>
              <path d={attrs.d != null ? String(attrs.d) : undefined} />
            </Match>
            <Match when={tag === 'rect'}>
              <rect
                x={attrs.x}
                y={attrs.y}
                width={attrs.width}
                height={attrs.height}
                rx={attrs.rx}
                ry={attrs.ry}
              />
            </Match>
            <Match when={tag === 'circle'}>
              <circle cx={attrs.cx} cy={attrs.cy} r={attrs.r} />
            </Match>
            <Match when={tag === 'line'}>
              <line x1={attrs.x1} y1={attrs.y1} x2={attrs.x2} y2={attrs.y2} />
            </Match>
            <Match when={tag === 'polyline'}>
              <polyline points={attrs.points != null ? String(attrs.points) : undefined} />
            </Match>
            <Match when={tag === 'polygon'}>
              <polygon points={attrs.points != null ? String(attrs.points) : undefined} />
            </Match>
            <Match when={tag === 'ellipse'}>
              <ellipse cx={attrs.cx} cy={attrs.cy} rx={attrs.rx} ry={attrs.ry} />
            </Match>
          </Switch>
        )}
      </For>
    </svg>
  );
}

export default Icon;
