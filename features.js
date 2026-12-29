'use strict';
const shelves={lost:'絶滅動物図鑑',fossil:'古代生物図鑑',abyss:'深海生物図鑑'},desk={...shelves,all:'総合索引',mine:'マイ図鑑',zoo:'動物園・水族館',world:'世界分布マップ',sound:'鳴き声図鑑',science:'発見と研究',exam:'クイズに挑戦'};
const sourceKeys={h:['日本爬虫両棲類学会・標準和名','https://herpetology.jp/wamei/index_j.php'],ff:['国立科学博物館生物多様性ホットスポット魚類チーム (2019). 魚類日本固有種目録 (2019年4月版).','https://www.kahaku.go.jp/research/activities/project/hotspot_japan/endemic_list/download/JEND_fish1904.pdf'],b1:['愛媛県・鳥類目録','https://www.pref.ehime.jp/uploaded/attachment/95388.pdf'],butt:['東京大学駒場博物館・チョウ目録','https://museum.c.u-tokyo.ac.jp/images/butterfies%20listA.pdf'],dg:['神戸のトンボ・成虫図鑑','https://odonata.jp/03imago/index.html']};
const datestr=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(new Date());
const link=(u,t)=>`<a class="ref" href="${esc(u)}" rel="noopener noreferrer" target="_blank">${esc(t)} ↗</a>`;
const act=(k,label,v='',cl='pill',on=null)=>`<button type="button" class="${cl}" data-do="${k}" data-v="${esc(v)}" ${on!==null?'aria-pressed="'+!!on+'"':''}>${label}</button>`;
const row=(...items)=>'<div class="flexline">'+items.join('')+'</div>';
const jump=(key,title=desk[key])=>act('jumpx',title,key,'pill',key===page);
const sps=specialRows.map(([name,sci,en,area,heading,desc,tip,lat,lon],i)=>({name,sci,en,area,heading,desc,tip,lat:+lat,lon:+lon,id:'sp'+i,kind:Object.keys(shelves)[Math.floor(i/12)],i,main:A.find(a=>a.name===name)?.id}));
const byName=n=>A.find(a=>a.name===n);
A.forEach((a,i)=>{a.en=en[i];a.kind='zukan';searchIndex[a.id]+=' '+norm(a.en)});
for(const [name,life,kmh,txt,src] of supp){const a=byName(name);if(life&&!a.life)a.life=life;if(kmh&&!a.kmh)a.kmh=kmh;a.numTxt=txt;a.numSrc=src}
const allNames=new Set([...A,...sps].flatMap(a=>[a.name,a.sci.toLowerCase()]));
const indexData=taxa.filter(([n,s])=>{if(allNames.has(n)||allNames.has(s.toLowerCase()))return false;allNames.add(n);allNames.add(s.toLowerCase());return true}).map(([name,sci,cls,family,src,ord],i)=>({name,sci,cls,family,src,ord,id:'idx'+i,kind:'all'}));
const full=[...A,...sps.filter(a=>!a.main)],indexAll=[...full,...indexData],dict=Object.fromEntries([...A,...sps,...indexData].map(a=>[a.id,a]));
const keyFor=a=>a.main||a.id;
const pickDay=()=>full[Math.floor(Date.parse(datestr())/86400000)%full.length];
const initState=()=>({opened:[],star:[],viewed:[],later:[],saved:[],read:[],logs:[],visits:[],wrong:[],hits:0,attempts:0,won:[],fur:false,talk:false,papers:[],stamp:'',sync:true,zoom:false});
let memo=Object.assign(initState(),load('atlas',{}));
const commit=()=>{try{localStorage.setItem('zukan-atlas',JSON.stringify(memo));return true}catch{return false}};
const put=(arr,v)=>{if(!arr.includes(v))arr.push(v)};
const flip=(arr,v)=>{if(arr.includes(v))arr.splice(arr.indexOf(v),1);else arr.push(v)};
const viewed=a=>by[keyFor(a)]?seen.has(keyFor(a)):memo.viewed.includes(keyFor(a));
const liked=a=>by[keyFor(a)]?fav.has(keyFor(a)):memo.star.includes(keyFor(a));
function tile(i){
 const j=i%12,group=Math.floor(i/12);
 let [x,y,w,h]=[j%4*362,Math.floor(j/4)*362,362,362];
 if(group===0&&j>=4&&j<8){const bounds=[0,287,750,1082,1448];x=bounds[j-4];w=bounds[j-3]-x}
 if(group===0&&j>=8){const bounds=[0,360,743,1086,1448];x=bounds[j-8];w=bounds[j-7]-x}
 return `<span role="img" aria-label="${sps[i].name}の想像図" class="cut ${sps[i].kind}" style="background-size:${1448/w*100}% ${1086/h*100}%;background-position:${100*x/(1448-w)}% ${100*y/(1086-h)}%;aspect-ratio:${w}/${h}"></span>`;
}
const art=a=>a.kind==='zukan'?pic(a.id):a.kind==='all'?'<span class="taxicon">'+esc(a.cls.slice(0,1))+'</span>':tile(a.i);
const sourceOf=a=>a.src?link(sourceKeys[a.src][1],sourceKeys[a.src][0]):a.i!=null?link(refs[a.i],'出典・詳しい資料（'+new URL(refs[a.i]).hostname.replace('www.','')+'）'):'';
const jumpA=(a,text=a.name)=>act('entry',esc(text),a.id,'pill');
const shortCard=a=>act('entry',art(a)+'<span><b>'+esc(a.name)+'</b><small>'+esc(a.family||a.heading||a.en)+'</small></span>',a.id,'shortcard');
const miniList=(a,empty='まだありません')=>a.length?'<div class="minigrid">'+a.map(shortCard).join('')+'</div>':'<p class="mutedx">'+empty+'</p>';
const toolsBar=()=>row(jump('mine',icon('heart')+'マイ図鑑'),jump('zoo',icon('pin')+'動物園・水族館'),jump('world','世界地図'),jump('sound'),jump('science'),jump('all','総合索引 '+indexAll.length+'件'));
const shelfBar=()=>'<div class="shelfbar">'+[['zukan','どうぶつ図鑑',-1],['lost','絶滅動物図鑑',0],['fossil','古代生物図鑑',12],['abyss','深海生物図鑑',25]].map(([k,t,i])=>act('jumpx',(i<0?pic('panda'):tile(i))+'<span><b>'+t+'</b><small>'+({'zukan':'331種を探す',lost:'消えた生き物',fossil:'化石の時代へ',abyss:'光の届かない海'})[k]+'</small></span>',k,'shelf sh'+k,k===page)).join('')+'</div>';
const voices={'cat':['Meow.ogg','Dan Crosby','3.0'],'dog':['Barking_of_a_dog.ogg','Amada44','3.0'],'passer-montanus':['Passer_montanus.ogg','Vladimir Yu. Arkhipov','3.0'],'cuculus-canorus':['Cuculus_canorus_song.ogg','Barracuda1983','3.0'],'strix-uralensis':['DM550027_ural_owl_Strix_uralensis,_call_at_nest_vuvuvuvuvuvu_Slovakia.ogg','SanoAK: Alexander Kürthy','4.0']};
function soundOf(id,test=false){const [fn,who,lic]=voices[id];const url='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(fn);
 return `<audio controls preload="none" src="${mediaURLs[id]}"></audio>${test?'<small>再生できない場合はスキップできます。</small>':'<small>'+link(url,'音源 '+who)+' ／ '+link('https://creativecommons.org/licenses/by-sa/'+lic+'/','CC BY-SA '+lic)+'</small>'}`}
