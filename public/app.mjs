import {auditCsv,DEMO,MAX_BYTES,anonymousJson,anonymousMarkdown} from './model.mjs';
const $=id=>document.getElementById(id);
let last=null,epoch=0;
const raw=$('raw'),status=$('status');
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
function setStatus(message,error=false){status.textContent=message;status.classList.toggle('error',error)}
function invalidate(){last=null;$('json').disabled=true;$('md').disabled=true;$('report-badge').textContent='Not audited';$('metrics').querySelectorAll('strong').forEach(e=>e.textContent='—');$('findings').replaceChildren(el('h4','Audit needed'),el('p','Run the audit to refresh results.'));$('preview-table').replaceChildren(el('p','Run an audit to see records.','empty-inline'));}
function update(){try{last=auditCsv(raw.value,$('delimiter').value==='tab'?'\t':$('delimiter').value,$('header').checked);render();setStatus('Audit complete. No data was uploaded.');}catch(e){invalidate();setStatus(e.message,true);}}
function render(){
 const s=last.summary;
 $('metrics').querySelectorAll('strong').forEach((e,i)=>e.textContent=[s.dataRecords,s.missingCells,s.duplicateRows,s.malformed+s.widthMismatch][i]);
 $('report-badge').textContent=(s.malformed||s.widthMismatch||s.missingCells||s.duplicateRows||s.mixedColumns||s.suspectedIdentifierColumns||s.blankHeaderColumns.length||s.duplicateHeaderColumns.length)?'Review suggested':'No rules flagged';
 const flags=[['Malformed quoting',s.malformed],['Uneven rows',s.widthMismatch],['Exact duplicate rows',s.duplicateRows],['Missing cells',s.missingCells],['Mixed-type columns',s.mixedColumns],['Potential identifier columns',s.suspectedIdentifierColumns],['Blank header labels',s.blankHeaderColumns.length],['Repeated header labels',s.duplicateHeaderColumns.length]];
 const f=$('findings');f.replaceChildren();f.append(el('h4','Audit findings'));
 for(const [name,count] of flags){const r=el('div','','finding');r.append(el('span',name),el('strong',String(count),count?'bad':'good'));f.append(r);}
 f.append(el('p','Field metrics exclude malformed or uneven records. Identifier flags are heuristic.','sub'));
 const details=el('details','','profiles');details.append(el('summary','Inspect column profiles ('+s.columns+')'));for(const c of s.columnProfiles){const r=el('div','','profile');r.append(el('strong','Column '+c.column),el('span',c.missing+' missing · '+(c.mixed?'Mixed types':'No mixed types')+(c.suspectedIdentifier?' · Review identifier':'')));details.append(r);}f.append(details);
 $('json').disabled=false;$('md').disabled=false;renderPreview();
}
function renderPreview(){
 if(!last)return;const show=$('reveal').checked,box=$('preview-table'),table=el('table'),thead=el('thead'),tr=el('tr');
 tr.append(el('th','Record'));last.headers.forEach((name,i)=>tr.append(el('th',show?name:'Column '+(i+1))));tr.append(el('th','Checks'));thead.append(tr);table.append(thead);
 const body=el('tbody');for(const r of last.preview){const row=el('tr');row.append(el('th',String(r.record)));last.headers.forEach((_,i)=>row.append(el('td',r.cells[i]===undefined?'—':show?r.cells[i]:(r.cells[i].trim()?'••••':'(empty)'))));row.append(el('td',r.problems.join('; ')||'No row flags'));body.append(row);}table.append(body);box.replaceChildren(table);
 $('preview-note').textContent='Showing first '+last.preview.length+' parsed records. '+(show?'Raw values are visible in this tab.':'Values hidden. Enable only in a private setting.');
}
$('sample').addEventListener('click',()=>{epoch++;raw.value=DEMO;$('filename').textContent='Synthetic sample';$('upload').value='';$('delimiter').value=',';$('header').checked=true;invalidate();update();});
$('audit').addEventListener('click',update);
$('clear').addEventListener('click',()=>{epoch++;raw.value='';$('upload').value='';$('filename').textContent='No local file selected';$('reveal').checked=false;invalidate();setStatus('Table removed from this tab.');});
raw.addEventListener('input',()=>{epoch++;$('filename').textContent='Pasted text';invalidate();setStatus('Edited table; audit again.');});
['delimiter','header'].forEach(id=>$(id).addEventListener('change',()=>{invalidate();setStatus('Settings changed; audit again.');}));
$('upload').addEventListener('change',async()=>{const f=$('upload').files[0];if(!f)return;const rev=++epoch;invalidate();raw.value='';$('filename').textContent='Reading file…';if(f.size>MAX_BYTES){$('filename').textContent='File not loaded';setStatus('File exceeds 2 MB.',true);return;}try{const bytes=await f.arrayBuffer();const decoded=new TextDecoder('utf-8',{fatal:true}).decode(bytes);if(rev!==epoch)return;if(decoded.includes('\0'))throw new Error('File appears binary. Use UTF-8 text.');raw.value=decoded;$('filename').textContent=f.name;if(f.name.toLowerCase().endsWith('.tsv'))$('delimiter').value='tab';setStatus('Local file loaded. Ready to audit.');}catch(e){if(rev!==epoch)return;$('filename').textContent='Could not load file';setStatus('Use a valid UTF-8 text or CSV file.',true)}});
$('reveal').addEventListener('change',renderPreview);
function download(body,filename,type){const b=new Blob([body],{type});const url=URL.createObjectURL(b);const a=el('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('json').addEventListener('click',()=>last&&download(anonymousJson(last),'dataclear-report.json','application/json'));
$('md').addEventListener('click',()=>last&&download(anonymousMarkdown(last),'dataclear-report.md','text/markdown'));
$('menu').addEventListener('click',()=>{const open=$('nav').hidden;$('nav').hidden=!open;$('menu').setAttribute('aria-expanded',String(open));});
$('nav').querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{$('nav').hidden=true;$('menu').setAttribute('aria-expanded','false');}));
let installPrompt;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false;});
$('install').addEventListener('click',async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').hidden=true;}});
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
