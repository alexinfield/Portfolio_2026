// Built into public/assets/slideshow/slideshow.js by scripts/build-slideshow.mjs.
// Turns every <div class="article-slideshow"> of figures into the Practice slideshow.
import {flushSync} from "react-dom";
import {createRoot} from "react-dom/client";
import ArticleSlideshow,{type Slide} from "./view";

const NAMES:Record<string,string>={src:"src",srcset:"srcSet",sizes:"sizes",width:"width",height:"height"};

function start(host:HTMLElement){
  const slides:Slide[]=[...host.querySelectorAll("figure")].flatMap(figure=>{
    const image=figure.querySelector("img");
    if(!image)return [];
    return [{alt:image.alt,caption:figure.querySelector("figcaption")?.textContent?.trim()??"",
      image:Object.fromEntries(Object.entries(NAMES).flatMap(([from,to])=>{const value=image.getAttribute(from);return value===null?[]:[[to,value]];}))}];
  });
  if(slides.length<2)return;
  const at=Math.min(slides.length-1,Math.max(0,Math.round(host.scrollLeft/(host.clientWidth||1))));
  const title=host.getAttribute("aria-label")??"Pictures";
  const scope=document.createElement("div");
  scope.className=`compass-scope${host.closest(".portfolio-root")?"":" portfolio-root"}`;
  flushSync(()=>createRoot(scope).render(<ArticleSlideshow title={title} slides={slides} start={at}/>));
  for(const name of ["role","aria-label","tabindex"])host.removeAttribute(name);
  host.setAttribute("data-ready","");
  host.replaceChildren(scope);
}

const near=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){near.unobserve(entry.target);start(entry.target as HTMLElement);}
},{rootMargin:"600px 0px"});
for(const host of document.querySelectorAll<HTMLElement>(".article-slideshow:not([data-ready])"))near.observe(host);
