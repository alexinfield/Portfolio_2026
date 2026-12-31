"use client";
import {useEffect,useRef,useState} from "react";
import {ChevronRight} from "lucide-react";
import {CarouselControls,CarouselNext,CarouselPrevious,useCarousel} from "../compass";

// Compass still owns swiping, snapping, focus and announcements. This adds the
// arrow on the picture, the line under it, and the count with its two arrows.
const CONTROL="button, a, input, select, textarea, label, video[controls], [role=slider], [data-carousel-no-drag]";
const TYPING="input, textarea, select, [contenteditable], [role=slider], video[controls], audio[controls], [data-carousel-no-drag]";
const GAP=4;

export default function Slideshow({title,total}:{title:string;total:number}){
  const {index,goTo}=useCarousel();
  const [passing,setPassing]=useState<number|null>(null);
  const stageRef=useRef<HTMLDivElement>(null),puckRef=useRef<HTMLSpanElement>(null),lineRef=useRef<HTMLDivElement>(null),nowRef=useRef<HTMLSpanElement>(null);
  const current=useRef(index),step=useRef<(by:number)=>void>(()=>{});
  useEffect(()=>{current.current=index;},[index]);

  useEffect(()=>{
    const stage=stageRef.current!,puck=puckRef.current!,line=lineRef.current!,now=nowRef.current!;
    const root=stage.closest<HTMLElement>("[data-slot=carousel]")!,view=root.querySelector<HTMLElement>("[data-slot=carousel-content]")!,track=view.firstElementChild as HTMLElement;
    const listeners=new AbortController(),options={signal:listeners.signal};
    let pressed=false,held=false,flash=0,pointer="mouse";
    let entered:{x:number;y:number;on:boolean}|null=null;
    const offset=()=>-Number(/\((-?[\d.]+)px/.exec(track.style.transform)?.[1]??0);
    const width=()=>view.clientWidth||1;

    // The dark part follows the picture, even halfway through a swipe.
    const place=()=>{
      if(held&&!pressed&&!view.hasAttribute("data-moving")&&Math.abs(offset()-current.current*width())<1)release();
      const at=Math.max(0,Math.min(total-1,held?current.current:offset()/width()));
      now.style.transform=`translateX(calc(${at*100}% + ${at*GAP}px))`;
      setPassing(view.hasAttribute("data-dragging")?Math.round(at):null);
    };
    // Flicking along the line shows each picture at once instead of sliding to it.
    const hold=(to:number)=>{held=true;view.style.setProperty("--slideshow-at",`${-to*width()}px`);view.setAttribute("data-held","");};
    const release=()=>{held=false;view.removeAttribute("data-held");};
    const go=(to:number,atOnce=false)=>{
      const next=(to+total)%total;
      now.classList.toggle("quick",atOnce||Math.abs(next-current.current)>1);
      if(atOnce)hold(next);else release();
      current.current=next;goTo(next);place();
    };
    step.current=by=>go(current.current+by);

    root.addEventListener("keydown",event=>{
      const by=event.key==="ArrowLeft"?-1:event.key==="ArrowRight"?1:0;
      if(!by||event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey||(event.target as Element).closest(TYPING))return;
      event.preventDefault();go(current.current+by);
    },options);

    // The picture: click or tap a side. A swipe or drag never counts as a click.
    const onLeft=(event:MouseEvent)=>{const box=view.getBoundingClientRect();return event.clientX-box.left<box.width/2;};
    const put=(x:number,y:number)=>{puck.style.left=`${x}px`;puck.style.top=`${y}px`;};
    const follow=(event:PointerEvent)=>{
      if(event.pointerType!=="mouse")return;
      const box=view.getBoundingClientRect();put(event.clientX-box.left,event.clientY-box.top);
      puck.classList.toggle("on",!(event.target as Element).closest(CONTROL));puck.classList.toggle("back",onLeft(event));
    };
    view.addEventListener("pointerenter",follow,options);
    view.addEventListener("pointermove",follow,options);
    view.addEventListener("pointerleave",()=>puck.classList.remove("on","press"),options);
    view.addEventListener("pointerdown",event=>{pointer=event.pointerType;now.classList.remove("quick");release();if(pointer==="mouse"&&event.button===0)puck.classList.add("press");},options);
    for(const type of ["pointerup","pointercancel"] as const)view.addEventListener(type,()=>puck.classList.remove("press"),options);
    view.addEventListener("click",event=>{
      if(event.defaultPrevented||(event.target as Element).closest(CONTROL))return;
      const left=onLeft(event);
      if(pointer!=="mouse"){
        const box=view.getBoundingClientRect();
        puck.style.transition="none";put(left?44:box.width-44,box.height/2);puck.classList.toggle("back",left);void puck.offsetWidth;puck.style.transition="";
        puck.classList.add("on");clearTimeout(flash);flash=window.setTimeout(()=>puck.classList.remove("on"),380);
      }
      go(current.current+(left?-1:1));
    },options);

    // The line: slide along it to flick through. Only crossing it does nothing.
    const pick=(event:PointerEvent)=>{
      const box=line.getBoundingClientRect(),to=Math.max(0,Math.min(total-1,Math.floor((event.clientX-box.left)/box.width*total)));
      if(to!==current.current)go(to,true);
    };
    const rest=()=>{pressed=false;entered=null;line.classList.remove("live");place();};
    line.addEventListener("pointerenter",event=>{entered={x:event.clientX,y:event.clientY,on:false};},options);
    line.addEventListener("pointerdown",event=>{
      if(event.button!==0)return;
      pressed=true;line.classList.add("live");line.setPointerCapture(event.pointerId);pick(event);
    },options);
    line.addEventListener("pointermove",event=>{
      if(pressed)return pick(event);
      if(event.pointerType!=="mouse"||!entered)return;
      const x=Math.abs(event.clientX-entered.x),y=Math.abs(event.clientY-entered.y);
      if(!entered.on&&x>12&&x>2*y){entered.on=true;line.classList.add("live");}
      if(entered.on)pick(event);
    },options);
    line.addEventListener("pointerup",event=>{pressed=false;if(event.pointerType!=="mouse")rest();},options);
    line.addEventListener("pointerleave",()=>{if(!pressed)rest();},options);
    line.addEventListener("pointercancel",rest,options);

    const watch=new MutationObserver(place);
    watch.observe(track,{attributes:true,attributeFilter:["style"]});
    watch.observe(view,{attributes:true,attributeFilter:["data-moving","data-dragging"]});
    const resize=new ResizeObserver(()=>{release();place();});resize.observe(view);
    place();
    return()=>{listeners.abort();watch.disconnect();resize.disconnect();clearTimeout(flash);release();};
  },[goTo,total]);

  return <>
    <div ref={stageRef} className="slideshow-stage" aria-hidden="true"><span ref={puckRef} className="slideshow-puck"><ChevronRight/></span></div>
    <div ref={lineRef} className="slideshow-line" aria-hidden="true">
      <span className="slideshow-rail">{Array.from({length:total},(_,part)=><i key={part}/>)}</span>
      <span ref={nowRef} className="slideshow-now" style={{width:`calc((100% - ${GAP*(total-1)}px) / ${total})`}}/>
    </div>
    <CarouselControls className="slideshow-steps">
      <CarouselPrevious variant="ghost" aria-disabled={undefined} aria-label={`Previous image for ${title}`} onClick={event=>{event.preventDefault();step.current(-1);}}/>
      <span className="personal-carousel-position" aria-hidden="true">{(passing??index)+1} / {total}</span>
      <CarouselNext variant="ghost" aria-disabled={undefined} aria-label={`Next image for ${title}`} onClick={event=>{event.preventDefault();step.current(1);}}/>
    </CarouselControls>
  </>;
}
