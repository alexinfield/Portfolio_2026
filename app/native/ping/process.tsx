import type { ReactNode } from "react";
import DeferredVideo from "@/app/deferred-video";
import ArticleSlideshow from "@/app/slideshow";
import { withBasePath } from "@/lib/base-path";
import sizes from "@/content/ping-process.json";
import larger from "@/content/ping-process-widths.json";
import "./process.css";

const base = "/assets/ping/native/process/";
type Name = keyof typeof sizes;

// Each screen picks the size it can show; the plain file stays as the fallback.
function responsive(name: Name) {
  const more = (larger as Partial<Record<Name, { widths: number[]; sizes: string }>>)[name];
  return more && { srcSet: more.widths.map(w => `${withBasePath(`${base}${name}-${w}.webp`)} ${w}w`).join(", "), sizes: more.sizes };
}

function Picture({ name, alt }: { name: Name; alt: string }) {
  const [width, height] = sizes[name];
  return <img {...responsive(name)} src={withBasePath(`${base}${name}.webp`)} width={width} height={height} alt={alt} loading="lazy" decoding="async" />;
}

function Film({ name, label }: { name: "attach" | "sos"; label: string }) {
  const [width, height] = sizes[`${name}-poster`];
  return <DeferredVideo className="pp-film" source={`${base}${name}.mp4`} poster={`${base}${name}-poster.webp`}
    label={label} width={width} height={height} />;
}

function Part({ children, ground, className = "" }: {
  children: ReactNode; ground?: "white" | "gray"; className?: string;
}) {
  return <section className={`pp ${className}`} data-ground={ground}>{children}</section>;
}

function Slides({ label, items }: { label: string; items: [Name, string, string][] }) {
  return <ArticleSlideshow title={label} slides={items.map(([name, alt, caption]) => {
    const [width, height] = sizes[name];
    return { src: `${base}${name}.webp`, width, height, alt, caption, ...responsive(name) };
  })} />;
}

const interviews = [
  ["7", "parents", "“I looked down and she was gone.”", "A mother who lost sight of her two-year-old at the mall"],
  ["1", "teacher", "“They literally would get in their car and follow the bus down to the zoo\u00a0…”", "A fifth-grade teacher, on parents and field trips"],
  ["2", "police and security", "“We have a missing child report at least once or twice a week.”", "Mall security"],
];
const findings = [
  ["Recording", "Every child in the test held down the microphone button to record."],
  ["Listening", "They said they’d hold Ping to their ear like a phone."],
  ["New messages", "Kids chose different positions, colors and icons for the message button."],
];
const changes = [
  ["SOS", "Red, on the front", "Orange, on the side"],
  ["Front buttons", "Three", "Two"],
  ["Display", "Indicator light", "Pixel display"],
  ["Thickness", "About 13\u00a0mm in the plan", "10.5\u00a0mm in CAD"],
];