const infoBooks={lion:[39,'妊娠は約4か月。生まれたときは約1.4kgで、毛に斑点がある。複数の母親が近い時期に出産することもある。'],panda:[40,'着床までの待ち時間を含めると妊娠は84〜184日。1〜2頭が生まれ、出生時は85〜142g。行動圏の平均は約5km²。'],tiger:[41,'妊娠は約103日で、通常は2〜3頭。出生時は約1kg。子育ての時期以外は基本的に単独で暮らす。'],giraffe:[42,'妊娠は約14か月で通常1頭。生まれたときから高さは約1.8m、体重は45〜100kg。1日に食べる量は約34kgに達することもある。'],elephant:[38,'ゾウ類の目安として妊娠は20〜22か月。通常1頭で出生時の体重は50〜120kg。1日に食べる草や枝葉などは約75〜150kg。']};
const twin=[['ヒョウ','ジャガー','ヒョウは輪の中心に点がないことが多く、ジャガーでは大きめの輪の内側に黒い点が入ることが多い。体つきや分布も見よう。'],['チーター','ヒョウ','チーターは黒い小さな点と、目から口元へ伸びる黒い線。ヒョウにはバラのような輪の模様がある。'],['アジアゾウ','アフリカゾウ','耳の大きさと鼻先に注目。アジアゾウの鼻先の突起は1つ、アフリカゾウは上下に2つある。'],['ニホンアシカ','バイカルアザラシ','アシカには小さな耳たぶが見える。アザラシには外側に突き出た耳たぶがない。'],['クアッガ','サバンナシマウマ','クアッガは後半身でしまが薄れ、脚は白っぽい。体の後ろにもはっきりしたしまが続くか比べよう。'],['ケナガマンモス','アフリカゾウ','長い毛に加えて、耳の大きさ、牙の曲がり方に注目。'],['オオウミガラス','コウテイペンギン','北大西洋にいたオオウミガラスと南極で子育てするコウテイペンギン。くちばしの太さや顔の白い模様の位置を比べよう。'],['ハシブトガラス','ハシボソガラス','横から見ると、ハシブトガラスは額が盛り上がり、くちばしも太い。ハシボソガラスは額の傾斜がなだらか。']];
const pairsHTML=a=>twin.filter(t=>!a||t.slice(0,2).includes(a.name)).map(([x,y,t])=>'<div class="twin">'+miniList([x,y].map(n=>full.find(b=>b.name===n)))+'<p>'+t+'</p></div>').join('');
function taxLink(a){return row(act('lookup','分類・別名をオンラインで調べる',a.id))+'<div id="taxview"></div>'}
async function getTaxon(id){
 const a=dict[id],where=(sheet.open?sheet:dialog).querySelector('#taxview');where.textContent='国際的な生物情報データベース GBIF に確認しています…';
 const api=async path=>{const resp=await fetch('https://api.gbif.org/v1/species/'+path,{credentials:'omit',signal:AbortSignal.timeout(12000)});if(!resp.ok)throw Error();return await resp.json()};
 try{const d=await api('match?name='+encodeURIComponent(a.sci));if(d.matchType!=='EXACT'||!d.usageKey)throw Error();
 const lines=[d.kingdom,d.phylum,d.class,d.order,d.family,d.genus,d.species].filter(Boolean);
 where.innerHTML='<div class="hintx"><b>GBIF で一致した分類</b><p>'+esc(lines.join(' › '))+'</p>'+link('https://www.gbif.org/species/'+encodeURIComponent(d.usageKey),'出典・分布記録')+'<div class="aliases"></div></div>';
 const names=await api(d.usageKey+'/vernacularNames?limit=100');const display=[...new Set(names.results.filter(v=>['eng','jpn'].includes(v.language)).map(v=>v.vernacularName))].slice(0,7);if(display.length)where.querySelector('.aliases').textContent='別名・各地の呼び方　'+display.join(' ／ ');
 }catch{if(!where.querySelector('a'))where.innerHTML='<p>一致する分類を取得できませんでした。</p>'+link('https://www.gbif.org/species/search?q='+encodeURIComponent(a.sci),'GBIFで学名を探す')}
}
const region=[['日本',36,138,/日本|北海道|九州|沖縄|本州|関東|琉球|対馬|奄美|西表|伊豆|南西諸島|屋久島/],['アフリカ',3,23,/アフリカ|サハラ|マダガスカル|コンゴ|ケニア|エチオピア|モーリシャス|セーシェル/],['アジア',35,99,/アジア|中国|インド(?!洋)|ボルネオ|シベリア|モンゴル|朝鮮|ロシア|スリランカ|ユーラシア|台湾|ヒマラヤ|アラビア|中東|フィリピン|スマトラ|イラン|シリア|トルコ|ネパール/],['ヨーロッパ',50,11,/ヨーロッパ|ユーラシア|ドイツ|ポーランド|イタリア|イベリア半島/],['北アメリカ',44,-106,/北アメリカ|北米|カナダ|メキシコ|アメリカ合衆国|サンフランシスコ|フロリダ|アメリカ南[東西]部/],['中南米',-10,-58,/南アメリカ|南米|中央アメリカ|中南米|キューバ|ペルー|チリ|アマゾン|ブラジル|ガラパゴス|コスタリカ|カリブ|南北アメリカ/],['オセアニア',-25,136,/オーストラリア|ニュージーランド|ニューギニア|タスマニア/],['北極',80,0,/北極/],['南極',-76,15,/南極/],['海・沿岸',-20,-145,/海|洋|マリアナ|海溝|沿岸/]];
const zones=a=>region.filter(r=>r[3].test((a.area||'').split('（')[0]));
const mapPic=(dots=[])=>`<svg class="planet" role="img" aria-label="世界地図・地域の目安" viewBox="0 0 360 180"><path fill="#83b59b" fill-rule="evenodd" d="${landPath}"/><path stroke="#fff" opacity=".6" stroke-dasharray="3 2" d="M0 90H360M180 0V180"/>${dots.map(([lat,lon])=>`<circle cx="${lon+180}" cy="${90-lat}" r="4" stroke="white" stroke-width="1.4" fill="#c3492b"/>`).join('')}</svg>`;
const pins=a=>{const t=a.area.split('（')[0];return zones(a).map(r=>{
const mapper={
 '日本':[[/沖縄|石垣|西表|奄美/,26,128],[/北海道/,43,143],[/九州|対馬/,33,130]],
 'オセアニア':[[/タスマニア島/, -42,147],[/ニュージーランド/, -41,174],[/ニューギニア/,-6,145]],
 'アフリカ':[[/マダガスカル/,-20,47],[/モーリシャス/,-20,57],[/セーシェル/,-9,46],[/東部|ケニア/,0,37],[/南部/,-24,24],[/北アフリカ/,27,13],[/西アフリカ/,9,-4]],
 'アジア':[[/ボルネオ/,0,114],[/インド(?!洋|ネシア)/,22,73],[/インドネシア/,-6,112],[/東南アジア/,13,103],[/ロシア極東/,49,134],[/バイカル/,53,108],[/アラビア|イエメン/,21,47],[/中東|シリア/,35,38],[/東アジア/,38,121],[/中国/,32,106]],
 '海・沿岸':[[/日本/,35,144],[/北大西洋/,55,-35],[/北太平洋/,43,-158],[/カリブ/,17,-77],[/南極/,-64,10],[/北極/,78,-45],[/ペルー/,-15,-78],[/インド洋/,-14,70],[/アフリカ南部/,-35,20]],
 '中南米':[[/キューバ/,22,-79],[/中央アメリカ|コスタリカ/,11,-85],[/ガラパゴス/,-1,-90],[/カリブ/,18,-73],[/ペルー|チリ/,-18,-71]]
};return (mapper[r[0]]?.find(z=>z[0].test(t))||r).slice(1,3)})};
const mapOf=a=>mapPic(a.lat!=null?[[a.lat,a.lon]]:pins(a))+'<p class="mini">'+esc(a.area)+' ／ 点は地域・発見地などの目安。現在の地形を使用。分布の境界を示すものではありません。地図 © Natural Earth（パブリックドメイン）</p>';
function metricClips(a){
 const lines=solo[a.name].flatMap(r=>r[1].split(/[。！？]/)).filter(t=>!a.kmh&&/時速[0-9]/.test(t)||!a.life&&/寿命.{0,15}[0-9].{0,8}(年|歳)/.test(t));return lines.length?'<div class="hintx"><b>読みものにある数値の例</b><p>'+esc(lines.join('。'))+'。</p><small>元資料の記述。飛び方や飼育条件で変わるためランキング外です。</small></div>':''
}
const fields=[['名前の由来・別名',/名前|和名|別名|由来|呼ばれ/],['歯・骨・視力・聴力・嗅覚・体温',/歯|きば|牙|骨|視力|聴力|嗅覚|目は|耳は|ひげ|体温|におい/],['活動時間・睡眠・行動範囲',/日中|昼|夜|朝|眠|寝|行動範囲|なわばり|移動|行動圏/],['繁殖・妊娠・出産数・出生時の重さ・子育て',/妊娠|卵|生まれ|出産|育て|赤ちゃん|ヒナ|ひな|繁殖/],['好物・食事量・捕まえ方',/好物|狩り|食べ|獲物|捕まえ|えさ|エサ/],['天敵・防御・特殊能力',/天敵|かくれ|逃げ|守る|毒|襲われ|得意|能力/],['社会性・コミュニケーション',/合図|鳴き|会話|家族|群れ|伝え|なかまと/],['知能・学習・道具',/道具|学習|記憶|覚え|賢|知能|知恵/],['進化・近縁種',/進化|祖先|近縁|親せき|仲間|なかま/],['生息数・推移・減少の原因',/個体数|生息数|減っ|減少|増え|絶滅|開発|保護/],['人間との関係・歴史・文化',/昔|歴史|文化|物語|人間|人々|人びと|伝説|時代/],['研究・未解明のこと',/研究|調査|発見|わかってい|謎|なぞ|不思議/]];
const observe=a=>a.tip||({m:'耳と鼻先に注目。何かを見つけたとき、最初に動くのはどこ？',b:'くちばしと足の形を描いてみよう。食べるとき、どこを使う？',r:'うろこの並び方や、体を休める場所を見よう。',a:'水の中と陸での姿勢や足の動きを比べよう。',f:'曲がるとき、どのひれを動かしているかな？',i:'体をいくつの部分に分けられる？ 移動のしかたを観察しよう。'})[a.cls]||'同じ科の生き物と、模様や形の違いを比べよう。';
function extraDetails(a){
 const ps=[a.desc,a.fact,...solo[a.name].map(r=>r[1])].flatMap(x=>x.match(/[^。！？]+[。！？]?/g)||[]);
 const data=infoBooks[a.id],relative=A.filter(x=>x!==a&&x.g===a.g);
 return taxLink(a)+'<h3>'+a.en+'</h3>'+metricClips(a)+'<p>'+classes[a.cls]+' ／ '+groups[a.g][0]+' ／ '+a.sci.split(' ')[0]+' 属</p>'+mapOf(a)+(data?'<div class="tip">'+data[1]+' '+link(refs[data[0]],'San Diego Zoo')+'</div>':'')+(a.numTxt?'<p>'+a.numTxt+' '+link(a.numSrc,'数値の出典')+'</p>':'')+'<h3>読みものをテーマ別に見る</h3><p class="mini">元の解説から関連語で文章を自動抽出。空欄は追加調査が必要な項目です。</p>'+fields.map(([title,re])=>{const txt=ps.filter(s=>re.test(s)).slice(0,2).join('');return '<details><summary>'+title+(txt?'':'　−')+'</summary><p>'+esc(txt||'該当する記述が見つかりません。')+'</p></details>'}).join('')+'<h3>似た動物の見分け方</h3>'+(pairsHTML(a)||'同じグループの動物と形や食べものを比べよう。')+row(...relative.slice(0,4).map(x=>jumpA(x)))+'<p>'+link('https://www.gbif.org/species/search?q='+encodeURIComponent(a.sci),'GBIFで分類と記録を見る')+'　'+link('https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(a.sci),'論文検索')+'</p>'+jump('science');
}

const notesX=a=>row(act('log',icon('eye')+'観察を記録',a.id,'pill'),act('later','次に見たい',keyFor(a),'pill',memo.later.includes(keyFor(a))),act('photo','写真を見る',a.id),voices[a.id]?act('audio','声を聞く',a.id):'')+'<div class="hintx"><b>観察のポイント</b>　'+observe(a)+'</div>';
const storyTools=k=>row(act('saveit','しおり',k,'pill',memo.saved.includes(k)),act('readit','読んだ',k,'pill',memo.read.includes(k)),act('ruby','ふりがな','', 'pill',memo.fur),act('speak','読み上げ ／ 停止'));
const spellings=Object.assign({},kana,{'絶滅':'ぜつめつ','図鑑':'ずかん','化石':'かせき','深海':'しんかい','古代':'こだい','生物':'せいぶつ','有袋類':'ゆうたいるい','触腕':'しょくわん','水深':'すいしん','動物':'どうぶつ','角':'つの','体長':'たいちょう','哺乳類':'ほにゅうるい','捕食者':'ほしょくしゃ','分布':'ぶんぷ','時代':'じだい','研究':'けんきゅう','生態':'せいたい','恐竜':'きょうりゅう','鳥':'とり','骨':'ほね','食':'しょく','目':'め','水':'みず','毛':'け','尾':'お','指':'ゆび','形':'かたち','南':'みなみ','北':'きた','海':'うみ'});
function ruby(root){
 if(!root)return;
 root.querySelectorAll('ruby').forEach(r=>r.replaceWith(r.firstChild.textContent));
 if(!memo.fur)return;root.normalize();
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let n;
 while(n=walk.nextNode())if(!n.parentElement.closest('button,svg,a,option,select,small,em,textarea,ruby,audio')&&/[一-龠]/.test(n.data))nodes.push(n);
 nodes.forEach(n=>{const s=n.data;let out='';for(let i=0;i<s.length;){let part='';if(/[一-龠]/.test(s[i]))for(let j=Math.min(10,s.length-i);j>0;j--){const w=s.slice(i,i+j);if(Object.hasOwn(spellings,w)){part=w;break}}
 if(!part){out+=esc(s[i++]);continue}out+='<ruby>'+esc(part)+'<rt>'+esc(spellings[part])+'</rt></ruby>';i+=part.length}
 const frag=document.createElement('span');frag.innerHTML=out;n.replaceWith(...frag.childNodes)});
}
function speak(root){
 if(!window.speechSynthesis)return toast('この端末は読み上げに対応していません');
 const ss=window.speechSynthesis;if(ss.speaking||ss.pending){ss.cancel();return}
 const txt=root.cloneNode(true);txt.querySelectorAll('rt,button,a,svg,small,details:not([open])').forEach(n=>n.remove());
 const chunks=txt.textContent.match(/[^。！？\n]{1,160}[。！？]?/g)||[];
 chunks.forEach(t=>{let u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=.93;ss.speak(u)});
}
for(const el of [dialog,sheet])el.addEventListener('close',()=>{window.speechSynthesis?.cancel();el.querySelectorAll('audio').forEach(v=>v.pause())});
function articleLink(k){let [type,id]=k.split('/');let n=type==='news'?journal[+id]?.[2]:type==='group'?groups[id]?.[0]:dict[id]?.name;return n?act('storyx',esc(n),k):''}
function storyOpen(k){const [type,id]=k.split('/');if(type==='news')return showArticle(+id);if(type==='group')return enterEntry(A.find(x=>x.g===id).id,'group');enterEntry(id,'story')}
function enterEntry(id,tab='about'){
 const a=dict[id];if(!a)return;
 if(sheet.open)sheet.close();if(by[id])return openDetail(id,tab);
 if(dialog.open)closeDetail();
 put(memo.opened,keyFor(a));commit();
 const others=indexData.filter(b=>b.family===a.family&&a!==b).slice(0,6);
 sheetOpen(esc(a.name),`<div class="extrahead sh${a.kind}">${art(a)}<div>${a.en||a.cls}<br><i>${esc(a.sci)}</i></div></div>
 ${row(act('exstar','♡ お気に入り',id,'pill',liked(a)),a.main?jumpA(by[a.main],'元の図鑑へ'):jump(a.kind))}
 ${a.kind==='all'?'<h3>分類と名前</h3><p>'+esc([a.cls,a.ord,a.family].filter(Boolean).join(' ／ '))+'</p><p class="mini">名前を調べるための索引です。個別の解説・挿絵は未収録です。</p>'+sourceOf(a)+taxLink(a)+notesX(a)+(others.length?'<h3>同じ科を探す</h3>'+row(...others.map(x=>jumpA(x))):''):`<div class="speechx"><h3>${esc(a.heading)}</h3><p><b>${esc(a.area)}</b></p><p>${esc(a.desc)}</p></div>${storyTools('sp/'+id)}${notesX(a)}${mapOf(a)}${pairsHTML(a)}${sourceOf(a)}<p class="mini">絵は特徴を表すイメージです。復元した姿や色には推定が含まれます。</p>${row(act('test','この図鑑のクイズ',a.kind),act('entry','次を読む →',sps[Math.floor(a.i/12)*12+(a.i+1)%12].id))}`}
 <div id="mediaX"></div>`);ruby(sheet.querySelector('.speechx'));
}
const oldInfo=info;info=k=>{oldInfo(k);if(k==='about'||k==='offline'){const box=sheet.querySelector('.sheet-content');box.insertAdjacentHTML('afterbegin','<h3>総合版の使い方</h3><p>4つの図鑑と総合索引をトップから選べます。スマホでは「マイ図鑑」の列を横に動かすと、鳴き声や研究にも進めます。</p><p>見た生き物を開き「観察を記録」を押すと、写真やメモが残せます。「マイ図鑑」でバックアップを保存できます。ファイル名や保存先、ブラウザが変わると、以前の記録を読み込めない場合があります。</p><h3>通信と資料について</h3><p>新着論文の確認は初期設定でオンです。アプリを開いている間に、7つの公開学名で Europe PMC を検索します。「発見と研究」の下部で停止できます。観察メモや保存写真は送信しません。</p><p>写真と鳴き声の出典は個別に表示しています。追加の図鑑イラストはAIで描いたイメージです。ふりがなは自動で補っています。地図の点は地域を把握するための目安です。</p>')}};
const oldProfileBody=profileBody,oldProfile=profile,oldFav=refreshFav;
profileBody=a=>{if(detailTab==='plus')return extraDetails(a);
 if(detailTab==='places')return notesX(a)+oldProfileBody(a)+row(...facilities(a).map(([id])=>act('facility',esc(fac[id][0]),id)));
 const text=oldProfileBody(a);if(detailTab!=='about')return storyTools(detailTab==='group'?'group/'+a.g:'solo/'+a.id)+text+act('test','読みもの復習','story');
 const sibling=sps.find(x=>x.main===a.id);return row(act('ruby','ふりがな','', 'pill',memo.fur),act('speak','読み上げ ／ 停止'),sibling?jumpA(sibling,shelves[sibling.kind]+'へ'):'')+text.replace('<p class="desc">',notesX(a)+'<div id="mediaX"></div><p class="desc">')+(a.numTxt?'<p>'+a.numTxt+' '+link(a.numSrc,'数値の条件')+'</p>':'')};
profile=(id,tab='about')=>{oldProfile(id,tab);put(memo.opened,id);commit();dialog.querySelector('.identity em').insertAdjacentHTML('afterend','<small>'+esc(by[id].en)+'</small>');ruby(dialog.querySelector('.detail-content'));if(page==='mine')renderMine()};
refreshFav=(id,key)=>{oldFav(id,key);if(page==='mine')renderMine();if(page==='zoo')facilityList()};
function mediaBox(id){const root=sheet.open?sheet:dialog;let box=root.querySelector('#mediaX');if(!box)return;root.querySelector('.identity .animal,.extrahead .cut')?.setAttribute('hidden','');let a=dict[id],key=keyFor(a),p=photos[key],custom=memo.logs.find(x=>x.id===key&&x.img);
 box.innerHTML=`<div class="mediawrap">${row(act('ill','イラストに戻る',id))}${custom?'<img src="'+esc(custom.img)+'" alt="自分の観察写真">':''}${p?'<img src="'+p[0]+'" alt="'+esc(a.name)+'の参考写真">'+link(p[1],'参考写真 ／ Unsplash'):''}<div id="wikiBox"></div></div>`;
 if(!p&&!custom)wiki(a,box.querySelector('#wikiBox'));box.scrollIntoView({block:'nearest'});
}
async function wiki(a,box){
 const ui=link('https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search='+encodeURIComponent(a.sci),'Commonsで画像を探す');
 box.innerHTML='<p>画像を探しています…</p>'+ui;
 try{let res=await fetch('https://en.wikipedia.org/w/api.php?origin=*&action=query&format=json&redirects=1&prop=pageimages&pithumbsize=640&titles='+encodeURIComponent(a.sci),{signal:AbortSignal.timeout(8500),credentials:'omit'});let data=Object.values((await res.json()).query.pages)[0],url=new URL(data.thumbnail.source);if(url.hostname!=='upload.wikimedia.org'||url.protocol!=='https:')throw Error();
 box.innerHTML='<img src="'+esc(url.href)+'" alt="参考画像"><small>学名に対応する記事の代表画像。標本や復元図を含みます。</small>'+link('https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(data.pageimage),'作者・利用条件')+'　'+ui;
 }catch{box.innerHTML='<p>外部画像を取得できませんでした。自分の観察写真も表示できます。</p>'+ui}
}
let todayID=pickDay().id;
const atlasNav=()=>shelfBar()+'<div class="entrybar">'+act('entry',icon('time')+'今日の一種　'+dict[todayID].name,todayID,'todaybtn')+toolsBar()+'</div>';
const oldCatalog=catalog,oldHeader=showHeader;
showHeader=()=>{oldHeader();$('fav-count').textContent=fav.size+memo.star.length};
catalog=(reset=true)=>{oldCatalog(reset);const favPage=page==='fav';$('atlasNav').innerHTML=favPage?'':atlasNav();
 const other=favPage?[...sps.filter(a=>!a.main),...indexData].filter(liked):[...sps,...indexData];
 const w=words(filter.q),matched=other.filter(a=>w.every(x=>norm([a.name,a.sci,a.heading,a.desc,a.area,a.family,a.en].join(' ')).includes(x)));
 $('cross').innerHTML=(w.length||favPage)&&matched.length?'<div class="hintx"><b>ほかの図鑑・索引も含めて　'+matched.length+'件</b>'+row(...matched.slice(0,6).map(x=>jumpA(x)),matched.length>6?act('morehits','ほかの結果を見る',favPage?'fav':'all'):'')+'</div>':'';
 if(!results.length&&matched.length&&(w.length||favPage))$('cards').innerHTML='';};
const oldReading=reading,oldCompare=compare,oldQuiz=quiz,oldSwitch=switchView;
reading=()=>{oldReading();$('yomu').insertAdjacentHTML('afterbegin',row(jump('science','12テーマの特集・研究'),jump('mine','しおり・読了記録'),act('test','読みもの復習','story')))};
compare=()=>{oldCompare();$('kuraberu').insertAdjacentHTML('afterbegin','<details class="twinpanel"><summary>似た動物の見分け方　'+twin.length+'組</summary>'+pairsHTML()+'</details>')};
const labels={lost:'絶滅動物',fossil:'古代生物',abyss:'深海生物',sound:'鳴き声',foot:'足跡',baby:'赤ちゃん写真',zoom:'拡大写真',map:'世界地図',true:'○ ×',rank:'ランキング',story:'読みもの復習',science:'研究と発見',fav:'お気に入り限定',zoo:'施設限定',wrong:'苦手克服',level1:'初級',level2:'中級',level3:'上級',level4:'超難問'};
quiz=()=>{oldQuiz();if(!game)$('quiz').insertAdjacentHTML('afterbegin','<div class="qextra"><h2>テーマと検定を選ぶ</h2>'+row(...Object.entries(labels).map(([k,v])=>act('test',v+(k==='wrong'?' '+memo.wrong.length+'問':''),k,'pill'+(k.startsWith('level')?' lv':''))))+'</div>')};
Object.entries(desk).forEach(([k,v])=>tabs[k]=['book',v]);
let term='',kind='',limit=60,starOnly=false,selectedPlace='',zooFilter='',zooMode='all',selectedRegion=0,subject='',arena;
function renderShelf(k){
 const these=sps.filter(a=>a.kind===k);
 $('addon').innerHTML=shelfBar()+'<div class="shead"><div><small>特集図鑑　／　12項目</small><h1>'+shelves[k]+'</h1><p>'+({lost:'最後の記録から、姿を消した理由をたどろう。',fossil:'陸を歩いた恐竜から、海を泳いだ爬虫類まで。',abyss:'暗い海を生き抜く、目と光と体のひみつ。'})[k]+'</p></div>'+act('test','クイズに挑戦',k,'primary')+'</div><div class="collections">'+these.map(a=>act('entry','<div class="sh'+k+'">'+art(a)+'</div><b>'+a.name+'</b><small>'+a.heading+'</small>',a.id,'focuscard')).join('')+'</div>'+toolsBar();
}
function renderAll(){
 $('addon').innerHTML='<h1>総合索引</h1><p>解説付き '+full.length+'項目（重複を除く）と、和名・学名・分類の索引 '+indexData.length+'項目。種・亜種・属・分類群を含みます。</p><input class="textbox" type="search" id="allq" value="'+esc(term)+'" placeholder="和名・英名・学名・科名で探す">'+row(...['','解説付き',...new Set(indexData.map(x=>x.cls))].map(k=>act('kind',k||'すべて',k,'pill',kind===k&&!starOnly)),act('morehits','お気に入り','fav','pill',starOnly))+'<div id="found"></div>';indexList();
}
function indexList(){
 const q=words(term),r=indexAll.filter(a=>(!starOnly||liked(a))&&(!kind||(kind==='解説付き'?a.kind!=='all':(classes[a.cls]||a.cls)===kind))&&q.every(w=>norm([a.name,a.sci,a.en,a.ord,a.family,a.heading,a.area,a.desc].join(' ')).includes(w)));
 $('found').innerHTML='<p>'+r.length+'件</p>'+miniList(r.slice(0,limit),'該当する名前がありません。')+(r.length>limit?act('inc','さらに60件'):'');
}
const facOpts=(v,blank='指定なし')=>'<option value="">'+blank+'</option>'+Object.entries(fac).sort((a,b)=>a[1][1].localeCompare(b[1][1],'ja')).map(([id,[n,p]])=>'<option value="'+id+'"'+selected(v,id)+'>'+esc(p+' ／ '+n)+'</option>').join('');
const zooPool=()=>recommended.filter(a=>facilities(a).some(([id])=>id===selectedPlace));
function renderZoo(){
 $('addon').innerHTML='<h1>動物園・水族館</h1><p>元の図鑑の飼育情報から探します。展示の有無はお出かけ前に施設へご確認ください。</p><select aria-label="施設を選ぶ" class="textbox" id="zchoose">'+facOpts(selectedPlace,'施設を選んでください')+'</select><div id="zone"></div>';facilityList()
}
function facilityList(){
 if(!$('zone'))return;
 if(!selectedPlace){$('zone').innerHTML='<input id="findz" class="textbox" type="search" placeholder="都道府県・施設名で探す" value="'+esc(zooFilter)+'"><div id="施設"></div>';placeNames();return}
 const pool=zooPool(),v=memo.visits.filter(x=>x.place===selectedPlace),tod=v.some(r=>r.date===datestr()),list=pool.filter(a=>zooMode==='all'||(zooMode==='want'?memo.later.includes(a.id):zooMode==='never'?!viewed(a):memo.logs.some(x=>x.id===a.id&&x.place===selectedPlace)));
 $('zone').innerHTML='<div class="hintx"><h2>'+esc(fac[selectedPlace][0])+'</h2><p>訪問 '+v.length+'日　・　この施設の登録 '+pool.length+'種</p>'+row(act('visit',tod?'本日訪問済み':'今日の訪問を記録',selectedPlace,'pill',tod),act('test','この施設でクイズ','zoo'),act('facility','施設を変更',''))+'<small>'+v.map(x=>esc(x.date)).join('　')+'</small></div>'+row(...Object.entries({all:'すべて',never:'まだ見ていない',want:'次に見たい',here:'ここで観察済み'}).map(([k,t])=>act('zm',t,k,'pill',k===zooMode)))+miniList(list,'条件に当てはまる動物はいません。');
}
function placeNames(){const q=words(zooFilter);$('施設').innerHTML=row(...Object.entries(fac).filter(([k,r])=>q.every(w=>norm(r.join(' ')).includes(w))).map(([k,[n,p]])=>act('facility',esc(p+'・'+n),k)))}
function visit(place,date){if(place&&!memo.visits.some(r=>r.place===place&&r.date===date))memo.visits.push({place,date})}
function logForm(id){
 const a=dict[id],typ=['lost','fossil'].includes(a.kind)||a.st==='EX'?'標本・復元展示':'生きた姿';
 sheetOpen('観察を記録',`<form id="observeform" data-id="${id}"><h3>${esc(a.name)}</h3><p>${observe(a)}</p><label>見た日<input class="textbox" required type="date" id="dayx" max="${datestr()}" value="${datestr()}"></label><label>見たもの<select id="objx" class="textbox">${['生きた姿','標本・復元展示','写真・映像','足跡・鳴き声'].filter(t=>typ!=='標本・復元展示'||t!=='生きた姿').map(t=>'<option'+selected(typ,t)+'>'+t+'</option>').join('')}</select></label><label>動物園・水族館<select id="placex" class="textbox">${facOpts(page==='zoo'?selectedPlace:'','施設外・その他')}</select></label><label>自由記入の場所<input class="textbox" maxlength="90" id="wherex" placeholder="博物館や近くの公園など"></label><label>観察メモ<textarea class="textbox" id="notex" rows="3" maxlength="1000" placeholder="見つけたこと、ふしぎに思ったこと"></textarea></label><label>写真を追加<input id="imgx" class="textbox" type="file" accept="image/*"></label><small>写真は縮小してこのブラウザ内に保存します。</small><p role="alert" id="errx"></p><button class="primary">観察を保存</button></form>`);
}
async function photoFile(f){
 if(!f)return '';const bitmap=await createImageBitmap(f),c=document.createElement('canvas'),r=Math.min(1,720/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,bitmap.width*r);c.height=Math.max(1,bitmap.height*r);c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();return c.toDataURL('image/jpeg',.73);
}
document.addEventListener('submit',async e=>{if(e.target.id!=='observeform')return;e.preventDefault();let form=e.target,btn=form.querySelector('.primary'),id=keyFor(dict[form.dataset.id]),place=$('placex').value,date=$('dayx').value;
 const rec={id,place,date,what:$('objx').value,note:$('notex').value,where:$('wherex').value};btn.disabled=true;
 try{rec.img=await photoFile($('imgx').files[0]);if(!form.isConnected||!sheet.open)return;const prior=JSON.stringify(memo);memo.logs.unshift(rec);visit(place,date);if(rec.what==='生きた姿'||rec.what==='標本・復元展示'){if(!by[id])put(memo.viewed,id);memo.later=memo.later.filter(x=>x!==id)}
 if(!commit()){memo=JSON.parse(prior);throw Error('容量が足りません。写真を外してもう一度お試しください。')}
 if(by[id]&&rec.what==='生きた姿'&&!seen.has(id))refreshFav(id,'seen');
 sheet.close();if(dialog.open)profile(animalId,detailTab);if(page==='mine')renderMine();if(page==='zoo')facilityList();toast('観察を保存しました');
 }catch(err){form.querySelector('#errx').textContent=err.message.startsWith('容量')?err.message:'写真を読み込めませんでした。JPEGまたはPNGでお試しください。'}finally{btn.disabled=false}});

const medals=()=>[['図鑑の旅人',memo.opened.length>=10,'10項目ひらく'],['読書家',memo.read.length>=5,'5本読了'],['観察名人',memo.logs.length>=3,'3件記録'],['園めぐり',new Set(memo.visits.map(x=>x.place)).size>=2,'2施設訪問'],['クイズ博士',memo.hits>=20,'20問正解'],...Object.keys(shelves).map(k=>[labels[k]+'研究員',sps.filter(a=>a.kind===k).every(a=>memo.opened.includes(keyFor(a))),'12項目ひらく']),...['level1','level2','level3','level4'].map(k=>[labels[k]+'合格',memo.won.includes(k),'検定で8問以上正解'])];
function progress(title,x,y){return '<div><b>'+title+'</b><strong>'+Math.round(x*100/y)+'%</strong><progress max="'+y+'" value="'+x+'"></progress><small>'+x+' / '+y+'</small></div>'}
function renderMine(){
 const books=[...memo.saved],finished=memo.read,trophies=medals();
 $('addon').innerHTML='<div class="shead"><h1>マイ図鑑</h1>'+row(jump('zoo'),act('test','苦手を復習 '+memo.wrong.length+'問','wrong'))+'</div><div class="statsx">'+progress('解説をひらいた',full.filter(a=>memo.opened.includes(a.id)).length,full.length)+progress('見たことがある',seen.size,A.length)+progress('読みもの読了',finished.length,A.length+Object.keys(groups).length+sps.length+journal.length)+progress('獲得した称号',trophies.filter(t=>t[1]).length,trophies.length)+'</div><h2>称号とクイズ</h2><p>正解 '+memo.hits+' / '+memo.attempts+'問　・　訪問 '+memo.visits.length+'施設日</p><div class="medalrow">'+trophies.map(([n,yes,t])=>'<span class="'+(yes?'got':'')+'">'+(yes?'★ ':'☆ ')+n+'<small>'+t+'</small></span>').join('')+'</div><h2>しおり</h2>'+row(...books.map(articleLink),books.length?'':jump('yomu','読みものを探す'))+'<details><summary>読み終わったもの　'+finished.length+'本</summary>'+row(...finished.map(articleLink))+'</details><h2>次に見たい</h2>'+miniList(memo.later.map(id=>dict[id]))+'<h2>観察ノート</h2>'+row(jump('zukan','図鑑から記録する'),act('seenlist','見たことがある動物'))+'<div class="loggrid">'+memo.logs.map((r,i)=>'<article>'+(r.img?'<img loading="lazy" alt="観察写真" src="'+esc(r.img)+'">':'')+'<div><b>'+esc(r.date)+'　'+esc(r.what)+'</b><p>'+esc([fac[r.place]?.[0],r.where].filter(Boolean).join(' ／ '))+'</p><p class="pre">'+esc(r.note)+'</p>'+row(jumpA(dict[r.id]),act('remove','この記録を削除',i))+'</div></article>').join('')+'</div><h2>端末とバックアップ</h2><p>このブラウザ内に保存します。空き容量が足りない場合は写真を外して保存してください。端末やファイルを変える前に、写真とメモを含むバックアップを保存してください。復元すると現在のデータが置き換わります。</p>'+row(act('export','バックアップを保存'),act('import','ファイルから復元'),act('ruby','ふりがな（自動）','','pill',memo.fur),act('textsize','文字を大きく','','pill',memo.zoom))+'<input id="restore" type="file" accept=".json" hidden><p class="mini">自動のふりがなは一部の漢字に対応しています。固有名詞や読み方が異なる場合があります。観察ノートを削除しても、訪問日と「見たことがある」の記録は残ります。</p>';
}
function exportNow(){
 const out={format:'atlas1',memo,fav:[...fav],seen:[...seen],best:Object.fromEntries(Object.keys(topics).map(k=>[k,load('best-'+k,0)]))};
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='どうぶつ図鑑_'+datestr()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function restoreNow(raw){
 let x=JSON.parse(raw),valid=id=>typeof id==='string'&&Object.hasOwn(dict,id);
 if(x?.format!=='atlas1'||![x.fav,x.seen].every(r=>Array.isArray(r)&&r.every(id=>valid(id)&&Object.hasOwn(by,id))))throw Error();
 const next=initState();for(const k of Object.keys(next)){let v=x.memo[k];if(Array.isArray(next[k])?!Array.isArray(v):typeof next[k]!==typeof v)throw Error();next[k]=v}
 if(!['opened','star','viewed','later'].every(k=>next[k].every(valid))||!['saved','read'].every(k=>next[k].every(x=>typeof x==='string'&&/^(solo|sp|group|news)\/[\w-]+$/.test(x)&&articleLink(x)))||!next.logs.every(r=>valid(r.id)&&(!r.img||/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(r.img)))||!next.wrong.every(q=>typeof q.q==='string'&&Array.isArray(q.opt)&&q.opt.every(v=>typeof v==='string')&&q.opt.includes(q.ans)&&(!q.id||valid(q.id)))||!next.visits.every(r=>Object.hasOwn(fac,r.place)&&typeof r.date==='string'))throw Error();
 next.papers=[];next.stamp='';
 sheetOpen('バックアップを復元','<p>写真・観察 '+next.logs.length+'件、お気に入り '+(x.fav.length+next.star.length)+'件を復元します。今の記録を上書きします。</p>'+act('confirmrestore','置き換えて復元','','primary'));
 sheet.querySelector('[data-do="confirmrestore"]').onclick=()=>{let old=memo;memo=next;if(!commit()){memo=old;return toast('容量が足りませんでした')}save('fav',x.fav);save('seen',x.seen);for(let k in topics)save('best-'+k,Number(x.best?.[k])||0);location.reload()}
}
const oldNews=updates[0].items;
updates[0].items=[['動物のイラスト','331種を写実的な図版に変更しました。動物の詳細画面で絵を押すと拡大できます。','zukan','絵を見る'],['特集図鑑','絶滅動物・古代生物・深海生物の36項目を追加しました。','lost','特集へ'],['研究と発見','12テーマの読みものと復習問題を追加しました。','science','読む'],['マイ図鑑','観察写真・メモ・しおり・称号・バックアップに対応しました。','mine','マイ図鑑へ'],['クイズ','写真・鳴き声・足跡・地図・検定などを追加しました。','quiz','クイズへ'],...oldNews];
document.querySelector('.newsTitle').textContent='動物331種のイラストをリニューアル';
function showArticle(i){const [date,topic,title,txt,q,ans,no,src,id]=journal[i];const rel=/^\d+$/.test(id)?sps[+id]:by[id]||byName(id);
 sheetOpen('発見と研究',`<small>${date}　／　${topic}</small><div class="speechx"><h2>${title}</h2><p>${txt}</p></div>${storyTools('news/'+i)}${link(refs[src]||src,'研究・解説の出典')}${row(act('checkstory','この話のクイズ',i,'primary'),rel?jumpA(rel,'関連する図鑑へ'):'')}<div id="underq"></div>`);ruby(sheet.querySelector('.speechx'))}
const paperQuery=['Panthera leo','Loxodonta africana','Ailuropoda melanoleuca','Panthera tigris','Architeuthis dux','Tyrannosaurus rex','Raphus cucullatus'];
const paperAnimal=t=>full.find(a=>paperQuery.includes(a.sci)&&t.toLowerCase().includes(a.sci.toLowerCase()));
async function newPapers(force=false){
 if(!force&&(!memo.sync||memo.stamp===datestr()))return;
 if($('lastx'))$('lastx').textContent='論文を確認しています…';
 try{let q='('+paperQuery.map(n=>'TITLE:"'+n+'"').join(' OR ')+') AND HAS_ABSTRACT:Y';
 let r=await fetch('https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=30&sort_date=y&query='+encodeURIComponent(q),{signal:AbortSignal.timeout(15000),credentials:'omit'});
 if(!r.ok)throw Error();let items=(await r.json()).resultList.result.filter(x=>x.id&&x.title&&paperAnimal(x.title)).map(x=>({t:x.title.replace(/<[^>]+>|&lt;.*?&gt;/g,'').replaceAll('&amp;','&').slice(0,340),d:x.firstPublicationDate||x.pubYear,s:x.source,id:x.id,j:x.journalTitle||'',author:x.authorString?.split(',')[0]||''}));
 if(!items.length)throw Error();memo.papers=Array.from(new Map([...items,...memo.papers].map(p=>[p.s+'-'+p.id,p])).values()).slice(0,40);memo.stamp=datestr();commit();if(page==='science'&&!subject)redraw();else if($('lastx'))$('lastx').textContent='最終取得 '+memo.stamp;
 }catch{if($('lastx'))$('lastx').textContent='接続できませんでした。収録済みの記事は引き続き読めます。'}
}
function showResearch(){
 const papers=memo.papers.filter(p=>typeof p?.t==='string'&&paperAnimal(p.t));
 $('addon').innerHTML='<div class="shead"><div><small>フィールドノート　／　12テーマ</small><h1>発見と研究</h1></div>'+act('test','記事でクイズ','science','primary')+'</div><select class="textbox" id="themeSelect">'+optionList(Object.fromEntries([['','すべてのテーマ'],...journal.map(r=>[r[1],r[1]])]),subject)+'</select><div class="journal">'+journal.map(([d,k,t,x,q,c,w,src,id],i)=>{let a=/^\d+$/.test(id)?sps[+id]:by[id]||byName(id);return subject&&subject!==k?'':act('article','<small>'+d+'　／　'+k+'</small><b>'+t+'</b><div class="storyflex">'+art(a)+'<span>'+x.slice(0,65)+'…</span></div>',i,'articlebtn')}).join('')+'</div><h2>新着論文を探す</h2><p>Europe PMC から7つの学名を含む論文のタイトル・日付・リンクを取得し、学名クイズを作ります。研究の中身はリンク先で確認してください。自動確認はアプリを開いている間、1日1回です。</p>'+row(act('fetchpub','いま確認'),act('autosync','自動確認 '+(memo.sync?'オン':'オフ'),'','pill',memo.sync),papers.length?act('test','新着論文クイズ','paper'):'')+'<p id="lastx">'+(memo.stamp?'最終取得 '+esc(memo.stamp):'未取得')+'</p>'+papers.map((p,i)=>'<article class="hintx"><small>'+esc(p.d)+' ／ 学名で集めた研究メモ</small><h3>'+paperAnimal(p.t).name+'の研究</h3><p>'+esc(p.author?p.author+' ほかの論文。':'')+esc(p.j?'掲載誌は '+p.j+'。':'')+' 題名に登場する学名は '+esc(paperAnimal(p.t).sci)+' です。</p>'+link('https://europepmc.org/article/'+encodeURIComponent(p.s)+'/'+encodeURIComponent(p.id),p.t)+row(jumpA(paperAnimal(p.t),'図鑑を見る'),act('onepaper','この論文でクイズ',i))+'</article>').join('');
}
function showWorld(){
 const z=region[selectedRegion],r=full.filter(a=>zones(a).includes(z));
 $('addon').innerHTML='<div class="shead"><h1>世界分布マップ</h1>'+act('test','地図クイズ','map','primary')+'</div><div class="mapview">'+mapPic([z.slice(1,3)])+row(...region.map(([n],i)=>act('region',n,i,'pill',selectedRegion===i)))+'</div><p>本文の地域名から抽出した一覧です。点は代表地点です。絶滅動物はかつての生息地、古代生物は化石の産地などを含みます。地図 Natural Earth</p><h2>'+z[0]+'　'+r.length+'項目</h2>'+miniList(r)
}
function showSound(){$('addon').innerHTML='<div class="shead"><h1>鳴き声図鑑</h1>'+act('test','鳴き声クイズ','sound','primary')+'</div><p>再生には通信が必要です。音が出ないときは音源リンクから直接聞けます。</p><div class="journal">'+Object.keys(voices).map(id=>'<div class="articlebtn">'+shortCard(by[id])+soundOf(id)+'</div>').join('')+'</div>'}
switchView=(k,reset=false)=>{
 $('addon').hidden=!desk[k];document.querySelectorAll('audio').forEach(a=>a.pause());if(!desk[k]){$('addon').innerHTML='';return oldSwitch(k,reset)}
 if(dialog.open)dialog.close();if(sheet.open)sheet.close();page=k;showHeader();['catalog','yomu','quiz','kuraberu'].forEach(n=>$(n).hidden=true);document.title=desk[k]+' | どうぶつ図鑑';
 if(shelves[k])renderShelf(k);else ({mine:renderMine,world:showWorld,science:showResearch,sound:showSound,zoo:renderZoo,all:renderAll,exam:renderGame})[k]();
 $('addon').insertAdjacentHTML('afterbegin','<div class="crumb">'+jump('zukan','← 図鑑トップ')+(k==='exam'?jump('quiz','クイズ一覧'):jump('mine'))+'</div>');
};

document.addEventListener('play',e=>{if(e.target.tagName==='AUDIO')document.querySelectorAll('audio').forEach(n=>{if(n!==e.target)n.pause()})},true);
const foots=[
 ['イエネコ','<path d="M22 69Q24 57 37 52Q50 34 63 52Q76 57 78 69C82 91 61 79 50 82C36 79 18 92 22 69Z"/><ellipse cx="18" cy="42" rx="9" ry="13" transform="rotate(-22 18 42)"/><ellipse cx="37" cy="25" rx="9" ry="14"/><ellipse cx="61" cy="24" rx="9" ry="14"/><ellipse cx="81" cy="41" rx="9" ry="13" transform="rotate(23 81 41)"/>','丸い肉球と4本の指。歩くときはふつう爪の跡が残らない。'],
 ['ウマ','<path fill-rule="evenodd" d="M19 88Q-3 6 50 8Q103 6 81 88L63 81 50 51 37 81Z M29 69Q15 20 50 19Q85 20 71 69L50 41Z"/>','大きなひづめが1つ。'],
 ['ニホンジカ','<path d="M46 9Q10 36 17 76Q25 97 44 77Q47 57 46 9ZM54 9Q90 36 83 76Q75 97 56 77Q53 57 54 9Z"/>','先のとがった左右2つのひづめ。'],
 ['マガモ','<path d="M50 9L66 49 92 25 82 73 54 83 51 93 46 84 17 74 8 25 35 49Z"/>','前の3本の指を水かきがつなぐ。'],
 ['ダチョウ','<path d="M33 5Q22 34 28 66Q33 96 46 89Q59 87 55 68L50 26Z M77 31Q52 46 61 74Q81 70 77 31Z"/>','2本の指。とくに内側の指が大きい。']];
const answerText=(q,i)=>q.opt[i];
function mark(q,i){
 let ok=answerText(q,i)===q.ans;memo.attempts++;if(ok)memo.hits++;
 memo.wrong=memo.wrong.filter(b=>b.q!==q.q||b.ans!==q.ans||b.id!==q.id);if(!ok)memo.wrong.unshift(q);
 memo.wrong=memo.wrong.slice(0,150);commit()
}
function oldAnswer(q,i){const a=by[q.animal],type=q.type;let opt=q.options.map(x=>type==='food'?x:by[x].name);
 mark({id:a.id,q:asks[type]+(type==='fact'?' '+a.fact.replaceAll(a.name,'この動物'):type==='food'?' '+a.name:''),ans:opt[q.answer],opt,why:names[type]?q.options.map(x=>by[x].name+' '+fmt(by[x],type)).join(' ／ '):a.fact,vis:type==='sil'?'sil':''},i)}
function optionsFor(a,pool,key='name'){if(pool.length<2)pool=full;return shuffle([a,...shuffle(pool.filter(x=>x.id!==a.id&&x[key]!==a[key])).slice(0,3)].map(b=>b[key]))}
const newsQ=i=>{let [date,k,t,txt,q,ans,no]=journal[i];return {q,opt:shuffle([ans,no]),ans,why:txt,article:i}};
function buildRound(k){
 if(k==='wrong')return shuffle(memo.wrong).slice(0,10);
 if(k==='science')return shuffle(journal.map((_,i)=>newsQ(i))).slice(0,10);
 if(k==='paper')return memo.papers.filter(p=>p?.t&&paperAnimal(p.t)).map(p=>{let a=paperAnimal(p.t);return {id:a.id,q:'この論文の学名はどの生き物？ '+a.sci,ans:a.name,opt:optionsFor(a,full),why:p.t}}).slice(0,10);
 let pool=full;
 if(shelves[k])pool=sps.filter(a=>a.kind===k);
 else if(k==='zoo')pool=zooPool();
 else if(k==='fav')pool=indexAll.filter(liked);
 else if(k==='foot')pool=foots.map(([n])=>byName(n));
 else if(k==='sound')pool=Object.keys(voices).map(id=>by[id]);
 else if(['baby','zoom'].includes(k))pool=Object.keys(photos).filter(id=>id.startsWith('baby-')===(k==='baby')).map(id=>by[id.replace('baby-','')]);
 else if(k==='map')pool=A.filter(a=>zones(a).length===1&&!/世界|海|洋|極|広い/.test(a.area));
 else if(k==='story'){const read=memo.read.filter(s=>s.startsWith('solo/')).map(s=>by[s.slice(5)]);pool=read.length?read:A}
 else if(k==='level1')pool=recommended.slice(0,30);
 else if(['true','rank','level2','level3'].includes(k))pool=A;
 return shuffle(pool).slice(0,10).map((a,n)=>{
 const q={id:a.id,q:'この生き物の名前は？',opt:optionsFor(a,pool.length>=4?pool:full),ans:a.name,why:a.desc||[a.family,a.sci].join(' ／ '),vis:''};
 if(k==='level1')q.vis='ill';
 else if(k==='level2'){q.q='この英語名は？ '+a.en;q.why=a.name+' ／ '+a.en+'。'+a.desc}
 else if(k==='level3'||k==='story'){q.q='この読みものの主役は？ '+solo[a.name][0][1].replaceAll(a.name,'この動物').slice(0,110)+'…';q.why=solo[a.name][0][1];if(k==='level3')q.opt=optionsFor(a,A.filter(b=>b.cls===a.cls))}
 else if(k==='level4'){q.q='学名から選ぼう　'+a.sci;let similar=full.filter(b=>b.g&&b.g===a.g||a.kind!=='zukan'&&a.kind===b.kind);q.opt=optionsFor(a,similar.length>=4?similar:full)}
 else if(k==='map'){let r=zones(a)[0];q.vis='map';q.q='この動物の分布の目安は？ '+a.name;q.ans=r[0];q.opt=shuffle([r,...shuffle(region.filter(z=>z!==r)).slice(0,3)]).map(r=>r[0]);q.why='図鑑の分布　'+a.area}
 else if(k==='true'){let yes=Math.random()<.5,cls=yes?a.cls:rand(Object.keys(classes).filter(c=>c!==a.cls));q.q=a.name+'はこの図鑑の「'+classes[cls]+'」に入る。';q.ans=yes?'○':'×';q.opt=['○','×'];q.why='図鑑の分類は「'+classes[a.cls]+'」。'+a.desc}
 else if(k==='rank'){let m=['kg','life','kmh','len'][n%4],p=[];for(const b of shuffle(A)){if(b[m]&&!p.some(c=>c[m]===b[m]))p.push(b);if(p.length===4)break}q.q='この4種のうち、図鑑の「'+names[m]+'」で第1位は？';q.opt=p.map(b=>b.name);p.sort(byMetric(m));q.ans=p[0].name;q.id=p[0].id;q.why=p.map(b=>b.name+' '+fmt(b,m)).join(' ／ ')}
 else if(k==='sound'||k==='baby'||k==='zoom'||k==='foot'){q.q=({sound:'この鳴き声の主は？',foot:'この足跡の形は？（模式図）',baby:'この赤ちゃんはだれ？',zoom:'写真の一部から当てよう！'})[k];q.vis=k;if(k==='foot')q.why=foots.find(r=>r[0]===a.name)[2]}
 else if(a.kind==='all')q.q='この学名の生き物は？ '+a.sci;
 else if(a.kind!=='zukan'){q.q=a.heading+'。どの生き物？';q.vis='ill'}
 else {q.q='この動物の名前は？';q.vis='ill';q.why=a.fact}
 return q});
}
function visual(q,done){
 const a=dict[q.id];if(!a)return '';
 if(q.vis==='sound'&&voices[q.id])return soundOf(q.id,!done);
 if(q.vis==='map')return done?mapOf(a):mapPic();
 if(q.vis==='foot')return '<svg width="142" height="142" viewBox="0 0 100 100" fill="#344a43">'+(foots.find(r=>r[0]===a.name)?.[1]||'')+'</svg>';
 if(q.vis==='baby'||q.vis==='zoom'){let p=photos[(q.vis==='baby'?'baby-':'')+a.id];if(!p)return '';return '<div class="quizphoto '+(!done&&q.vis==='zoom'?'cropped':'')+'"><img src="'+p[0]+'" alt="クイズの写真"></div>'+(done?link(p[1],'写真 ／ Unsplash'):'')}
 if(q.vis==='sil'&&!done)return pic(q.id,'','sil');
 return q.vis?art(a):'';
}
function begin(k){
 if(k==='zoo'&&!selectedPlace){navigate('zoo');return toast('施設を選んでから「この施設でクイズ」を押そう')}
 let questions=buildRound(k);if(!questions.length){sheetOpen('クイズの準備',k==='fav'?'お気に入りに登録すると出題できます。':k==='wrong'?'苦手な問題はありません。まちがえた問題がここに集まります。':'対象が見つかりません。');return}
 arena={k,questions,i:0,picks:[]};game=null;navigate('exam');
}
function renderGame(){
 if(!arena){$('addon').innerHTML=jump('quiz','問題を選ぶ');return}
 const {k,questions:qs,i,picks:p}=arena,n=qs.length,q=qs[i],done=p.length>i;
 if(!q){let score=p.filter((x,j)=>x>=0&&qs[j].opt[x]===qs[j].ans).length,skipped=p.filter(x=>x===-1).length,won=k.startsWith('level')&&score>=8;
 if(won){put(memo.won,k);commit()}
 $('addon').innerHTML='<div class="qmain yellow">'+pic(won?'lion':'panda')+'<h1>'+score+' / '+(n-skipped)+'問正解</h1><p>'+(won?labels[k]+' 合格！':k.startsWith('level')?'8問正解で合格！':'')+(skipped?'　スキップ '+skipped+'問':'')+'</p>'+row(act('test','もう一度',k),act('test','苦手を復習','wrong'),jump('quiz','クイズ一覧'))+'</div>';return}
 $('addon').innerHTML=`<div class="examwrap"><div class="qtop"><b>${labels[k]||'論文'}　${i+1} / ${n}問</b>${jump('quiz','やめる')}</div><progress max="${n}" value="${i+1}"></progress><h2>${esc(q.q)}</h2><div class="xvisual">${visual(q,done)}</div><div class="answers">${q.opt.map((x,j)=>`<button data-do="pick" data-v="${j}" ${done?'disabled':''} class="${done?(x===q.ans?'ok':p[i]===j?'no':''):''}">${esc(x)}</button>`).join('')}</div>${done?`<div class="explain" role="status"><h3>${q.opt[p[i]]===q.ans?'正解！':'おしい！'}　${esc(q.ans)}</h3><p>${esc(q.why)}</p>${row(q.id?jumpA(dict[q.id],'図鑑へ'):Number.isInteger(q.article)?act('article','記事を読む',q.article):'',act('nextx',i+1===n?'結果へ':'次の問題','','primary'))}</div>`:q.vis==='sound'?act('skip','再生できないのでスキップ'):''}</div>`;
}
function redraw(){switchView(page)}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='allq'){term=t.value;limit=60;indexList()}if(t.id==='findz'){zooFilter=t.value;placeNames()}});
document.addEventListener('change',async e=>{let t=e.target;if(t.id==='zchoose'){selectedPlace=t.value;zooMode='all';facilityList()}
 if(t.id==='themeSelect'){subject=t.value;showResearch()}
 if(t.id==='restore'&&t.files[0]){try{restoreNow(await t.files[0].text())}catch{toast('このファイルは復元できません')}t.value=''}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b)return;
 const k=b.dataset.do,v=b.dataset.v,a=dict[v];
 if(k==='jumpx'){if(v==='all'){term='';kind='';starOnly=false;limit=60}return navigate(v,true)}
 if(k==='zoomart'&&a){sheetOpen(esc(a.name),'<div class="wideview">'+pic(a.id,a.name)+'<b>'+esc(a.en)+'</b><em>'+esc(a.sci)+'</em><small>図鑑イラスト　／　AIによる描画</small><p>'+esc(a.desc)+'</p></div>');return}if(k==='entry')return enterEntry(v);
 if(k==='photo')return mediaBox(v);if(k==='lookup')return getTaxon(v);
 if(k==='ill'){const root=sheet.open?sheet:dialog;root.querySelector('#mediaX').innerHTML='';root.querySelector('.identity .animal,.extrahead .cut')?.removeAttribute('hidden');return}
 if(k==='audio')return sheetOpen(esc(a.name),soundOf(v));
 if(k==='log')return logForm(v);
 if(k==='exstar'&&by[keyFor(a)]){refreshFav(keyFor(a),'fav');b.setAttribute('aria-pressed',liked(a));return}
 if(['later','exstar','readit','saveit'].includes(k)){const list=memo[({later:'later',exstar:'star',readit:'read',saveit:'saved'})[k]];flip(list,v);b.setAttribute('aria-pressed',list.includes(v));commit();showHeader();if(page==='mine')renderMine();if(page==='fav')catalog(false);return}
 if(k==='speak')return speak(sheet.open?sheet.querySelector('.speechx')||sheet:dialog.querySelector('.detail-content'));
 if(k==='ruby'){memo.fur=!memo.fur;commit();b.setAttribute('aria-pressed',memo.fur);ruby(sheet.open?sheet.querySelector('.speechx'):dialog.querySelector('.detail-content'));return}
 if(k==='textsize'){memo.zoom=!memo.zoom;commit();document.documentElement.classList.toggle('bigtext',memo.zoom);return renderMine()}
 if(k==='facility'){selectedPlace=v;zooMode='all';return navigate('zoo')}
 if(k==='zm'){zooMode=v;return facilityList()}
 if(k==='visit'){visit(v,datestr());commit();return facilityList()}
 if(k==='morehits'){starOnly=v==='fav';term=page==='all'?'':filter.q;limit=60;kind='';return navigate('all')}
 if(k==='kind'){starOnly=false;kind=v;limit=60;return redraw()}
 if(k==='inc'){limit+=60;return indexList()}
 if(k==='region'){selectedRegion=+v;return redraw()}
 if(k==='storyx')return storyOpen(v);
 if(k==='article')return showArticle(+v);
 if(k==='checkstory'){arena={k:'science',questions:[newsQ(+v)],i:0,picks:[]};return navigate('exam')}
 if(k==='onepaper'){const p=memo.papers[+v],x=paperAnimal(p.t);arena={k:'paper',i:0,picks:[],questions:[{id:x.id,q:'この論文の学名はどの生き物？ '+x.sci,ans:x.name,opt:optionsFor(x,full),why:p.t}]};return navigate('exam')}if(k==='test')return begin(v);
 if(k==='pick'&&arena.picks.length===arena.i){mark(arena.questions[arena.i],+v);arena.picks.push(+v);renderGame();document.querySelector('[data-do=nextx]').scrollIntoView({block:'nearest'});return}
 if(k==='skip')arena.picks.push(-1);
 if(k==='skip'||k==='nextx'){arena.i++;renderGame();scrollTo(0,0);return}
 if(k==='seenlist'){filter={...intro,seenOnly:true};return navigate('zukan')}
 if(k==='export')return exportNow();
 if(k==='import')return $('restore').click();
 if(k==='remove')return sheetOpen('観察ノートから削除','このメモと写真を削除します。'+row(act('removeok','削除する',v),act('keep','キャンセル')));
 if(k==='removeok'){memo.logs.splice(+v,1);commit();sheet.close();return redraw()}
 if(k==='keep')return sheet.close();
 if(k==='fetchpub')return newPapers(true);
 if(k==='autosync'){memo.sync=!memo.sync;commit();redraw();if(memo.sync)newPapers()}
});
document.documentElement.classList.toggle('bigtext',memo.zoom);
route();
newPapers();setInterval(()=>{const y=pickDay().id;if(y!==todayID){todayID=y;if(page==='zukan')$('atlasNav').innerHTML=atlasNav()}if(!document.hidden)newPapers()},3600000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)newPapers()});

