import { useId, type ReactNode } from "react";

/** A picture on a ground that runs from one colour down to another. */
function Icon({ ground, children }: { ground: [string, string]; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64">
      <defs>
        <Fade id={id} from={ground[0]} to={ground[1]} />
      </defs>
      <rect width="64" height="64" fill={`url(#${id})`} />
      {children(id)}
    </svg>
  );
}

function Fade({ id, from, to }: { id: string; from: string; to: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  );
}

export const Kettle = () => (
  <Icon ground={["#ffd08f", "#ea7a3c"]}>
    {(id) => (
      <>
        <Fade id={`${id}a`} from="#fffaf0" to="#f1d3b0" />
        <ellipse cx="32" cy="49.5" rx="19" ry="2.5" fill="#8a3510" opacity=".28" />
        <path d="M20 29C18.5 6 45.5 6 44 29" fill="none" stroke="#6b2f14" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M44 36.5 52.2 27.2c1-1.100 3.6.6 3 2L48.5 44z" fill="#f4dcbf" />
        <path
          d="M15.5 44.5C15.5 32.5 22 26 32 26s16.5 6.5 16.5 18.5c0 3-1.5 4.5-4.300 4.5H19.8c-2.8 0-4.300-1.5-4.300-4.5z"
          fill={`url(#${id}a)`}
        />
        <path d="M23.5 27.8c5-2.4 12-2.4 17 0" fill="none" stroke="#c98f5e" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="32" cy="23.8" r="2.7" fill="#6b2f14" />
        <path d="M20.5 41c.4-4.2 2.4-7.2 5.4-8.8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </>
    )}
  </Icon>
);

export const Key = () => (
  <Icon ground={["#5cc09a", "#13694f"]}>
    {(id) => (
      <>
        <Fade id={`${id}a`} from="#fff0b8" to="#e0a63a" />
        <g transform="rotate(42 32 32)">
          <g fill="#063d2c" opacity=".3" transform="translate(1.8 .6)">
            <path d="M32 8.5a11 11 0 0 0-3 21.6V53a3 3 0 0 0 6 0v-1h5v-5h-5v-3h6.5v-5H35v-8.900A11 11 0 0 0 32 8.5z" />
          </g>
          <path
            fillRule="evenodd"
            d="M32 8.5a11 11 0 0 0-3 21.6V53a3 3 0 0 0 6 0v-1h5v-5h-5v-3h6.5v-5H35v-8.900A11 11 0 0 0 32 8.5zm0 6a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"
            fill={`url(#${id}a)`}
          />
          <path d="M23.5 17.5a9 9 0 0 1 5-6" fill="none" stroke="#fffbe6" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </>
    )}
  </Icon>
);

export const Hills = () => (
  <Icon ground={["#8fd0f5", "#e3f3f4"]}>
    {(id) => (
      <>
        <Fade id={`${id}a`} from="#4d9a72" to="#1c5640" />
        <Fade id={`${id}b`} from="#8eb4c6" to="#b9d3d6" />
        <circle cx="47" cy="17" r="6.5" fill="#fff6cf" />
        <circle cx="47" cy="17" r="10.5" fill="#fff6cf" opacity=".35" />
        <path d="M-2 54 15 29.5c1.2-1.7 2.8-1.7 4 0L38 56v10H-2z" fill={`url(#${id}b)`} />
        <path d="M6 66 33.5 23.8c1.300-2 3.7-2 5 0L66 60v6z" fill={`url(#${id}a)`} />
        <path d="M33.5 23.8 26.6 34.4l4.2-1.2 3.4 4 3.6-4.2 5.2 2.6 1.7-3.6-6.2-8.2c-1.300-2-3.7-2-5 0z" fill="#fff" />
        <path
          d="M37.5 23c.4.2.7.4 1 .8L66 60v6H46c-4-12 2-18-4-26-2.5-3.4-3.8-9-4.5-17z"
          fill="#0d3b2b"
          opacity=".28"
        />
        <path d="M22 66c2-8 9-8 10-13s-3-6 1-10" fill="none" stroke="#e8dfb8" strokeWidth="2" strokeLinecap="round" />
      </>
    )}
  </Icon>
);

export const Chart = () => (
  <Icon ground={["#f8f2df", "#e6dab8"]}>
    {(id) => (
      <>
        <Fade id={`${id}a`} from="#ff8069" to="#d2321f" />
        <path d="M0 0h26c2 9-5 12-10 17S6 25 0 24z" fill="#a9d29a" />
        <path d="M64 36c-9-1-13 5-20 7s-9 11-7 21h27z" fill="#a9d29a" />
        <path d="M-2 47c12 3 16-7 25-9S38 26 45 19 57 6 66 7" fill="none" stroke="#7cc0e8" strokeWidth="6.5" />
        <path d="M14-2c1 14 9 19 9 31S14 50 16 66" fill="none" stroke="#d9b45a" strokeWidth="4.6" />
        <path d="M14-2c1 14 9 19 9 31S14 50 16 66" fill="none" stroke="#fff6d8" strokeWidth="2.6" />
        <path d="M21.300 0h21.4v64H21.300z" fill="#5d4a1c" opacity=".09" />
        <ellipse cx="37" cy="46.5" rx="6" ry="2" fill="#3c2f12" opacity=".3" />
        <path
          d="M37 14.5a11.5 11.5 0 0 1 11.5 11.5c0 8-11.5 20-11.5 20S25.5 34 25.5 26A11.5 11.5 0 0 1 37 14.5z"
          fill={`url(#${id}a)`}
        />
        <circle cx="37" cy="26" r="4.4" fill="#fff" />
      </>
    )}
  </Icon>
);

