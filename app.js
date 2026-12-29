'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icons={
book:'<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>',
read:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h4"/>',
vs:'<rect x="3" y="12" width="7" height="9" rx="2"/><rect x="14" y="4" width="7" height="17" rx="2"/>',
quiz:'<path d="M9 9a3.1 3.1 0 1 1 5 2.4c-1.4 1-2 1-2 2.6m0 3h.01"/><path d="M8 20.8 3 22l1.1-5a9.5 9.5 0 1 1 3.9 3.8Z"/>',
heart:'<path d="M12 20.7 3.9 13C-1.6 7.3 5.3.2 11.2 5.8l.8.9.8-.9C18.7.2 25.6 7.3 20.1 13Z"/>',
search:'<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16.1 16.1 5 5"/>',
down:'<path d="m6 9 6 6 6-6"/>',x:'<path d="m6 6 12 12M6 18 18 6"/>',
grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/>',
dice:'<g transform="rotate(-13 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M7.5 7.5h.01M12 12h.01M16.5 16.5h.01M7.5 16.5h.01M16.5 7.5h.01"/></g>',
pin:'<path d="M19.7 10c0 5.4-7.7 12-7.7 12S4.3 15.4 4.3 10a7.7 7.7 0 1 1 15.4 0Z"/><circle cx="12" cy="10" r="2.6"/>',
bell:'<path d="M3 17h18l-2-4V9a7 7 0 1 0-14 0v4ZM10 21q2 2 4 0M12 2V1"/>',
check:'<path d="m4 12 5 5L20 6"/>',
sliders:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.3"/><circle cx="15" cy="17" r="2.3"/>',
sort:'<path d="M4 6h16M4 12h11M4 18h6"/>',
eye:'<path d="M2 12q10-16 20 0-10 16-20 0Z"/><circle cx="12" cy="12" r="3.2"/>',
time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
'use strict';
const atlasImages=new Map(),readyArt=new Map();
function fetchPlate(i){
 if(!atlasImages.has(i)){
  const im=new Image();
  const promise=new Promise((resolve,reject)=>{im.onload=()=>resolve(im);im.onerror=()=>{atlasImages.delete(i);reject(Error('画像を読み込めませんでした'))}});
  atlasImages.set(i,promise);
  im.src=PLATES[i];
  if(atlasImages.size>8)atlasImages.delete(atlasImages.keys().next().value);
 }
 return atlasImages.get(i)
}
function paintArt(id){
 if(readyArt.has(id))return readyArt.get(id);
 const [page,x,y,w,h]=ILLUSTRATIONS[id];
 const task=fetchPlate(page).then(im=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(im,x,y,w,h,0,0,w,h);
 // Treat only white paper connected to an outside edge as empty space.
 try{
 const colors=ctx.getImageData(0,0,w,h),px=colors.data;
 const visit=new Uint8Array(w*h),stack=new Uint32Array(w*h);let a=0,b=0;
 const add=i=>{if(visit[i])return;visit[i]=1;const p=4*i;if(px[p]>237&&px[p+1]>237&&px[p+2]>237&&px[p]+px[p+1]+px[p+2]>730)stack[b++]=i};
 for(let u=0;u<w;u++){add(u);add((h-1)*w+u)}
 for(let v=0;v<h;v++){add(v*w);add(v*w+w-1)}
 while(a<b){const j=stack[a++];px[j*4+3]=0;
 if(j>=w)add(j-w);if(j<w*h-w)add(j+w);if(j%w!==0)add(j-1);if(j%w<w-1)add(j+1)}
 ctx.putImageData(colors,0,0);
 }catch(e){/* Files on a local filesystem may only be drawn directly. */}
 return c;
 }).catch(e=>{readyArt.delete(id);throw e});
 if(readyArt.size>=65)readyArt.delete(readyArt.keys().next().value);
 readyArt.set(id,task);return task;
}
if(typeof customElements!=='undefined'){
 const loadArt=async node=>{
  const id=node.dataset.plate;if(!ILLUSTRATIONS[id])return;
  try{
   const c=await paintArt(id);if(!node.isConnected)return;
   const show=document.createElement('canvas');show.width=c.width;show.height=c.height;
   show.getContext('2d').drawImage(c,0,0);show.setAttribute('aria-hidden','true');node.replaceChildren(show);
  }catch{node.textContent='図版を読み込めませんでした'}
 };
 const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);loadArt(e.target)}},{rootMargin:'450px'});
 customElements.define('z-plate',class extends HTMLElement{
  connectedCallback(){if(observer)observer.observe(this);else loadArt(this)}
  disconnectedCallback(){observer?.unobserve(this)}
 });
}
function pic(id,alt='',cl=''){
 const hidden=!alt||cl==='sil';
 return `<z-plate class="animal ${cl}" data-plate="${id}" ${hidden?'aria-hidden="true"':'role="img" aria-label="'+esc(alt)+'"'}></z-plate>`
}


