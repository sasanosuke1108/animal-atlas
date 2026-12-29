'use strict';
const {animals:A,places,fac,sources,notes,prefs,solo,groups}=DB;
const by=Object.fromEntries(A.map(a=>[a.id,a]));
const classes={m:'哺乳類',b:'鳥類',r:'爬虫類',a:'両生類',f:'魚類',i:'その他'};
const homes={savanna:'草原',forest:'森林',desert:'砂漠・乾燥地',polar:'氷の世界',water:'川・湖・水辺',sea:'海',town:'人里・町'};
const names={len:'大きさ',kg:'重さ',kmh:'速さ',life:'寿命'};
const statusName={LC:'低懸念',NT:'準絶滅危惧',VU:'危急',EN:'危機',CR:'深刻な危機',EW:'野生絶滅',EX:'絶滅',DD:'データ不足',DO:'飼育動物のため対象外'};
const risk=['VU','EN','CR'];
const topics={mix:'いろいろ',sil:'シルエット',fact:'豆知識',food:'食べもの',versus:'くらべっこ'};
const asks={sil:'このシルエットはだれ？',food:'このどうぶつの食べものは？',fact:'これはどのどうぶつの話？',kg:'重いのはどっち？',kmh:'最高速度が速いのはどっち？',life:'長生きなのはどっち？',len:'大きいのはどっち？'};
const featured=['lion','panda','elephant','penguin','giraffe','tiger','koala','dolphin','fox','tolypeutes-matacus','zebra','polar-bear','otter','parrot','kangaroo','bear','owl','spouting-whale','frog','leopard','gorilla','turtle','raccoon','butterfly','shark','sloth','hippopotamus','flamingo','hedgehog','wolf'];
const recommended=[...new Set([...featured.map(id=>by[id]).filter(Boolean),...A])];
const num=n=>+n.toPrecision(3);
function fmt(a,k) {
 const n=a[k]; if(n==null)return '不明';
 if(k==='len')return n>=100?num(n/100)+'m':n>=1?n+'cm':num(n*10)+'mm';
 if(k==='kg')return n>=1000?num(n/1000)+'t':n>=1?n+'kg':n>=.001?num(n*1000)+'g':num(n*1e6)+'mg';
 return k==='life'?n+'年':n+'km/h';
}
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const words=s=>norm(s).replaceAll('　',' ').split(/\s+/).filter(Boolean);
const alphabet=(a,b)=>norm(a.name).localeCompare(norm(b.name),'ja');
const facilities=a=>places[a.name]||[];
const hint={m:'ほにゅうるい ほ乳類',b:'鳥 ちょうるい とり',r:'はちゅうるい は虫類',a:'りょうせいるい',f:'ぎょるい さかな 魚',i:'虫 タコ 昆虫 無脊椎動物'};
const alias={forest:'もり 森 しんりん',savanna:'サバンナ 草原 そうげん',sea:'うみ',polar:'北極 南極 氷',water:'かわ みずべ みずうみ',town:'まち ひとざと',desert:'さばく かんそうち'};
const searchIndex={},articleIndex={};
for(const a of A){
 searchIndex[a.id]=norm([a.name,a.sci,a.food,a.area,a.desc,classes[a.cls],hint[a.cls],homes[a.hab],alias[a.hab],...facilities(a).map(([f])=>fac[f].join(' '))].join(' '));
 articleIndex[a.id]=norm([a.name,a.fact,...solo[a.name].flat()].join(' '));
}
const byMetric=k=>(a,b)=>(b[k]??-Infinity)-(a[k]??-Infinity);
function filtered({q,cls,hab,loc,seenOnly,threat,sort,favOnly},fav,seen){
 const w=words(q);
 const list=recommended.filter(a=>(!cls||a.cls===cls)&&(!hab||hab===a.hab)&&(!threat||risk.includes(a.st))&&(!favOnly||fav.has(a.id))&&(!seenOnly||seen.has(a.id))&&(!loc||facilities(a).some(([k])=>loc==='*'||fac[k][1]===loc))&&w.every(x=>searchIndex[a.id].includes(x)));
 if(sort==='name')list.sort(alphabet);
 if(sort==='cls')list.sort((a,b)=>'mbrafi'.indexOf(a.cls)-'mbrafi'.indexOf(b.cls)||A.indexOf(a)-A.indexOf(b));
 if(names[sort])list.sort(byMetric(sort));
 if(!sort&&w.length)list.sort((a,b)=>Number(norm(b.name).includes(w[0]))-Number(norm(a.name).includes(w[0])));
 return list;
}
const rand=arr=>arr[Math.floor(Math.random()*arr.length)];
function shuffle(arr){
 const x=arr.slice();
 for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}
 return x;
}
function makeQuiz(mode='mix'){
 const picked=new Set(),questions=[];
 const types=mode==='mix'?shuffle(['sil','sil','sil','food','food','fact','fact','kmh','kg','life']):Array.from({length:10},(_,i)=>mode==='versus'?['kg','life','kmh'][i%3]:mode);
 for(const type of types){
  const pool=shuffle(A.filter(a=>!picked.has(a.id)));
  let correct,choices;
  if(names[type]){
    const x=pool.find(a=>a[type]!=null),y=pool.find(a=>a[type]!=null&&(x[type]>a[type]*1.25||a[type]>x[type]*1.25));
    correct=x[type]>y[type]?x:y;choices=shuffle([x,y]);picked.add(x.id);picked.add(y.id);
  }else{
    correct=pool[0]; const other=shuffle(A.filter(a=>a!==correct));
    if(type==='food'){
     const used=[correct.food],tokens=s=>s.split(/[、・やと]/).map(t=>t.replace(/など.*$/,'')).filter(Boolean);
     for(const a of other){
      if(a.cls===correct.cls||used.some(f=>tokens(a.food).some(t=>f.includes(t))||tokens(f).some(t=>a.food.includes(t))))continue;
      used.push(a.food);if(used.length===4)break;
     }
     choices=shuffle(used);
    }else{
     const similar=other.filter(a=>a.cls===correct.cls&&ILLUSTRATIONS[a.id]!==ILLUSTRATIONS[correct.id]);
     choices=shuffle([correct,...[...new Set([...similar,...other])].slice(0,3)]);
    }
    picked.add(correct.id);
  }
  const options=type==='food'?choices:choices.map(a=>a.id);
  questions.push({type,animal:correct.id,options,answer:options.indexOf(type==='food'?correct.food:correct.id)});
 }
 return {mode,questions,answers:[],i:0};
}

