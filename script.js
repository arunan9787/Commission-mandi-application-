const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const num=v=>parseFloat(v)||0,money=n=>'₹'+num(n).toFixed(2);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const DEF={farmers:[],buyers:[],sales:[],settings:{shop:'Mandi Billing',fc:5,bc:0,box:0,user:'admin',pass:'admin123'}};
let DB;
try{DB=JSON.parse(localStorage.getItem('cm_db'))}catch(e){}
if(!DB||!DB.settings)DB=JSON.parse(JSON.stringify(DEF));
const save=()=>{try{localStorage.setItem('cm_db',JSON.stringify(DB))}catch(e){alert('Could not save: browser storage unavailable.')}};
let fEdit=null,bEdit=null,tab='f';

function showApp(){$('#login').hidden=true;$('#app').hidden=false;$('#shop').textContent=DB.settings.shop;go('home')}
$('#lb').onclick=()=>{
 if($('#u').value===DB.settings.user&&$('#p').value===DB.settings.pass){try{sessionStorage.setItem('cm_in','1')}catch(e){}$('#err').textContent='';showApp()}
 else $('#err').textContent='Wrong username or password.'};
$('#p').onkeydown=e=>{if(e.key==='Enter')$('#lb').click()};
$('#lo').onclick=()=>{try{sessionStorage.removeItem('cm_in')}catch(e){}$('#app').hidden=true;$('#login').hidden=false;$('#p').value=''};
$('#menu').onclick=()=>$('#nav').classList.toggle('open');

