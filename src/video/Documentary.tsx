import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  FPS,
  totalFrames,
  type VideoProps,
  type VideoScene,
  type Word,
} from "../shared/schema";
import type { Visual } from "../shared/documentary";
import land from "./maps/world-land.json";

const ink = "#182e2d",
  cream = "#f2e7ca",
  ochre = "#d3b67e",
  red = "#ab483d";
const serif = '"Noto Naskh Arabic","Noto Serif",Georgia,serif';
const sans = '"Noto Sans Arabic","DejaVu Sans",sans-serif';
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const heading: React.CSSProperties = {
  fontFamily: serif,
  lineHeight: 1.3,
  fontWeight: 700,
  margin: 0,
  textWrap: "balance",
};
const panel: React.CSSProperties = {
  position: "absolute",
  left: 72,
  right: 72,
  top: 520,
  height: 804,
  overflow: "hidden",
  border: "2px solid #ad9974",
};
const normalize = (s: string) =>
  s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
export function cueFrame(
  words: Word[],
  cue: string | undefined,
  fallback: number,
) {
  const tokens = cue?.split(/\s+/).map(normalize).filter(Boolean);
  if (!tokens?.length) return fallback;
  const i = words.findIndex((_, i) =>
    tokens.every((w, k) => words[i + k] && normalize(words[i + k].text) === w),
  );
  return i < 0 ? fallback : Math.round(words[i].start * FPS);
}

