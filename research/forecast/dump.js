// M15/M5/H1 shamlarini binar (float64) koʻrinishga yozish: t,o,h,l,c
const fs=require('fs');const D=require('/home/claude/research51/data.js');
function w(n,a){const b=new Float64Array(a.length*5);a.forEach((x,i)=>{b[i*5]=x.t;b[i*5+1]=x.o;b[i*5+2]=x.h;b[i*5+3]=x.l;b[i*5+4]=x.c});fs.writeFileSync('/home/claude/research52/'+n+'.bin',Buffer.from(b.buffer));console.log(n,a.length,new Date(a[0].t*1000).toISOString(),new Date(a[a.length-1].t*1000).toISOString())}
w('m15',D.M15());w('m5',D.m5());w('h1',D.H1());
