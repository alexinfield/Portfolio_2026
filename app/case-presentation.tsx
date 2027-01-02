import type { ReactNode } from "react";
import SiteShell from "@/app/site-shell";
import CaseNavigation from "@/app/case-navigation";
import ResponsiveImage from "@/app/responsive-image";
import { casePanel } from "@/app/case-text";
import DeferredVideo from "@/app/deferred-video";
import { sequences } from "@/lib/sequences";
import { withBasePath } from "@/lib/base-path";
import { getProjectMedia, type ProjectSlug } from "@/lib/portfolio";

type MediaItem = ReturnType<typeof getProjectMedia>[number];

// Each case medium carries its intrinsic ratio; CSS uses it to trim the authored
// assets' translucent or off-colour outer pixels so stacked panels meet seamlessly.
export const mediaRatio = (width: number, height: number) => ({"--media-ratio": String(height / width)}) as React.CSSProperties;

function ProjectVideo({
  item,
  slug,
  index,
}: {
  item: MediaItem;
  slug: ProjectSlug;
  index: number;
}) {
  return (
    <DeferredVideo
      className="case-video"
      source={item.source}
      phoneSource={item.phone}
      poster={item.poster}
      label={casePanel(item.source)?.alt ?? "Project video"}
      loop={!(slug === "luma" && index === 0)}
      width={item.width}
      height={item.height}
      mediaStyle={mediaRatio(item.width, item.height)}
    />
  );
}

export function ProjectMedia({
  item,
  slug,
  index,
}: {
  item: MediaItem;
  slug: ProjectSlug;
  index: number;
}) {
  if (item.kind === "video") {
    return <ProjectVideo item={item} slug={slug} index={index} />;
  }
  if (item.kind === "sequence") return <CaseSequence name={item.sequence!} />;

  // The third panel is the measured mobile LCP on these three case routes.
  const mobileLcp = index === 2 && ["ping", "luma", "mode"].includes(slug);

  return (
    <ResponsiveImage
      src={item.source}
      alt={casePanel(item.source)?.alt ?? ""}
      width={item.width}
      height={item.height}
      sizes="100vw"
      className="case-media"
      style={mediaRatio(item.width, item.height)}
      loading={index < 2 || mobileLcp ? "eager" : "lazy"}
      fetchPriority={index === 0 || mobileLcp ? "high" : "auto"}
      decoding={index === 0 ? "sync" : "async"}
    />
  );
}

// Apple-style scroll-scrubbed frame sequence (public/assets/scroll-sequence). Edge to edge in the
// case stack, no text over it; the first-frame poster is the first paint, and the module's
// reduced-motion and no-JS still apply.
function CaseSequence({ name }: { name: string }) {
  const sequence = sequences[name];
  return <div className="case-sequence" dangerouslySetInnerHTML={{ __html: sequence.html.replaceAll("{BASE}", withBasePath(sequence.base)) }} />;
}

// Both presentations share the pin span, neighbours, player and navigation.
export function CasePresentation({ slug, title, presentation, className }: {
  slug: ProjectSlug; title?: string; presentation: ReactNode; className?: string;
}) {
  const media = getProjectMedia(slug);
  const sequenceIndex = media.findIndex(item => item.kind === "sequence");
  const pinStart = Math.max(0, sequenceIndex - 4);
  const pinEnd = sequenceIndex + 5;

  return (
    <SiteShell casePage>
      {title && <h1 className="sr-only">{title}</h1>}
      <div className={className ? `portfolio-case-stack ${className}` : "portfolio-case-stack"}>
        {sequenceIndex >= 0 && Array.isArray(presentation) ? <>
          {presentation.slice(0, pinStart)}
          <div className="case-scroll-track"><div className="case-pin-strip">
            {presentation.slice(pinStart, pinEnd)}
          </div></div>
          {presentation.slice(pinEnd)}
        </> : presentation}
      </div>
      <CaseNavigation slug={slug} />
      {sequenceIndex >= 0 && <>
        <link rel="stylesheet" href={withBasePath("/assets/scroll-sequence/scroll-sequence.css")} precedence="default" />
        <script src={withBasePath("/assets/scroll-sequence/scroll-sequence.js")} defer />
      </>}
    </SiteShell>
  );
}
