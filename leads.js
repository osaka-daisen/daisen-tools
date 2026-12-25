const $=id=>document.getElementById(id),srcs=['すべて','求人','食べログ','不動産'],cats=['全物件','テナント','マンション・アパート','種別未確認'],colors=['','#2869ae','#aa5815','#007d6d'],bg=['','#e5f0ff','#fff0dc','#dff3ee']
const doc=parent.document,host=doc.getElementById('v-find')
let done=new Set()
try{done=new Set(JSON.parse(localStorage.getItem('leadDoneV1')||'[]'))}catch{}
const check=mk($('fav').parentElement.parentElement,'label','')
const pending=mk(check,'input');pending.type='checkbox';pending.onchange=render
check.append(' 未対応のみ（端末内）')
const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/\s/g,'')
function mk(p,t,str='',cls=''){const a=document.createElement(t);a.textContent=str;a.className=cls;p.append(a);return a}
function button(p,t,f,on=false){let b=mk(p,'button',t,on?'on':'');b.onclick=f;return b}
function link(p,t,url){if(!/^(https:\/\/|blob:)/i.test(url))return;let a=mk(p,'a',t,'pill');a.href=url;a.target='_blank';a.rel='noopener noreferrer'}
function dateRange(str){
 const m=norm(str).match(/(20\d\d)[年/.-](\d{1,2})(?:[月/.-](\d{1,2}))?/)
 if(!m||+m[2]<1||+m[2]>12)return null
 const a=new Date(+m[1],m[2]-1,+(m[3]||1))
 if(a.getMonth()!==m[2]-1)return null
 return [+a,m[3]?+a:+new Date(+m[1],+m[2],0)]
}
let src=0,cat=0,metric=0,view=0,selected='',props=[],urls=[],stars=new Set(),state='物件読込中',seq=0
try{stars=new Set(JSON.parse(localStorage.getItem('leadStarsV1')||'[]'))}catch{}
function id(r){let h=2166136261;for(let c of [r.s,r.name,r.ad,r.extra].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);return String(h>>>0)}
function listings(){
 let all=[]
 for(let s of [1,2]){
  for(let el of doc.querySelectorAll((s===1?'#jdCards':'#fd-list')+' .shop')){
   const txt=x=>el.querySelector(x)?.textContent.trim()||''
   let tag=txt('.n .open'),name=txt('.n').slice(tag.length).trim(),ad=txt('.a')
   let extra=s===1?[...el.querySelectorAll('span strong')].map(x=>x.textContent).join(' '):txt('.tel')
   all.push({s,name,ad,extra,tag,kind:txt('.g'),note:s===1?[...el.querySelectorAll('.g')].slice(1).map(x=>x.textContent).join(' '):'',date:txt('.foot .open'),links:[...el.querySelectorAll('.lnk a')].filter(a=>a.textContent!=='地図').map(a=>[a.textContent,a.href]),go:el.querySelector('.go')})
  }
 }
 return [...all,...props]
}
async function properties(){
 const ticket=++seq
 try{
 const data=await new Promise((ok,err)=>{
 const request=indexedDB.open('daisen-property-local-v1',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('snapshot')
 request.onerror=err
 request.onsuccess=()=>{let db=request.result;let r=db.transaction('snapshot').objectStore('snapshot').get('current');r.onsuccess=()=>ok(r.result);r.onerror=err;db.close()}
 })
 if(ticket!==seq)return
 urls.forEach(u=>URL.revokeObjectURL(u));urls=[];props=[]
 if(data)for(let [v,files,category] of data.items){
 let links=[]
 for(let [label,key] of Object.entries(files)){
 let blob=data.blobs.get(key);if(!blob)continue
 let url=URL.createObjectURL(blob);urls.push(url);links.push([label+' 図面',url])
 }
 if(/^堺市/.test(v[1])&&category===2)continue
 let kind=category??(/マンション|アパート|レジデンス/.test(v[0])?2:/テナント|店舗|倉庫|事務所/.test(v[0])?1:0)
 props.push({s:3,name:v[0],ad:v[1],date:v[2],extra:v[3]==='—'?'未確認':v[3]+'戸',kind:['種別未確認','テナント','マンション・アパート','店舗併設住宅'][kind],cat:kind,links,note:'管理会社　'+[v[4],v[5]].filter(x=>x!=='—').join(' ' )+'　／　掲載窓口　'+v[6]+' '+v[7],tag:''})
 }
 state=data?'物件 '+props.length+'棟・取込 '+new Date(data.at).toLocaleDateString('ja-JP')+(data.items.some(r=>r.length<3)?'（種別は名称から仮判定。更新版を再取込してください）':''):'物件はこのブラウザで未取込'

 const added=JSON.parse(localStorage.getItem('daisenExtra31')||'[]')
 const clean=x=>norm(x).replace(/大阪府|[（(]仮称[)）]|【新築】|[・.]/g,'').replace(/丁目|番地?|号|−|ー$/g,'-').replace(/-$/,'')
 let merged=0
 for(let [name,ad,date,company,tel,source] of added){
 if(ad.startsWith('堺市')&&source.startsWith('住宅'))continue
 let cat=source.startsWith('住宅')?2:1
 let same=props.find(x=>clean(x.name)===clean(name)&&(clean(ad)===clean(x.ad)||clean(ad).startsWith(clean(x.ad)+'-')||clean(x.ad).startsWith(clean(ad)+'-')))
 if(same){merged++;same.cat|=cat;same.kind=['種別未確認','テナント','マンション・アパート','店舗併設住宅'][same.cat];if(!dateRange(same.date)&&dateRange(date))same.date=date;same.note+=' ／ '+source+' '+company+' '+tel;continue}
 props.push({s:3,name,ad,date,cat,kind:cats[cat],extra:'未確認',links:[],note:source+' ／ 掲載窓口 '+company+' '+tel,tag:''})
 }
 const records=JSON.parse(localStorage.getItem('verified31')||'[]')
 let checked=0
 for(let [name,ad,date,units,manager,phone] of records){
 let list=props.filter(p=>clean(p.name)===clean(name)&&[clean(p.ad),clean(ad)].every(x=>x)&& (clean(ad).startsWith(clean(p.ad))||clean(p.ad).startsWith(clean(ad))))
 if(list.length!==1)continue
 let x=list[0];checked++
 if(dateRange(date))x.date=date
 if(units&&/^[0-9]+戸$/.test(units))x.extra=units
 x.note='管理会社 '+[manager,phone].filter(Boolean).join(' ')+' ／ '+x.note
 }
 if(added.length)state=(data?state:'図面フォルダ未取込')+' ／ 堺市住宅除外・詳細照合 '+checked+'棟 ／ 重複 '+merged+'件・合計 '+props.length+'棟 ／ 竣工未確認 '+props.filter(x=>!dateRange(x.date)).length+'棟'
 }catch{state='物件を読み込めません'}
 render()
}
function group(key,arr,val,fn){let p=$(key);p.replaceChildren();arr.forEach((x,i)=>button(p,x,()=>{fn(i);render()},val===i))}
function render(){
 const now=new Date(),today=+new Date(now.getFullYear(),now.getMonth(),now.getDate()),limit=$('period').value
 $('today').textContent=now.toLocaleDateString('ja-JP')
 let base=listings().filter(r=>{
 r.key=id(r);r.range=dateRange(r.date)
 let city=$('city').value
 if(city&&((city==='堺市')!==r.ad.includes('堺市')))return false
 if(limit==='unknown'&&(r.s!==3||r.range))return false
 if(limit!=='unknown'&&limit!=='all'&&(r.range?r.range[1]<today||(+limit&&r.range[0]>today+limit*86400000):r.s===3||+limit))return false
 if($('fav').checked&&!stars.has(r.key))return false
 if(pending.checked&&done.has(r.key))return false
 return norm([r.name,r.ad,r.extra,r.kind,r.note,...r.links.map(x=>x[0])].join(' ')).includes(norm($('query').value))
 })
 const match=(r,i)=>[true,r.tag==='新着',r.s!==3&&r.range&&r.range[1]>=today,r.s===3&&r.range&&r.range[1]>=today,!done.has(r.key)][i]
 $('stats').replaceChildren()
 ;['新着求人','開業予定','竣工予定','未対応（端末内）'].forEach((t,j)=>{
 let b=button($('stats'),t,()=>{metric=metric===j+1?0:j+1;src=metric===3?3:0;cat=0;render()},metric===j+1)
 mk(b,'strong',base.filter(r=>match(r,j+1)).length+' 件')
 })
 group('tabs',srcs,src,i=>{src=i;cat=metric=0})
 $('types').hidden=src!==3
 group('types',cats,cat,i=>cat=i)
 group('views',['一覧＋地図','一覧','地図'],view,i=>view=i)
 let rows=base.filter(r=>(!src||src===r.s)&&(!cat||(cat===3?!r.cat:r.cat&cat))&&match(r,metric))
 rows.sort((a,b)=>($('sort').selectedIndex?Number(b.tag==='新着')-Number(a.tag==='新着'):0)||((a.range?.[0]??Infinity)-(b.range?.[0]??Infinity)))
 $('count').textContent=srcs[src]+'　'+rows.length+'件'
 $('layout').className=view?'single layout':'layout';$('side').hidden=view===1;$('cards').hidden=view===2
 $('status').textContent=['求人 '+(doc.querySelector('#jdCount')?.textContent||'読込中'),'食べログ '+(doc.querySelector('#fd-count')?.textContent||doc.querySelector('#fd-status')?.textContent||'読込中'),state+(props.length?' ／ 今日以降の竣工候補（当月含む） '+props.filter(x=>dateRange(x.date)?.[1]>=today).length+'棟（全取込分）':'')].join('　／　')
 $('cards').replaceChildren()
 if(!rows.length)mk($('cards'),'p','該当する候補がありません。絞り込み条件と取得状況をご確認ください。','empty')
 const current=rows.find(r=>r.key===selected)||rows[0]
 for(let r of rows){
 const a=mk($('cards'),'article','',''+(r===current&&view===0?'active':''))
 a.style.cssText='--accent:'+colors[r.s]+';--light:'+bg[r.s]
 let top=mk(a,'div','','row')
 mk(top,'em',srcs[r.s]);if(r.tag)mk(top,'em',r.tag);mk(top,'span',r.kind,'muted')
 let star=button(top,stars.has(r.key)?'★':'☆',()=>{stars.has(r.key)?stars.delete(r.key):stars.add(r.key);try{localStorage.setItem('leadStarsV1',JSON.stringify([...stars]))}catch{}render()})
 star.className='star push';star.setAttribute('aria-label','お気に入り切替')
 mk(a,'h2',r.name);mk(a,'p',r.ad)
 let f=mk(a,'div','','facts'),l=mk(f,'div'),u=mk(f,'div')
 mk(l,'small',r.s===3?'竣工・予定':'開業・予定');mk(l,'b',r.date||'日程未定')
 mk(u,'small',['','建物・階数','電話','総戸数'][r.s]);mk(u,'b',r.extra||'未確認')
 if(r.note)mk(a,'p',r.note)
 let foot=mk(a,'footer')
 for(let [t,url] of r.links)link(foot,t,url)
 button(foot,done.has(r.key)?'✓ 対応済み':'未対応',()=>{done.has(r.key)?done.delete(r.key):done.add(r.key);try{localStorage.setItem('leadDoneV1',JSON.stringify([...done]))}catch{}render()})
 button(foot,'地図',()=>{selected=r.key;view=0;render();drawAll(rows,r);$('side').scrollIntoView({block:'nearest'})})
 if(r.go)button(foot,'案件登録',()=>r.go.click(),true)
 else button(foot,'詳細',()=>{ $('info').replaceChildren();mk($('info'),'h2',r.name);mk($('info'),'p',[r.ad,r.kind,r.date,r.extra,r.note].join('　'));for(let [t,url] of r.links)link($('info'),t,url);$('modal').showModal()})
 }
 if(view!==1&&typeof L!=='undefined')drawAll(rows)
}
function map(r){
 if(r.s===3&&!confirm('この物件の住所をGoogle マップに送信して表示しますか？'))return
 window.open('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('大阪府'+r.ad),'_blank','noopener,noreferrer')
}
$('reset').onclick=()=>{src=cat=metric=0;$('query').value='';pending.checked=$('fav').checked=false;for(let k of ['city','period','sort'])$(k).selectedIndex=0;render()}
for(let k of ['query','city','period','sort','fav'])$(k).oninput=render
$('refresh').onclick=properties
const observer=new MutationObserver(()=>render())
for(let key of ['jdCards','fd-list','jdCount','fd-count'])observer.observe(doc.getElementById(key),{subtree:true,childList:true,characterData:true})
window.addEventListener('storage',e=>{if(e.key==='property-refresh'||e.key==='daisenExtra31'||e.key==='verified31')properties()})
window.addEventListener('pageshow',()=>render())
let day=new Date().toDateString()
setInterval(()=>{if(day!==new Date().toDateString()){day=new Date().toDateString();render()}},60000)
render();properties()

