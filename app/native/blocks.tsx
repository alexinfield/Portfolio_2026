import type { CSSProperties, ReactNode } from "react";
import { withBasePath } from "@/lib/base-path";

// Coordinates are in the author's 1440-wide frame, before the site's seam trim.
export type Words = {
  role: string; words: string; x: number; y: number; w: number;
  size: number; weight: number; color: string; align: string;
  lineHeight?: number; tracking?: number; stroke?: number;
};
export type Photo = {
  box: number[]; alt?: string; svg?: string;
  web?: { base: string; widths: number[]; sizes: string; width: number; height: number };
};
export type Slide = {
  id: string; slide: string; ground: string; kind: string; height: number;
  text: Words[]; pictures: Photo[]; alt: string;
};

export function frame([x, y, w, h]: number[]): CSSProperties {
  return { "--nx": x, "--ny": y, "--nw": w, "--nh": h } as CSSProperties;
}

export function CaseBlock({ slide, children, className = "", as: Tag = "div" }: {
  slide: Pick<Slide, "id" | "ground" | "kind" | "height">; children: ReactNode;
  className?: string; as?: "section" | "figure" | "div";
}) {
  return (
    <div className={`nc-block ${className}`} data-slide={slide.id} data-ground={slide.ground}
      data-kind={slide.kind} style={{ "--nh-slide": slide.height } as CSSProperties}>
      <Tag className="nc-stage">{children}</Tag>
    </div>
  );
}

export function CaseText({ text, as: Tag = "p", className = "", children }: {
  text: Words; as?: "p" | "h1" | "h2" | "h3" | "h4" | "figcaption" | "li" | "dt" | "dd" | "span";
  className?: string; children?: ReactNode;
}) {
  const style = {
    ...frame([text.x, text.y, text.w]), "--ns": text.size,
    "--nl": (text.lineHeight ?? text.size * 1.3) / text.size,
    "--nt": (text.tracking ?? 0) / text.size, "--stroke": (text.stroke ?? 0) / text.size,
    color: text.color, textAlign: text.align, fontWeight: text.weight,
  } as CSSProperties;
  // Absolute positioning removes block separators when copying consecutive labels.
  return <Tag className={`nc-text nc-place ${className}`} data-role={text.role}
    style={style}>{children ?? text.words}<br /></Tag>;
}

export function CasePicture({ picture, className = "", eager = false }: {
  picture: Photo; className?: string; eager?: boolean;
}) {
  const { web, box, alt, svg } = picture;
  if (svg) return (
    <picture className={`nc-picture nc-place ${className}`} style={frame(box)}>
      <img src={withBasePath(svg)} width={box[2]} height={box[3]}
        alt={alt ?? ""} loading={eager ? "eager" : "lazy"} decoding="async" />
    </picture>
  );
  if (!web) throw new Error("Supply an SVG or web sizes for each native picture");
  const url = (w: number, suffix: string) => withBasePath(`${web.base}-${w}.${suffix}`);
  const set = (ext: string) => web.widths.map(w => `${url(w, ext)} ${w}w`).join(", ");
  return (
    <picture className={`nc-picture nc-place ${className}`} style={frame(box)}>
      <source type="image/avif" sizes={web.sizes} srcSet={set("avif")} />
      <source type="image/webp" sizes={web.sizes} srcSet={set("webp")} />
      <img src={url(web.widths[web.widths.length - 1], "jpg")} width={web.width} height={web.height}
        alt={alt ?? ""} loading={eager ? "eager" : "lazy"} decoding="async" />
    </picture>
  );
}

export function CaseSplit({ slide }: { slide: Slide }) {
  const picture = slide.pictures[0];
  return (
    <CaseBlock slide={slide} className={picture.box[0] < 720 ? "nc-split nc-left" : "nc-split"}>
      <div className="nc-copy">
        {slide.text.map((text, i) => <CaseText key={i} text={text} as={text.role === "heading" ? "h2" : "p"} />)}
      </div>
      <CasePicture picture={picture} />
    </CaseBlock>
  );
}

export function CaseStatement({ slide }: { slide: Slide }) {
  return (
    <CaseBlock slide={slide} className="nc-statement" as="figure">
      {slide.pictures.map((picture, i) => <CasePicture key={i} picture={picture} />)}
      <figcaption>{slide.text.map((text, i) => <CaseText key={i} text={text} />)}</figcaption>
    </CaseBlock>
  );
}

export function CaseColumns({ children, count = 3 }: { children: ReactNode; count?: number }) {
  return <ul role="list" className="nc-columns" style={{ "--count": count } as CSSProperties}>{children}</ul>;
}
