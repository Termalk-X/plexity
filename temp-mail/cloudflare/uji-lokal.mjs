
import http from "node:http";import w from "./worker.js";
const store=new Map();const KOTAK={async get(k,t){const v=store.get(k);if(!v)return null;return t==="json"?JSON.parse(v):v},async put(k,v){store.set(k,v)},async delete(k){store.delete(k)}};
const env={KOTAK,DOMAIN:"contoh.dev",IZIN_ASAL:process.env.IZIN||""};
http.createServer(async(rq,rs)=>{let b=[];for await(const c of rq)b.push(c);const u="http://"+rq.headers.host+rq.url;
 if(rq.url==="/__kirim"&&rq.method==="POST"){const d=JSON.parse(Buffer.concat(b).toString());const raw=Buffer.from(d.raw,"utf8");let rej=null;await w.email({to:d.to,from:"x@y.z",rawSize:raw.length,raw:new Blob([raw]).stream(),setReject(r){rej=r},headers:new Headers()},env,{});rs.writeHead(200);return rs.end(JSON.stringify({rej}))}
 const r=await w.fetch(new Request(u,{method:rq.method,headers:rq.headers,body:["GET","HEAD"].includes(rq.method)?undefined:Buffer.concat(b)}),env);
 const h={};r.headers.forEach((v,k)=>h[k]=v);rs.writeHead(r.status,h);rs.end(Buffer.from(await r.arrayBuffer()))}).listen(parseInt(process.argv[2]),()=>console.log("w siap"));
