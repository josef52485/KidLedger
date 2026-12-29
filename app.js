(() => {
  'use strict';
  const L=Ledger, KEY='brightledger.v1', $=id=>document.getElementById(id);
  const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const today=()=>L.day();
  function fresh(){return {version:1,currency:'USD',children:Array.from({length:4},(_,i)=>L.create('Child '+(i+1),today()))};}
  let state, storageOK=true, preserveInvalid=false;
  try{const raw=localStorage.getItem(KEY);state=raw?JSON.parse(raw):fresh();if(!L.valid(state)||state.children.length!==4||!['USD','EUR','GBP','CAD','AUD','NZD','INR'].includes(state.currency))throw Error('Invalid saved data');}
  catch(e){state=fresh();storageOK=false;preserveInvalid=true;}
  function save(){if(preserveInvalid)return;try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;}catch(e){storageOK=false;}}
  function sync(){state.children.forEach(c=>L.sync(c,today()));save();}
  const fmt=n=>new Intl.NumberFormat(undefined,{style:'currency',currency:state.currency}).format(n/100);
  const amountString=n=>(n/100).toFixed(2);
  const scoreText=n=>n>0?'+'+n:String(n);
  const dateLabel=n=>L.dateOf(n).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  function cents(s,allowNegative=false){
    if(!(allowNegative?/^-?\d+(\.\d{1,2})?$/:/^\d+(\.\d{1,2})?$/).test(s.trim()))throw Error('Enter a valid amount with up to two decimal places.');
    const n=Math.round(Number(s)*100);if(!Number.isSafeInteger(n)||Math.abs(n)>10000000)throw Error('Amount must be 100,000 or less.');return n;
  }
  function render(){
    $('content').innerHTML=`${storageOK?'':'<p class="danger">Device storage is unavailable or saved data could not be read. Export a backup before closing.</p>'}<div class="grid">${state.children.map(c=>{
      const ticks=Array.from({length:8},(_,i)=>`<span class="tick ${c.score>=0&&i>=4&&i<4+c.score?'active':c.score<0&&i>=4+c.score&&i<4?'negative':''}"></span>`).join('');
      return `<article class="card" data-id="${esc(c.id)}"><div class="cardhead"><h2>${esc(c.name)}</h2><button class="settings" data-action="settings" aria-label="Settings for ${esc(c.name)}">⚙</button></div>
      <div class="section"><p class="label">BEHAVIOR · −4 TO +4</p><div class="scoreline"><button class="step" data-action="down" ${c.score===-4?'disabled':''} aria-label="Decrease behavior">−</button><span class="meter" aria-hidden="true">${ticks}</span><button class="value scorevalue" data-action="score" aria-label="Edit behavior score">${scoreText(c.score)}</button><button class="step" data-action="up" ${c.score===4?'disabled':''} aria-label="Increase behavior">+</button></div></div>
      <hr class="divider"><p class="label">ALLOWANCE</p><div class="money">${esc(fmt(c.balance))}</div><div class="moneyactions"><button class="outline" data-action="deduct">− Deduct</button><button class="outline" data-action="add">+ Add</button><button class="outline" data-action="total">Edit</button><button class="outline" data-action="history">History</button></div>
      <p class="hint">${c.weekly?`${esc(fmt(c.weekly))} every ${days[c.weekday]} · Next ${dateLabel(c.nextDue)}`:'Weekly deposits off'}</p></article>`;
    }).join('')}</div><p class="legend"><strong>Daily recovery</strong> · Scores rise 1 point per calendar day, up to +4. Tap a score to set it directly.</p><button class="quiet" data-global="currency">Currency settings</button>`;
  }
  let submitHandler=null;
  function modal(title,html,button,handler){
    $('modalTitle').textContent=title;$('fields').innerHTML=html;$('error').textContent='';
    $('modalActions').innerHTML=button?`<button type="submit" class="primary">${esc(button)}</button>`:'';
    submitHandler=handler;$('modal').showModal();
  }
  const field=(label,name,value,type='text',extra='')=>`<label class="field">${esc(label)}<input name="${name}" type="${type}" value="${esc(value)}" ${extra} required></label>`;
  function close(){$('modal').close();submitHandler=null;}
  $('close').onclick=close;
  $('modalForm').onsubmit=e=>{e.preventDefault();try{if(submitHandler)submitHandler(new FormData(e.currentTarget));close();sync();render();}catch(err){$('error').textContent=err.message;}};
  function edit(c,action){
    if(action==='up'||action==='down'){L.setScore(c,Math.max(-4,Math.min(4,c.score+(action==='up'?1:-1))),today());save();render();return;}
    if(action==='score')return modal('Behavior score',`<p>Set ${esc(c.name)}’s score.</p><label class="field">Score<select name="score">${Array.from({length:9},(_,i)=>i-4).map(n=>`<option value="${n}" ${n===c.score?'selected':''}>${scoreText(n)}</option>`).join('')}</select></label>`,'Save',f=>L.setScore(c,Number(f.get('score')),today()));
    if(['add','deduct','total'].includes(action)){
      const title=action==='add'?'Add allowance':action==='deduct'?'Deduct allowance':'Edit allowance total';
      return modal(title,`<p>${esc(c.name)} · Current balance ${esc(fmt(c.balance))}</p>`+field(action==='total'?'New balance':'Amount','amount',action==='total'?amountString(c.balance):'', 'text','inputmode="decimal"')+field('Note','note',action==='total'?'Balance correction':action==='add'?'Manual addition':'Manual deduction'),'Save',f=>{
        const n=cents(String(f.get('amount')),action==='total');if(action!=='total'&&n===0)throw Error('Enter an amount greater than zero.');
        const delta=action==='total'?n-c.balance:action==='deduct'?-n:n;
        if(delta)L.addEntry(c,delta,String(f.get('note')).trim().slice(0,100)||title,today());
      });
    }
    if(action==='settings')return modal('Child settings',field('Name','name',c.name,'text','maxlength="60"')+field('Weekly deposit ('+state.currency+')','weekly',amountString(c.weekly),'text','inputmode="decimal"')+`<label class="field">Deposit day<select name="weekday">${days.map((d,i)=>`<option value="${i}" ${i===c.weekday?'selected':''}>${d}</option>`).join('')}</select></label><p class="hint">Set the amount to 0 to turn off deposits. Changes start on the next selected weekday.</p>`,'Save',f=>{
      const name=String(f.get('name')).trim();if(!name)throw Error('Enter a name.');const weekly=cents(String(f.get('weekly')));c.name=name;L.setSchedule(c,weekly,Number(f.get('weekday')),today());
    });
    if(action==='history')return modal(c.name+' · History',c.entries.length?`<ul class="history">${c.entries.slice(0,200).map(e=>`<li><span>${esc(e.reason)}<small>${dateLabel(e.day)}</small></span><strong class="${e.amount>0?'positive':'negativeText'}">${e.amount>0?'+':''}${esc(fmt(e.amount))}</strong></li>`).join('')}</ul>${c.entries.length>200?'<p class="hint">Showing the latest 200 entries. Full history is included in backups.</p>':''}`:'<p>No transactions yet.</p>','',null);
  }
  $('content').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.global==='currency')return modal('Currency settings',`<label class="field">Currency<select name="currency">${['USD','EUR','GBP','CAD','AUD','NZD','INR'].map(x=>`<option ${x===state.currency?'selected':''}>${x}</option>`).join('')}</select></label><p class="hint">Changes the display currency for all balances. Amounts are not converted.</p>`,'Save',f=>{state.currency=String(f.get('currency'));});
    const c=state.children.find(x=>x.id===b.closest('[data-id]')?.dataset.id);if(c)edit(c,b.dataset.action);
  });
  $('backup').onclick=()=>{
    modal('Backup & restore','<p>Export a copy of your family data or restore a previous backup.</p><div class="stack"><button type="button" class="outline" id="export">Export backup</button><button type="button" class="outline" id="restore">Restore backup</button></div><p class="hint">Backups contain names and balances. Keep them somewhere private.</p>','',null);
    $('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='KidLedger-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);};
    $('restore').onclick=()=>$('importFile').click();
  };
  $('importFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    try{const data=JSON.parse(await file.text());if(!L.valid(data)||!['USD','EUR','GBP','CAD','AUD','NZD','INR'].includes(data.currency)||data.children.length!==4)throw Error('This is not a valid four-child KidLedger backup.');
      if($('modal').open)close();modal('Restore backup','<p>This replaces all four current profiles and their histories with the backup.</p>','Replace current data',()=>{state=data;preserveInvalid=false;});
    }catch(err){$('error').textContent=err.message;}
  };
  sync();render();
  function refresh(){sync();render();}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  setInterval(()=>{if(state.children.some(c=>c.behaviorDay<today()||(c.weekly&&c.nextDue<=today())))refresh();},30000);
  if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
