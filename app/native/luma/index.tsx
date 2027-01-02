import { CasePresentation, ProjectMedia } from "@/app/case-presentation";
import { getProjectMedia } from "@/lib/portfolio";
import content from "@/content/luma.json";
import { CaseBlock, CaseColumns, CasePicture, CaseSplit, CaseStatement, CaseText } from "../blocks";
import { Plan, SymbolArt, type LumaSlide } from "./plan";
import { Closeup, Cutaway, startDials, WorkingDial } from "./added";
import "./luma.css";

function Intro({ slide }: { slide: LumaSlide }) {
  const [title, summary, type, types, date, year] = slide.text;
  return (
    <CaseBlock slide={slide} as="section">
      <CaseText as="h1" text={title} />
      <CaseText text={summary} />
      <dl>
        <CaseText as="dt" text={type} />
        <dd><ul role="list">
          {types.words.split("\n").map((word, i) => (
            <CaseText key={word} as="li" text={{ ...types, words: word, y: types.y + i * types.lineHeight! }} />
          ))}
        </ul></dd>
        <CaseText as="dt" text={date} />
        <CaseText as="dd" text={year} />
      </dl>
    </CaseBlock>
  );
}

function Findings({ slide }: { slide: LumaSlide }) {
  const [label, title, ...items] = slide.text;
  return (
    <CaseBlock slide={slide} as="section">
      <CaseText text={label} />
      <CaseText text={title} as="h2" />
      <ul role="list">
        {items.map(item => (
          <li key={item.icon}>
            {item.icon === "phone" && <SymbolArt name="waves" box={[965,334,73,50]} />}
            <SymbolArt name={item.icon!} box={item.iconBox!} />
            <CaseText text={item} />
          </li>
        ))}
      </ul>
    </CaseBlock>
  );
}

function Columns({ slide }: { slide: LumaSlide }) {
  const { pictures, text } = slide;
  const criteria = slide.id === "criteria";
  return (
    <CaseBlock slide={slide} as="section">
      <CaseText text={text[0]} as="h2" />
      <CaseColumns>
        {pictures.map((picture, i) => (
          <li key={picture.web?.base}>
            <figure>
              <CasePicture picture={picture} />
              <figcaption>
                {criteria && <CaseText text={text[i * 2 + 1]} as="h3" />}
                <CaseText text={text[criteria ? i * 2 + 2 : i + 1]} />
              </figcaption>
            </figure>
          </li>
        ))}
      </CaseColumns>
    </CaseBlock>
  );
}

function NativePanel({ slide }: { slide: LumaSlide }) {
  switch (slide.kind) {
    case "title": return <Intro slide={slide} />;
    case "statement": return <CaseStatement slide={slide} />;
    case "picture-and-text": return <CaseSplit slide={slide} />;
    case "findings": return <Findings slide={slide} />;
    case "diagram": return <Plan slide={slide} />;
    case "columns": return <Columns slide={slide} />;
    default: return (
      <CaseBlock slide={slide} as="figure">
        {slide.pictures.map((picture, i) => <CasePicture picture={picture} key={i} />)}
        {slide.text.length > 0 && (
          <figcaption>
            {slide.text.map(t => (
              <CaseText key={t.role} text={t} as={["heading", "question"].includes(t.role) ? "h2" : "p"} />
            ))}
          </figcaption>
        )}
      </CaseBlock>
    );
  }
}

export default function Luma() {
  const media = getProjectMedia("luma");
  const panels = content.map((slide, i) => {
    const item = media[i];
    if (item.source.split("/").pop() !== slide.slide) throw new Error(`Luma panel order changed at ${slide.id}`);
    return item.kind === "image" ? (
      <NativePanel key={slide.id} slide={slide} />
    ) : (
      <div key={slide.id} className="case-panel" data-slide={slide.id}>
        <ProjectMedia item={item} slug="luma" index={i} />
      </div>
    );
  });
  // The slides added to the original page sit beside the ones they belong to.
  const presentation = content.flatMap(({ id }, i) => {
    if (id === "swipe") return [<WorkingDial key="live" name="live" />, panels[i]];
    if (id === "configure") return [
      <div key="opens" className="case-scroll-track"><div className="case-pin-strip">
        <WorkingDial name="feel" />
        {panels[i]}
        <Closeup />
        <div className="case-panel" data-slide="opens">
          <ProjectMedia item={{ kind: "sequence", source: "sequence:luma-opens", sequence: "luma-opens", width: 1440, height: 810 }} slug="luma" index={i} />
        </div>
      </div></div>,
    ];
    if (id === "kitchen") return [<Cutaway key="inside" name="inside" />, <Cutaway key="wall" name="wall" />, panels[i],
      <script key="dials" dangerouslySetInnerHTML={{ __html: startDials }} />];
    return [panels[i]];
  });
  return <CasePresentation slug="luma" className="luma-case" presentation={presentation} />;
}
