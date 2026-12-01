const fs=require('fs');
const path=require('path');
const root='C:/Users/linki/ClaudeCodeWork/モロッコ/site/';
global.window={};
require(root+'data/photos.js');
const ids=new Set(window.PHOTOS.map(p=>p.id));
const byId={};window.PHOTOS.forEach(p=>byId[p.id]=p);
const days=[].concat(require('./days_a.js'),require('./days_b.js'),require('./days_c.js'));
const meta=require('./meta.js');
const extras=require('./extras.js');
const atFix={"2.funny":4,"2.travelogue":4,"3.funny":0,"3.serious":0,"3.kansai":0,"5.funny":2,"5.travelogue":2,"5.sawaki":2,"5.kansai":2,"6.sawaki":3,"7.sawaki":3,"7.funny":1,"8.serious":2,"8.sawaki":4,"8.hardboiled":4};
const CAMEL="ラクダの背は高く、揺れは深かった。黙って揺られながら、俺は煙草を吸う代わりに、冷たい風を吸い込んだ。";
for(const d of days){
 const ex=extras[d.day]||{};
 for(const k of Object.keys(ex)){
  let e=ex[k];let at=atFix[d.day+'.'+k];if(at===undefined)at=e.at;
  let ps=e.p.filter(x=>x!=='@@CAMEL@@');
  d.text[k].splice(at,0,...ps);
 }
}
// day4 hardboiled camel paragraph: before final paragraph
{const d=days.find(x=>x.day===4);d.text.hardboiled.splice(d.text.hardboiled.length-1,0,"ラクダの背は高く、揺れは深かった。黙って揺られながら、俺は煙草の代わりに冷たい風を吸い込んだ。");}


const more=require('./more.js');
for(const k of Object.keys(more.introAdd)){meta.intro[k]+="\n\n"+more.introAdd[k];meta.epilogue[k]+="\n\n"+more.epiAdd[k];}
for(const d of days){ if(d.day===9)for(const k of Object.keys(more.d9))d.text[k].push(more.d9[k]); if(d.day===10)for(const k of Object.keys(more.d10))d.text[k].push(more.d10[k]); }
const keys=["funny","serious","travelogue","sawaki","hardboiled","kansai"];
const labels=["面白おかしい","シリアス","旅行記風","沢木耕太郎風","ハードボイルド","関西弁"];
const out={
 title:"モロッコ縦断記",
 subtitle:"砂漠と迷路とビールの10日間、レンタカーで2,000キロ",
 heroImage:meta.heroImage,
 bestShots:meta.bestShots,
 tones:keys.map((k,i)=>({key:k,label:labels[i]})),
 intro:meta.intro, epilogue:meta.epilogue, stats:meta.stats,
 days:days.map((d,i)=>Object.assign({day:d.day},meta.days[i],{
  title:d.title,hero:d.hero,cover:d.cover,text:d.text,inline:d.inline,captions:d.captions}))
};
// reorder day fields
out.days=out.days.map(d=>({day:d.day,date:d.date,photoDates:d.photoDates,title:d.title,route:d.route,places:d.places,hero:d.hero,cover:d.cover,highlights:d.highlights,text:d.text,inline:d.inline,captions:d.captions}));
fs.writeFileSync(root+'data/story.js','window.STORY='+JSON.stringify(out,null,1)+';\n','utf8');
// validate
let issues=[];
const chk=id=>{if(id&&!ids.has(id))issues.push('missing '+id)};
chk(out.heroImage);out.bestShots.forEach(chk);
if(out.days.length!==10)issues.push('days!=10');
const L=s=>[...s].length;
for(const k of keys){
 if(!out.intro[k])issues.push('intro '+k);if(!out.epilogue[k])issues.push('epi '+k);
 console.log('intro',k,L(out.intro[k]),'epi',L(out.epilogue[k]));
}
const places=new Set(Object.keys(window.PLACES));
for(const d of out.days){
 d.places.forEach(p=>{if(!places.has(p))issues.push('place '+p)});
 chk(d.hero);chk(d.cover);d.inline.forEach(chk);
 if(d.hero&&!(byId[d.hero].w>byId[d.hero].h))issues.push('hero not landscape '+d.hero);
 if(d.inline.length&&(d.inline.length<5||d.inline.length>9))issues.push('inline count day'+d.day+' '+d.inline.length);
 d.inline.forEach(i=>{if(!d.captions[i])issues.push('nocaption '+i)});
 Object.keys(d.captions).forEach(i=>{if(!d.inline.includes(i))issues.push('extra caption '+i)});
 const row=[];
 for(const k of keys){
  if(!d.title[k]||L(d.title[k])>20)issues.push('title '+d.day+k);
  if(!d.text[k]){issues.push('text '+d.day+k);continue}
  const n=d.text[k].reduce((a,s)=>a+L(s),0);row.push(k.slice(0,3)+':'+n+'/'+d.text[k].length+'p');
 }
 console.log('day',d.day,row.join(' '));
}
console.log('issues',issues);
