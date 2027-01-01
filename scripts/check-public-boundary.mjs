import { readFile, readdir, lstat, mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { resolve, relative, join } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { secureHtml } from './meta-security.mjs';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const blocked = /professional|_professional-preview|__portfolio(?:-storage)?\/|portfolio[-_]private[-_]canary|(?:"|')audience(?:"|')\s*:\s*(?:"|')private/i;
const routes = ['index.html','etc/index.html','personal/index.html','info/index.html', ...['ping','molekule-go','luma','niche','hyphae','mode','pillar','furniture','folio'].map(x=>`projects/${x}/index.html`),'play/index.html','practice/index.html','404.html'];
// The Professional page is public only as a password screen plus encrypted files
// (Alex, 1 Jan 2027). Its exact paths are allowed here; the files must look encrypted.
const lockedPath = /^professional(?:\/(?:index\.html|lock\.css|lock\.js|[0-9a-f]{32}\.bin))?$/;
function encrypted(bytes) {
  if (bytes.length < 1024) return false;
  const counts = new Uint32Array(256); for (const byte of bytes) counts[byte]++;
  let bits = 0; for (const count of counts) if (count) bits -= count / bytes.length * Math.log2(count / bytes.length);
  // JPEG, PNG, GIF, RIFF/WebP, PDF, gzip, zip, ISO media: a plain or packed file is refused whatever its name.
  const head = bytes.subarray(0, 12).toString('latin1');
  return bits > (bytes.length < 16384 ? 7.7 : 7.98) && !/^(?:\xff\xd8\xff|\x89PNG|GIF8|RIFF|%PDF|\x1f\x8b|PK\x03\x04|.{4}ftyp)/s.test(head)
    && !/JFIF|Exif\x00|ICC_PROFILE|http:\/\/ns\.adobe/.test(bytes.toString('latin1'));
}
// The menu link to it is UI, not a content record. Only the exact link is
// masked; every other byte still faces the marker gate.
function withoutMenuLink(text, sourcePath="") {
  if(sourcePath==="app/live-header.tsx")text=text.replace('<a href={withBasePath(`${base}professional/`)}>Professional</a>','');
  if(/(?:^|\/)professional\/index\.html$/.test(sourcePath))text=text.replace(/<title>Professional<\/title>|<meta name="description" content="Professional">|<h1>Professional<\/h1>|<a href="\.\.\/professional\/" aria-current="page">Professional<\/a>/g,'');
  text=text.replace(/<a\b(?:\s(?:class|data-slot|data-variant|data-size|data-plain|data-button-kind|data-corner)="[^"]*")*\shref="(?:\.\/|(?:\.\.\/)*|\/)professional\/"(?:\s(?:class|data-slot|data-variant|data-size|data-plain|data-button-kind|data-corner)="[^"]*")*>Professional<\/a>/g,'');
  for(const href of ['/professional/','../professional/','./professional/']){
    let props=JSON.stringify({href,children:"Professional"});
    for(let layer=0;layer<3;layer++){text=text.replaceAll(props,'{}');props=JSON.stringify(props).slice(1,-1);}
  }
  return text;
}
export async function checkBoundary(root, manifest, clientFiles = new Set()) {
  const errors = []; let files = 0, bytes = 0;
  async function walk(dir) {
    for (const name of (await readdir(dir)).sort()) {
      const p = join(dir,name), r = relative(root,p).replaceAll('\\','/'), st = await lstat(p);
      if (st.isSymbolicLink() || (!st.isFile() && !st.isDirectory())) { errors.push('unsafe-entry'); continue; }
      if (blocked.test(r) && !lockedPath.test(r)) { errors.push('private-path'); continue; }
      if (st.isDirectory()) { await walk(p); continue; }
      const b = await readFile(p); files++; bytes += b.length;
      const approved = manifest.files[r];
      const generated = routes.includes(r) || ['.nojekyll','robots.txt','sitemap.xml'].includes(r)
        || (clientFiles.has(r) && /^assets\/[^/]+\.(?:js|css|woff2)$/.test(r));
      if (approved ? sha(b) !== approved : !generated) errors.push('unapproved-file-or-hash');
      // Scan every shipped byte, including binaries, payloads and any source map.
      if (r.endsWith('.bin') && lockedPath.test(r)) { if (!encrypted(b)) errors.push('not-encrypted'); }
      else if (blocked.test(withoutMenuLink(b.toString('latin1'),r))) errors.push('private-marker');
      if (r.endsWith('.map')) errors.push('source-map');
    }
  }
  await walk(root);
  if (errors.length) throw new Error(`Public boundary failed: ${errors.length} violations (${[...new Set(errors)].join(', ')}); confidential values suppressed`);
  return { status:'passed', files, bytes, policy:'cleared public asset hashes, closed file/route list, all-byte private marker scan' };
}
export async function sourceBoundary(root) {
  for (const key of Object.keys(process.env).filter(key => /^PORTFOLIO_.*(?:PROFESSIONAL|PRIVATE|CONTENT_SOURCE)/i.test(key))) {
    const value = process.env[key];
    if (value && value !== 'false') throw new Error('Private source configuration rejected');
  }
  async function walk(p) {
    for (const entry of await readdir(p,{withFileTypes:true})) {
      const child=join(p,entry.name);
      if (entry.isSymbolicLink()) throw new Error('Source symlink rejected');
      const inside=relative(join(root,'public'),child).replaceAll('\\','/'), locked=lockedPath.test(inside);
      if (blocked.test(entry.name) && !locked) throw new Error('Private source path rejected');
      if (entry.isDirectory()) await walk(child);
      else if (locked && inside.endsWith('.bin')) { if (!encrypted(await readFile(child))) throw new Error('Locked page file is not encrypted'); }
      else if (blocked.test(withoutMenuLink((await readFile(child)).toString('latin1'),relative(root,child).replaceAll('\\','/')))) throw new Error('Private source marker rejected; content suppressed');
    }
  }
  for (const dir of ['app','lib','public']) await walk(join(root,dir));
}
async function selfTest() {
  const dir = await mkdtemp(join(process.cwd(),'.boundary-fixture-'));
  const manifest = {files:{'public-image.bin':sha(Buffer.from('cleared'))}};
  await writeFile(join(dir,'public-image.bin'),'cleared');
  await writeFile(join(dir,'index.html'),'<html>public</html>');
  await checkBoundary(dir,manifest);
  const locked='professional/'+'c'.repeat(32)+'.bin',noise=randomBytes(40000);await mkdir(join(dir,'professional'));await writeFile(join(dir,locked),noise);manifest.files[locked]=sha(noise);
  await writeFile(join(dir,'index.html'),'<html><a href="../professional/">Professional</a></html>');await checkBoundary(dir,manifest);
  let rejected=0;
  for (const [name,body] of [['record.json','{"audience":"Professional","canary":"portfolio-private-canary"}'],['renamed-image.bin','unknown media'],['index.html','<script>const record={classification:"Professional"}</script>'],['index.html','<a href="/professional/client/">Professional</a>'],['index.html','<a href="../professional/" title="Client">Professional</a><a href="../professional/">Professional work</a>'],['index.html','<a href="../professional/">Professional</a><p>Professional record</p>'],['professional/client.html','<p>client</p>'],['professional/'+'a'.repeat(32)+'.bin',Buffer.concat([Buffer.from([255,216,255,224]),randomBytes(40000)])],['professional/'+'b'.repeat(32)+'.bin','client words '.repeat(400)]]) {
    const file=join(dir,name); await mkdir(join(file,'..'),{recursive:true}); if(name.startsWith('professional/')&&name.endsWith('.bin'))manifest.files[name]=sha(Buffer.from(body)); const previous=await readFile(file).catch(()=>null);
    await writeFile(file,body);
    try { await checkBoundary(dir,manifest); } catch { rejected++; }
    if (previous) await writeFile(file,previous); else { const {unlink}=await import('node:fs/promises');await unlink(file); }
  }
  if (rejected !== 9) throw new Error('Boundary negative controls did not all fail');
  await rm(dir,{recursive:true,force:true});
  console.log(JSON.stringify({boundarySelfTest:'passed',cleanFixture:true,contaminatedFixturesRejected:rejected}));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--self-test')) await selfTest();
  else if (process.argv.includes('--source-only')) await sourceBoundary(resolve(fileURLToPath(new URL('../',import.meta.url))));
  else {
    const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
    await sourceBoundary(root);
    const manifest=JSON.parse(await readFile(new URL('public-assets.json',import.meta.url)));
    // Public HTML receives the same final CSP pass as generated routes. Bind
    // its original bytes first, then allow only that deterministic transform.
    for (const [name, expected] of Object.entries(manifest.files)) {
      if (!name.endsWith('.html')) continue;
      const original = await readFile(join(root,'public',name));
      if (sha(original) !== expected) throw new Error('Public HTML source hash differs');
      manifest.files[name] = sha(Buffer.from(secureHtml(original.toString('utf8'))));
    }
    const assets=await readdir(join(root,'dist/client/assets'));
    const clientFiles=new Set(assets.map(x=>'assets/'+x));
    console.log(JSON.stringify({publicBoundary:await checkBoundary(join(root,'gh-pages'),manifest,clientFiles)}));
  }
}
