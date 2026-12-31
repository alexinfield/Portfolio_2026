import { CasePresentation } from "@/app/case-presentation";
import content from "@/content/mode.json";
import { getProjectMedia } from "@/lib/portfolio";
import { CaseBlock, CaseColumns, CasePicture, CaseText, type Photo, type Slide, type Words } from "../blocks";
import "./mode.css";

type FolioPhoto = Photo & { web: NonNullable<Photo["web"]> & { bleedY?: number } };
type FolioSlide = Omit<Slide, "pictures"> & { pictures: FolioPhoto[] };

function Intro({ text }: { text: Words[] }) {
  const [title, summary, type, types, date, year] = text;
  return (
    <>
      <CaseText as="h1" text={title} />
      <CaseText text={summary} />
      <dl>
        <CaseText as="dt" text={type} />
        <dd><ul role="list">
          {types.words.split("\n").map((words, i) => (
            <CaseText key={words} as="li" text={{ ...types, words, y: types.y + i * types.lineHeight! }} />
          ))}
        </ul></dd>
        <CaseText as="dt" text={date} />
        <CaseText as="dd" text={year} />
      </dl>
    </>
  );
}

function Columns({ pictures, text, criteria = false }: {
  pictures: Photo[]; text: Words[]; criteria?: boolean;
}) {
  return (
    <CaseColumns count={pictures.length}>
      {pictures.map((picture, i) => (
        <li key={picture.web?.base}>
          <figure>
            <CasePicture picture={picture} eager={!criteria} />
            <figcaption>
              {criteria && <CaseText text={text[2 * i]} as="h4" />}
              <CaseText text={text[criteria ? 2 * i + 1 : i]} />
            </figcaption>
          </figure>
        </li>
      ))}
    </CaseColumns>
  );
}

function PanelContent({ slide }: { slide: FolioSlide }) {
  const { id, kind, pictures, text } = slide;
  if (kind === "title") return <Intro text={text} />;
  if (kind === "section title") return <CaseText as="h2" text={text[0]} />;

  if (id === "mode-03") return (
    <>
      <CaseText text={text[0]} />
      <CasePicture picture={pictures[0]} eager />
      <Columns pictures={pictures.slice(1)} text={text.slice(1)} />
    </>
  );
  if (id === "mode-06") return (
    <>
      <CaseText as="h3" text={text[0]} />
      <Columns pictures={pictures} text={text.slice(1)} criteria />
    </>
  );
  if (kind === "question") {
    // The original continues above and below the crop through the blur.
    const photo = pictures[0];
    const bleed = photo.web.bleedY ?? 0;
    const [x, y, w, h] = photo.box;
    return (
      <figure>
        <CasePicture picture={{ ...photo, box: [x, y - bleed, w, h + bleed * 2] }} />
        <figcaption><CaseText as="h2" text={text[0]} /></figcaption>
      </figure>
    );
  }
  return (
    <figure>
      {pictures.map(photo => <CasePicture key={photo.web.base} picture={photo} eager={id === "mode-01"} />)}
      {text.length > 0 && (
        <figcaption>{text.map(item => <CaseText key={item.y} text={item} />)}</figcaption>
      )}
    </figure>
  );
}

export default function Folio() {
  const media = getProjectMedia("mode");
  if (media.length !== content.length) throw new Error("Folio panel count changed");
  const presentation = content.map((slide, i) => {
    if (media[i].source.split("/").pop() !== slide.slide) throw new Error(`Folio panel order changed at ${slide.id}`);
    return (
      <CaseBlock key={slide.id} slide={slide} className="mode-panel">
        <PanelContent slide={slide} />
      </CaseBlock>
    );
  });
  return <CasePresentation slug="mode" presentation={presentation} />;
}
