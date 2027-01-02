import { Fragment, type CSSProperties } from "react";
import { CasePresentation } from "@/app/case-presentation";
import DeferredVideo from "@/app/deferred-video";
import { getProjectMedia } from "@/lib/portfolio";
import content from "@/content/ping.json";
import { CaseBlock, CaseColumns, CasePicture, CaseText, type Photo, type Slide, type Words } from "../blocks";
import PingProcess from "./process";
import "./ping.css";

type Run = Pick<Words, "words" | "weight" | "color" | "stroke" | "tracking">;
type Copy = Words & {
  lineHeight: number;
  lines: { words: string; runs?: Run[] }[];
};
type Panel = Omit<Slide, "text" | "pictures"> & {
  text: Copy[];
  pictures: (Photo & { rotation?: number })[];
  film?: { web: string; live: { size: number[] } };
};

function ListLines({ item }: { item: Copy }) {
  return (
    <ul role="list">
      {item.lines.map(({ words }, i) => (
        <CaseText key={words} as="li" text={{ ...item, words, y: item.y + i * item.lineHeight }}>
          {item.role === "list" ? <><span className="ping-bullet">{words.slice(0, 2)}</span>{words.slice(2)}</> : words}
        </CaseText>
      ))}
    </ul>
  );
}

function Intro({ slide }: { slide: Panel }) {
  const [title, summary, team, role, roles, date, year] = slide.text;
  return (
    <CaseBlock slide={slide} className="ping" as="section">
      <CaseText as="h1" text={title} />
      <CaseText text={summary} />
      <CaseText text={team} />
      <dl>
        <CaseText text={role} as="dt" />
        <dd><ListLines item={roles} /></dd>
        <CaseText text={date} as="dt" />
        <CaseText text={year} as="dd" />
      </dl>
    </CaseBlock>
  );
}

function Comparison({ slide }: { slide: Panel }) {
  const [title, ...items] = slide.text;
  const columns = [items.slice(0, 4), items.slice(4, 9), items.slice(9)];
  return (
    <CaseBlock slide={slide} className="ping" as="section">
      <CasePicture picture={slide.pictures[0]} />
      <CaseText text={title} as="h2" />
      <CaseColumns>
        {columns.map(([heading, ...points]) => (
          <li key={heading.words}>
            <CaseText text={heading} as="h3" />
            <ul role="list">
              {points.map(point => (
                <CaseText as="li" key={point.words} text={point}>
                  {point.lines.map(({ words, runs }, i) => (
                    <Fragment key={i}>
                      {i > 0 && "\n"}
                      {runs?.map((run, j) => (
                        <span key={j} style={{
                          color: run.color, fontWeight: run.weight,
                          letterSpacing: ((run.tracking ?? 0) / point.size) + "em",
                          WebkitTextStrokeWidth: ((run.stroke ?? 0) / point.size) + "em",
                        }}>{run.words}</span>
                      )) ?? words}
                    </Fragment>
                  ))}
                </CaseText>
              ))}
            </ul>
          </li>
        ))}
      </CaseColumns>
    </CaseBlock>
  );
}

function Features({ slide }: { slide: Panel }) {
  const [heading, ...items] = slide.text;
  return (
    <>
      <CaseText text={heading} as="h2" />
      <CaseColumns>
        {slide.pictures.map((picture, i) => (
          <li key={picture.alt}>
            {!slide.film && <CasePicture picture={picture} />}
            <CaseText text={items[i * 2]} as="h3" />
            <CaseText text={items[i * 2 + 1]} />
          </li>
        ))}
      </CaseColumns>
    </>
  );
}

// Each film keeps one playback clock. The caption shares the reveal target
// so tapping the live text still exposes the site's original playback button.
function Film({ slide, film }: { slide: Panel; film: NonNullable<Panel["film"]> }) {
  const { web, live } = film;
  return (
    <CaseBlock slide={slide} className="ping">
      <figure className="ping-reveal" data-media-reveal>
        <DeferredVideo
          className="ping-film"
          source={web + "-2560.mp4"}
          phoneSource={web + ".mp4"}
          poster={web + "-poster.webp"}
          label={slide.alt.split(" Panel text:")[0]}
          width={live.size[0]}
          height={live.size[1]}
        />
        <figcaption>
          {slide.text.length === 1 ? <CaseText text={slide.text[0]} /> : <Features slide={slide} />}
        </figcaption>
      </figure>
    </CaseBlock>
  );
}

function Diagram({ slide }: { slide: Panel }) {
  const caption = slide.text.find(item => item.role === "caption");
  const parts = slide.text.find(item => item.role === "list");
  return (
    <CaseBlock slide={slide} className="ping" as="figure">
      {slide.pictures.map(picture => <CasePicture key={picture.alt} picture={picture} />)}
      <ul role="list">
        {slide.text.map((item, index) => item.role === "label" && (
          <li key={item.words}>
            <CaseText as="span" text={item} />
            {parts && slide.text[index + 1] === parts && <ListLines item={parts} />}
          </li>
        ))}
      </ul>
      {caption && <CaseText as="figcaption" text={caption} />}
    </CaseBlock>
  );
}

function NativePanel({ slide }: { slide: Panel }) {
  if (slide.kind === "title") return <Intro slide={slide} />;
  if (slide.id === "ping-05") return <Comparison slide={slide} />;
  if (slide.kind === "diagram") return <Diagram slide={slide} />;
  if (slide.film) return <Film slide={slide} film={slide.film} />;
  if (slide.kind === "columns") return (
    <CaseBlock slide={slide} className="ping" as="section">
      <Features slide={slide} />
    </CaseBlock>
  );

  const [copy] = slide.text;
  const question = slide.kind === "question";
  const standalone = slide.kind === "statement";
  const eager = slide.id === "ping-01" || slide.id === "ping-03";
  return (
    <CaseBlock slide={slide} className="ping" as={question ? "section" : standalone ? "div" : "figure"}>
      {slide.pictures.map(picture => (
        picture.rotation ? (
          <span key={picture.alt} className="ping-rotated" style={{ "--angle": picture.rotation + "deg" } as CSSProperties}>
            <CasePicture picture={picture} />
          </span>
        ) : <CasePicture key={picture.alt} picture={picture} eager={eager} />
      ))}
      {copy && <CaseText text={copy} as={question ? "h2" : standalone ? "p" : "figcaption"} />}
    </CaseBlock>
  );
}

export default function Ping() {
  const media = getProjectMedia("ping");
  const presentation = content.map((slide, i) => {
    if (media[i].source.split("/").pop() !== slide.slide) throw new Error("Ping panel order changed at " + slide.id);
    return <NativePanel key={slide.id} slide={slide} />;
  });
  return <CasePresentation slug="ping" presentation={[...presentation, <PingProcess key="process" />]} />;
}
