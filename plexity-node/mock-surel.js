const http=require("http");const crypto=require("crypto");
const acc={},tok={},msgs={};let n=0;
const send=(rs,c,o)=>{rs.writeHead(c,{"content-type":"application/json","access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"GET,POST,PATCH,DELETE,OPTIONS"});rs.end(o===undefined?"":JSON.stringify(o))};
function inject(addr,from,subj,text,html){const a=Object.values(acc).find(x=>x.address===addr);if(!a)return;const id="m"+(++n);msgs[a.id].push({id,accountId:a.id,from:{name:"Layanan",address:from},to:[{name:"",address:addr}],subject:subj,intro:text.slice(0,40),text,html:[html],seen:false,hasAttachments:false,attachments:[],createdAt:new Date().toISOString(),size:text.length})}
http.createServer((rq,rs)=>{let b="";rq.on("data",c=>b+=c);rq.on("end",()=>{
 if(rq.method==="OPTIONS")return send(rs,204);
 const u=new URL(rq.url,"http://x");const p=u.pathname;let j={};try{j=b?JSON.parse(b):{}}catch(_){}
 const auth=(rq.headers.authorization||"").replace("Bearer ","");const me=tok[auth];
 if(p==="/domains")return send(rs,200,{"hydra:member":[{id:"d1",domain:"mock.example",isActive:true,isPrivate:false}],"hydra:totalItems":1});
 if(p==="/accounts"&&rq.method==="POST"){if(!j.address||!j.password)return send(rs,400,{message:"x"});if(Object.values(acc).some(x=>x.address===j.address))return send(rs,422,{"hydra:description":"address: This value is already used."});const id="a"+(++n);acc[id]={id,address:j.address,password:j.password};msgs[id]=[];setTimeout(()=>inject(j.address,"noreply@situs.test","Kode verifikasi","Halo! Kode verifikasi kamu: 482913. Atau buka https://situs.test/aktif?t=abc123.","<h1>Halo</h1><script>alert(1)</script><p>Kode 482913</p>"),1200);return send(rs,201,{id,address:j.address,quota:1,used:0})}
 if(p==="/token"){const a=Object.values(acc).find(x=>x.address===j.address&&x.password===j.password);if(!a)return send(rs,401,{message:"Invalid credentials"});const t=crypto.randomBytes(8).toString("hex");tok[t]=a.id;return send(rs,200,{id:a.id,token:t})}
 if(p==="/__inject"&&rq.method==="POST"){inject(j.to,j.from||"x@y.z",j.subject||"s",j.text||"t",j.html||"<p>t</p>");return send(rs,200,{ok:1})}
 if(!me)return send(rs,401,{message:"Invalid JWT"});
 if(p==="/messages"&&rq.method==="GET"){const l=msgs[me]||[];return send(rs,200,{"hydra:member":l.map(m=>({...m,text:undefined,html:undefined})),"hydra:totalItems":l.length})}
 let m1=p.match(/^\/messages\/([\w-]+)$/);
 if(m1){const l=msgs[me]||[];const m=l.find(x=>x.id===m1[1]);if(!m)return send(rs,404,{message:"Not Found"});if(rq.method==="GET")return send(rs,200,m);if(rq.method==="PATCH"){m.seen=true;return send(rs,200,{seen:true})}if(rq.method==="DELETE"){msgs[me]=l.filter(x=>x!==m);return send(rs,204)}}
 let m2=p.match(/^\/accounts\/([\w-]+)$/);if(m2&&rq.method==="DELETE"){delete acc[m2[1]];for(const t of Object.keys(tok))if(tok[t]===m2[1])delete tok[t];return send(rs,204)}
 send(rs,404,{message:"nf"})})}).listen(parseInt(process.argv[2]||"18100"),()=>console.log("mock siap"));
