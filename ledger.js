/* Calendar days are represented as UTC ordinals of the local date. */
(function(root){
  const DAY=86400000;
  function day(date=new Date()){return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/DAY)}
  function dateOf(n){return new Date(n*DAY)}
  function weekday(n){return dateOf(n).getUTCDay()}
  function nextWeekday(today,w){return today+((w-weekday(today)+7)%7||7)}
  function id(){return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2)}
  function addEntry(child,amount,reason,when){
    if(!Number.isSafeInteger(amount)||amount===0) throw Error('Enter a nonzero amount.');
    if(!Number.isSafeInteger(child.balance+amount)) throw Error('Amount is too large.');
    child.balance+=amount; child.entries.unshift({id:id(),amount,reason,day:when});
  }
  function sync(child,today){
    const elapsed=Math.max(0,today-child.behaviorDay);
    if(elapsed){child.score=Math.min(4,child.score+elapsed);child.behaviorDay=today;}
    if(child.weekly>0 && child.nextDue<=today){
      const count=Math.floor((today-child.nextDue)/7)+1;
      // One entry per scheduled deposit, including days missed while the app was closed.
      for(let i=0;i<count;i++) addEntry(child,child.weekly,'Weekly deposit',child.nextDue+7*i);
      child.nextDue+=7*count;
    }
    return child;
  }
  function create(name,today,weekly=500,weekdayNumber=5){
    return {id:id(),name,score:0,behaviorDay:today,balance:0,weekly,weekday:weekdayNumber,nextDue:nextWeekday(today,weekdayNumber),entries:[]};
  }
  function setSchedule(child,weekly,w,today){
    if(child.weekly!==weekly||child.weekday!==w){child.weekly=weekly;child.weekday=w;child.nextDue=nextWeekday(today,w);}
  }
  function setScore(child,score,today){if(!Number.isInteger(score)||score < -4||score>4)throw Error('Score must be between -4 and 4.');child.score=score;child.behaviorDay=today;}
  function valid(data){
    const int=Number.isSafeInteger;
    return data && data.version===1 && Array.isArray(data.children) && data.children.length<=100 && data.children.every(c=>
      c && typeof c.id==='string' && typeof c.name==='string' && c.name.length>0 && c.name.length<=60 && int(c.score)&&c.score>=-4&&c.score<=4&&int(c.behaviorDay)&&Math.abs(c.behaviorDay)<1000000&&int(c.balance)&&int(c.weekly)&&c.weekly>=0&&c.weekly<=10000000&&int(c.weekday)&&c.weekday>=0&&c.weekday<=6&&int(c.nextDue)&&Math.abs(c.nextDue)<1000000&&Array.isArray(c.entries)&&c.entries.every(e=>e&&typeof e.id==='string'&&int(e.amount)&&typeof e.reason==='string'&&int(e.day)&&Math.abs(e.day)<1000000)) && new Set(data.children.map(c=>c.id)).size===data.children.length;
  }
  const api={day,dateOf,weekday,nextWeekday,id,addEntry,sync,create,setSchedule,setScore,valid};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Ledger=api;
})(globalThis);
