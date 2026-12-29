export const MAX_BYTES = 2*1024*1024;
export const MAX_ROWS=20001;
export const MAX_COLS=250;
export const DEMO='order_id,region,quantity,total,email\n1001,North,2,840,person@example.test\n1002,East,1,420,\n1003,North,not set,1260,person2@example.test\n1003,North,not set,1260,person2@example.test\n1005,West,5,2100\n1006,East,3,1260,person3@example.test\n';
export function parseCsv(input, delimiter=',') {
  if(typeof input!=='string'||!input.trim()) throw new Error('Provide a non-empty table.');
  if(![',',';','\t'].includes(delimiter)) throw new Error('Unsupported delimiter.');
  if(new TextEncoder().encode(input).length>MAX_BYTES) throw new Error('File limit is 2 MB.');
  const txt=input.replace(/^\uFEFF/,'');
  let rows=[], errors=[], row=[], cell='', inQuote=false, afterQuote=false, bad=false, rec=1, line=1,start=1;
  function issue(code) { if(!bad){errors.push({record:rec,line:start,code});bad=true;} }
  function pushCell(){row.push(cell);cell='';afterQuote=false;if(row.length>MAX_COLS)throw new Error('Table exceeds 250 fields.');}
  function pushRow(){pushCell();rows.push({cells:row,record:rec,line:start,invalid:bad});row=[];bad=false;rec++; if(rows.length>MAX_ROWS)throw new Error('Table exceeds 20,000 data records.');}
  for(let i=0;i<txt.length;i++){
    let c=txt[i], newline=c==='\n'||c==='\r';
    if(inQuote){
      if(c==='"') { if(txt[i+1]==='"'){cell+='"';i++;} else {inQuote=false;afterQuote=true;} }
      else {if(newline){if(c==='\r'&&txt[i+1]==='\n')i++;cell+='\n';line++;}else cell+=c;}
      continue;
    }
    if(afterQuote&&c!==delimiter&&!newline) {issue('TEXT_AFTER_QUOTE');afterQuote=false;cell+=c;continue;}
    if(c===delimiter){pushCell();continue;}
    if(newline){if(c==='\r'&&txt[i+1]==='\n')i++;pushRow();line++;start=line;continue;}
    if(c==='"'){ if(!cell&&!afterQuote){inQuote=true;}else{issue('QUOTE_IN_UNQUOTED_FIELD');cell+=c;}continue;}
    cell+=c;
  }
  if(inQuote) issue('UNCLOSED_QUOTE');
  if(row.length||cell||afterQuote||bad||!rows.length)pushRow();
  return {rows,errors};
}
const kind=v=>!v.trim()?'empty':/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v.trim())?'number':/^(?:true|false)$/i.test(v.trim())?'boolean':/^\d{4}-\d{2}-\d{2}$/.test(v.trim())?'date-like':'text';
const sensitive=s=>/(?:\b(?:name|e.?mail|phone|mobile|address|aadhaar|pan|passport|dob|password|secret|token|ssn|bank|upi)\b|(?:phone|email|address|password|secret|token|mobile|aadhaar))/i.test(s.replace(/_/g,' '));
const sensitiveVal=v=>/\b[^\s@]+@[^\s@]+\.[^\s@]+\b/.test(v)||/^\+?\d[\d\s-]{8,15}\d$/.test(v.trim());
export function auditCsv(text, delimiter=',',firstHeader=true){
  const parsed=parseCsv(text,delimiter), all=parsed.rows;
  const head=firstHeader?all[0]:null;
  if(head?.invalid)throw new Error('Header is malformed. Fix quoting before audit.');
  let rows=firstHeader?all.slice(1):all;
  const width=head?head.cells.length:(rows.find(r=>!r.invalid)?.cells.length||1);
  if(width>MAX_COLS)throw new Error('Table exceeds column limit.');
  const headers=head?head.cells.map((s,i)=>s.trim()||'Column '+(i+1)):Array.from({length:width},(_,i)=>'Column '+(i+1));
  const blankHeaders=head?head.cells.map((s,i)=>!s.trim()?i+1:null).filter(Boolean):[];
  const seenHeaders=new Map(), dupHeaders=[];
  if(head)head.cells.forEach((s,i)=>{const k=s.toLowerCase().trim();if(!k)return;if(seenHeaders.has(k))dupHeaders.push(i+1);else seenHeaders.set(k,i+1);});
  const cols=Array.from({length:width},(_,i)=>({column:i+1,missing:0,suspectedIdentifier:sensitive(headers[i]),counts:{number:0,boolean:0,'date-like':0,text:0},mixed:false}));
  let malformed=0,widthMismatch=0,duplicateRows=0,missingCells=0,validRows=0;
  const issues=[], seen=new Set(), preview=[];
  for(const r of rows){
    const problems=[];
    if(r.invalid){malformed++;problems.push('Malformed quotes');}
    if(r.cells.length!==width){widthMismatch++;problems.push('Column count');}
    if(!r.invalid&&r.cells.length===width){
      validRows++;
      const key=JSON.stringify(r.cells);
      if(seen.has(key)){duplicateRows++;problems.push('Exact duplicate');}else seen.add(key);
      r.cells.forEach((value,i)=>{const k=kind(value);if(k==='empty'){cols[i].missing++;missingCells++;if(!problems.includes('Missing value'))problems.push('Missing value');}else cols[i].counts[k]++;if(sensitiveVal(value))cols[i].suspectedIdentifier=true;});
    }
    if(problems.length)issues.push({record:r.record,line:r.line,problems});
    if(preview.length<60)preview.push({record:r.record,line:r.line,cells:r.cells.slice(0,width),problems});
  }
  cols.forEach(c=>c.mixed=Object.values(c.counts).filter(n=>n>0).length>1);
  const summary={schemaVersion:1,dataRecords:rows.length,columns:width,validRows,malformed,widthMismatch,duplicateRows,missingCells,mixedColumns:cols.filter(c=>c.mixed).length,suspectedIdentifierColumns:cols.filter(c=>c.suspectedIdentifier).length,blankHeaderColumns:blankHeaders,duplicateHeaderColumns:dupHeaders,columnProfiles:cols,recordIssues:issues,notes:['Counts only; original values and labels excluded.','Valid rows include exact duplicate records; malformed or uneven rows excluded from field metrics.','Identifier and type findings are heuristic, not proof of anonymization.']};
  return {summary,headers,preview};
}
export function anonymousJson(a){return JSON.stringify(a.summary,null,2)+'\n'}
export function anonymousMarkdown(a){
  const s=a.summary;
  return ['# DataClear quality report','','No filenames, field labels or cell values are included.','','| Check | Count |','|---|---:|',...Object.entries({Records:s.dataRecords,Columns:s.columns,'Valid-width parsed rows':s.validRows,'Malformed records':s.malformed,'Uneven records':s.widthMismatch,'Exact duplicate rows':s.duplicateRows,'Missing cells':s.missingCells,'Mixed-type columns':s.mixedColumns,'Possible identifier columns':s.suspectedIdentifierColumns}).map(([k,v])=>'| '+k+' | '+v+' |'),'','## Column profiles','| Column | Missing | Mixed types | Possible identifier |','|---:|---:|---|---|',...s.columnProfiles.map(c=>'| '+c.column+' | '+c.missing+' | '+(c.mixed?'Yes':'No')+' | '+(c.suspectedIdentifier?'Review':'No flag')+' |'),'','## Records needing review',...s.recordIssues.map(r=>'- Record '+r.record+' (line '+r.line+'): '+r.problems.join(', ')),'','## Limitations',...s.notes.map(n=>'- '+n),''].join('\n');
}