function Locator({
  v,
  scene,
  f,
}: {
  v: Extract<Visual, { kind: "map" }>;
  scene: VideoScene;
  f: number;
}) {
  const pivot = v.places[0].lon;
  const xs = v.places.map((p) => pivot + ((p.lon - pivot + 540) % 360) - 180),
    ys = v.places.map((p) => -p.lat);
  const middle = (a: number[]) => (Math.max(...a) + Math.min(...a)) / 2;
  const span =
    Math.max(
      4,
      Math.max(...xs) - Math.min(...xs),
      1.75 * (Math.max(...ys) - Math.min(...ys)),
    ) * 1.4;
  const height = span * 0.57,
    x0 = middle(xs) - span / 2,
    y0 = middle(ys) - height / 2;
  const anchors = v.places.map((p, i) =>
    cueFrame(
      scene.words,
      p.cue,
      (i * scene.durationFrames) / (v.places.length + 1),
    ),
  );
  return (
    <div style={{ ...panel, background: "#203e3b", color: cream }}>
      <svg
        viewBox="0 0 900 513"
        width="100%"
        height="59%"
        style={{ display: "block", borderBottom: "2px solid #61786a" }}
      >
        <svg
          width="900"
          height="513"
          viewBox={`${x0} ${y0} ${span} ${height}`}
          preserveAspectRatio="none"
        >
          {[-360, 0, 360].map((dx) => (
            <path
              key={dx}
              d={land}
              transform={`translate(${dx} 0)`}
              fill="#9aa18a"
              stroke="#bcc1a5"
              strokeWidth={span / 900}
            />
          ))}
        </svg>
        {v.places.map((p, i) => {
          const x = ((xs[i] - x0) / span) * 900,
            y = ((ys[i] - y0) / height) * 513,
            ax = clamp(x + (i % 2 ? 76 : -76), 34, 866),
            ay = clamp(y + (i % 2 ? 76 : -76), 34, 479);
          const t = clamp((f - anchors[i] + 1) / 12);
          if (t === 0) return null;
          const tx = ax + (x - ax) * t,
            ty = ay + (y - ay) * t;
          return (
            <g key={i}>
              <line
                x1={ax}
                y1={ay}
                x2={tx}
                y2={ty}
                stroke="#ffbf86"
                strokeWidth="6"
              />
              <path
                d="M-18 -9L0 0L-18 9"
                fill="none"
                stroke="#ffc897"
                strokeWidth="6"
                transform={`translate(${tx} ${ty}) rotate(${(Math.atan2(y - ay, x - ax) * 180) / Math.PI})`}
              />
              <circle cx={ax} cy={ay} r="24" fill={cream} />
              <text
                x={ax}
                y={ay + 10}
                fontSize="30"
                textAnchor="middle"
                fill={ink}
              >
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <div style={{ padding: "23px 42px" }}>
        {v.places.map((p, i) => (
          <div
            key={i}
            style={{
              fontSize: 40,
              opacity: f >= anchors[i] ? 1 : 0.34,
              marginBottom: 7,
            }}
          >
            <b style={{ color: ochre, marginInlineEnd: 24 }}>{i + 1}</b>
            {p.name}
          </div>
        ))}
      </div>
    </div>
  );
}
function Drawing({
  kind,
  p,
}: {
  kind: Extract<Visual, { kind: "insert" }>["drawing"];
  p: number;
}) {
  return (
    <svg
      viewBox="0 0 800 560"
      width="85%"
      fill="none"
      stroke={ink}
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: `rotate(${Math.sin(p * Math.PI) * 2}deg)` }}
    >
      <ellipse
        cx="409"
        cy="478"
        rx="272"
        ry="17"
        stroke="none"
        fill="#aa9572"
      />
      {kind === "calendar" ? (
        <g>
          <rect x="165" y="132" width="470" height="315" rx="15" fill={cream} />
          <path d="M165 200h470" />
          {[220, 310, 400, 490, 580].map((x) => (
            <path key={x} d={`M${x} 106v54`} />
          ))}
          {Array.from({ length: 15 }, (_, i) => (
            <rect
              key={i}
              x={215 + (i % 5) * 81}
              y={233 + Math.floor(i / 5) * 63}
              width="35"
              height="27"
              rx="3"
              strokeWidth="3"
              fill={i === 7 ? red : "#d2bf97"}
            />
          ))}
          <path d="M547 447l88-73" stroke={red} />
        </g>
      ) : kind === "radio" ? (
        <g>
          <path d="M221 210L577 62" />
          <rect
            x="140"
            y="205"
            width="520"
            height="255"
            rx="31"
            fill="#b5a07b"
          />
          <rect x="179" y="238" width="442" height="52" rx="6" fill={cream} />
          {Array.from({ length: 18 }, (_, i) => (
            <path
              key={i}
              d={`M${192 + i * 24} 246v${i % 3 ? 10 : 22}`}
              strokeWidth="3"
            />
          ))}
          <path d={`M${218 + p * 310} 239v50`} stroke={red} />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M185 ${326 + i * 23}h265`} />
          ))}
          <circle cx="548" cy="374" r="48" fill={cream} />
        </g>
      ) : kind === "clock" ? (
        <g>
          <circle cx="400" cy="267" r="186" fill="#bba782" />
          <circle cx="400" cy="267" r="158" fill={cream} />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d="M400 130v18"
              transform={`rotate(${i * 30} 400 267)`}
            />
          ))}
          <path
            d="M400 267v-105"
            stroke={red}
            transform={`rotate(${p * 155} 400 267)`}
          />
          <path d="M400 267l-64 43" />
          <circle cx="400" cy="267" r="10" fill={ink} />
        </g>
      ) : (
        <g>
          <path d="M207 152l344-40 43 318-349 38z" fill="#b7a17b" />
          <path d="M251 111h310l36 39v289H251z" fill={cream} />
          <path d="M558 111v42h38" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M295 ${203 + i * 38}h${i % 2 ? 177 : 238}`}
              strokeWidth="4"
            />
          ))}
          <path d={`M298 396q44-35 80-8t${43 + p * 74}-8`} stroke={red} />
        </g>
      )}
    </svg>
  );
}
function SceneCard({ s, language }: { s: VideoScene; language: string }) {
  const f = useCurrentFrame(),
    v = s.visual,
    len = s.durationFrames;
  if (!v) return null;
  const rtl = language === "ar" || language === "darija",
    dark = v.kind === "cover" || v.kind === "closing";
  const cut =
    v.kind === "insert"
      ? clamp(cueFrame(s.words, v.cue, len * 0.6), len * 0.34, len * 0.74)
      : 0;
  const counters = s.evidence?.counters || [];
  const active = counters
    .map((c, i) => ({
      c,
      at: cueFrame(s.words, c.cue, (i * len) / counters.length),
    }))
    .filter((x) => x.at <= f)
    .sort((a, b) => a.at - b.at)
    .at(-1);
  const wi = s.words.findIndex((w) => f / FPS >= w.start && f / FPS <= w.end);
  const group =
    wi < 0
      ? []
      : s.words.slice(Math.floor(wi / 6) * 6, Math.floor(wi / 6) * 6 + 6);
  return (
    <AbsoluteFill
      dir={rtl ? "rtl" : "ltr"}
      style={{
        background: dark ? ink : "#e9dfc9",
        color: dark ? cream : ink,
        fontFamily: sans,
      }}
    >
      <AbsoluteFill
        style={{
          opacity: 0.18,
          backgroundImage: dark
            ? "linear-gradient(#809b85 1px, transparent 1px),linear-gradient(90deg,#809b85 1px,transparent 1px)"
            : "repeating-linear-gradient(0deg,transparent 0 6px,#a69372 7px,transparent 8px)",
          backgroundSize: dark ? "58px 58px" : undefined,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: "85px 52px 109px",
          border: `2px solid ${dark ? "#708372" : "#ad9974"}`,
        }}
      />
      {dark && (
        <svg
          viewBox="0 0 900 330"
          style={{ position: "absolute", left: 95, top: 1080, width: 880 }}
          fill="none"
          stroke={ochre}
          opacity=".55"
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M0 ${244 + i * 11} Q190 ${12 + i * 18} 410 ${183 + i * 10} T900 ${62 + i * 12}`}
              strokeWidth={i ? 1.5 : 4}
            />
          ))}
        </svg>
      )}
      <div
        style={{
          position: "absolute",
          top: 126,
          insetInlineStart: 94,
          color: dark ? ochre : red,
          fontSize: 45,
        }}
      >
        {s.evidence?.date}
      </div>
      <div
        style={{
          position: "absolute",
          top: dark ? 460 : 223,
          left: 98,
          right: 98,
          transform: `translateY(${(1 - clamp(f / 16)) * 20}px)`,
        }}
      >
        <div
          style={{
            background: dark ? ochre : red,
            width: 95,
            height: 8,
            marginBottom: 30,
          }}
        />
        <h1
          style={{
            ...heading,
            fontSize: dark
              ? s.title.length > 50
                ? 82
                : 108
              : s.title.length > 45
                ? 62
                : 82,
          }}
        >
          {s.title}
        </h1>
        {dark && (
          <div
            style={{
              fontSize: 49,
              lineHeight: 1.6,
              color: ochre,
              marginTop: 60,
            }}
          >
            {s.points.join(" · ")}
          </div>
        )}
      </div>
      {v.kind === "map" && <Locator v={v} scene={s} f={f} />}
      {v.kind === "timeline" && (
        <div
          style={{
            ...panel,
            background: ink,
            color: cream,
            padding: "28px 45px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-around",
          }}
        >
          {v.events.map((e, i) => (
            <div
              key={i}
              style={{
                opacity:
                  f >=
                  cueFrame(s.words, e.cue, (i * len * 0.82) / v.events.length)
                    ? 1
                    : 0.32,
                borderInlineStart: "5px solid #c7a375",
                paddingInlineStart: 27,
              }}
            >
              <b style={{ color: ochre, fontSize: 45 }}>{e.date}</b>
              <div
                style={{
                  fontSize: e.label.length > 37 ? 30 : 40,
                  lineHeight: 1.35,
                }}
              >
                {e.label}
              </div>
            </div>
          ))}
        </div>
      )}
      {v.kind === "insert" && (
        <div
          style={{
            ...panel,
            background: f >= cut ? "#25251f" : "#d0bd98",
            color: cream,
            border: "12px solid #363126",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {f >= cut ? (
            <div
              style={{
                position: "absolute",
                inset: 37,
                border: "6px double #d1b990",
                display: "grid",
                placeContent: "center",
                textAlign: "center",
                padding: 45,
                ...heading,
                fontSize: 75,
              }}
            >
              {v.intertitle}
            </div>
          ) : (
            <>
              <Drawing kind={v.drawing} p={clamp(f / cut)} />
              <span
                style={{
                  position: "absolute",
                  bottom: 58,
                  color: ink,
                  fontSize: 33,
                }}
              >
                {rtl ? "رسم توضيحي" : "Illustration"}
              </span>
            </>
          )}
          <AbsoluteFill
            style={{
              opacity: 0.22,
              backgroundImage:
                "repeating-linear-gradient(90deg,transparent 0 117px,#ffffff46 118px,transparent 119px)",
              transform: `translateX(${Math.floor(f / 4) % 7}px)`,
            }}
          />
          {f >= cut && f < cut + 5 && (
            <AbsoluteFill
              style={{ background: cream, opacity: 0.42 * (1 - (f - cut) / 5) }}
            />
          )}
        </div>
      )}
      {(v.kind === "archive" || v.kind === "note") && (
        <div
          style={{
            ...panel,
            background: "#f9f0dc",
            padding: 38,
            boxShadow: "0 18px 28px #3a2e1828",
            transform: "rotate(-.6deg)",
          }}
        >
          {s.image && v.kind === "archive" ? (
            <>
              <Img
                src={s.image}
                style={{ height: "80%", width: "100%", objectFit: "contain" }}
              />
              <div
                style={{
                  display: "inline-block",
                  background: ink,
                  color: cream,
                  padding: "7px 22px",
                  fontSize: 40,
                }}
              >
                {v.tag}
              </div>
            </>
          ) : (
            <div
              style={{
                height: "100%",
                display: "grid",
                alignContent: "center",
                gap: 28,
                borderBlock: "7px double #bca47f",
              }}
            >
              {(s.points.length ? s.points : [s.title]).map((p, i) => (
                <div
                  key={i}
                  style={{
                    fontFamily: serif,
                    fontSize: 50,
                    borderBottom: "2px solid #d4c9b3",
                    padding: 15,
                  }}
                >
                  {p}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {s.evidence?.stamp && (
        <div
          style={{
            position: "absolute",
            insetInlineEnd: 94,
            top: 1344,
            color: dark ? ochre : red,
            border: "6px double currentColor",
            padding: "0 28px",
            fontSize: 42,
            fontWeight: 800,
            transform: "rotate(-6deg)",
          }}
        >
          {s.evidence.stamp}
        </div>
      )}
      {active && (
        <div
          style={{
            position: "absolute",
            top: 1443,
            insetInlineStart: 97,
            fontSize: 39,
            display: "flex",
            alignItems: "center",
            gap: 19,
          }}
        >
          <b
            style={{
              fontFamily: serif,
              color: dark ? ochre : red,
              fontSize: 76,
            }}
          >
            {new Intl.NumberFormat(rtl ? "ar-EG" : language, {
              maximumFractionDigits: Number.isInteger(active.c.value) ? 0 : 2,
            }).format(active.c.value * clamp((f - active.at + 1) / 13))}
          </b>
          {active.c.label}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          top: 1590,
          left: 90,
          right: 90,
          textAlign: "center",
          fontSize: 43,
          lineHeight: 1.6,
        }}
      >
        {group.map((w, i) => (
          <span
            key={i}
            style={{
              color:
                f / FPS >= w.start && f / FPS <= w.end
                  ? dark
                    ? ochre
                    : red
                  : undefined,
            }}
          >
            {w.text}{" "}
          </span>
        ))}
      </div>
      {s.audio && <Audio src={s.audio} />}
    </AbsoluteFill>
  );
}
export function DocumentaryFilm(props: VideoProps) {
  let offset = 0;
  const length = totalFrames(props),
    speech: { start: number; end: number }[] = [];
  const scenes = props.scenes.map((s) => {
    const start = offset;
    offset += s.durationFrames;
    if (s.audio) speech.push({ start, end: offset });
    return (
      <Sequence from={start} durationInFrames={s.durationFrames} key={s.id}>
        <SceneCard s={s} language={props.language} />
      </Sequence>
    );
  });
  return (
    <AbsoluteFill style={{ background: ink }}>
      {scenes}
      <Audio
        loop
        src={staticFile("documentary-score.mp3")}
        volume={(f) =>
          (speech.some((x) => f >= x.start && f < x.end) ? 0.15 : 0.27) *
          clamp(f / 24) *
          clamp((length - f) / 40)
        }
      />
      <div
        style={{
          position: "absolute",
          bottom: 54,
          left: 72,
          right: 72,
          color: "#958871",
          fontSize: 25,
          fontFamily: sans,
        }}
      >
        {props.brand}
      </div>
    </AbsoluteFill>
  );
}
