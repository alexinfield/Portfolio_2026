import { CasePresentation } from "@/app/case-presentation";
import { withBasePath } from "@/lib/base-path";
import page from "@/content/hyphae.json";
import "./hyphae.css";

// The approved page, slide by slide. The growth clip loads shortly before it is reached, plays once and rests.
export default function HyphaeLight() {
  const html = page.html.replaceAll("{BASE}", withBasePath("/assets/hyphae/native/"));
  return <CasePresentation slug="hyphae" presentation={<>
    <div className="hy" dangerouslySetInnerHTML={{ __html: html }} />
    <script dangerouslySetInnerHTML={{ __html: page.script }} />
  </>} />;
}