const load=(k,def)=>{try{return JSON.parse(localStorage.getItem('zukan-'+k))??def}catch{return def}};
let timer;
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),2200)}
function save(k,data){try{localStorage.setItem('zukan-'+k,JSON.stringify(data))}catch{toast('このブラウザでは記録を保存できません')}}
const fav=new Set(load('fav',[]).filter(id=>by[id])),seen=new Set(load('seen',[]).filter(id=>by[id]));
const intro={q:'',cls:'',hab:'',loc:'',seenOnly:false,threat:false,sort:'',favOnly:false};
let filter={...intro},page='zukan',results=[],max=40,readQ='',readLimit=24,readGroup=false,readList=[],pair=['lion','tiger'],ranking='kmh',rankCls='',mode='mix',game=null,detailIds=[],animalId='',detailTab='about',focusBefore;
const dialog=$('profile'),sheet=$('sheet');
const tabs={zukan:['book','図鑑'],yomu:['read','読みもの'],kuraberu:['vs','くらべる'],quiz:['quiz','クイズ'],fav:['heart','お気に入り']};
const catPic={m:'lion',b:'parrot',r:'turtle',a:'frog',f:'tropical-fish',i:'butterfly'};
const updates=[{date:'2026.12.29',summary:'全動物の詳しい解説を更新しました',items:[['図鑑','体のつくり、食べもの、繁殖などの解説を項目別に見直し、根拠を読めるようにしました。絶滅・古代・深海の図鑑と総合索引でも読めます。','zukan','図鑑を見る']]},{date:'2026.12.29',summary:'通常図鑑331種の図版を更新しました',items:[
 ['読みもの','331種それぞれの読みものと、なかま別の解説33本を掲載しました。','yomu','読みものを見る'],
 ['クイズ','シルエット・豆知識・食べもの・くらべっこの4種類。組み合わせて10問にも挑戦できます。','quiz','クイズで遊ぶ'],
 ['図鑑','日本の90施設で飼育情報がある265種を、施設名や都道府県で探せます。','zukan','図鑑を見る']]}];
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
$('hotspots').innerHTML=[['elephant',40,21,27,73],['lion',67,28,24,68],['giraffe',79,0,19,32],['balearica-regulorum',41,0,11,21]].map(([id,x,y,w,h])=>`<button data-animal="${id}" aria-label="${by[id].name}を開く" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></button>`).join('');
const today=updates[0];
$('news').innerHTML=`<button data-info="updates">${icon('bell')}<span class="date">最終更新 <time>${today.date}</time></span><span class="newsTitle">${today.summary}</span>${icon('down')}</button>`;
const tabLink=k=>`<a href="#${k}" data-nav="${k}">${icon(tabs[k][0])}<span>${tabs[k][1]}</span>${k==='fav'?'<b id="fav-count"></b>':''}</a>`;
$('nav').innerHTML=Object.keys(tabs).slice(0,4).map(tabLink).join('');
$('actions').innerHTML=tabLink('fav');
const selected=(a,b)=>a===b?' selected':'';
const optionList=(obj,c)=>Object.entries(obj).map(([k,v])=>`<option value="${k}"${selected(c,k)}>${v}</option>`).join('');
function showHeader(){
 $('fav-count').textContent=fav.size;$('quick').hidden=page!=='zukan';
 document.querySelectorAll('[data-nav]').forEach(n=>n.dataset.nav===page?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current'));
}
const tones={lion:'yellow',panda:'green',elephant:'blue',penguin:'violet',giraffe:'peach',tiger:'peach',koala:'green',dolphin:'blue',fox:'pink','tolypeutes-matacus':'yellow',zebra:'green',otter:'mint',parrot:'yellow'};
const tone=a=>tones[a.id]||({savanna:'yellow',forest:'green',desert:'peach',water:'mint',polar:'blue',sea:'blue',town:'pink'})[a.hab];
function card(a,metric){
 const liked=fav.has(a.id);
 return `<article class="card ${tone(a)}"><button type="button" class="open-card" data-animal="${a.id}">
 <div class="portrait">${pic(a.id)}</div><h3>${a.name}</h3>
 <span class="caption">${names[metric]?names[metric]+'　'+fmt(a,metric):classes[a.cls]+'<i></i>'+homes[a.hab]}</span></button>
 ${seen.has(a.id)?`<span class="saw">${icon('check')}見た</span>`:''}
 <button class="like" aria-label="${a.name}のお気に入り" aria-pressed="${liked}" data-like="${a.id}">${icon('heart')}</button></article>`;
}
const toggleBtn=(attr,val,text,on)=>`<button data-${attr}="${val}" aria-pressed="${!!on}">${text}</button>`;
function catalog(reset=true){
 if(reset)max=40;
 const f=filter;f.favOnly=page==='fav';
 if($('q').value!==f.q)$('q').value=f.q;
 $('sort').value=f.sort;$('hero').classList.toggle('compact',f.favOnly);
 $('q').placeholder=f.favOnly?'お気に入りを検索':'名前・食べもの・すみかで検索';
 $('news').hidden=f.favOnly;
 $('categories').innerHTML=toggleBtn('cat','',icon('grid')+'すべて',!f.cls)+Object.keys(classes).map(k=>toggleBtn('cat',k,pic(catPic[k])+(k==='i'?'虫・その他':classes[k]),f.cls===k)).join('');
 results=filtered(f,fav,seen);
 $('listtitle').textContent=f.favOnly?'お気に入り':f.q?'検索結果':f.cls?(f.cls==='i'?'虫・その他':classes[f.cls]):'どうぶつ一覧';
 $('count').textContent=results.length+'種';
 const tags=[['hab',homes[f.hab]],['loc',f.loc==='*'?'国内の施設あり':f.loc],['seenOnly',f.seenOnly?'見たことがある':''],['threat',f.threat?'絶滅危惧種':'']].filter(([,x])=>x);
 $('fn').textContent=tags.length||'';
 if(f.q)tags.unshift(['q','「'+f.q+'」']);
 $('applied').innerHTML=tags.length?tags.map(([k,x])=>`<button data-unset="${k}">${esc(x)}${icon('x')}</button>`).join('')+`<button data-reset>すべて解除</button>`:'';
 const empty=f.favOnly&&!fav.size;
 $('cards').innerHTML=results.slice(0,max).map(a=>card(a,f.sort)).join('')||`<div class="empty">${pic('otter')}<h3>${empty?'お気に入りはまだありません':'どうぶつが見つかりませんでした'}</h3><p>${empty?'カードのハートを押すと、ここに集まります。':'検索することばや絞り込みを変えてみてください。'}</p>${empty?'<a class="primary" href="#zukan">図鑑をひらく</a>':'<button class="outlined" data-reset>条件をリセット</button>'}</div>`;
 $('morebox').innerHTML=results.length>max?`<button class="outlined" data-more>もっと見る　残り${results.length-max}種${icon('down')}</button>`:'';
}
function sheetOpen(title,body){
 sheet.innerHTML=`<div class="sheet-top"><h2 id="sheet-title">${title}</h2><button class="close" data-dismiss aria-label="閉じる">${icon('x')}</button></div><div class="sheet-content">${body}</div>`;
 sheet.showModal();sheet.scrollTop=0;
}
function showFilters(){
 const loc=Object.fromEntries(prefs.filter(p=>Object.values(fac).some(f=>f[1]===p)).map(p=>[p,p]));
 sheetOpen('絞り込み',`<form id="filterForm"><label>すみか<div class="select"><select name="hab">${optionList({'':'すべてのすみか',...homes},filter.hab)}</select>${icon('down')}</div></label>
 <label>日本で見られる施設<div class="select"><select name="loc">${optionList({'':'指定しない','*':'国内の施設情報あり',...loc},filter.loc)}</select>${icon('down')}</div></label>
 <label class="check"><input name="seenOnly" type="checkbox" ${filter.seenOnly?'checked':''}>見たことがある　${seen.size} / ${A.length}種</label>
 <label class="check"><input name="threat" type="checkbox" ${filter.threat?'checked':''}>絶滅危惧種（VU・EN・CR）</label>
 <div class="controls"><button type="button" class="outlined" data-clearfilters>リセット</button><button class="primary" type="submit">この条件でさがす</button></div></form>`);
}
function info(k){
 if(k==='updates')sheetOpen('更新のお知らせ',updates.map(u=>`<time>最終更新　${u.date}</time>${u.items.map(([title,body,to,label])=>`<section class="news-item"><h3>${title}</h3><p>${body}</p><a href="#${to}" data-jump="${to}">${label}</a></section>`).join('')}`).join(''));
 if(k==='install')sheetOpen('ホーム画面に追加',`<h3>iPhone・iPad</h3><p>Safariでこの図鑑を開き、共有メニューから「ホーム画面に追加」を選んで「追加」を押します。</p><h3>Android</h3><p>Chromeのメニューから「ホーム画面に追加」または「アプリをインストール」を選びます。</p><p>お気に入りや「見た」の記録は、この端末のブラウザに保存されます。別のブラウザやアプリとは共有されない場合があります。</p>`);
 if(k==='about')sheetOpen('この図鑑について',`<h3>数字と解説について</h3><p>大きさと重さは大きく育ったおとなの値、速さと寿命は代表的な値のおおよその目安です。大きさは体長や高さなど、動物によって測り方がちがいます。</p><p>保全状況は元資料の参考情報です。最新の評価は<a href="https://www.iucnredlist.org/" target="_blank" rel="noopener">IUCNの公式サイト</a>でご確認ください。</p><p>元資料の読みもの・雑学はAIによる文章で、種ごとの出典は未確認です。危険な生き物やけがについては、地域の専門機関や医療機関の案内に従ってください。</p><h3>記録について</h3><p>お気に入り、見たことがある動物、クイズの最高点はお使いのブラウザ内に保存します。</p><h3>イラスト</h3><p>通常の図鑑には、各種の特徴をもとにAIで描いた写実的なイラストを使っています。細かな模様や形には誤りが含まれる場合があります。旧版の素材の表記　Fluent Emoji © Microsoft Corporation（<a href="LICENSE-fluent-emoji.txt" target="_blank">MIT License</a>）。実際の色や形とは異なる場合があります。</p>`);
}

const mins=s=>Math.max(1,Math.round(s.flat().join('').length/500));
function reading(){
 $('yomu').innerHTML=`<div class="page-title"><h1>読みもの</h1><div class="search">${icon('search')}<input id="readq" type="search" aria-label="読みものを検索" placeholder="タイトルや本文で検索" maxlength="100" value="${esc(readQ)}"></div></div><div class="chips" id="readtypes"></div><div class="stories" id="stories"></div><div id="readmore"></div>`;stories();
}
function stories(){
 const w=words(readQ);
 $('readtypes').innerHTML=toggleBtn('rtype','solo','どうぶつ別　'+A.length+'本',!readGroup)+toggleBtn('rtype','group','なかま別　'+Object.keys(groups).length+'本',readGroup);
 readList=readGroup?Object.entries(groups).filter(([k,[n,ps]])=>w.every(word=>norm(n+ps.flat().join(' ')).includes(word))).map(([k])=>recommended.find(a=>a.g===k)):recommended.filter(a=>w.every(word=>articleIndex[a.id].includes(word)));
 $('stories').innerHTML=readList.slice(0,readLimit).map(a=>{
 const [n,ps]=readGroup?groups[a.g]:[a.name,solo[a.name]];
 return `<button class="story" data-animal="${a.id}" data-tab="${readGroup?'group':'story'}"><div class="${tone(a)}">${pic(a.id)}</div><div><small>${n}</small><h3>${ps[0][0]}</h3><p>${ps[0][1]}</p><small>${icon('time')} 約${mins(ps)}分</small></div></button>`;
 }).join('')||'<div class="empty">読みものが見つかりません。別のことばを試してください。</div>';
 $('readmore').innerHTML=readList.length>readLimit?`<button class="outlined" data-readmore>もっと読む　残り${readList.length-readLimit}本${icon('down')}</button>`:'';
}
function placesHTML(a){
 const rows=facilities(a),[note,link,label]=(notes[a.name]||'').split('|');
 if(a.st==='EX')return '<h3>日本で見られる施設</h3><p>すでに絶滅した動物です。</p>';
 const ext=(url,name)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`;
 return `<h3>日本で見られる施設 ${rows.length?'（'+rows.length+'施設）':''}</h3>
 <p class="mini">元資料の調査日　2026年12月29日</p>${note?`<p>${esc(note)} ${link?ext(link,label):''}</p>`:''}
 ${rows.length?`<p>飼育情報がある施設です。現在の展示状況は、各施設の公式サイトで確かめてください。</p><ul class="facilities">${rows.map(([id,s])=>`<li><small>${fac[id][1]}</small><b>${fac[id][0]}</b></li>`).join('')}</ul><details><summary>施設情報の出典</summary>${[...new Set(rows.map(r=>r[1]))].map(s=>`<p>${ext(sources[s][2],sources[s][0])}（${sources[s][1]}）<br>${rows.filter(r=>r[1]===s).map(([k])=>fac[k][0]).join('、')}</p>`).join('')}</details>`:note?'':'<p>元資料には、国内で見られる施設が登録されていません。</p>'}
 <p>ほかの施設は、${ext('https://www.jaza.jp/','日本動物園水族館協会（JAZA）')}の「飼育動物」で調べられます。</p>`;
}
function bar(label,n,m,v,style=''){
 return `<div class="bar ${style}"><strong>${label}</strong><div><i style="width:${n?100*n/m:0}%"></i></div><b>${v}</b></div>`;
}
function profileBody(a){
 const n=a.name,info=solo[n],[title,ps]=groups[a.g];
 const ref=[[3,2,'1円玉'],[60,17.5,'えんぴつ'],[800,170,'おとなの人'],[Infinity,1100,'大型バス']].find(r=>a.len<r[0]);
 const m=Math.max(a.len,ref[1]);
 if(detailTab==='places')return placesHTML(a);
 if(detailTab==='story'||detailTab==='group'){
  const group=detailTab==='group',parts=group?ps:info;
  return `<div class="article"><small>${icon('time')} 約${mins(parts)}分</small><h2>${group?title:n+'のくらし'}</h2>${parts.map(([h,p])=>`<h3>${h}</h3><p>${p}</p>`).join('')}<div class="controls"><button class="outlined" data-tab="${group?'story':'group'}">${group?n+'の話も読む':title+'の話も読む'}</button></div></div>`;
 }
 return `<div class="controls actions">
 ${toggleBtn('like',a.id,icon('heart')+'お気に入り',fav.has(a.id))}
 ${toggleBtn('seen',a.id,icon('eye')+'見たことがある',seen.has(a.id))}
 <button data-compare="${a.id}">${icon('vs')}くらべる</button></div>
 <p class="desc">${a.desc}</p><div class="facts">${Object.keys(names).filter(k=>a[k]!=null).map(k=>`<div><small>${k==='len'?a.how:names[k]}</small><b>${fmt(a,k)}</b></div>`).join('')}</div>
 <dl><dt>すむ場所</dt><dd>${a.area}</dd><dt>食べもの</dt><dd>${a.food}</dd><dt>保全状況</dt><dd>${a.st?statusName[a.st]+(a.st==='DO'?'':'（'+a.st+'）'):'記載なし'}</dd></dl>
 <div class="tip"><h3>知ってる？</h3>${a.fact}</div>
 <h3>大きさくらべ</h3>${bar(n,a.len,m,fmt(a,'len'))}${bar(ref[2],ref[1],m,fmt({len:ref[1]},'len'),'second')}
 <button class="teaser" data-tab="story">${icon('read')}<span><small>読みもの　約${mins(info)}分</small><b>${info[0][0]}</b></span></button>
 <a class="external" href="https://commons.wikimedia.org/w/index.php?ns6=1&amp;search=${encodeURIComponent(a.sci)}" target="_blank" rel="noopener">Wikimedia Commons で写真を探す</a>`;
}
function profile(id,tab='about'){
 const a=by[id];animalId=id;detailTab=tab;
 if(!dialog.open)focusBefore=document.activeElement;
 dialog.className=tone(a);
 dialog.innerHTML=`<div class="dhead"><div class="controls">${detailIds.length>1?'<button data-move="-1">前へ</button><button data-move="1">次へ</button>':''}</div><button class="close" data-close aria-label="閉じる">${icon('x')}</button></div>
 <div class="identity"><button class="look" type="button" data-do="zoomart" data-v="${id}" aria-label="${esc(a.name)}のイラストを拡大">${pic(id)}<span>${icon("search")}</span></button><div><b>${classes[a.cls]} ・ ${homes[a.hab]}</b><h2 id="animal-title">${a.name}</h2><em lang="la">${a.sci}</em></div></div>
 <div class="detail-nav">${Object.entries({about:'基本情報',plus:'詳しく',story:'読みもの',places:'施設'}).map(([k,t])=>toggleBtn('tab',k,t,tab===k||(tab==='group'&&k==='story'))).join('')}</div>
 <div class="detail-content">${profileBody(a)}</div>`;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function openDetail(id,tab='about',single=false){
 const list=page==='yomu'?readList:(page==='zukan'||page==='fav')?results:page==='kuraberu'?rankList():[];
 detailIds=single||!list.includes(by[id])?recommended.map(a=>a.id):list.map(a=>a.id);
 const hash='#'+id+(tab==='about'?'':'/'+tab);
 if(dialog.open)history.replaceState({animal:true},'',hash);else history.pushState({animal:true},'',hash);
 profile(id,tab);
}
function closeDetail(){
 if(dialog.open)dialog.close();
 history.replaceState({},'','#'+page);
 if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});
}
function rankList(){return A.filter(a=>a[ranking]!=null&&(!rankCls||a.cls===rankCls)).sort(byMetric(ranking)).slice(0,15)}
function compare(){
 const two=pair.map(id=>by[id]),opts=A.slice().sort(alphabet);
 $('kuraberu').innerHTML=`<div class="page-title"><h1>2種をくらべる</h1><button class="outlined" data-draw>${icon('dice')}おまかせ</button></div>
 <div class="duo">${two.map((a,i)=>`<div class="${tone(a)}"><button class="picon" data-animal="${a.id}" aria-label="${a.name}の基本情報">${pic(a.id)}</button><label class="select"><select aria-label="${i+1}番目の動物" id="pair${i}" data-pair="${i}">${opts.map(b=>`<option value="${b.id}"${selected(a,b)}>${b.name}</option>`).join('')}</select>${icon('down')}</label></div>`).join('')}</div>
 <div class="metrics">${Object.keys(names).map(k=>`<div><h3>${names[k]}</h3>${two.map((a,i)=>bar(a.name+(k==='len'?'（'+a.how+'）':''),a[k],Math.max(...two.map(b=>b[k]||0)),fmt(a,k),i?'second':'')).join('')}</div>`).join('')}</div>
 <p class="mini">数値はおよその目安です。大きさは、動物により測り方が異なります。</p>
 <div class="page-title"><h2>どうぶつランキング</h2></div><div id="rank"></div>`;
 rank();
}
function rank(){
 const rows=rankList();
 $('rank').innerHTML=`<div class="chips">${Object.keys(names).map(k=>toggleBtn('metric',k,names[k],k===ranking)).join('')}</div><div class="chips small">${Object.entries({'':'すべて',...classes}).map(([k,n])=>toggleBtn('rclass',k,n,k===rankCls)).join('')}</div>
 <div class="ranking">${rows.map((a,i)=>bar(`<button data-animal="${a.id}"><span>${rows.findIndex(x=>x[ranking]===a[ranking])+1}</span>${pic(a.id)}${a.name}</button>`,a[ranking],rows[0][ranking],fmt(a,ranking))).join('')||'<p>このなかまには記録された数値がありません。</p>'}</div>`;
}

function quiz(){
 const e=$('quiz'),g=game;
 if(!g){
  e.innerHTML=`<h1>どうぶつクイズ</h1><div class="qmain yellow"><div class="mascot">${pic('owl')}${pic('penguin','','sil')}${pic('fox')}</div>
  <h2>どのクイズに挑戦する？</h2><p>1回10問。答えたあとに解説も読めるよ。</p>
  <div class="chips">${Object.entries(topics).map(([k,v])=>toggleBtn('mode',k,v,mode===k)).join('')}</div>
  <button class="primary big" data-play>はじめる</button><p class="mini">${load('best-'+mode,null)==null?'':`最高記録　${load('best-'+mode,0)} / 10問`}</p></div>`;return;
 }
 if(g.i>=g.questions.length){
  const misses=g.questions.filter((q,i)=>q.answer!==g.answers[i]),score=g.questions.length-misses.length;
  const best=Math.max(score,load('best-'+g.mode,0));save('best-'+g.mode,best);
  e.innerHTML=`<h1>${score===10?'全問正解！':score>=7?'すばらしい！':'最後までがんばったね！'}</h1>
  <div class="qmain yellow">${pic(score>=7?'lion':'panda')}<h2 class="score">${score} <small>/ 10問正解</small></h2><p>最高記録　${best} / 10問</p>
  <div class="controls"><button class="outlined" data-end>クイズを選ぶ</button><button class="primary" data-play>もう一度遊ぶ</button></div></div>
  ${misses.length?`<h2>まちがえた問題を復習しよう</h2><div class="reviews">${misses.map(q=>`<button data-animal="${q.animal}">${pic(q.animal)}<span><small>${asks[q.type]}</small><b>${by[q.animal].name}${q.type==='food'?'　'+by[q.animal].food:''}</b></span></button>`).join('')}</div>`:''}`;return;
 }
 const q=g.questions[g.i],a=by[q.animal],t=q.type,choice=g.answers[g.i],answered=choice!=null,ok=choice===q.answer;
 const visual=names[t]?`<div class="versus">${q.options.map(id=>`<div>${pic(id,by[id].name)}<b>${by[id].name}${answered?'　'+fmt(by[id],t):''}</b></div>`).join('')}</div>`:t==='fact'&&!answered?`<p>${a.fact.replaceAll(a.name,'このどうぶつ')}</p>`:pic(a.id,answered||t==='food'?a.name:'シルエット',t==='sil'&&!answered?'sil':'')+(answered||t==='food'?`<b>${a.name}</b>`:'');
 const answer=t==='food'?a.food:a.name;
 e.innerHTML=`<div class="qtop"><b>${topics[g.mode]}　${g.i+1} / 10問</b><button class="outlined" data-end>やめる</button></div>
 <div class="steps">${g.questions.map((r,i)=>`<i class="${i<g.answers.length?g.answers[i]===r.answer?'ok':'no':i===g.i?'now':''}"></i>`).join('')}</div>
 <h2>${asks[t]}</h2><div class="prompt ${tone(a)}">${visual}</div>
 <div class="answers">${q.options.map((v,i)=>`<button data-answer="${i}" ${answered?'disabled':''} class="${answered?(i===q.answer?'ok':i===choice?'no':''):''}">${t==='food'?v:by[v].name}</button>`).join('')}</div>
 ${answered?`<div class="explain" role="status"><h3>${ok?'正解！':'おしい！'}　答えは「${answer}」</h3><p>${t==='fact'?a.desc:a.fact}</p><div class="controls"><button class="outlined" data-animal="${a.id}">図鑑で見る</button><button class="primary" data-next>${g.i===9?'結果を見る':'次の問題'}</button></div></div>`:''}`;
}
function switchView(k,reset=false){
 if(dialog.open)dialog.close();
 if(sheet.open)sheet.close();
 if(reset||((page==='fav')!==(k==='fav')))filter={...intro};
 page=k;const catalogPage=k==='zukan'||k==='fav';
 $('catalog').hidden=!catalogPage;
 for(const name of ['yomu','kuraberu','quiz'])$(name).hidden=k!==name;
 showHeader();
 if(catalogPage)catalog(reset);else ({yomu:reading,kuraberu:compare,quiz})[k]();
 document.title=(page==='zukan'?'':tabs[page][1]+' | ')+'どうぶつ図鑑';
}
function navigate(k,reset=false){
 if(location.hash!=='#'+k)history.pushState({},'','#'+k);
 switchView(k,reset);scrollTo(0,0);
}
function route(){
 const [k,tab]=location.hash.slice(1).split('/');
 if(Object.hasOwn(by,k)){
  if(!$('cards').childElementCount)switchView('zukan');
  detailIds=recommended.map(a=>a.id);profile(k,['story','group','places','plus'].includes(tab)?tab:'about');return;
 }
 switchView(Object.hasOwn(tabs,k)?k:'zukan');
}
function refreshFav(id,key){
 const set=key==='fav'?fav:seen,added=!set.has(id);
 if(added)set.add(id);else set.delete(id);
 save(key,[...set]);showHeader();
 const dataKey=key==='fav'?'like':'seen';
 document.querySelectorAll('[data-'+dataKey+'="'+id+'"]').forEach(btn=>btn.setAttribute('aria-pressed',String(added)));
 if(page==='fav'||page==='zukan'){
  if(page==='fav'||key==='seen')catalog(false);
 }
 toast(key==='fav'?added?'お気に入りに追加しました':'お気に入りから外しました':added?'見たことがある動物に記録しました':'見た記録を外しました');
}
function enterQuiz(){quiz();scrollTo(0,0)}
document.addEventListener('click',e=>{
 if(e.target===dialog||e.target===sheet){
  const box=e.target.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)e.target===dialog?closeDetail():sheet.close();return;
 }
 const b=e.target.closest('button,a');if(!b)return;
 const d=b.dataset;
 if(d.nav||d.jump||b.id==='brand'){e.preventDefault();navigate(d.nav||d.jump||'zukan',b.id==='brand'||!!d.jump);return}
 if(d.animal)openDetail(d.animal,d.tab,b.parentElement.id==='hotspots');
 else if(d.like)refreshFav(d.like,'fav');
 else if(d.seen)refreshFav(d.seen,'seen');
 else if(d.info)info(d.info);
 else if(d.tab)openDetail(animalId,d.tab);
 else if('dismiss'in d)sheet.close();
 else if('close'in d)closeDetail();
 else if(d.move){
  const n=detailIds.length,i=detailIds.indexOf(animalId);
  let next=detailIds[(i+Number(d.move)+n)%n];
  history.replaceState({animal:true},'','#'+next+(detailTab==='about'?'':'/'+detailTab));profile(next,detailTab);
 }
 else if(d.compare){pair=[d.compare,pair.find(id=>id!==d.compare)||'tiger'];closeDetail();navigate('kuraberu')}
 else if(b.id==='surprise'||b.id==='quick')openDetail(rand(results.length?results:recommended).id);
 else if('cat'in d){filter.cls=d.cat;catalog();$('categories').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}
 else if(b.id==='filters')showFilters();
 else if('clearfilters'in d){Object.assign(filter,{hab:'',loc:'',seenOnly:false,threat:false});sheet.close();catalog()}
 else if('unset'in d){filter[d.unset]=intro[d.unset];catalog()}
 else if('reset'in d){filter={...intro};catalog()}
 else if('more'in d){max+=40;catalog(false);$('cards').children[max-40]?.firstElementChild.focus({preventScroll:true})}
 else if('rtype'in d){readGroup=d.rtype==='group';readLimit=24;stories()}
 else if('readmore'in d){readLimit+=24;stories()}
 else if('draw'in d){pair=shuffle(A).slice(0,2).map(a=>a.id);compare()}
 else if(d.metric){ranking=d.metric;rank()}
 else if('rclass'in d){rankCls=d.rclass;rank()}
 else if(d.mode){mode=d.mode;quiz()}
 else if('play'in d){game=makeQuiz(mode);enterQuiz()}
 else if('answer'in d&&game&&game.answers.length===game.i){
  oldAnswer(game.questions[game.i],Number(d.answer));game.answers.push(Number(d.answer));quiz();const next=document.querySelector('[data-next]');next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'});
 }
 else if('next'in d&&game&&game.answers.length>game.i){game.i++;enterQuiz()}
 else if('end'in d){game=null;enterQuiz()}
});
document.addEventListener('input',e=>{
 if(e.target.id==='q'){filter.q=e.target.value;catalog()}
 if(e.target.id==='readq'){readQ=e.target.value;readLimit=24;stories()}
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='sort'){filter.sort=t.value;catalog()}
 if(t.hasAttribute('data-pair')){
  const i=+t.dataset.pair;
  if(pair[1-i]===t.value)pair[1-i]=pair[i];
  pair[i]=t.value;compare();$('pair'+i).focus({preventScroll:true});
 }
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 if(e.target.id==='finder'){
  filter.q=$('q').value.trim();catalog();$('q').blur();$('categories').scrollIntoView({block:'start'});
 }
 if(e.target.id==='filterForm'){
  const data=new FormData(e.target);
  Object.assign(filter,{hab:data.get('hab'),loc:data.get('loc'),seenOnly:data.has('seenOnly'),threat:data.has('threat')});
  sheet.close();catalog();
 }
});
dialog.addEventListener('cancel',e=>{e.preventDefault();closeDetail()});
window.addEventListener('hashchange',route);
if('serviceWorker' in navigator && location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});

