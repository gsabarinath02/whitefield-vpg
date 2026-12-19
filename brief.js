{
const brief={
 A:['From screen|to site visit.','Veloscope will run the campaign, build the website and help VPG’s sales team follow each enquiry through to a visit.','View roles and responsibilities'],
 B:['A corner view|in every home.','VPG’s draft shows 108 three-bedroom homes of about 1,850 sq ft each. The final mix still needs confirmation.','Check the campus facts'],
 C:['Where each|rupee goes.','VPG can check the hours, invoices and fees behind each bill. We charge no commission on ad spend.','See how fees are calculated'],
 D:['What’s it like|to live here?','Start at the front door. Show buyers how far they’d walk for coffee, where they’d meet friends and what they’d see from home.','Read the campaign idea'],
 video:['How much|should we film?','Full adds 24 videos to the Core plan so we can test more stories with buyers.','Explore video formats'],
 ideasScene:['Dinner,|a short walk away.','Follow a couple from their apartment to dinner downstairs. It’s one of twelve ideas for showing everyday life in Whitefield.','Browse all 12 ideas'],
 monthlyScene:['Launch month|gets the most films.','','See monthly deliverables'],
 reach:['Which film|led to a visit?','We’ll connect each enquiry to the ad or post that brought the buyer in. That tells us which stories deserve more budget.','Explore the channel plan'],
 techScene:['Every enquiry|has an owner.','Two websites feed one sales system. It assigns each enquiry to a salesperson and shows VPG which leads turn into bookings.','See the four work packages'],
 F:['When do we|go live?','We propose a 22 December 2026 workshop and a launch between 29 January and 6 February 2027, subject to RERA registration.','Open the 90-day schedule'],
 G:['One person|to call.','Your project manager coordinates the team. We bring in extra crew for launch week and scale back once the rush passes.','Meet the team'],
 H:['A day for scripts.|Two for first cuts.','VPG signs off on the calendar by the 25th. During launch, one WhatsApp group keeps approvals moving.','Review the approval process'],
 I:['The 90-day|budget.','Estimated total before GST, including ₹15 lakh in ad spend. Choose a plan to compare costs.','See the cost breakdown'],
 ratesScene:['Pay for the time|your project uses.','A full-time monthly rate is the starting point. If a specialist spends a quarter of their time on VPG, we bill a quarter of that rate.','See rates and staffing'],
 summaryScene:['₹5 lakh a month|in ads.','VPG pays the platforms directly and keeps control of the accounts. The ₹15 lakh total is already in the estimate.','Review the total'],
 J:['What could|move the date?','Project advertising starts only after RERA registration. If approval takes longer, we’ll move the launch with it.','View assumptions and exclusions'],
 K:['90 days, then|month by month.','After the pilot, either side can give 30 days’ notice. VPG keeps the accounts, customer data and creative files.','Read the terms'],
 L:['After|Whitefield.','From month four, VPG can use the same sales system, team and reporting across its other properties.','View monthly costs'],
 M:['Who should we|reach first?','Choose Core or Full, confirm the homes on offer and agree on the first audience ahead of the proposed 22 December workshop.','Review the next steps']
}
const titles={
 A:'Roles and responsibilities', B:'Campus facts', C:'How fees are calculated', D:'The campaign idea',
 video:'Video formats', ideasScene:'12 film ideas', monthlyScene:'Monthly deliverables',reach:'Channel plan',
 techScene:'Technology packages',F:'90-day schedule',G:'Launch team',H:'Approvals and escalation',
 I:'Cost breakdown',ratesScene:'Rates and staffing',summaryScene:'Investment summary',
 J:'Assumptions and exclusions',K:'Engagement terms',L:'Costs from month four',M:'Next steps'
}
const planPanels=['A','D','video','monthlyScene','G','I','ratesScene','summaryScene']
for(const a of acts){
 const copy=a.querySelector('.script'),h=copy.querySelector('h2')
 if(a.id==='E'){
 h.innerHTML='Choose <em>your view.</em>'
 copy.querySelector('small').textContent='Illustrative model · RERA registration pending'
 continue
 }
 const [title,lead,action]=brief[a.id],detail=document.createElement('dialog')
 detail.className='detail'
 detail.setAttribute('aria-label',titles[a.id])
 detail.innerHTML='<div class="bar"><div><small>VPG × Veloscope</small><h2></h2></div><form method="dialog"><button type="submit" class="close">Close ×</button></form></div><div class="script"></div>'
 detail.querySelector('h2').textContent=titles[a.id]
 const body=detail.lastElementChild
 document.body.append(detail)
 const plan=copy.querySelector('[id^=optSeg]')?.parentElement
 for(const el of [...copy.children])if(el!==copy.firstElementChild&&el!==h&&el!==plan&&el.id!=='estimate')body.append(el)
 if(a.id==='D')body.prepend(h)
 const heading=document.createElement('h2')
 heading.innerHTML=title.replace('|','<br><em>')+'</em>'
 if(a.id==='D')copy.append(heading)
 else h.replaceWith(heading)
 const p=document.createElement('p');p.className='key';p.textContent=lead
 heading.after(p)
 if(a.id==='video')copy.append(document.querySelector('#conflict'))
 if(planPanels.includes(a.id)){
   const switcher=document.createElement('div')
   switcher.className='planSwitch'
   switcher.innerHTML='<div class="seg" role="group" aria-label="Proposal plan"><button data-o="full">Full · 60 videos</button><button data-o="core">Core · 36 videos</button></div>'
   for(const button of switcher.querySelectorAll('button'))button.onclick=()=>{
      if(opt!==button.dataset.o){opt=button.dataset.o;refreshPlan()}
   }
   body.prepend(switcher)
 }
 if(['I','summaryScene'].includes(a.id)){
   body.querySelector('.planSwitch').insertAdjacentHTML('afterend','<div class="budgetTotal"><small>90-day estimate · Excluding GST</small><output></output></div>')
 }
 if(a.id==='B')body.insertAdjacentHTML('afterbegin','<p class="context">Figures come from VPG’s draft brief. The unit mix and final specifications are subject to confirmation.</p>')
 if(a.id==='ideasScene')body.insertAdjacentHTML('afterbegin','<p class="context">Working concepts for the launch. Verify prices, travel times and amenities before filming.</p>')
 if(a.id==='F')body.querySelector('p').insertAdjacentHTML('afterend','<p class="context">Project advertising begins only after RERA registration. A delay will shift the launch schedule.</p>')
 if(a.id==='L')body.append(body.querySelector('p'))
 if(a.id==='C')body.querySelector('.formula').insertAdjacentHTML('afterend','<p class="example"><b>Example</b> &nbsp; ₹1,00,000 in allocated salary plus ₹30,000 in overheads gives ₹1,30,000. The 20% fee adds ₹26,000, bringing the team bill to ₹1,56,000 before GST.</p>')
 const more=document.createElement('button')
 more.className='more';more.setAttribute('aria-haspopup','dialog')
 detail.id='panel-'+a.id
 more.setAttribute('aria-controls',detail.id)
 more.innerHTML='<span></span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>'
 more.firstElementChild.textContent=action
 more.onclick=()=>{detail.showModal();detail.scrollTop=0}
 detail.addEventListener('close',()=>{
   if(!detail.open && document.activeElement===document.body)more.focus({preventScroll:true})
 })
 detail.onclick=e=>{if(e.target.closest('a[href^="#"]'))detail.close()}
 copy.append(more)
 if(a.id==='M'){
   more.classList.add('gold')
   const quote=document.createElement('blockquote')
   quote.append(...h.childNodes)
   body.prepend(quote)
 }
}
function updateBrief(){
 document.querySelector('#monthlyScene .key').textContent=opt==='full'?'Full starts with 18 videos, peaks at 25 in month two and closes with 17.':'Core starts with 12 videos, peaks at 17 in month two and closes with 7.'
 all('.budgetTotal output').forEach(el=>el.textContent=$('#estimate').textContent)
 all('.planSwitch button').forEach(b=>{
   b.classList.toggle('on',b.dataset.o===opt)
   b.setAttribute('aria-pressed',b.dataset.o===opt)
 })
 all('[id^=optSeg] button').forEach(b=>{
 b.textContent=b.dataset.o==='full'?'Full · 60 videos':'Core · 36 videos'
 b.setAttribute('aria-pressed',b.dataset.o===opt)
 })
}
document.addEventListener('click',e=>{if(e.target.closest('[data-o]'))updateBrief()})
updateBrief()
}
// Retain the original table headers for assistive technology. Expose their
// labels next to values in the narrow single-column layout after plan changes.
function labelAmounts(){
 for(const table of document.querySelectorAll('.detail table')){
 const names=table.tHead?[...table.tHead.rows[0].cells].map(c=>c.textContent):['Item','Setup']
 for(const row of table.tBodies[0].rows){
 for(const cell of row.cells)if(cell.cellIndex)cell.dataset.field=names[cell.cellIndex]||''
 }
 }
}
labelAmounts()
document.addEventListener('click',e=>{if(e.target.closest('[data-o]'))labelAmounts()})