export default function PingProcess() {
  return (
    <>
      <Part className="pp-intro">
        <h2>Process</h2>
        <p className="pp-lead">Seven of us built a working prototype of Ping in a class at MIT, so kids and parents could trade voice messages. The second round focused on the shell, buttons and display.</p>
        <div className="pp-cols pp-two">
          <div><p className="pp-label">ROUND ONE</p><p>February 2025<br />Interviews</p></div>
          <div><p className="pp-label">ROUND TWO</p><p>September 2025<br />Sketches</p></div>
        </div>
      </Part>

      <Part className="pp-interviews">
        <h3>The first ten interviews</h3>
        <div className="pp-cols">
          {interviews.map(([count, who, quote, source]) => (
            <div key={who}><p className="pp-count">{count}</p><p className="pp-item">{who}</p><p>{quote}</p><p className="pp-soft">{source}</p></div>
          ))}
        </div>
      </Part>

      <Part ground="white">
        <div className="pp-row" data-wide="right">
          <div><h3>How would kids carry Ping?</h3><p>Early sketches ranged from a pin to a case with a screen in the lid.</p></div>
          <Slides label="Team sketches" items={[
            ["sk-square", "Front and back views of a square device with a pin.", "Four buttons and a pin back"],
            ["sk-case", "An open case with three buttons and a screen in the lid.", "A screen inside the lid"],
            ["sk-slide", "A sliding cover exposes a screen and arrow buttons.", "A sliding cover"],
            ["sk-note", "Notebook sketches of wearable devices.", "Necklaces, hairpins, glasses and hats"],
          ]} />
        </div>
      </Part>

      <Part ground="white" className="pp-joined">
        <div className="pp-cols pp-two">
          <Picture name="clay-square" alt="Square white model with a red cross." />
          <Picture name="clay-round" alt="Round white model with a black cross." />
        </div>
        <p>Two ways to ask for help. Contact a parent or call 911.</p>
      </Part>

      <Part>
        <div className="pp-row" data-wide="left">
          <Film name="attach" label="Hands move a white model from a sleeve to a pouch and then to a key ring." />
          <div>
            <h3>One device, several ways to wear it</h3>
            <p>Most of the fourth and fifth graders said they’d never really been lost. We figured safety alone might not win them over.</p>
            <p>Several liked a watch or bracelet. A couple preferred a necklace.</p>
          </div>
        </div>
      </Part>

      <Part ground="white">
        <h3>Round, long or square?</h3>
        <div className="pp-studies">
          <Picture name="study-round" alt="Pencil sketches of round shapes." />
          <Picture name="study-long" alt="Sketches of a long body with stacked buttons." />
          <Picture name="study-square" alt="Sketches of button layouts on a square body." />
        </div>
        <Picture name="three-prints" alt="Three white models in the same order, each with three buttons." />
      </Part>

      <Part ground="gray">
        <div className="pp-row" data-wide="left">
          <div className="pp-faces" role="img" aria-label="Nine three-button designs. Each row uses a different set of icons. Each column changes the button layout.">
            {(["a", "b", "c", "d", "e", "f", "g", "h", "i"] as const).map(face => <Picture key={face} name={`face-${face}`} alt="" />)}
          </div>
          <div><h3>Nine designs for three buttons</h3><p>Each column shows a different layout. Each row uses a different set of icons.</p></div>
        </div>
      </Part>

      <Part className="pp-full pp-test">
        <Picture name="test-stickers" alt="Hands beside two shells, colored buttons and loose icon stickers." />
        <div className="pp-over"><h3>Kids used stickers to choose where each button should go.</h3></div>
      </Part>

      <Part className="pp-findings">
        <h3>How kids used the buttons</h3>
        <div className="pp-cols">
          {findings.map(([title, words]) => <div key={title}><h4 className="pp-item">{title}</h4><p className="pp-soft">{words}</p></div>)}
        </div>
        <p className="pp-lead">“I want buttons to light up when I have a message.”</p>
        <p className="pp-soft">Age 10</p>
      </Part>

      <Part ground="white">
        <div className="pp-row" data-wide="right">
          <div className="pp-second">
            <h3>Testing the SOS button</h3>
            <p>Pressing the switch on the board triggered a red alert on the phone.</p>
            <p>A green light on the prototype signaled a new voice message.</p>
          </div>
          <Film name="sos" label="A finger presses a switch on a breadboard. A red SOS alert appears on a phone." />
        </div>
        <div className="pp-cols pp-two pp-boards">
          <Picture name="board" alt="A prototype on a breadboard with a speaker, microphone and switches." />
          <Picture name="pcb" alt="The Ping circuit board layout with connections for three lights." />
        </div>
      </Part>

      <Part ground="white" className="pp-full pp-captioned">
        <Picture name="proto" alt="Three prototypes in white, navy and red with different button icons." />
        <div className="pp-over"><h3>Three prototypes from round one</h3></div>
      </Part>

      <Part className="pp-full">
        <Picture name="stickies" alt="Sticky notes on a cutting mat show display sizes and button layouts." />
      </Part>
      <Part>
        <div className="pp-row" data-wide="right">
          <h3>Three goals for round two</h3>
          <div><p>Size Ping for different ways to wear it.</p><p>Keep buttons on the front for kids.</p><p>Use a display to show pictures.</p></div>
        </div>
      </Part>

      <Part ground="white" className="pp-redesign">
        <div className="pp-row" data-wide="left">
          <Slides label="Round two sketches" items={[
            ["side-sketch", "A sketch with an orange side button and a pixel car on the display.", "A pixel display above two buttons"],
            ["v2-lilac", "A dark face with a lilac edge and a recessed side button.", "A button set into the side"],
            ["final-front", "A green render with a house on the display above microphone and message icons.", "Talk on the left, listen on the right"],
          ]} />
          <div><h3>SOS moved to the side.</h3><p>The front now had a pixel display and two buttons for recording and playing messages.</p></div>
        </div>
      </Part>

      <Part className="pp-full pp-captioned pp-shells">
        <Picture name="shells" alt="Four rows of five white shells, some flat and some with raised buttons." />
        <div className="pp-over"><h3>Twenty printed shells</h3></div>
      </Part>
      <Part ground="white">
        <div className="pp-row">
          <Picture name="shell-hand" alt="A hand holding a white shell with two raised buttons." />
          <div><h3>How big should the buttons be?</h3><p>Some shells had flat fronts. On others, two raised buttons filled the lower half.</p></div>
        </div>
      </Part>

      <Part ground="white" className="pp-compare">
        <h3>What changed</h3>
        <div className="pp-cols pp-two">
          <Picture name="sos-white" alt="White Ping with a large red SOS button on the front." />
          <Picture name="final-side" alt="Black Ping with an orange emergency button on its side." />
        </div>
        <table aria-label="Changes between the two designs">
          <thead><tr><th scope="col">Feature</th><th scope="col">Round one</th><th scope="col">Round two</th></tr></thead>
          <tbody>{changes.map(([what, one, two]) => <tr key={what}><th scope="row">{what}</th><td>{one}</td><td>{two}</td></tr>)}</tbody>
        </table>
      </Part>
    </>
  );
}
