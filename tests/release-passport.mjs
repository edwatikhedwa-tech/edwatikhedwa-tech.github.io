// Read-only snapshot of candidate artifacts; never rebuilds or changes Git.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]).sort();
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const root=path.resolve('dist');
const files=walk(root).map(f=>({path:path.relative(root,f).replaceAll('\\','/'),bytes:fs.statSync(f).size,sha256:hash(fs.readFileSync(f))}));
const manifest=files.map(f=>`${f.path}\0${f.sha256}\n`).join('');
const report=JSON.parse(fs.readFileSync('tests/visual-output/visual-report.json','utf8'));
const passport={version:'2026-12-13-rc1',recordedAt:new Date().toISOString(),buildDate:{value:new Date(Math.max(...walk(root).map(f=>fs.statSync(f).mtimeMs))).toISOString(),basis:'latest dist file mtime; original build timestamp was not recorded, not independently proven'},workspace:process.cwd(),releaseDirectory:root,branch:git('branch','--show-current'),baseCommit:git('rev-parse','HEAD'),uncommitted:git('status','--porcelain=v1','--untracked-files=all').split('\n'),checksumAlgorithm:'SHA-256 of sorted UTF-8 relative-path NUL file-sha256 LF manifest',sha256:hash(manifest),files,localUrl:'http://127.0.0.1:4328/',tailscaleUrl:'https://edwa.tail158d46.ts.net/',ownerApproval:'accepted as candidate; NOT final release or publication approval',tests:{guard:'PASS (including visual comparison)',visual:report.status,visualCount:report.results.length,calculator:'4/4 PASS',auditDist:'11 HTML; 0 issues',negativeVisual:'expected FAIL on injected brightness change; no dist mutation',php:'BLOCKED: no existing local or running-container PHP found; no installs or submissions'}};
fs.mkdirSync('release',{recursive:true});fs.writeFileSync('release/passport.json',JSON.stringify(passport,null,2)+'\n');console.log(JSON.stringify({version:passport.version,sha256:passport.sha256,files:files.length,html:files.filter(f=>f.path.endsWith('.html')).length}));
