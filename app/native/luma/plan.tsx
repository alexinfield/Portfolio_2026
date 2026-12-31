import { withBasePath } from "@/lib/base-path";
import icons from "@/content/luma-icons.json";
import { CaseBlock, CaseText, frame, type Photo, type Slide, type Words } from "../blocks";

type Mark = Words & { icon?: string; panel?: number[]; iconBox?: number[] };
export type LumaSlide = Omit<Slide, "text" | "pictures"> & {
  text: Mark[];
  pictures: (Photo & { svg?: string })[];
  groups?: { point: number[]; leader: string; items: number[] }[];
};

export function SymbolArt({ name, box }: { name: string; box: number[] }) {
  const icon = icons[name as keyof typeof icons];
  if (!icon) return null;
  return (
    <svg aria-hidden="true" className="nc-place luma-icon" style={frame(box)} viewBox={icon.viewBox}>
      <path d={icon.path} fill={icon.fill} fillRule="evenodd" />
    </svg>
  );
}

function KeyItem({ item }: { item: Mark }) {
  const { icon, panel, iconBox } = item;
  if (!panel || !icon || !iconBox) return null;
  const sign = icon === "good" || icon === "bad";
  return (
    <li>
      <span aria-hidden="true" className="nc-place luma-tag" data-icon={icon} style={frame(panel)} />
      <CaseText text={item} as="span" />
      {sign ? (
        <svg className="nc-place luma-icon" style={frame(iconBox)} viewBox="0 0 24 24"
          role="img" aria-label={icon === "good" ? "✓" : "✕"}>
          <rect width="24" height="24" rx="5.6" fill={icon === "good" ? "#4cad78" : "#d74646"} />
          <path d={icon === "good" ? "M4 13l4.7 4.7L20 6.4" : "M6 6l12 12M6 18L18 6"}
            stroke="white" fill="none" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : <SymbolArt name={icon} box={iconBox} />}
    </li>
  );
}

export function Plan({ slide }: { slide: LumaSlide }) {
  const { pictures, groups, text } = slide;
  const drawing = pictures[0] as Photo & { svg: string };
  return (
    <CaseBlock slide={slide} className="luma-plan" as="section">
      {text.map((t, i) => t.role === "heading" || t.role === "summary" ?
        <CaseText key={i} as={t.role === "heading" ? "h2" : "p"} text={t} /> : null)}
      <figure>
        <figcaption><CaseText text={text.find(t => t.role === "subheading")!} as="h3" /></figcaption>
        {/* eslint-disable-next-line @next/next/no-img-element -- The scaled plan is an original vector drawing. */}
        <img className="nc-place luma-map" alt={drawing.alt} style={frame(drawing.box)}
          src={withBasePath(drawing.svg)} loading="lazy" />
        <svg className="luma-leaders" aria-hidden="true" viewBox={`0 0 1440 ${slide.height}`}>
          {groups?.map(({ point, leader, items }, i) => (
            <g key={i}>
              <g fill={text[items[0]].icon === "voice" ? "#6de280" : "#6d8fe2"} fillOpacity=".35">
                {[75, 56.25, 37.5].map(r => <circle key={r} cx={point[0]} cy={point[1]} r={r} />)}
              </g>
              <path d={leader} stroke="white" fill="none" strokeWidth="2.25" strokeDasharray="4.5" />
            </g>
          ))}
        </svg>
        <ul role="list">
          {groups?.map(({ items }, i) => (
            <li key={i}><ul role="list">
              {items.map(j => <KeyItem key={j} item={text[j]} />)}
            </ul></li>
          ))}
        </ul>
      </figure>
    </CaseBlock>
  );
}
