import { fitLettering } from './lettering.ts';

interface Props {
  /** In capitals. Empty while nobody has typed. */
  name: string;
  /** Shown in pale letters until then. */
  empty: string;
}

const HULL = 'M52 158H700C770 158 830 146 884 118C874 186 850 258 800 318H100C74 270 58 214 52 158Z';
const NAME = { x: 446, width: 650, largest: 98, middle: 243 };
const CAP_HEIGHT = 0.778;

const POSTS = [146, 226, 306, 386, 466, 546, 626];
const HAMMOCKS = ['#d3222a', '#ffc01f', '#1e8a5b', '#d3222a', '#3f8fb0', '#ffc01f'];
const WINDOWS = [120, 196, 272, 348, 424, 500, 576];

/** A passenger boat of the Amazon, with the name painted on its hull. */
export default function Boat({ name, empty }: Props) {
  const text = name || empty;
  const size = fitLettering(text, NAME.width, NAME.largest);
  const base = NAME.middle + (size * CAP_HEIGHT) / 2;
  const top = base - size * CAP_HEIGHT;
  const shadow = Math.max(2, size * 0.04);
  return (
    <svg className="boat" viewBox="0 0 920 322" aria-hidden="true">
      <defs>
        <clipPath id="hull">
          <path d={HULL} />
        </clipPath>
        <linearGradient id="paint" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={base}>
          <stop offset="0.5" stopColor="#d3222a" />
          <stop offset="0.5" stopColor="#0b4a66" />
        </linearGradient>
      </defs>

      <path d="M92 158V52" stroke="#10272f" strokeWidth="4" />
      <g className="flag">
        <path d="M90 54H42V84H90Z" fill="#1e8a5b" />
        <path d="M66 58L85 69L66 80L47 69Z" fill="#ffc01f" />
      </g>

      <rect x="138" y="44" width="500" height="62" fill="#b5d2dc" />
      {HAMMOCKS.map((color, i) => (
        <path
          key={POSTS[i]}
          className="hammock"
          d={`M${POSTS[i]! + 5} 60Q${POSTS[i]! + 41} 108 ${POSTS[i]! + 77} 60Q${POSTS[i]! + 41} 86 ${POSTS[i]! + 5} 60Z`}
          fill={color}
        />
      ))}
      {POSTS.map((x) => (
        <rect key={x} x={x - 3} y="40" width="6" height="70" fill="#fff" />
      ))}
      <rect x="132" y="92" width="506" height="5" fill="#fff" />
      <path d="M638 160V62H704L722 104V160Z" fill="#fff" />
      <path d="M652 74H697L709 102H652Z" fill="#0b4a66" />
      <rect x="120" y="28" width="604" height="16" rx="8" fill="#0b4a66" />

      <rect x="96" y="104" width="560" height="56" fill="#fff" />
      <rect x="96" y="104" width="626" height="6" fill="#d3222a" />
      {WINDOWS.map((x) => (
        <rect key={x} x={x} y="120" width="48" height="26" rx="4" fill="#0b4a66" />
      ))}

      <path d={HULL} fill="#fff" />
      <g clipPath="url(#hull)">
        <path d="M40 162H702C772 162 832 150 890 120" fill="none" stroke="#d3222a" strokeWidth="13" />
        <path d="M40 175H702C774 175 836 163 892 134" fill="none" stroke="#ffc01f" strokeWidth="7" />
        <rect x="40" y="292" width="860" height="30" fill="#d3222a" />
      </g>

      <g className="lettering" textAnchor="middle" fontSize={size}>
        {name ? (
          <>
            <text x={NAME.x + shadow} y={base + shadow} fill="#ffc01f">
              {text}
            </text>
            <text x={NAME.x} y={base} fill="url(#paint)">
              {text}
            </text>
          </>
        ) : (
          <text x={NAME.x} y={base} fill="#c3d4da">
            {text}
          </text>
        )}
      </g>
    </svg>
  );
}
