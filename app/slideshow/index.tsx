import {withBasePath} from "@/lib/base-path";
import "../personal/carousel.css";
import "./article.css";

export type ArticleSlide={src:string;width:number;height:number;alt:string;caption:string;srcSet?:string;sizes?:string};

// The only slideshow for case pages. Without its script the pictures still swipe.
// Shape: set --slideshow-ratio (width / height) in the page's CSS. Dark ground: ground="dark".
export default function ArticleSlideshow({title,slides,ground="light"}:{title:string;slides:ArticleSlide[];ground?:"light"|"dark"}){
  return <>
    <div className="article-slideshow" role="group" aria-label={title} tabIndex={0} data-ground={ground} suppressHydrationWarning>
      {slides.map(slide=><figure key={slide.src}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img srcSet={slide.srcSet} sizes={slide.sizes} src={withBasePath(slide.src)} width={slide.width} height={slide.height} alt={slide.alt} loading="lazy" decoding="async"/>
        <figcaption>{slide.caption}</figcaption>
      </figure>)}
    </div>
    <script type="module" src={withBasePath("/assets/slideshow/slideshow.js")} defer/>
  </>;
}
