// The case-page slideshow as one script and one style sheet: node scripts/build-slideshow.mjs [folder for the stand-alone copy]
import {createHash} from "node:crypto";
import {mkdir,mkdtemp,readFile,readdir,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {build} from "vite";
import react from "@vitejs/plugin-react";

const root=new URL("../",import.meta.url).pathname,out=await mkdtemp(join(tmpdir(),"slideshow-"));
await build({root,configFile:false,logLevel:"warn",publicDir:false,plugins:[react()],resolve:{alias:{"@":root}},
  define:{"process.env.NODE_ENV":'"production"'},
  build:{outDir:out,emptyOutDir:false,target:"es2022",minify:true,assetsInlineLimit:0,modulePreload:false,
    rolldownOptions:{input:join(root,"app/slideshow/mount.tsx"),output:{format:"es",entryFileNames:"slideshow.js",codeSplitting:false}}}});
const js=await readFile(join(out,"slideshow.js"),"utf8");
await mkdir(join(root,"public/assets/slideshow"),{recursive:true});
await writeFile(join(root,"public/assets/slideshow/slideshow.js"),js);
const list=join(root,"scripts/public-assets.json"),text=await readFile(list,"utf8"),data=JSON.parse(text);
const table=Object.values(data).find(value=>value&&typeof value==="object"&&"favicon.png" in value);
table["assets/slideshow/slideshow.js"]=createHash("sha256").update(js).digest("hex");
const key=Object.keys(data).find(name=>data[name]===table);
data[key]=Object.fromEntries(Object.entries(table).sort(([a],[b])=>a<b?-1:1));
await writeFile(list,JSON.stringify(data,null,2)+(text.endsWith("\n")?"\n":""));
if(process.argv[2]){
  const css=await Promise.all(["node_modules/@alex-infield/compass-augmentation/lib/compass-augmentation.css","app/personal/carousel.css","app/slideshow/article.css"].map(file=>readFile(join(root,file),"utf8")));
  await mkdir(process.argv[2],{recursive:true});
  await writeFile(join(process.argv[2],"slideshow.js"),js);await writeFile(join(process.argv[2],"slideshow.css"),css.join("\n"));
}
console.log("slideshow.js",js.length,await readdir(out));
await rm(out,{recursive:true});
