// Umumiy: sayt fayllarini vm da yuklash
const fs=require('fs'),vm=require('vm');const A='/home/claude/ai-trading-website/assets/';
const ctx={Intl,Math,Date,JSON,console,Float64Array,Uint8Array,Map,Set};ctx.window=ctx;vm.createContext(ctx);for(const f of ['engine.js','levels.js','scalp.js','trend.js','lab.js','forecast.js'])vm.runInContext(fs.readFileSync(A+f,'utf8'),ctx,{filename:f});
const bars=n=>{const b=fs.readFileSync('/home/claude/research52/'+n+'.bin'),a=new Float64Array(b.buffer,b.byteOffset,b.length/8),o=[];for(let i=0;i<a.length;i+=5)o.push({t:a[i],o:a[i+1],h:a[i+2],l:a[i+3],c:a[i+4]});return o};
module.exports={FC:ctx.FC,LAB:ctx.LAB,SC:ctx.SCALP,TREND:ctx.TREND,ctx,bars};
