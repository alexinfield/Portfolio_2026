"use client";
import {useState} from "react";
import {Carousel,CarouselContent,CarouselSlide,useCarousel} from "../compass";
import Slideshow from "../personal/slideshow";

// The Practice slideshow inside an article: the same control, with a caption where the card's name sits.
export type Slide={image:Record<string,string>;alt:string;caption:string};

function Captions({slides}:{slides:Slide[]}){
  const {index}=useCarousel();
  return <div className="article-slideshow-captions">{slides.map((slide,at)=><span key={at} data-on={at===index||undefined} aria-hidden={at!==index}>{slide.caption}</span>)}</div>;
}

export default function ArticleSlideshow({title,slides,start=0}:{title:string;slides:Slide[];start?:number}){
  // Once it is in use every picture loads, since the line can jump to any of them.
  const [used,setUsed]=useState(false);
  return <div className="masonry-card compass-personal-gallery" data-slideshow onPointerEnter={()=>setUsed(true)} onFocus={()=>setUsed(true)}>
    <Carousel label={title} gap={0} defaultIndex={start}>
      <CarouselContent>
        {slides.map((slide,at)=><CarouselSlide key={at}>{({near})=>
          // eslint-disable-next-line @next/next/no-img-element
          <img {...slide.image} alt={slide.alt} loading={near||used?"eager":"lazy"} decoding="async" draggable={false}/>
        }</CarouselSlide>)}
      </CarouselContent>
      <Slideshow title={title} total={slides.length}/>
      <Captions slides={slides}/>
    </Carousel>
  </div>;
}
