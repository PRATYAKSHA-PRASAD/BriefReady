
export const states=['Confirmed','Unclear','Missing','Excluded'] as const
export type State=typeof states[number]
export type Item={id:number,state:State,text:string,quote:string,start:number,category:string,question:string,approved:boolean,rank:number,manual?:boolean}
export type Decision={id:number,options:string[],cells:string[][],answer:string,rule:string,tests:string[][],approved:boolean}
export const examples=[
['Festival voting','Limits & repeat use','Build a simple festival page. Let visitors vote once for their favourite act. We’ll send the photos. Get it live ASAP.'],
['Online store','Payments & delivery','We need an online store with a catalog and checkout. Accept payments through our existing provider. No customer accounts. Launch by 12 March. We will supply product photos.'],
['Photography portfolio','Design & content','Create a modern photography portfolio with a gallery and a contact form. Show a few client testimonials. I’ll send the logo. Maybe add a blog later.'],
['Appointment booking','Scheduling & access','Build a booking page for our clinic. Patients can choose a time slot and book an appointment. Sync it with our existing calendar. No payments. We need it soon.']
]
export function analyse(raw:string){
 const list:Item[]=[]
 const seen=new Set<string>()
 let asset='',assetAt=-1, owner=false
 const deadlines:string[]=[]
 function add(state:State,text:string,quote:string,start:number,category:string,question='',rank=3){
  const key=[state,text.trim().toLowerCase(),question].join('|')
  if(seen.has(key))return
  seen.add(key)
  list.push({id:list.length+1,state,text,quote,start,category,question,approved:false,rank})
 }
 const cues:[RegExp,string,string,string,number][]=[
 [/\b(asap|soon|quickly|urgent(?:ly)?|as soon as possible|next week|fast turnaround)\b/i,'date','Launch date','When exactly must the project be delivered?',0],
 [/\b(our (?:existing|current)|integrate with|access to|third.party)\b/i,'access','External access','What system access or documentation will you provide, and when?',0],
 [/\b(once|unique|one (?:per|entry|vote|time|submission)|per (?:user|visitor|person|day|account|device|customer)|only one)\b/i,'identity','Usage limit','What identifies a repeat action, and when does the limit reset?',1],
 [/\b(modern|simple|clean|beautiful|sleek|professional|nice|intuitive|attractive|user.friendly|responsive design)\b/i,'style','Design direction','Can you share a reference that shows the style you expect?',2],
 [/\b(few|several|some|many|a couple of|etc)\b/i,'quantity','Quantity','How many items should be included?',1],
 [/\b(fast|lightweight|high.performance|scalable)\b/i,'speed','Performance','What measurable performance target must the build meet?',2],
 [/\b(all devices|every browser|mobile.friendly|all platforms)\b/i,'devices','Device support','Which devices and browsers must be supported?',2],
 [/\b(payments?|payment gateway|checkout)\b/i,'payment','Payment flow','Should the site handle checkout or link to an external payment page?',2],
 ]
 const segments=raw.matchAll(/[^\n.!?;]+(?:[.](?=\d)\d+)*[?]?/g)
 for(const m of segments){
  for(const part of m[0].matchAll(/(?:(?!,\s*(?:no\b|but\b|do not|maybe|without|exclude)|\s+(?:but|without|except|and no|and do not)\s).)+/gi)){
   const q=part[0].replace(/^[\s,•*\-]+|[\s,]+$/g,'')
   if(!q)continue
   const at=m.index!+part.index!+part[0].indexOf(q)
   if(/^(?:and )?(?:no\b|not\b|without\b|except\b|exclude|avoid|skip|never)|\b(?:do not|don['’]t|must not|not required|out of scope|not needed|won['’]t|should not|isn['’]t needed)\b/i.test(q)){
    add('Excluded',q,q,at,'exclusion');continue
   }
   if(/\b(maybe|possibly|might|perhaps|optional|if possible|nice.to.have|later|could we|consider)\b|\?$/i.test(q)){
    add('Unclear',q,q,at,'optional',`Is this part of the agreed scope: “${q}”?`,1);continue
   }
   const responsible=/\b(?:we|i|client|organis\w+|customer|company|team)(?:['’]ll| will| shall| can| to)?\s+(?:send|provide|supply|share|deliver|give|owns?)\b|\b(?:provided|supplied) by\b/i.test(q)
   const assets=q.match(/\b(photos?|images?|content|text|videos?|logos?|graphics|copy|articles|descriptions|testimonials|bios?|biographies|pictures?)\b/i)
   if(assets&&!asset){asset=assets[0];assetAt=at}
   if(responsible&&assets)owner=true
   const date=q.match(/\b(?:\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|\d{4}-\d\d-\d\d|(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+\d{1,4})?|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/i)
   if(date)deadlines.push(date[0].toLowerCase())
   const work=/\b(build|make|set up|develop|create|include|need|want|design|implement|display|enable|allow|let|support|show|offer|use|add|have to|must|allow|upload|download|integrate|sync|send|accept|collect|limit|should|can|gets?|choose|vote|book|register|submit|sell|sign up|contact form|page|app|website|site|store|portfolio|dashboard|gallery|directory|form|payment|booking|logo|feature|search|login|checkout)\b/i.test(q)
   if(responsible||work||date){
    const desc=q.replace(/\b(?:simple|modern|beautiful|nice|sleek|attractive|quickly|asap|soon|only once|just once|once)\b/gi,'').replace(/\s+/g,' ').trim()
    if(desc&&!/^(?:we |i )?(need|want|launch|go live|deliver|finish|due|we need it|get it live|build|make|create)( it)?$/i.test(desc))
     add('Confirmed',desc,q,at,responsible?'Owner':date?'Deadline':'Deliverable')
   }
   for(const [re,kind,title,ask,priority] of cues){
    const hit=re.exec(q)
    if(!hit)continue
    if(kind==='payment'&&/\b(stripe|paypal|razorpay|payment link)\b/i.test(raw))continue
    const prompt=kind==='identity'&&/vot/i.test(q)?'Two friends share one phone. Can both vote?':ask
    add('Unclear',title+' - “'+hit[0]+'”',hit[0],at+hit.index,kind,prompt,priority)
   }
  }
 }
 if(new Set(deadlines).size>1){
  add('Unclear','Check dates and milestones',raw,0,'date','Which date applies to each milestone: '+[...new Set(deadlines)].join(', ')+'?',-1)
  for(const it of list)if(it.category==='Deadline'){it.state='Unclear';it.question='Which deadline applies to “'+it.text+'”?'}
 }
 if(assetAt>=0&&!owner)add('Missing','Content owner','',-1,'owner','Who will supply the '+asset.toLowerCase()+'?',3)
 if(/\b(acts?|performers?|speakers?)\b/i.test(raw)&&!/\b(lineup|line.up|act list|list of acts|speaker list)\b/i.test(raw))add('Missing','List of participants','',-1,'owner','Who will supply the list of acts or speakers?',3)
 if(/contact form/i.test(raw)&&!/@|inbox|route to|send to/i.test(raw))add('Missing','Form destination','',-1,'destination','Where should form submissions go?',3)
 if(!list.length)add('Missing','Project deliverable','',-1,'scope','What exactly should be delivered?',0)
 return list
}
export const questions=(items:Item[])=>items.filter(i=>i.state==='Missing'||i.state==='Unclear').sort((a,b)=>a.rank-b.rank||a.start-b.start)
export const valid=(it:Item,source:string)=>it.start>=0&&!!it.quote&&source.slice(it.start,it.start+it.quote.length)===it.quote
export const linked=(d:Decision,it:Item)=>d.id===it.id&&d.approved&&!!d.answer.trim()&&!!d.rule.trim()&&d.tests.some(t=>t.every(s=>s.trim()))
export function brief(title:string,source:string,items:Item[],d:Decision,notes:string){
 const yes=items.filter(i=>i.state==='Confirmed'&&i.approved&&valid(i,source))
 const decision=items.find(i=>linked(d,i))
 const pending=items.filter(i=>i.state!=='Excluded'&&!yes.includes(i)&&i!==decision)
 const section=(label:string,lines:string[])=>label+'\n'+(lines.join('\n')||'None')
 return [title.trim()||'Project brief',notes.trim(),
 section('APPROVED CHECKLIST',[...yes.filter(i=>!['Owner','Deadline'].includes(i.category)).map(i=>'[ ] '+i.text),...(decision?['[ ] '+d.rule]:[])]),
 section('RESPONSIBILITIES AND DATES',yes.filter(i=>['Owner','Deadline'].includes(i.category)).map(i=>'- '+i.text)),
 decision?'CLIENT REPLY\n'+d.answer+'\n\n'+section('ACCEPTANCE TESTS',d.tests.filter(t=>t.every(s=>s.trim())).map(([a,r])=>'- When '+a+', expect '+r)):'',
 section('TO BE CONFIRMED',pending.map(i=>'- '+i.text)),
 section('CLIENT QUESTIONS',questions(pending).map((i,j)=>String(j+1)+'. '+i.question)),
 section('EXCLUSIONS',items.filter(i=>i.state==='Excluded').map(i=>'- '+i.text)),
 section('SOURCE NOTES',[...yes,...(decision?[decision]:[])].filter(i=>valid(i,source)).map(i=>'- '+i.text+' ← “'+i.quote+'”'))
 ].filter(Boolean).join('\n\n')
}

