const fs=require("fs");
let s=fs.readFileSync(__dirname+"/gen.js","utf8");
const a=s.indexOf("for(const k of Object.keys(more.introAdd))");
const b=s.indexOf("for(const d of days){ if(d.day===9)");
const NL="\\n\\n";
s=s.slice(0,a)+"for(const k of Object.keys(more.introAdd)){meta.intro[k]+=\""+NL+"\"+more.introAdd[k];meta.epilogue[k]+=\""+NL+"\"+more.epiAdd[k];}\n"+s.slice(b);
fs.writeFileSync(__dirname+"/gen.js",s);
