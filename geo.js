const cleanGeo=s=>s.normalize('NFKC').replace(/\s|大阪府/g,'').replaceAll('曾','曽').replace(/([一二三四五六七八九十]+)(丁目|丁)/g,(_,n)=>String(n.includes('十')?10+('一二三四五六七八九'.indexOf(n[1])+1):'一二三四五六七八九'.indexOf(n)+1)+'-')
const coords=Object.entries(towns).map(([ward,list])=>[ward,list.map(([n,x,y])=>[cleanGeo(n).replace(/-$/,''),x,y]).sort((a,b)=>b[0].length-a[0].length)])
function locateTown(s){
 let ad=cleanGeo(s)
 if(!/^(大阪市|堺市)/.test(ad))ad='大阪市'+ad
 for(let [w,l] of coords)if(ad.startsWith(w)){
 let a=ad.slice(w.length),m=l.find(([n])=>a.startsWith(n)&&!(/\d$/.test(n)&&/\d/.test(a[n.length])))
 if(m)return m.slice(1)
 let hits=l.filter(([n])=>n.replace(/\d+$/,'')===a.split(/[0-9、（(]/)[0])
 if(hits.length)return [1,2].map(i=>hits.reduce((v,t)=>v+t[i],0)/hits.length)
 if(!a)return [1,2].map(i=>l.reduce((v,t)=>v+t[i],0)/l.length)
 }
}
let atlas,pins
function drawAll(rows,focus){
 const box=$('map'),desc=$('selection')
 desc.replaceChildren()
 if(!atlas){
 atlas=L.map(box,{scrollWheelZoom:false,attributionControl:false})
 L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxZoom:18}).addTo(atlas)
 pins=L.layerGroup().addTo(atlas)
 new ResizeObserver(()=>atlas.invalidateSize()).observe(box)
 }
 atlas.invalidateSize();pins.clearLayers()
 let groups=new Map(),miss=[]
 for(let r of rows){
 let p=locateTown(r.ad)
 if(!p){miss.push(r);continue}
 let key=p.join(',')
 if(!groups.has(key))groups.set(key,{p,list:[]})
 groups.get(key).list.push(r)
 }
 let info=mk(desc,'div','地図 '+(rows.length-miss.length)+' / '+rows.length+'件　・　'+groups.size+'地点（町丁目・区の概算）')
 if(miss.length){let d=mk(desc,'details');mk(d,'summary','位置未特定 '+miss.length+'件');for(let r of miss)mk(d,'p',r.name+' '+r.ad)}
 let active
 for(let {p,list} of groups.values()){
 let pop=document.createElement('div')
 for(let r of list){mk(pop,'strong',r.name);mk(pop,'div',r.ad);button(pop,'個別地図',()=>map(r))}
 let marker=L.marker(p,{title:list.map(x=>x.name).join(' / '),icon:L.divIcon({className:'dotGeo',iconSize:[28,28],html:'<span style="background:'+colors[list[0].s]+'">'+list.length+'</span>'})}).addTo(pins).bindPopup(pop,{maxHeight:180})
 if(list.includes(focus))active=marker
 }
 if(groups.size)atlas.fitBounds([...groups.values()].map(g=>g.p),{padding:[24,24],maxZoom:14})
 else atlas.setView([34.64,135.49],10)
 if(active){atlas.setView(active.getLatLng(),15);active.openPopup()}
 else if(focus)info.append('　位置未特定 '+focus.name)
 if(focus){button(desc,'全地点に戻る',()=>drawAll(rows));button(desc,'個別地図',()=>map(focus))}
}