export const Book = () => (
  <Icon ground={["#e8736a", "#94283a"]}>
    {(id) => (
      <>
        <Fade id={`${id}a`} from="#fffdf6" to="#eadfca" />
        <path d="M9 20.5h46v29.2c-8-1.2-17-.8-23 2.6-6-3.4-15-3.8-23-2.6z" fill="#5c1424" opacity=".7" />
        <path d="M32 20c-5.5-4-12.5-5-20-4v30.5c7.5-1 14.5 0 20 4z" fill={`url(#${id}a)`} />
        <path d="M32 20c5.5-4 12.5-5 20-4v30.5c-7.5-1-14.5 0-20 4z" fill={`url(#${id}a)`} />
        <path d="M32 20c-2.6-1.900-5.5-3.100-8.6-3.8v30.6c3.100.7 6 1.8 8.6 3.7z" fill="#a98f68" opacity=".22" />
        <g fill="none" stroke="#b9a684" strokeWidth="1.6" strokeLinecap="round">
          <path d="M16.5 24c3.5 0 6.5.7 9.5 2M16.5 30c3.5 0 6.5.7 9.5 2M16.5 36c2.5 0 4.5.4 6.5 1" />
          <path d="M47.5 24c-3.5 0-6.5.7-9.5 2M47.5 30c-3.5 0-6.5.7-9.5 2" />
        </g>
        <path d="M44 15.5h5v14.2l-2.5-2.2-2.5 2.2z" fill="#e0a63a" />
      </>
    )}
  </Icon>
);

export const Lens = () => (
  <Icon ground={["#5a5e66", "#1b1c20"]}>
    {(id) => (
      <>
        <defs>
          <radialGradient id={`${id}a`} cx=".38" cy=".3" r=".8">
            <stop stopColor="#8db4ff" />
            <stop offset=".4" stopColor="#3448a8" />
            <stop offset=".78" stopColor="#141534" />
            <stop offset="1" stopColor="#07070f" />
          </radialGradient>
        </defs>
        <Fade id={`${id}b`} from="#eef0f3" to="#7b808a" />
        <circle cx="32" cy="34" r="22" fill="#000" opacity=".3" />
        <circle cx="32" cy="32.5" r="21.5" fill={`url(#${id}b)`} />
        <circle cx="32" cy="32.5" r="18.8" fill="#15161a" />
        <circle cx="32" cy="32.5" r="14.5" fill={`url(#${id}a)`} />
        <circle cx="32" cy="32.5" r="7" fill="#05050c" opacity=".55" />
        <ellipse cx="26.5" cy="26" rx="4.4" ry="3" fill="#fff" opacity=".85" transform="rotate(-38 26.5 26)" />
        <circle cx="38.5" cy="39.5" r="2.2" fill="#e7a6ff" opacity=".6" />
        <circle cx="54" cy="11" r="2.4" fill="#ffc34d" />
      </>
    )}
  </Icon>
);

export const Letter = () => (
  <Icon ground={["#7cc8ff", "#1f6fe0"]}>
    {(id) => (
      <>
        <Fade id={`${id}a`} from="#fff" to="#d5e5f8" />
        <Fade id={`${id}b`} from="#fff" to="#f1f7ff" />
        <rect x="10" y="19.5" width="44" height="31" rx="5.5" fill="#0a3b8c" opacity=".28" />
        <rect x="10" y="17" width="44" height="31" rx="5.5" fill={`url(#${id}a)`} />
        <path d="m12 46 15.5-14M52 46 36.5 32" stroke="#a9c4e6" strokeWidth="1.5" strokeLinecap="round" />
        <path
          d="M11 20.8 28.6 36c2 1.7 4.8 1.7 6.8 0L53 20.8"
          fill="none"
          stroke="#7ea6da"
          strokeWidth="2.2"
          opacity=".7"
        />
        <path
          d="M11 20c.9-1.8 2.5-3 4.5-3h33c2 0 3.6 1.2 4.5 3L35.4 34.6c-2 1.7-4.8 1.7-6.8 0z"
          fill={`url(#${id}b)`}
        />
      </>
    )}
  </Icon>
);

export const Night = () => (
  <Icon ground={["#5a5fc0", "#14163a"]}>
    {(id) => (
      <>
        <Fade id={`${id}a`} from="#fffbe8" to="#f3c96b" />
        <circle cx="31" cy="33" r="25" fill="#aab0ff" opacity=".12" />
        <path d="M36 12.5A20.5 20.5 0 1 0 51.5 40 17.5 17.5 0 0 1 36 12.5z" fill={`url(#${id}a)`} />
        <path
          d="M48 13.5c.7 4 1.8 5.100 5.8 5.8-4 .7-5.100 1.8-5.8 5.8-.7-4-1.8-5.100-5.8-5.8 4-.7 5.100-1.8 5.8-5.8z"
          fill="#fff"
        />
        <g fill="#fff">
          <circle cx="12" cy="13" r="1.2" opacity=".8" />
          <circle cx="55" cy="32" r="1.100" opacity=".7" />
          <circle cx="43.5" cy="31" r=".9" opacity=".6" />
        </g>
      </>
    )}
  </Icon>
);
