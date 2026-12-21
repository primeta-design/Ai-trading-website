const fs=require('fs');
exports.load=function(dir=(process.env.OUT||(process.env.DATA||'.')+'/out')+'/'){
  const b=fs.readFileSync(dir+'ev.bin'),hl=b.readUInt32LE(0),hdr=JSON.parse(b.slice(4,4+hl).toString());let off=4+hl;const E={};
  for(const c of hdr.cols){E[c]=new Float32Array(b.buffer.slice(b.byteOffset+off,b.byteOffset+off+hdr.n*4));off+=hdr.n*4}
  E.T=Float64Array.from(JSON.parse(fs.readFileSync(dir+'ev_T.json')));
  return {E,hdr,n:hdr.n,FAM:hdr.fam,SUB:hdr.sub};
};
