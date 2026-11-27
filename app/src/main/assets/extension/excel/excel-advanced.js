/* Advanced Excel workspace. Existing import/auto-detect/name-match flow in popup.js is preserved. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STORE_KEY = 'bsp_excel_workspace_v2';
  let workspace = { headers: ['Class','Roll No.','Student Name'], rows: [], activeCell: null };
  let undoStack = [], redoStack = [];
  const clone = x => JSON.parse(JSON.stringify(x));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(workspace)); } catch(e) {}
    const info = $('resumeInfo');
    if (info) info.textContent = workspace.rows.length ? `${workspace.rows.length} জনের তথ্য সংরক্ষিত। শেষ নির্বাচিত ঘর: ${workspace.activeCell ? `${workspace.activeCell.row+1} নম্বর সারি, ${workspace.headers[workspace.activeCell.col] || ''}` : 'নির্বাচিত হয়নি'}।` : 'এখনও কোনো কাজ সংরক্ষিত নেই।';
  }
  function snapshot() { undoStack.push(clone(workspace)); if (undoStack.length > 60) undoStack.shift(); redoStack = []; updateHistory(); }
  function updateHistory() {
    $('undoBtn').disabled = !undoStack.length; $('redoBtn').disabled = !redoStack.length;
    $('historyBox').style.display = (undoStack.length || redoStack.length) ? 'block' : 'none';
    $('historyList').textContent = `Undo: ${undoStack.length}টি পরিবর্তন · Redo: ${redoStack.length}টি পরিবর্তন`;
  }
  function renderGrid() {
    const box = $('marksGridBox'); if (!workspace.rows.length) { box.style.display='none'; return; }
    box.style.display='block';
    let html = '<table style="border-collapse:collapse;width:100%;font-size:11px"><thead><tr>' + workspace.headers.map(h=>`<th style="position:sticky;top:0;background:#e8f0fe;padding:6px;border:1px solid #ccd7e5">${esc(h)}</th>`).join('') + '</tr></thead><tbody>';
    workspace.rows.forEach((row,ri)=>{ html += '<tr>' + workspace.headers.map((h,ci)=>`<td style="border:1px solid #d8e0ea;padding:2px"><input data-r="${ri}" data-c="${ci}" aria-label="${esc(h)} row ${ri+1}" value="${esc(row[ci] ?? '')}" style="width:100%;box-sizing:border-box;padding:5px;border:0!important;border-radius:4px!important"></td>`).join('') + '</tr>'; });
    html += '</tbody></table>'; $('marksGrid').innerHTML=html;
    $('marksGrid').querySelectorAll('input').forEach(inp=>{
      inp.addEventListener('focus',()=>{workspace.activeCell={row:+inp.dataset.r,col:+inp.dataset.c};persist();});
      inp.addEventListener('change',()=>{snapshot();workspace.rows[+inp.dataset.r][+inp.dataset.c]=inp.value;persist();});
      inp.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();const r=+inp.dataset.r,c=+inp.dataset.c;const next=$('marksGrid').querySelector(`input[data-r="${Math.min(workspace.rows.length-1,r+(e.key==='Enter'?1:0))}"][data-c="${Math.min(workspace.headers.length-1,c+(e.key==='Tab'?1:0))}"]`);next?.focus();}});
    });
    renderSubjects(); persist();
  }
  function renderSubjects(){
    const list=$('subjectManagerList'); if(!list)return;
    list.innerHTML='';
    const subjectStart = workspace.headers[0] === 'Class' ? 3 : 1;
    workspace.headers.slice(subjectStart).forEach((name,i)=>{const headerIndex=i+subjectStart;const row=document.createElement('div');row.style.cssText='display:flex;gap:5px;align-items:center;margin-top:5px';const input=document.createElement('input');input.value=name;input.style.cssText='flex:1;min-width:0';input.addEventListener('change',()=>{snapshot();workspace.headers[headerIndex]=input.value.trim()||name;renderGrid();});const del=document.createElement('button');del.type='button';del.textContent='মুছুন';del.style.cssText='width:auto;padding:6px 8px';del.addEventListener('click',()=>{snapshot();workspace.headers.splice(headerIndex,1);workspace.rows.forEach(r=>r.splice(headerIndex,1));renderGrid();});row.append(input,del);list.append(row);});
  }
  function download(name,content,type='text/csv;charset=utf-8') {const blob=new Blob(['\ufeff',content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function csv(){return [workspace.headers,...workspace.rows].map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');}
  async function runOnPortal(fn){const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.id)throw new Error('Portal tab পাওয়া যায়নি');return chrome.scripting.executeScript({target:{tabId:tab.id,allFrames:true},func:fn});}
  $('createExcelBtn').addEventListener('click',async()=>{
    const status=$('status');status.textContent='Portal থেকে ছাত্রছাত্রীর তথ্য পড়া হচ্ছে…';
    try{const results=await runOnPortal(()=>{const trs=[...document.querySelectorAll('tr')];const out=[];for(const tr of trs){const cells=[...tr.querySelectorAll('th,td')].map(x=>x.innerText.trim().replace(/\s+/g,' '));if(cells.length<2)continue;const nums=cells.map((x,i)=>/^\d+$/.test(x)?i:-1).filter(i=>i>=0);const nameIdx=cells.findIndex(x=>/[A-Za-zঀ-৿]{2}/.test(x)&&!/^class|roll|name$/i.test(x));if(nameIdx<0)continue;let rollIdx=nums.find(i=>i<nameIdx);if(rollIdx===undefined)rollIdx=0;const roll=cells[rollIdx]||'';const name=cells[nameIdx];let cls='';const text=document.body.innerText;const m=text.match(/Class\s*[:\-]?\s*([\w-]+)/i);if(m)cls=m[1];if(name && !/student name|total students/i.test(name))out.push([cls,roll,name]);}return out;});
      const unique=[];const seen=new Set();for(const r of results.flatMap(x=>x.result||[])){const k=r.join('|');if(!seen.has(k)){seen.add(k);unique.push(r);}}
      if(!unique.length)throw new Error('Portal-এর টেবিল থেকে ছাত্রছাত্রীর নাম/রোল শনাক্ত হয়নি। সঠিক Class/Section-এর তালিকা খুলুন।');
      snapshot();workspace={headers:['Class','Roll No.','Student Name'],rows:unique,activeCell:null};renderGrid();status.textContent=`${unique.length} জনের তালিকা তৈরি হয়েছে। Subject যোগ করে নম্বর লিখুন।`;
    }catch(e){status.textContent='তালিকা তৈরি হয়নি: '+e.message;}
  });
  $('addSubjectBtn').addEventListener('click',()=>{const v=$('newSubjectName').value.trim();if(!v)return;if(workspace.headers.includes(v)){alert('এই Subject আগে থেকেই আছে।');return;}snapshot();workspace.headers.push(v);workspace.rows.forEach(r=>r.push(''));$('newSubjectName').value='';renderGrid();});
  $('undoBtn').addEventListener('click',()=>{if(!undoStack.length)return;redoStack.push(clone(workspace));workspace=undoStack.pop();renderGrid();updateHistory();});
  $('redoBtn').addEventListener('click',()=>{if(!redoStack.length)return;undoStack.push(clone(workspace));workspace=redoStack.pop();renderGrid();updateHistory();});
  $('csvExportBtn').addEventListener('click',()=>{if(!workspace.rows.length){alert('আগে Portal থেকে তালিকা তৈরি করুন অথবা Excel Import করুন।');return;}download('BSP-SMS-Marksheet.csv',csv());});
  // Excel-compatible SpreadsheetML export (opens directly in Microsoft Excel/LibreOffice).
  function exportExcel(){
    const escXml = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const rows = [workspace.headers, ...workspace.rows];
    const xml = '<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Marks"><Table>' + rows.map((r,ri)=>'<Row>'+r.map(v=>'<Cell><Data ss:Type="String">'+escXml(v)+'</Data></Cell>').join('')+'</Row>').join('') + '</Table></Worksheet></Workbook>';
    download('BSP-SMS-Marksheet.xls',xml,'application/vnd.ms-excel;charset=utf-8');
  }
  $('excelExportBtn').addEventListener('click',()=>{if(!workspace.rows.length){alert('প্রথমে Marks Sheet তৈরি বা Import করুন।');return;}exportExcel();});
  $('printExportBtn').addEventListener('click',()=>{if(!workspace.rows.length){alert('প্রথমে ছাত্রছাত্রীর তালিকা তৈরি করুন।');return;}const w=window.open('','_blank');if(!w){alert('Print window খোলা যায়নি। Popup permission দিন।');return;}w.document.write('<html><head><title>BSP-SMS Marks</title><style>body{font-family:Arial,sans-serif}table{border-collapse:collapse;width:100%}td,th{border:1px solid #777;padding:6px;text-align:left}</style></head><body><h2>BSP-SMS Marks Sheet</h2><table><thead><tr>'+workspace.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+workspace.rows.map(r=>'<tr>'+workspace.headers.map((_,i)=>'<td>'+esc(r[i]??'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></body></html>');w.document.close();w.focus();w.print();});
  $('voiceFillBtn').addEventListener('click',()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert('এই WebView-তে Voice Recognition সমর্থিত নয়। Android voice input ব্যবহার করুন।');return;}const rec=new SR();rec.lang='en-IN';rec.interimResults=false;rec.onresult=e=>{const said=e.results[0][0].transcript;const m=said.match(/(?:roll\s*)?(\d+)\s+(.+?)\s+(\d+(?:\.\d+)?)/i);if(!m){alert('কথাটি বুঝতে পারিনি। বলুন: Roll 27 Bengali 19');return;}const roll=m[1],subject=m[2].trim(),mark=m[3];const ci=workspace.headers.findIndex(h=>h.toLowerCase()===subject.toLowerCase());const rollCol=workspace.headers.findIndex(h=>/^(roll|roll no\.?|roll number)$/i.test(h.trim()));const nameCol=workspace.headers.findIndex(h=>/^(student name|name)$/i.test(h.trim()));const ri=rollCol>=0?workspace.rows.findIndex(r=>String(r[rollCol]).trim()===roll):-1;if(ci<0||ri<0){alert(ci<0?`Subject ${subject} পাওয়া যায়নি।`:'এই ফাইলে Roll No. কলাম নেই। Portal থেকে Create Excel করে Roll No. সহ তালিকা নিন।');return;}const student=workspace.rows[ri][nameCol>=0?nameCol:0];if(!confirm(`Roll ${roll}, ${student} — ${workspace.headers[ci]} = ${mark} বসাব?`))return;snapshot();workspace.rows[ri][ci]=mark;renderGrid();};rec.onerror=e=>alert('Voice input error: '+e.error);rec.start();});
  $('scanFillBtn').addEventListener('click',()=>{if(!workspace.rows.length){alert('আগে ছাত্রছাত্রীর তালিকা তৈরি করুন।');return;}if(!workspace.activeCell){alert('প্রথমে Marks Sheet-এর যে ঘরে নম্বর বসাবেন সেটি নির্বাচন করুন।');return;}$('scanPhotoInput').click();});
  $('scanPhotoInput').addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;const url=URL.createObjectURL(file);$('scanPreview').src=url;$('scanReview').style.display='block';$('scanMarkValue').focus();});
  $('applyScanMarkBtn').addEventListener('click',()=>{const value=$('scanMarkValue').value.trim();if(!/^\d+(?:\.\d+)?$/.test(value)){alert('সঠিক নম্বর লিখুন।');return;}const cell=workspace.activeCell;if(!cell||!workspace.rows[cell.row]){alert('নির্বাচিত ঘর পাওয়া যায়নি।');return;}if(!confirm(`Roll ${workspace.rows[cell.row][1]||cell.row+1}, ${workspace.headers[cell.col]} ঘরে ${value} বসাব?`))return;snapshot();workspace.rows[cell.row][cell.col]=value;renderGrid();$('scanReview').style.display='none';$('scanMarkValue').value='';});
  window.BSPExcelImportReady = (importHeaders, importRows) => {
    snapshot();
    const safeHeaders = importHeaders.map((h,i)=>String(h || (i===0?'Student Name':`Column ${i+1}`)));
    workspace = { headers: safeHeaders, rows: importRows.map(r => safeHeaders.map((_,i)=>r[i] ?? '')), activeCell: null };
    renderGrid();
  };
  try{const saved=localStorage.getItem(STORE_KEY);if(saved){const parsed=JSON.parse(saved);if(parsed&&Array.isArray(parsed.headers)&&Array.isArray(parsed.rows))workspace=parsed;}}catch(e){}
  renderGrid();updateHistory();persist();
})();
