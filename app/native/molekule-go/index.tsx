import { CasePresentation, ProjectMedia } from "@/app/case-presentation";
import { getProjectMedia } from "@/lib/portfolio";
import DeferredVideo from "@/app/deferred-video";
import {
  CaseBlock, CaseColumns, CasePicture, CaseText, frame,
  type Photo, type Slide,
} from "@/app/native/blocks";
import content from "@/content/molekule-go.json";
import "./molekule-go.css";

type Asset = Photo & { name: string; film?: string };
type Panel = Omit<Slide, "pictures"> & { pictures: Asset[] };
const panels: Panel[] = content;

function Artwork({ picture, eager }: { picture: Asset; eager?: boolean }) {
  const { box, alt, film } = picture;
  if (film) {
    return (
      <DeferredVideo
        className="mg-film"
        source={film + ".mp4"}
        poster={film + ".jpg"}
        label={alt ?? ""}
        width={box[2]}
        height={box[3]}
        mediaStyle={frame(box)}
      />
    );
  }
  return <CasePicture picture={picture} eager={eager} />;
}

function Introduction({ slide }: { slide: Panel }) {
  const [title, summary, disclaimer, dateLabel, date] = slide.text;
  return (
    <CaseBlock slide={slide} as="section">
      <CaseText text={title} as="h1" />
      <CaseText text={summary} />
      <CaseText text={disclaimer} />
      <dl>
        <CaseText text={dateLabel} as="dt" />
        <CaseText text={date} as="dd" />
      </dl>
    </CaseBlock>
  );
}

function Findings({ slide }: { slide: Panel }) {
  return (
    <CaseBlock slide={slide}>
      <CaseColumns>
        {slide.pictures.map((picture, i) => (
          <li key={picture.name}>
            <Artwork picture={picture} />
            <CaseText text={slide.text[2 * i]} as="h2" />
            <CaseText text={slide.text[2 * i + 1]} />
          </li>
        ))}
      </CaseColumns>
    </CaseBlock>
  );
}

function Qualities({ slide }: { slide: Panel }) {
  const [heading, answer, ...captions] = slide.text;
  return (
    <CaseBlock slide={slide} as="section">
      <CaseText text={heading} as="h2" />
      <CaseText text={answer} />
      <CaseColumns count={2}>
        {/* The authored transcript reads down the two columns. */}
        {[0, 2, 1, 3].map(i => (
          <li key={slide.pictures[i].name}>
            <Artwork picture={slide.pictures[i]} />
            <CaseText text={captions[i]} />
          </li>
        ))}
      </CaseColumns>
    </CaseBlock>
  );
}

function Comparison({ slide }: { slide: Panel }) {
  const [heading, pro, proCopy, mini, miniCopy, mark, gap, opportunity] = slide.text;
  return (
    <CaseBlock slide={slide} as="section">
      <CaseText text={heading} as="h2" />
      <CaseColumns>
        {[[pro, proCopy], [mini, miniCopy], [gap, opportunity]].map(([model, description], i) => (
          <li key={model.words}>
            {i < 2 ? <Artwork picture={slide.pictures[i]} /> : (
              <span aria-hidden="true">
                <span className="nc-picture nc-place mg-unknown" style={frame([mark.x, ...slide.pictures[0].box.slice(1)])} />
                <CaseText text={mark} as="span" />
              </span>
            )}
            <CaseText text={model} as="h3" />
            <CaseText text={description} />
          </li>
        ))}
      </CaseColumns>
    </CaseBlock>
  );
}

function Indicator({ slide }: { slide: Panel }) {
  const [movie, ...icons] = slide.pictures;
  const [caption, ...labels] = slide.text;
  return (
    <CaseBlock slide={slide} as="figure">
      <Artwork picture={movie} />
      <figcaption>
        <CaseText text={caption} />
        <CaseColumns>
          {labels.map((label, i) => (
            <li key={label.words}>
              <Artwork picture={icons[i]} />
              <CaseText text={label} as="span" />
            </li>
          ))}
        </CaseColumns>
      </figcaption>
    </CaseBlock>
  );
}

function CasePanel({ slide, index }: { slide: Panel; index: number }) {
  switch (slide.id) {
    case "title": return <Introduction slide={slide} />;
    case "research": return <Findings slide={slide} />;
    case "qualities": return <Qualities slide={slide} />;
    case "comparison": return <Comparison slide={slide} />;
    case "indicator": return <Indicator slide={slide} />;
    case "exploded": {
      const item = getProjectMedia("molekule-go")[index];
      return (
        <div className="case-panel" data-slide={slide.id}>
          <ProjectMedia item={item} slug="molekule-go" index={index} />
        </div>
      );
    }
  }
  const copy = slide.text[0];
  const heading = copy && (copy.role === "heading" || copy.role === "question");
  return (
    <CaseBlock slide={slide} as={heading ? "section" : "figure"}>
      {slide.pictures.map(picture => (
        <Artwork key={picture.name} picture={picture} eager={slide.id === "cover"} />
      ))}
      {copy && <CaseText text={copy} as={heading ? "h2" : "figcaption"} />}
    </CaseBlock>
  );
}

export default function MolekuleGoNative() {
  const presentation = panels.map((slide, index) => <CasePanel key={slide.id} slide={slide} index={index} />);
  return <CasePresentation slug="molekule-go" className="mg-case" presentation={presentation} />;
}