function go(v){$$('main>section').forEach(s=>s.hidden=s.id!=='v-'+v);
 $$('nav button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));$('#nav').classList.remove('open');
 ({home:renderHome,farmers:renderFarmers,buyers:renderBuyers,out:renderOut,set:renderSet})[v]()}
$$('nav button[data-v]').forEach(b=>b.onclick=()=>go(b.dataset.v));

const buyerNames=()=>[...new Set([...DB.sales.map(s=>s.buyer),...DB.buyers.map(b=>b.name)])].filter(Boolean).sort();
const lastBal=n=>{const l=DB.buyers.filter(b=>b.name===n).sort((a,b)=>a.id-b.id);return l.length?l[l.length-1].balance:0};
function table(head,rows,empty){return rows.length?`<table><thead><tr>${head.map(h=>`<th class="${h[0]=='#'?'n':''}">${h.replace(/^#/,'')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`:`<div class="empty">${empty}</div>`}
function lines(a){return `<div style="margin-top:10px">${a.map(x=>`<div class="sum ${x[2]?'big':''}"><span>${x[0]}</span><b>${money(x[1])}</b></div>`).join('')}</div>`}

function renderHome(){
 if(!$('#hd').value)$('#hd').value=today();
 const d=$('#hd').value;
 const pur=DB.farmers.filter(f=>f.date===d).reduce((a,f)=>a+f.total,0);
 const sal=DB.buyers.filter(b=>b.date===d).reduce((a,b)=>a+b.total,0);
 const rem=buyerNames().reduce((a,n)=>a+lastBal(n),0);
 const pay=DB.farmers.reduce((a,f)=>a+f.net-f.paid,0);
 $('#hstats').innerHTML=[['Purchases (farmers total)',pur],['Sales (buyers total)',sal],['Buyers owe you',rem],['You owe farmers',pay]].map(x=>`<div class="stat"><span>${x[0]}</span><b>${money(x[1])}</b></div>`).join('');
 $('#hbuy').innerHTML=table(['Buyer','#Remaining'],buyerNames().map(n=>`<tr><td>${esc(n)}</td><td class="n">${money(lastBal(n))}</td></tr>`),'No buyers yet. Save a farmer bill with a buyer name.');
}
$('#hd').onchange=renderHome;

function addRow(r){r=r||{};const d=document.createElement('div');d.className='row';
 d.innerHTML=`<input class="it" placeholder="Item" value="${esc(r.item)}"><input class="by" list="bl" placeholder="Buyer" value="${esc(r.buyer)}"><input class="q" type="number" step="any" placeholder="Qty" value="${esc(r.qty)}"><input class="p" type="number" step="any" placeholder="Price" value="${esc(r.price)}"><span class="amt">₹0.00</span><button type="button" class="del">✕</button>`;
 d.oninput=fCalc;d.querySelector('.del').onclick=()=>{d.remove();fCalc()};$('#frows').append(d);fCalc()}
function fRows(){return $$('#frows .row').map(r=>({item:r.querySelector('.it').value.trim(),buyer:r.querySelector('.by').value.trim(),qty:num(r.querySelector('.q').value),price:num(r.querySelector('.p').value)}))}
function fCalc(){
 let t=0;$$('#frows .row').forEach(r=>{const a=num(r.querySelector('.q').value)*num(r.querySelector('.p').value);r.querySelector('.amt').textContent=money(a);t+=a});
 const c=t*num($('#fc').value)/100,b=num($('#fb').value)*num($('#fr').value),l=num($('#fl').value);
 $('#ft').textContent=money(t);$('#fcm').textContent=money(c);$('#fbr').textContent=money(b);$('#fll').textContent=money(l);$('#fnet').textContent=money(t-c-b-l);
 return{t,c,b,l,net:t-c-b-l}}
['fc','fb','fr','fl','fp'].forEach(i=>$('#'+i).oninput=fCalc);
$('#addrow').onclick=()=>addRow();
function fReset(){fEdit=null;$('#ftitle').textContent='New farmer bill';$('#fn').value='';$('#fd').value=today();$('#frows').innerHTML='';
 $('#fc').value=DB.settings.fc;$('#fb').value='';$('#fr').value=DB.settings.box;$('#fl').value='';$('#fp').value='';addRow();fCalc()}
$('#fclear').onclick=fReset;
$('#fsave').onclick=()=>{
 const name=$('#fn').value.trim(),rows=fRows().filter(r=>r.item||r.qty||r.price||r.buyer);
 if(!name)return alert('Enter the farmer name.');
 if(!rows.length||rows.some(r=>!r.buyer||!r.qty||!r.price))return alert('Each item needs a buyer, quantity and price.');
 const c=fCalc(),id=fEdit||Date.now(),date=$('#fd').value||today();
 const bill={id,name,date,rows,total:c.t,commPct:num($('#fc').value),comm:c.c,boxes:num($('#fb').value),boxRate:num($('#fr').value),boxRent:c.b,labour:c.l,net:c.net,paid:num($('#fp').value)};
 DB.farmers=DB.farmers.filter(f=>f.id!==id);DB.farmers.push(bill);
 DB.sales=DB.sales.filter(s=>s.billId!==id);
 rows.forEach((r,i)=>DB.sales.push({id:id+'-'+i,billId:id,farmer:name,buyer:r.buyer,item:r.item,qty:r.qty,price:r.price,amt:r.qty*r.price,date}));
 save();fReset();renderFarmers();alert('Farmer bill saved. Buyer sales updated.')};
function renderFarmers(){
 $('#bl').innerHTML=buyerNames().map(n=>`<option value="${esc(n)}">`).join('');
 if(!fEdit&&!$('#frows').children.length)fReset();
 const l=[...DB.farmers].sort((a,b)=>b.id-a.id);
 $('#flist').innerHTML=table(['Date','Farmer','#Total','#Net','Actions'],l.map(f=>`<tr><td>${f.date}</td><td>${esc(f.name)}</td><td class="n">${money(f.total)}</td><td class="n">${money(f.net)}</td><td><button onclick="viewF(${f.id})">View Bill</button><button class="alt" onclick="editF(${f.id})">Edit</button><button class="del" onclick="delF(${f.id})">Delete</button></td></tr>`),'No farmer bills saved yet.');
}
function editF(id){const f=DB.farmers.find(x=>x.id===id);fEdit=id;$('#ftitle').textContent='Edit farmer bill';$('#fn').value=f.name;$('#fd').value=f.date;
 $('#fc').value=f.commPct;$('#fb').value=f.boxes;$('#fr').value=f.boxRate;$('#fl').value=f.labour;$('#fp').value=f.paid;
 $('#frows').innerHTML='';f.rows.forEach(addRow);fCalc();window.scrollTo(0,0)}
function delF(id){if(!confirm('Delete this farmer bill? Its sales will also be removed from buyers.'))return;
 DB.farmers=DB.farmers.filter(f=>f.id!==id);DB.sales=DB.sales.filter(s=>s.billId!==id);save();if(fEdit===id)fReset();renderFarmers()}
function viewF(id){const f=DB.farmers.find(x=>x.id===id);
 modal(`<div class="bh"><h2>${esc(DB.settings.shop)}</h2>Farmer bill · ${f.date}</div><p><b>Farmer:</b> ${esc(f.name)}</p>
 ${table(['Item','Buyer','#Qty','#Price','#Amount'],f.rows.map(r=>`<tr><td>${esc(r.item)}</td><td>${esc(r.buyer)}</td><td class="n">${r.qty}</td><td class="n">${money(r.price)}</td><td class="n">${money(r.qty*r.price)}</td></tr>`),'')}
 ${lines([['Total',f.total],['Commission ('+f.commPct+'%)',-f.comm],['Box rent ('+f.boxes+' × '+f.boxRate+')',-f.boxRent],['Labour / vehicle rent',-f.labour],['Net to farmer',f.net,1],['Paid',f.paid],['Balance to pay',f.net-f.paid,1]])}`)}

function bCalc(){const t=num($('#bt').value),c=t*num($('#bc').value)/100,w=num($('#bw').value)+num($('#bm').value),p=num($('#bp').value),r=num($('#br').value),bal=t-c+w+p-r;
 $('#bst').textContent=money(t);$('#bsc').textContent=money(c);$('#bsw').textContent=money(w);$('#bsp').textContent=money(p);$('#bsr').textContent=money(r);$('#bbal').textContent=money(bal);return{t,c,bal}}
['bt','bc','bw','bm','bp','br'].forEach(i=>$('#'+i).oninput=bCalc);
function bLoad(){const n=$('#bn').value,d=$('#bd').value;
 const s=DB.sales.filter(x=>x.buyer===n&&x.date===d);
 $('#bitems').innerHTML=n?table(['Farmer','Item','#Qty','#Price','#Amount'],s.map(x=>`<tr><td>${esc(x.farmer)}</td><td>${esc(x.item)}</td><td class="n">${x.qty}</td><td class="n">${money(x.price)}</td><td class="n">${money(x.amt)}</td></tr>`),'No purchases from farmers for this buyer on this date.'):'';
 if(!bEdit){$('#bt').value=s.reduce((a,x)=>a+x.amt,0)||'';$('#bp').value=n?(lastBal(n)||''):''}bCalc()}
$('#bn').onchange=()=>{bEdit=null;bLoad()};$('#bd').onchange=()=>{bEdit=null;bLoad()};
function bReset(){bEdit=null;$('#btitle').textContent='New buyer bill';$('#bd').value=today();['bt','bw','bm','bp','br'].forEach(i=>$('#'+i).value='');$('#bc').value=DB.settings.bc;bLoad()}
$('#bclear').onclick=bReset;
$('#bsave').onclick=()=>{const name=$('#bn').value;if(!name)return alert('Choose a buyer. Buyers appear after you save a farmer bill.');
 const c=bCalc(),id=bEdit||Date.now();
 const bill={id,name,date:$('#bd').value||today(),total:c.t,commPct:num($('#bc').value),comm:c.c,wages:num($('#bw').value),misc:num($('#bm').value),prev:num($('#bp').value),received:num($('#br').value),balance:c.bal};
 DB.buyers=DB.buyers.filter(b=>b.id!==id);DB.buyers.push(bill);save();bReset();renderBuyers();alert('Buyer bill saved.')};
function renderBuyers(){const n=buyerNames(),cur=$('#bn').value;
 $('#bn').innerHTML=n.length?n.map(x=>`<option>${esc(x)}</option>`).join(''):'<option value="">No buyers yet</option>';
 if(n.includes(cur))$('#bn').value=cur;
 if(!bEdit)bReset();
 const l=[...DB.buyers].sort((a,b)=>b.id-a.id);
 $('#blist').innerHTML=table(['Date','Buyer','#Total','#Balance','Actions'],l.map(b=>`<tr><td>${b.date}</td><td>${esc(b.name)}</td><td class="n">${money(b.total)}</td><td class="n">${money(b.balance)}</td><td><button onclick="viewB(${b.id})">View Bill</button><button class="alt" onclick="editB(${b.id})">Edit</button><button class="del" onclick="delB(${b.id})">Delete</button></td></tr>`),'No buyer bills saved yet.')}
function editB(id){const b=DB.buyers.find(x=>x.id===id);bEdit=id;$('#btitle').textContent='Edit buyer bill';$('#bn').value=b.name;$('#bd').value=b.date;
 bLoad();$('#bt').value=b.total;$('#bc').value=b.commPct;$('#bw').value=b.wages;$('#bm').value=b.misc;$('#bp').value=b.prev;$('#br').value=b.received;bCalc();window.scrollTo(0,0)}
function delB(id){if(!confirm('Delete this buyer bill?'))return;DB.buyers=DB.buyers.filter(b=>b.id!==id);save();if(bEdit===id)bEdit=null;renderBuyers()}
function viewB(id){const b=DB.buyers.find(x=>x.id===id);
 modal(`<div class="bh"><h2>${esc(DB.settings.shop)}</h2>Buyer bill · ${b.date}</div><p><b>Buyer:</b> ${esc(b.name)}</p>
 ${lines([['Total',b.total],['Commission ('+b.commPct+'%)',-b.comm],['Wages',b.wages],['Miscellaneous charges',b.misc],['Previous balance',b.prev],['Amount received',-b.received],['Balance due',b.balance,1]])}`)}

$$('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;renderOut()});
function renderOut(){$$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));let h;
 if(tab==='f'){const m={};DB.farmers.forEach(f=>{m[f.name]=m[f.name]||{t:0,n:0,p:0};m[f.name].t+=f.total;m[f.name].n+=f.net;m[f.name].p+=f.paid});
  const k=Object.keys(m).sort(),tot=k.reduce((a,x)=>a+m[x].t,0);
  h=table(['Farmer','#Total','#Net','#Paid','#To pay'],k.map(x=>`<tr><td>${esc(x)}</td><td class="n">${money(m[x].t)}</td><td class="n">${money(m[x].n)}</td><td class="n">${money(m[x].p)}</td><td class="n">${money(m[x].n-m[x].p)}</td></tr>`),'No farmer bills yet.')+(k.length?`<p><b>All farmers' total: ${money(tot)}</b></p>`:'')}
 else if(tab==='b'){const m={};DB.buyers.forEach(b=>{m[b.name]=(m[b.name]||0)+b.total});const k=Object.keys(m).sort();
  h=table(['Buyer','#Total'],k.map(x=>`<tr><td>${esc(x)}</td><td class="n">${money(m[x])}</td></tr>`),'No buyer bills yet.')+(k.length?`<p><b>All buyers' total: ${money(k.reduce((a,x)=>a+m[x],0))}</b></p>`:'')}
 else{const n=buyerNames();
  h=table(['Buyer','#Remaining','Details'],n.map(x=>`<tr><td>${esc(x)}</td><td class="n ${lastBal(x)>0?'neg':''}">${money(lastBal(x))}</td><td><button onclick="viewDet(this.dataset.n)" data-n="${esc(x)}">View details</button></td></tr>`),'No buyers yet.')+(n.length?`<p><b>Total remaining from all buyers: ${money(n.reduce((a,x)=>a+lastBal(x),0))}</b></p>`:'')}
 $('#obody').innerHTML=h}
function viewDet(n){const l=DB.buyers.filter(b=>b.name===n).sort((a,b)=>a.id-b.id);
 modal(`<div class="bh"><h2>${esc(n)}</h2>Buyer details</div>${table(['Date','#Total','#Received','#Balance'],l.map(b=>`<tr><td>${b.date}</td><td class="n">${money(b.total)}</td><td class="n">${money(b.received)}</td><td class="n">${money(b.balance)}</td></tr>`),'No bills saved for this buyer.')}${lines([['Remaining balance',lastBal(n),1]])}`)}

function renderSet(){const s=DB.settings;$('#s_shop').value=s.shop;$('#s_fc').value=s.fc;$('#s_bc').value=s.bc;$('#s_box').value=s.box;$('#s_u').value=s.user;$('#s_p').value=s.pass}
$('#s_save').onclick=()=>{if(!$('#s_u').value.trim()||!$('#s_p').value)return alert('Username and password cannot be empty.');
 Object.assign(DB.settings,{shop:$('#s_shop').value.trim()||'Mandi Billing',fc:num($('#s_fc').value),bc:num($('#s_bc').value),box:num($('#s_box').value),user:$('#s_u').value.trim(),pass:$('#s_p').value});
 save();$('#shop').textContent=DB.settings.shop;alert('Settings saved.')};
$('#s_reset').onclick=()=>{if(confirm('Erase every bill and reset settings? This cannot be undone.')){DB=JSON.parse(JSON.stringify(DEF));save();fEdit=null;bEdit=null;$('#frows').innerHTML='';$('#shop').textContent=DB.settings.shop;go('home')}};

function modal(h){$('#mbody').innerHTML=h;$('#modal').hidden=false}
$('#mclose').onclick=()=>$('#modal').hidden=true;
$('#mprint').onclick=()=>window.print();
$('#modal').onclick=e=>{if(e.target.id==='modal')$('#modal').hidden=true};

try{if(sessionStorage.getItem('cm_in')==='1')showApp()}catch(e){}
