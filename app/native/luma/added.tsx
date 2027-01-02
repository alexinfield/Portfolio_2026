import type { CSSProperties } from "react";
import { withBasePath } from "@/lib/base-path";
import added from "@/content/luma-added.json";
import { CaseBlock, CasePicture } from "../blocks";

// A dial that works: its own small page, started when it comes near.
export function WorkingDial({ name }: { name: "live" | "feel" }) {
  const { id, title, ground, height } = added[name];
  return (
    <div className="nc-block lx-live" data-slide={id} data-ground={ground}>
      <iframe title={title} data-src={withBasePath(`/assets/luma/dials/${name}.html`)} scrolling="no"
        style={{ height: `calc(${height} * 100cqw / 1440)` }} />
    </div>
  );
}

export function Closeup() {
  const { alt, web } = added.closeup;
  return (
    <CaseBlock slide={{ id: "closeup", ground: "picture", kind: "full picture", height: 810 }} as="figure">
      <CasePicture picture={{ box: [0, 0, 1440, 810], alt, web }} />
    </CaseBlock>
  );
}

// A cutaway with numbered parts. The numbers sit on the picture, the names in the list.
export function Cutaway({ name }: { name: "inside" | "wall" }) {
  const { alt, web, heading, line, note, labels } = added[name];
  const url = (w: number, ext: string) => withBasePath(`${web.base}-${w}.${ext}`);
  const set = (ext: string) => web.widths.map(w => `${url(w, ext)} ${w}w`).join(", ");
  return (
    <div className="nc-block lx-lab" data-slide={name} data-ground="gray" style={{ "--lx": added.background } as CSSProperties}>
      <section>
        <div className="lx-crop"><div className="lx-art">
          <picture>
            <source type="image/avif" sizes={web.sizes} srcSet={set("avif")} />
            <source type="image/webp" sizes={web.sizes} srcSet={set("webp")} />
            <img src={url(web.width, "jpg")} width={web.width} height={web.height} alt={alt} loading="lazy" decoding="async" />
          </picture>
          {labels.map(({ words, at }, i) => <i key={words} style={{ left: `${at[0]}%`, top: `${at[1]}%` }}>{i + 1}</i>)}
        </div></div>
        <div className="lx-words">
          <h2>{heading}</h2>
          <p>{line}</p>
          <ol>{labels.map(({ words }, i) => <li key={words}><b>{i + 1}</b>{words}</li>)}</ol>
          {note && <small>{note}</small>}
        </div>
      </section>
    </div>
  );
}

// Each dial sets its own height once it runs.
export const startDials = `(()=>{const go=f=>{f.onload=()=>{const d=f.contentDocument,b=d.body,fit=()=>{const h=Math.ceil(b.getBoundingClientRect().height);if(h>50&&Math.abs(h-f.offsetHeight)>1)f.style.height=h+"px"};fit();new f.contentWindow.ResizeObserver(()=>requestAnimationFrame(fit)).observe(b);d.fonts&&d.fonts.ready.then(fit)};f.src=f.dataset.src;f.removeAttribute("data-src")};
const io=new IntersectionObserver(q=>q.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);go(e.target)}}),{rootMargin:"120% 0px"});document.querySelectorAll(".lx-live iframe").forEach(f=>io.observe(f))})();`;
