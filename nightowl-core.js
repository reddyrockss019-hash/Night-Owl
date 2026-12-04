const http=require('http'),fs=require('fs'),path=require('path'),c=require('crypto');
const PORT=process.env.PORT||3000,DBF=path.join(__dirname,'db.json'),PUB=path.join(__dirname,'public');
let pgm=null,nmm=null,tsm=null;try{pgm=require('pg')}catch{}try{nmm=require('nodemailer')}catch{}try{tsm=require('tesseract.js')}catch{}
const PGM=process.env.DATABASE_URL&&pgm,pool=PGM&&new PGM.Pool({connectionString:process.env.DATABASE_URL,max:1,ssl:process.env.PGSSL?{rejectUnauthorized:false}:undefined});
if(pool)pool.on('error',e=>console.error('pool error',e.message));
const NM=nmm,mailer=NM&&process.env.SMTP_URL?NM.createTransport(process.env.SMTP_URL):null,TS=tsm;
const SEC=process.env.SECURE_COOKIES=='1'||!!(process.env.TLS_KEY&&process.env.TLS_CERT)||!!process.env.VERCEL;
const mail=async(to,sub,text)=>{if(mailer)await mailer.sendMail({from:process.env.MAIL_FROM||'NightOwl <no-reply@localhost>',to,subject:sub,text});else console.log(`\n[DEV MAIL, set SMTP_URL to send real email] to ${to}: ${sub}\n${text}\n`)};
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32e=b=>{let o='',v=0,n=0;for(const x of b){v=(v<<8)|x;n+=8;while(n>=5){o+=B32[(v>>>(n-5))&31];n-=5}}return n?o+B32[(v<<(5-n))&31]:o};
const b32d=s=>{let v=0,n=0,o=[];for(const ch of s){v=(v<<5)|B32.indexOf(ch);n+=5;if(n>=8){o.push((v>>>(n-8))&255);n-=8}}return Buffer.from(o)};
const totp=(k,t)=>{const x=Buffer.alloc(8);x.writeBigUInt64BE(BigInt(Math.floor(t/3e4)));const h=c.createHmac('sha1',b32d(k)).update(x).digest(),o=h[19]&15;return String((h.readUInt32BE(o)&0x7fffffff)%1e6).padStart(6,'0')};
const okTotp=(k,code)=>[-1,0,1].map(d=>Math.floor((Date.now()+d*3e4)/3e4)).find(st=>totp(k,st*3e4)===String(code).trim())||0;
const rnd=n=>c.randomBytes(n).toString('hex');
const hp=(p,s=rnd(16))=>s+':'+c.scryptSync(p,s,32).toString('hex');
const vp=(p,h)=>{const[s,x]=h.split(':');return c.timingSafeEqual(Buffer.from(hp(p,s).split(':')[1],'hex'),Buffer.from(x,'hex'))};
const Z={'Block 34':[2,2],'Block 32':[3,2],'Library':[5,3],'Main Gate':[8,1],'Food Court':[5,6],'Girls Hostel A':[2,6],'Boys Hostel B':[8,6],"Int'l Hostel":[6,8]};
const CATS=['tech','ess','safe','food','sup','lang'],PLACES=['home','store','after'],NOADS=['sos','radar','chat','report','login','admin'];
const RED=['chest pain','breathing','unconscious','bleeding','seizure','faint','assault','molest','attack','fire','accident','suicide','kill myself','end my life','harm myself'];
const URG=['urgent','now','asap','jaldi','immediately','stuck','alone','scared','deadline'];
let D,pt;
const dz=()=>Object.fromEntries(Object.entries(Z).map(([k,[x,y]])=>[k,[+(31.255+y*0.00108).toFixed(6),+(75.705+x*0.00108).toFixed(6)]]));
const seed=()=>{const pw=process.env.ADMIN_PASSWORD||rnd(6),sec=process.env.ADMIN_TOTP_SECRET||b32e(c.randomBytes(10));
 if(!process.env.ADMIN_PASSWORD)console.log(`\nFIRST RUN ADMIN LOGIN\n  ID: admin\n  Password: ${pw}\n  Authenticator setup key: ${sec}\n  (Google Authenticator > Enter a setup key > Time based)\n`);
 return{unis:[{id:'demo',name:'Demo University',domain:'demo.edu',emergency:[{l:'Campus security',n:''},{l:'Medical centre',n:''},{l:'Counselling line',n:''}],roster:[{reg:'1001',name:'Demo Helper'}],zones:dz(),tpl:{kw:['demo university'],rx:'^[0-9]{4,10}$'}}],
 admins:[{id:'admin',uni:'demo',ph:hp(pw),sec}],users:[],reqs:[],reports:[],ledger:[],ads:[],kill:0,rewards:[{id:'r1',name:'Chai coupon',pts:40},{id:'r2',name:'Water bottle',pts:90}],redeems:[],audit:[],pend:[]}};
let dirty=false;const VC=!!process.env.VERCEL;
const flush=async()=>{if(!dirty||!pool)return;dirty=false;await pool.query("insert into kv(k,v) values('db',$1) on conflict(k) do update set v=$1",[JSON.stringify(D)])};
const save=()=>{if(!VC&&!pool){fs.writeFileSync(DBF,JSON.stringify(D));return}dirty=true;if(!VC){clearTimeout(pt);pt=setTimeout(()=>flush().catch(e=>console.error('db save failed',e.message)),200)}};
const load=async()=>{const r=await pool.query("select v from kv where k='db'");D=r.rows[0]?r.rows[0].v:seed();migrate();if(!r.rows[0])dirty=true};
const migrate=()=>{D.admins.forEach((a,i)=>{if(i==0&&a.super===undefined)a.super=true});D.unis.forEach(u=>{if(u.demoOn&&u.demoUntil<Date.now())u.demoOn=false});D.sess=D.sess||{};D.mss=D.mss||{};D.rooms=(D.rooms||[]).filter(r=>Date.now()-((r.msgs[r.msgs.length-1]||{}).ts||r.created)<216e5);D.lrep=(D.lrep||[]).filter(r=>Date.now()-r.t<12096e5);D.reqs=(D.reqs||[]).filter(r=>['open','active'].includes(r.st)||Date.now()-r.ts<864e5);D.pend=D.pend||[];D.rl=D.rl||{};for(const k in D.rl)if(D.rl[k].t<Date.now())delete D.rl[k];for(const q in (D.stats||{}))for(const d in D.stats[q])if(Date.now()-Date.parse(d)>2592e6)delete D.stats[q][d];D.users.forEach(u=>{if(u.ver===undefined)u.ver=1});D.unis.forEach(u=>{if(!u.zones)u.zones=dz();if(!u.tpl)u.tpl={kw:[],rx:''}})};
async function init(){if(pool){await pool.query('create table if not exists kv(k text primary key,v jsonb not null)');const r=await pool.query("select v from kv where k='db'");D=r.rows[0]?r.rows[0].v:seed()}
 else D=fs.existsSync(DBF)?JSON.parse(fs.readFileSync(DBF)):seed();migrate();save()}
const RL={},sh=k=>c.createHash('sha256').update(String(k||'')).digest('hex');const SS={get:k=>(D.sess||{})[sh(k)],set:(k,v)=>{(D.sess=D.sess||{})[sh(k)]=v;save()},delete:k=>{if(D.sess)delete D.sess[sh(k)];save()}};
const lim=(k,n,ms,P)=>{const st=P?(D.rl=D.rl||{}):RL;const e=st[k]=st[k]&&st[k].t>Date.now()?st[k]:{n:0,t:Date.now()+ms};if(P)save();return ++e.n>n};
const ZS=u=>(D.unis.find(x=>x.id==(typeof u=='string'?u:u.uni))||{}).zones||{};
const hav=(a,b)=>{const r=Math.PI/180,dl=(b[0]-a[0])*r,dg=(b[1]-a[1])*r,h=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dg/2)**2;return 12742000*Math.asin(Math.sqrt(h))};
const dist=(un,a,b)=>{const A=ZS(un)[a],B=ZS(un)[b];return A&&B?hav(A,B)/120:99};
const mask=t=>String(t).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'[hidden]').replace(/\+?\d[\d\s-]{7,}\d/g,'[hidden]').replace(/https?:\/\/\S+|www\.\S+/g,'[link hidden]');
const E=(c,e)=>({c,e}),aud=(a,w)=>{D.audit.push({t:Date.now(),a,w});D.audit=D.audit.slice(-500);save()};
const sess=(x,o)=>{const t=rnd(24);for(const k in D.sess)if(D.sess[k].exp<Date.now())delete D.sess[k];SS.set(t,{...o,exp:Date.now()+(o.admin?36e5:432e5)});x.res.setHeader('Set-Cookie',`sid=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${o.admin?3600:43200}${SEC?'; Secure':''}`)};
const me=x=>{const u=x.s&&x.s.uid&&D.users.find(v=>v.id==x.s.uid);if(!u)throw E(401,'Please log in');return u};
const adm=x=>{const a=x.s&&x.s.admin&&D.admins.find(v=>v.id==x.s.aid);if(!a)throw E(401,'Admin login required');return a.super&&x.s.cu&&D.unis.some(u=>u.id==x.s.cu)?{...a,uni:x.s.cu}:a};
const uni=u=>D.unis.find(x=>x.id==u.uni),nums=u=>[{l:'National emergency',n:'112'},...uni(u).emergency.filter(e=>e.n)];
const band=d=>d<=2.5?'under 300 m':d<=4.2?'under 500 m':'under 900 m';
const sbx=id=>!!(D.unis.find(v=>v.id==id)||{}).sandbox;
const match=(u,r)=>{if(sbx(u.uni))return D.users.filter(v=>v.uni==u.uni&&v.vs=='approved'&&v.on&&v.id!=u.id).slice(0,12).map(v=>({id:v.id,d:1.5+Math.random()*3}));const V=D.users.filter(v=>v.uni==u.uni&&v.vs=='approved'&&v.on&&v.id!=u.id&&v.cats.includes(r.cat));
 for(const R of[4.2,7]){const m=V.map(v=>({id:v.id,d:dist(u.uni,v.zone,r.zone)})).filter(x=>x.d<=R).sort((a,b)=>a.d-b.d).slice(0,3);if(m.length)return m}return[]};
const mine=(u,id)=>{const r=D.reqs.find(x=>x.id==id);if(!r||(r.uid!=u.id&&r.acc!=u.id))throw E(404,'Not found');return r};
const bump=(u,k)=>{const d=new Date().toISOString().slice(0,10),S0=((D.stats=D.stats||{})[u]=D.stats[u]||{});(S0[d]=S0[d]||{})[k]=(S0[d][k]||0)+1};
const R={};
R['GET /api/meta']=()=>({cats:CATS,unis:D.unis.filter(u=>!u.sandbox).map(u=>({id:u.id,name:u.name,demo:!!u.demoOn,ms:!!(process.env.MS_CLIENT_ID&&u.ms&&u.ms.tid)}))});
const sendOtp=async u=>{const code=String(c.randomInt(1e6)).padStart(6,'0');u.otp={h:hp(code),exp:Date.now()+6e5,n:0};save();await mail(u.email,'Your NightOwl code',`Your verification code is ${code}. It expires in 10 minutes. If you did not sign up, ignore this email.`);return code};
R['POST /api/verify']=(b,x)=>{const em=String(b.email||'').toLowerCase();if(lim('vf'+em,8,9e5,1))throw E(429,'Too many attempts');const u=D.users.find(v=>v.email==em);
 if(!u||!u.otp||u.otp.exp<Date.now()||u.otp.n>=5||!vp(String(b.code||'').trim(),u.otp.h)){if(u&&u.otp)u.otp.n++;throw E(400,'Wrong or expired code')}u.ver=1;delete u.otp;save();sess(x,{uid:u.id});return{ok:1}};
R['POST /api/resend']=async(b,x)=>{const em=String(b.email||'').toLowerCase();if(lim('rs'+em,3,36e5,1))throw E(429,'Too many codes requested');const u=D.users.find(v=>v.email==em&&!v.ver);let cd;if(u)cd=await sendOtp(u);return{ok:1,dev:process.env.TEST_SHOW_CODES=='1'?cd:undefined}};
R['POST /api/locate']=(b,x)=>{const u=me(x),la=+b.lat,lo=+b.lng;if(!isFinite(la)||!isFinite(lo)||Math.abs(la)>90||Math.abs(lo)>180)throw E(400,'Bad location');let best=null,bd=1e9;for(const[n,q]of Object.entries(ZS(u))){const d=hav([la,lo],q);if(d<bd){bd=d;best=n}}return{zone:bd<=400?best:null}};
R['POST /api/signup']=(b,x)=>{if(lim('su'+x.ip,10,36e5,1))throw E(429,'Too many attempts');const un=D.unis.find(v=>v.id==b.uni),em=String(b.email||'').toLowerCase();
 if(!un||un.sandbox||!em.endsWith('@'+un.domain))throw E(400,'Use your university email');if(String(b.pass||'').length<10)throw E(400,'Password needs 10 or more characters');
 if(D.users.some(v=>v.email==em))throw E(409,'Account already exists');
 const u={id:rnd(5),uni:un.id,email:em,ph:hp(b.pass),handle:'Helper '+rnd(2).toUpperCase(),vs:'none',pts:0,on:0,cats:[],zone:Object.keys(ZS(un.id))[0],ver:0};D.users.push(u);save();return sendOtp(u).then(cd=>({verify:1,dev:process.env.TEST_SHOW_CODES=='1'?cd:undefined}))};
R['POST /api/login']=(b,x)=>{const em=String(b.email||'').toLowerCase();if(lim('li'+em,5,6e5,1)||lim('lp'+x.ip,20,6e5,1))throw E(429,'Too many attempts. Try later');
 const u=D.users.find(v=>v.email==em);if(!u||!u.ph||!vp(String(b.pass||''),u.ph))throw E(401,'Wrong email or password');if(!u.ver)throw E(403,'Verify your email first');sess(x,{uid:u.id});return{ok:1}};
R['POST /api/logout']=(b,x)=>{SS.delete(x.ck.sid||'');x.res.setHeader('Set-Cookie','sid=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict'+(SEC?'; Secure':''));return{ok:1}};
R['GET /api/me']=(b,x)=>{const u=me(x);return{zones:Object.keys(ZS(u)),sandbox:!!(uni(u)||{}).sandbox,hasFace:!!u.fd,hasPic:!!u.pic,email:u.email,handle:u.handle,vs:u.vs,pts:u.pts,on:u.on,cats:u.cats,zone:u.zone,uni:uni(u).name}};
R['POST /api/me/update']=(b,x)=>{const u=me(x);if(!u.ph||!vp(String(b.pass||''),u.ph))throw E(403,'Current password is wrong, or this account uses Microsoft sign-in');
 if(b.email){const em=String(b.email).toLowerCase();if(!em.endsWith('@'+uni(u).domain))throw E(400,'Use your university email');u.email=em}
 if(b.npass){if(b.npass.length<10)throw E(400,'New password needs 10 or more characters');u.ph=hp(b.npass)}save();return{ok:1}};
R['GET /api/emergency']=(b,x)=>nums(me(x));
R['GET /api/current']=(b,x)=>{const u=me(x);const r=D.reqs.find(v=>['open','active'].includes(v.st)&&(v.uid==u.id||v.acc==u.id));return r?{id:r.id}:{}};
R['POST /api/request']=(b,x)=>{const u=me(x),t=String(b.text||'').slice(0,300);
 if(RED.some(k=>t.toLowerCase().includes(k)))return{emergency:1,nums:nums(u)};
 if(!CATS.includes(b.cat)||!ZS(u)[b.zone])throw E(400,'Choose a category and a location');
 if(D.reqs.some(v=>v.uid==u.id&&['open','active'].includes(v.st)))throw E(409,'You already have an open request');
 const r={id:rnd(5),uid:u.id,uni:u.uni,cat:b.cat,zone:b.zone,urg:URG.filter(k=>t.toLowerCase().includes(k)).length>1?'High':'Normal',st:'open',acc:null,chat:[],ts:Date.now()};
 u.sz=b.zone;r.m=match(u,r);D.reqs.push(r);bump(u.uni,'req');bump(u.uni,'c_'+r.cat);save();return{id:r.id}};
R['GET /api/request/:id']=(b,x,id)=>{const u=me(x),r=mine(u,id);autoDemo(r);const own=r.uid==u.id;
 return{sim:!!r.sim,st:r.st,cat:r.cat,own,chat:r.chat,helper:r.acc?D.users.find(v=>v.id==r.acc).handle:null,
 bands:own?{near:r.m.filter(m=>m.d<=2.5).length,mid:r.m.filter(m=>m.d>2.5&&m.d<=4.2).length,far:r.m.filter(m=>m.d>4.2).length}:null}};
R['POST /api/chat/:id']=(b,x,id)=>{const u=me(x),r=mine(u,id);if(r.st!='active')throw E(409,'Chat is closed');const t=mask(String(b.t||'').slice(0,300)).trim();if(t)r.chat.push({r:r.uid==u.id?'S':'H',t,ts:Date.now()});if(t&&r.sim&&r.acc==u.id){const n=r.chat.filter(m=>m.r=='H').length,RP=['Thank you so much! I am wearing a blue jacket near the gate.','Great, see you at the lit lobby in two minutes.','Got it, thank you. That solved my problem!'];r.chat.push({r:'S',t:RP[Math.max(0,Math.min(n-2,2))],ts:Date.now()})}if(t&&r.simh&&r.uid==u.id)r.chat.push({r:'H',t:'Got it. I am on my way.',ts:Date.now()});save();return{ok:1}};
R['POST /api/sim/finish/:id']=(b,x,id)=>{const u=me(x),r=D.reqs.find(v=>v.id==id);if(!r||!r.sim||r.acc!=u.id||r.st!='active'||!isSb(u))throw E(404,'Not available');r.st='done';bump(r.uni,'done');u.pts+=10;D.ledger.push({uid:u.id,k:'earn',p:10,t:Date.now()});save();return{ok:1}};
R['POST /api/cancel/:id']=(b,x,id)=>{const r=mine(me(x),id);if(['open','active'].includes(r.st))r.st='cancelled';save();return{ok:1}};
R['POST /api/resolve/:id']=(b,x,id)=>{const u=me(x),r=mine(u,id);if(r.uid!=u.id||r.st!='active')throw E(409,'Not allowed');r.st='done';bump(r.uni,'done');r.stars=+b.stars||0;
 const v=D.users.find(z=>z.id==r.acc);if(v&&v.vs=='approved'&&D.ledger.filter(l=>l.uid==v.id&&l.k=='earn'&&Date.now()-l.t<864e5).length<10){v.pts+=10;D.ledger.push({uid:v.id,k:'earn',p:10,t:Date.now()})}save();return{ok:1}};
R['POST /api/report/:id']=(b,x,id)=>{const u=me(x),r=mine(u,id);if(r.uid!=u.id||!r.acc)throw E(409,'Not allowed');const v=D.users.find(z=>z.id==r.acc);
 r.st='reported';bump(r.uni,'rep');v.vs='hold';v.on=0;D.reports.push({id:rnd(5),rid:r.id,vid:v.id,uni:r.uni,why:String(b.why||'').slice(0,300),t:Date.now(),open:1,chat:r.chat});save();return{ok:1}};
const ocr=async u=>{const a=u.app;if(!TS){a.ocr={s:'text check unavailable (install tesseract.js)'};return save()}
 try{const{data}=await TS.recognize(Buffer.from(a.img.split(',')[1],'base64'),'eng'),t=data.text.toLowerCase(),tp=uni(u).tpl||{kw:[],rx:''},kw=(tp.kw||[]).filter(k=>t.includes(k.toLowerCase())).length;
 a.ocr={s:'done',keywords:kw+'/'+(tp.kw||[]).length,regNoOnCard:t.includes(a.reg.toLowerCase()),firstNameOnCard:t.includes(a.name.toLowerCase().split(' ')[0]),regFormatOk:tp.rx?new RegExp(tp.rx).test(a.reg):true}}catch(e){a.ocr={s:'text check failed'}}save()};
R['POST /api/vol/apply']=(b,x)=>{const u=me(x),un=uni(u);if(['pending','approved','hold','blocked'].includes(u.vs))throw E(409,'Already applied');
 const ok=d=>/^data:image\/(png|jpeg);base64,/.test(d||'')&&d.length<=1.5e6;if(!ok(b.img)||!ok(b.selfie))throw E(400,'Upload a JPG or PNG ID photo and a selfie, each under 1 MB');
 const reg=String(b.reg||'').slice(0,20),name=String(b.name||'').slice(0,60);
 u.app={name,reg,img:b.img,selfie:b.selfie,roster:un.roster.some(r=>r.reg==reg&&r.name.toLowerCase()==name.toLowerCase()),ts:Date.now()};u.vs='pending';save();ocr(u).catch(()=>0);return{ok:1}};
R['POST /api/vol/duty']=(b,x)=>{const u=me(x);if(u.vs!='approved')throw E(403,'Not approved');u.on=b.on?1:0;u.cats=(b.cats||[]).filter(k=>CATS.includes(k));if(ZS(u)[b.zone])u.zone=b.zone;save();return{ok:1}};
R['GET /api/vol/pings']=(b,x)=>{const u=me(x);if(u.vs!='approved'||!u.on)return[];if(isSb(u)&&!D.reqs.some(r=>r.sim&&['open','active'].includes(r.st)&&(r.m.some(m=>m.id==u.id)||r.acc==u.id))&&Date.now()-(u.simAt||0)>8000){const sts=D.users.filter(v=>v.uni==u.uni&&v.vs=='none'&&v.handle.startsWith('Student')),s0=sts[Math.floor(Math.random()*sts.length)];if(s0){const ct=u.cats.length?u.cats:['tech'];D.reqs.push({id:rnd(5),uid:s0.id,uni:u.uni,cat:ct[Math.floor(Math.random()*ct.length)],zone:u.zone,urg:'Normal',st:'open',acc:null,chat:[],ts:Date.now(),m:[{id:u.id,d:1.2}],sim:1});u.simAt=Date.now();save()}}return D.reqs.filter(r=>r.st=='open'&&r.m.some(m=>m.id==u.id)).map(r=>({id:r.id,cat:r.cat,urg:r.urg,band:band(r.m.find(m=>m.id==u.id).d)}))};
R['POST /api/vol/accept/:id']=(b,x,id)=>{const u=me(x),r=D.reqs.find(v=>v.id==id);if(u.vs!='approved'||!u.on)throw E(403,'Not on duty');
 if(!r||r.st!='open'||!r.m.some(m=>m.id==u.id))throw E(409,'Already taken');r.st='active';r.acc=u.id;r.chat.push({r:'H',t:'Hi, I can help. Please meet at a lit public spot.',ts:Date.now()});if(r.sim)r.chat.push({r:'S',t:'Hi! My laptop charger stopped working near the library and I have a deadline. Can you help?',ts:Date.now()});save();return{id:r.id}};
R['GET /api/store']=(b,x)=>({pts:me(x).pts,items:D.rewards});
R['POST /api/redeem']=(b,x)=>{const u=me(x),i=D.rewards.find(v=>v.id==b.id);if(!i||u.pts<i.pts)throw E(400,'Not enough points');u.pts-=i.pts;const code=rnd(3).toUpperCase();D.redeems.push({uid:u.id,item:i.name,code,t:Date.now()});save();return{code}};
const adOn=a=>a.active&&!D.kill&&(!a.start||Date.parse(a.start)<=Date.now())&&(!a.end||Date.parse(a.end)+864e5>Date.now());
R['GET /api/ads']=(b,x)=>{me(x);const p=x.u.searchParams.get('place');if(NOADS.includes(p)||!PLACES.includes(p))return[];return D.ads.filter(a=>a.place==p&&adOn(a)).map(a=>({id:a.id,dur:a.dur,timer:a.timer}))};
// admin
R['POST /api/admin/login']=(b,x)=>{if(lim('al'+x.ip,8,9e5,1)||lim('ai'+b.id,5,9e5,1))throw E(429,'Too many attempts. Try later');
 const a=D.admins.find(v=>v.id==b.id),p=a?vp(String(b.pass||''),a.ph):false,t=a?okTotp(a.sec,b.code||''):false;
 if(!a||!p||!t){aud(String(b.id).slice(0,20),'login failed');throw E(401,'Invalid credentials')}if(t<=(a.lt||0)){aud(a.id,'login replay blocked');throw E(401,'Invalid credentials')}a.lt=t;aud(a.id,'login');sess(x,{admin:1,aid:a.id});return{ok:1}};
R['GET /api/admin/summary']=(b,x)=>{const a=adm(x),U=D.users.filter(u=>u.uni==a.uni);return{users:U.length,pending:U.filter(u=>u.vs=='pending').length,hold:U.filter(u=>u.vs=='hold').length,approved:U.filter(u=>u.vs=='approved').length,open:D.reqs.filter(r=>r.uni==a.uni&&['open','active'].includes(r.st)).length,reports:D.reports.filter(r=>r.uni==a.uni&&r.open).length,me:a.id,super:!!a.super,cu:a.uni,sandbox:!!(uni({uni:a.uni})||{}).sandbox,uniName:(uni({uni:a.uni})||{}).name,unis:a.super?D.unis.map(({id,name,sandbox})=>({id,name:name,sandbox:!!sandbox})):[],pend:D.pend.filter(q=>q.uni==a.uni).length,kill:D.kill}};
R['GET /api/admin/vols']=(b,x)=>{const a=adm(x);return D.users.filter(u=>u.uni==a.uni&&u.vs!='none').map(u=>({id:u.id,email:u.email,handle:u.handle,vs:u.vs,pts:u.pts,app:u.app}))};
R['POST /api/admin/vol/:id']=(b,x,id)=>{const a=adm(x),u=D.users.find(v=>v.id==id&&v.uni==a.uni);if(!u)throw E(404,'Not found');
 const m={approve:'approved',reject:'none',block:'blocked',unblock:'approved'};if(!m[b.a])throw E(400,'Bad action');u.vs=m[b.a];if(b.a=='reject')delete u.app;else if(b.a=='approve'&&u.app){u.app.img='';u.app.selfie=''}
 D.reports.filter(r=>r.vid==id&&r.open).forEach(r=>r.open=0);aud(a.id,b.a+' '+u.handle);return{ok:1}};
R['GET /api/admin/reports']=(b,x)=>{const a=adm(x);return D.reports.filter(r=>r.uni==a.uni).map(r=>({...r,handle:D.users.find(u=>u.id==r.vid).handle}))};
R['GET /api/admin/emergency']=(b,x)=>uni({uni:adm(x).uni}).emergency;
const apply=p=>{if(p.type=='emergency')D.unis.find(u=>u.id==p.uni).emergency=p.data;else if(p.type=='ad'){const i=D.ads.findIndex(v=>v.id==p.data.id);if(i<0)D.ads.push(p.data);else D.ads[i]=p.data}else if(p.type=='home')D.unis.find(u=>u.id==p.uni).home=p.data;else if(p.type=='addel')D.ads=D.ads.filter(v=>v.id!=p.data.id)};
const pend=(a,type,data)=>{const n=D.admins.filter(v=>v.uni==a.uni).length;if(n<2&&process.env.SINGLE_ADMIN!='1')throw E(409,'A second admin must approve this. Add one in Security first.');
 const p={id:rnd(5),type,by:a.id,uni:a.uni,data,t:Date.now()};if(n<2){apply(p);aud(a.id,type+' applied (single-admin dev mode)');return{msg:'Applied (single-admin dev mode)'}}
 D.pend=D.pend.filter(q=>!(q.by==a.id&&q.type==type&&q.uni==a.uni&&(type!='ad'||q.data.id==data.id)));D.pend.push(p);aud(a.id,type+' submitted for approval');return{msg:'Submitted. A second admin must approve it.'}};
R['POST /api/admin/emergency']=(b,x)=>{const a=adm(x),L=(b.list||[]).slice(0,8).map(e=>({l:String(e.l||'').slice(0,40),n:String(e.n||'').trim()}));
 if(L.some(e=>e.n&&!/^[0-9+\- ]{3,15}$/.test(e.n)))throw E(400,'Numbers may contain digits, spaces, + and - only');return pend(a,'emergency',L)};
R['GET /api/admin/ads']=(b,x)=>{sup(x);return{ads:D.ads,kill:D.kill}};
R['POST /api/admin/ad']=(b,x)=>{const a=sup(x);if(!PLACES.includes(b.place))throw E(400,'Placement not allowed');if(String(b.code||'').length>4000)throw E(400,'Ad code too long');
 const o={id:b.id||rnd(5),name:String(b.name||'').slice(0,40),place:b.place,code:String(b.code||''),dur:Math.max(3,+b.dur||8),timer:Math.max(0,+b.timer||0),start:b.start||'',end:b.end||'',active:!!b.active};return pend(a,'ad',o)};
R['POST /api/admin/ad/:id']=(b,x,id)=>pend(sup(x),'addel',{id});
R['GET /api/admin/pend']=(b,x)=>{const a=adm(x);return D.pend.filter(p=>p.uni==a.uni).map(p=>({id:p.id,type:p.type,by:p.by,t:p.t,data:p.type=='ad'?{...p.data,code:p.data.code.slice(0,300)}:p.data}))};
R['POST /api/admin/pend/:id']=(b,x,id)=>{const a=adm(x),p=D.pend.find(q=>q.id==id&&q.uni==a.uni);if(!p)throw E(404,'Not found');if(p.by==a.id)throw E(403,'A different admin must review this');
 if(b.a=='approve'){if(!okTotp(a.sec,b.code||''))throw E(403,'Enter your authenticator code');apply(p);aud(a.id,'approved '+p.type+' from '+p.by)}else aud(a.id,'rejected '+p.type+' from '+p.by);D.pend=D.pend.filter(q=>q.id!=id);save();return{ok:1}};
R['GET /api/admin/setup']=(b,x)=>{const a=adm(x),u=D.unis.find(v=>v.id==a.uni);return{zones:Object.entries(u.zones).map(([n,[lat,lng]])=>({n,lat,lng})),kw:u.tpl.kw,rx:u.tpl.rx,tid:(u.ms||{}).tid||''}};
R['POST /api/admin/setup']=(b,x)=>{const a=adm(x),u=D.unis.find(v=>v.id==a.uni),z={};
 for(const q of(b.zones||[]).slice(0,40)){const n=String(q.n||'').trim().slice(0,30),la=+q.lat,lo=+q.lng;if(!n||!isFinite(la)||!isFinite(lo)||Math.abs(la)>90||Math.abs(lo)>180)throw E(400,'Zone format: Name, latitude, longitude');z[n]=[la,lo]}
 if(!Object.keys(z).length)throw E(400,'Add at least one zone');const rx=String(b.rx||'').slice(0,60);try{new RegExp(rx)}catch{throw E(400,'ID number pattern is not valid')}
 if(b.tid!==undefined){const tid=String(b.tid||'').trim();if(tid&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tid))throw E(400,'Tenant ID looks like 11111111-2222-3333-4444-555555555555');u.ms={tid}}
 u.zones=z;u.tpl={kw:(b.kw||[]).map(k=>String(k).trim().slice(0,40)).filter(Boolean).slice(0,10),rx};aud(a.id,'university setup updated');return{ok:1}};
R['POST /api/admin/password']=(b,x)=>{const a=D.admins.find(v=>v.id==adm(x).id);if(lim('ap'+a.id,5,9e5,1))throw E(429,'Too many attempts');if(!vp(String(b.cur||''),a.ph)||!okTotp(a.sec,b.code||''))throw E(403,'Check your password and code');if(String(b.npass||'').length<12)throw E(400,'Use 12 or more characters');a.ph=hp(b.npass);aud(a.id,'password changed');return{ok:1}};
R['POST /api/admin/newadmin']=(b,x)=>{const a=adm(x);if(!okTotp(a.sec,b.code||''))throw E(403,'Check your authenticator code');const id=String(b.id||'').toLowerCase();if(!/^[a-z0-9_]{3,20}$/.test(id)||D.admins.some(v=>v.id==id))throw E(400,'Choose a unique ID (3 to 20 letters, digits or _)');
 const pw=rnd(6),sec=b32e(c.randomBytes(10));D.admins.push({id,uni:a.uni,ph:hp(pw),sec});aud(a.id,'admin created: '+id);return{id,pw,sec}};
R['POST /api/admin/kill']=(b,x)=>{const a=sup(x);D.kill=b.on?1:0;aud(a.id,'ads kill switch '+D.kill);return{ok:1}};
R['GET /api/admin/audit']=(b,x)=>{adm(x);return D.audit.slice(-100).reverse()};
R['GET /api/radar']=(b,x)=>{const u=me(x),z=ZS(u)[u.sz]?u.sz:u.zone,d=D.users.filter(v=>v.uni==u.uni&&v.vs=='approved'&&v.on&&v.id!=u.id).map(v=>dist(u.uni,v.zone,z)),n=d.length;
 return n<3?{few:n>0,n:0}:{n,near:d.filter(v=>v<=2.5).length,mid:d.filter(v=>v>2.5&&v<=4.2).length,far:d.filter(v=>v>4.2).length}};
const ANI=['fox','cat','panda','bear','deer','rabbit'],cap=a=>a[0].toUpperCase()+a.slice(1),pick1=()=>ANI[Math.floor(Math.random()*6)],nick=a=>cap(a)+' '+(1+Math.floor(Math.random()*99));
const isSb=u=>!!((D.unis.find(v=>v.id==u.uni))||{}).sandbox;
const rf=r=>{r.co=r.co||[];r.dj=r.dj||[];r.q=r.q||[];r.hands=r.hands||[];r.sp=r.sp||[];r.now=r.now||null;return r};
const room=(u,id)=>{const r=D.rooms.find(v=>v.id==id&&v.uni==u.uni);if(!r)throw E(404,'Room not found');return r};
const memb=(r,u)=>{if(!r.mem[u.id])throw E(403,'Join the room first');return r.mem[u.id]};
R['GET /api/lounge']=(b,x)=>{const u=me(x);return D.rooms.filter(r=>r.uni==u.uni&&(r.pub||r.mem[u.id])).map(r=>({id:r.id,title:r.title,type:r.type,pub:r.pub,n:Object.keys(r.mem).length,max:r.max,mine:!!r.mem[u.id]}))};
R['POST /api/lounge/new']=(b,x)=>{const u=me(x),t=mask(String(b.title||'')).trim().slice(0,60);if(t.length<3)throw E(400,'Give the room a topic title of at least 3 characters');if(!b.terms)throw E(400,'Please accept the Lounge terms');
 if(!['chat','ideas','music','talk'].includes(b.type))throw E(400,'Choose a room type');const pub=!!b.pub;if(!pub&&!/^\d{4,6}$/.test(String(b.pin||'')))throw E(400,'Private rooms need a 4 to 6 digit PIN');
 if(D.rooms.some(r=>r.host==u.id))throw E(409,'You already host a room. Close it first.');if(D.rooms.filter(r=>r.uni==u.uni).length>=50)throw E(429,'Too many rooms right now');
 const a=pick1(),r={id:rnd(5),uni:u.uni,title:t,type:b.type,pub,pin:pub?'':hp(String(b.pin)),host:u.id,co:[],max:Math.min(50,Math.max(2,+b.max||20)),created:Date.now(),mem:{},msgs:[],tries:{},dj:[],q:[],now:null,hands:[],sp:[]};
 r.mem[u.id]={nick:nick(a),av:a,t:Date.now()};D.rooms.push(r);save();return{id:r.id}};
R['POST /api/lounge/join/:id']=(b,x,id)=>{const u=me(x),r=room(u,id);if(r.mem[u.id])return{ok:1};const tr=r.tries[u.id]||{n:0,until:0};if(tr.until>Date.now())throw E(429,'Too many wrong PINs. Try again in a few minutes.');
 if(!r.pub&&!vp(String(b.pin||''),r.pin)){tr.n++;if(tr.n>=5){tr.until=Date.now()+6e5;tr.n=0}r.tries[u.id]=tr;save();throw E(403,'Wrong PIN')}
 if(Object.keys(r.mem).length>=r.max)throw E(409,'Room is full');const used=new Set(Object.values(r.mem).map(m=>m.nick));let a,n;do{a=pick1();n=nick(a)}while(used.has(n));
 r.mem[u.id]={nick:n,av:a,t:Date.now()};r.msgs.push({sys:1,t:n+' joined',ts:Date.now()});save();return{ok:1}};
R['GET /api/lounge/room/:id']=(b,x,id)=>{const u=me(x),r=rf(room(u,id));memb(r,u);if(isSb(u)){let ch=0;for(const k of r.hands.slice())if(Date.now()-((r.ht||{})[k]||Date.now())>4000){r.sp.push(k);r.hands=r.hands.filter(v=>v!=k);r.msgs.push({sys:1,t:(r.mem[k]||{}).nick+' was invited to the stage',ts:Date.now()});ch=1}if(ch)save()}const mod=r.host==u.id||r.co.includes(u.id),role=k=>k==r.host?'Host':r.co.includes(k)?'Co-host':r.sp.includes(k)?'Speaker':r.dj.includes(k)?'DJ':'',nk=k=>(r.mem[k]||{}).nick;
 return{ts:Date.now(),title:r.title,type:r.type,host:r.host==u.id,mod,members:Object.entries(r.mem).map(([k,m])=>({nick:m.nick,av:m.av,role:role(k),hand:r.hands.includes(k)})),
 msgs:r.msgs.slice(-100).map(m=>m.sys?{sys:1,t:m.t}:{nick:m.nick,t:m.t,me:m.u==u.id}),
 music:r.type=='music'?{now:r.now,q:r.q.map(s=>({id:s.id,nick:s.nick,title:s.title})),canAdd:mod||r.dj.includes(u.id)||isSb(u)}:null,
 voice:{speaker:mod||r.sp.includes(u.id),raised:r.hands.includes(u.id),hands:mod?r.hands.map(nk).filter(Boolean):[]},demo:isSb(u),me:(r.mem[u.id]||{}).nick}};
R['POST /api/lounge/say/:id']=(b,x,id)=>{const u=me(x),r=room(u,id),m=memb(r,u);if(lim('ls'+u.id,20,1e4))throw E(429,'Slow down a little');const t=mask(String(b.t||'')).trim().slice(0,300);if(t){r.msgs.push({u:u.id,nick:m.nick,t,ts:Date.now()});r.msgs=r.msgs.slice(-200);save()}return{ok:1}};
R['POST /api/lounge/leave/:id']=(b,x,id)=>{const u=me(x),r=room(u,id);rf(r);delete r.mem[u.id];r.co=r.co.filter(k=>k!=u.id);r.sp=r.sp.filter(k=>k!=u.id);r.dj=r.dj.filter(k=>k!=u.id);r.hands=r.hands.filter(k=>k!=u.id);
 if(r.host==u.id){const o=Object.entries(r.mem).sort((p,q)=>p[1].t-q[1].t)[0],nx=r.co.find(k=>r.mem[k])||(o&&o[0]);if(nx)r.host=nx;else D.rooms=D.rooms.filter(v=>v.id!=id)}save();return{ok:1}};
R['POST /api/lounge/close/:id']=(b,x,id)=>{const u=me(x),r=room(u,id);if(r.host!=u.id)throw E(403,'Only the host can close the room');D.rooms=D.rooms.filter(v=>v.id!=id);save();return{ok:1}};
const ytid=s=>{const m=String(s||'').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);return m&&m[1]};
const nxt=r=>{const s=r.q.shift();r.now=s?{vid:s.vid,nick:s.nick,title:s.title,start:Date.now()}:null};
R['POST /api/lounge/song/:id']=async(b,x,id)=>{const u=me(x),r=rf(room(u,id)),m=memb(r,u);if(r.type!='music')throw E(400,'Not a music room');if(!(r.host==u.id||r.co.includes(u.id)||r.dj.includes(u.id)||isSb(u)))throw E(403,'The host has not approved you to add songs');
 const vid=ytid(b.url);if(!vid)throw E(400,'Paste a YouTube link');if(r.q.some(s=>s.u==u.id)||(r.now&&r.now.nick==m.nick))throw E(409,'You can add another song after yours plays');if(r.q.length>=20)throw E(409,'Queue is full');
 let title='YouTube song';try{const o=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+vid));if([401,403,404].includes(o.status))throw E(400,'That video cannot be played here. Try another.');if(o.ok)title=String((await o.json()).title||title).slice(0,80)}catch(e){if(e.c)throw e}
 r.q.push({id:rnd(4),u:u.id,nick:m.nick,vid,title:mask(title)});if(!r.now)nxt(r);save();return{ok:1}};
R['POST /api/lounge/next/:id']=(b,x,id)=>{const u=me(x),r=rf(room(u,id));memb(r,u);if(r.now&&b.vid==r.now.vid&&Date.now()-r.now.start>8000){nxt(r);save()}return{ok:1}};
R['POST /api/lounge/skip/:id']=(b,x,id)=>{const u=me(x),r=rf(room(u,id));if(!(r.host==u.id||r.co.includes(u.id)))throw E(403,'Only the host or a co-host can skip');nxt(r);save();return{ok:1}};
R['POST /api/lounge/hand/:id']=(b,x,id)=>{const u=me(x),r=rf(room(u,id));memb(r,u);if(lim('hd'+u.id,10,6e4))throw E(429,'Slow down');r.hands=r.hands.includes(u.id)?r.hands.filter(v=>v!=u.id):r.hands.concat([u.id]);(r.ht=r.ht||{})[u.id]=Date.now();save();return{ok:1}};
R['POST /api/lounge/down/:id']=(b,x,id)=>{const u=me(x),r=rf(room(u,id));memb(r,u);r.sp=r.sp.filter(k=>k!=u.id);r.hands=r.hands.filter(k=>k!=u.id);save();return{ok:1}};
R['POST /api/lounge/perm/:id']=(b,x,id)=>{const u=me(x),r=rf(room(u,id));if(!(r.host==u.id||r.co.includes(u.id)))throw E(403,'Only the host or a co-host can do this');const k=Object.keys(r.mem).find(q=>r.mem[q].nick==b.nick);if(!k)throw E(404,'Member not found');const a=b.a;
 if(a=='dj'||a=='undj')r.dj=r.dj.filter(v=>v!=k).concat(a=='dj'?[k]:[]);
 else if(a=='stage'||a=='unstage'){r.sp=r.sp.filter(v=>v!=k).concat(a=='stage'?[k]:[]);r.hands=r.hands.filter(v=>v!=k)}
 else if(a=='cohost'&&r.host==u.id)r.co=r.co.filter(v=>v!=k).concat([k]);
 else if(a=='host'&&r.host==u.id){r.host=k;r.co=r.co.filter(v=>v!=k)}
 else if(a=='kick'&&k!=r.host){delete r.mem[k];r.sp=r.sp.filter(v=>v!=k);r.dj=r.dj.filter(v=>v!=k);r.hands=r.hands.filter(v=>v!=k);r.co=r.co.filter(v=>v!=k)}else throw E(400,'Not allowed');
 save();return{ok:1}};
R['POST /api/lounge/voice/:id']=(b,x,id)=>{const u=me(x),r=rf(room(u,id)),m=memb(r,u),U=process.env.LIVEKIT_URL,K=process.env.LIVEKIT_API_KEY,S2=process.env.LIVEKIT_API_SECRET;
 if(!U||!K||!S2)throw E(503,'Voice is not set up yet. The admin must add the LiveKit settings.');const sp=r.host==u.id||r.co.includes(u.id)||r.sp.includes(u.id),now=Math.floor(Date.now()/1e3),h=b64u(JSON.stringify({alg:'HS256',typ:'JWT'})),p=b64u(JSON.stringify({iss:K,sub:m.nick,name:m.nick,nbf:now-10,exp:now+3600,video:{room:r.id,roomJoin:true,canPublish:sp,canSubscribe:true,canPublishData:false}}));
 return{url:U,token:h+'.'+p+'.'+c.createHmac('sha256',S2).update(h+'.'+p).digest('base64url'),speaker:sp}};
R['POST /api/lounge/report/:id']=(b,x,id)=>{const u=me(x),r=room(u,id);memb(r,u);(D.lrep=D.lrep||[]).push({id:rnd(5),uni:u.uni,room:r.title,by:u.id,why:String(b.why||'').slice(0,200),t:Date.now(),msgs:r.msgs.slice(-20),mem:Object.entries(r.mem).map(([k,m])=>({k,nick:m.nick}))});save();return{ok:1}};
R['POST /api/demo/accept/:id']=(b,x,id)=>{const u=me(x),r=mine(u,id);if(!sbx(r.uni))throw E(403,'Demo only');if(r.st!='open'||r.uid!=u.id)throw E(409,'Not available');const h=D.users.find(v=>v.uni==r.uni&&v.vs=='approved'&&v.on&&v.id!=u.id);if(!h)throw E(404,'No demo helper is on duty');
 r.st='active';r.acc=h.id;r.simh=true;r.chat.push({r:'H',t:'Hi, I am a demo helper. I can help. Meet me at the lit gate lobby.',ts:Date.now()});save();return{ok:1}};
R['POST /api/me/pic']=(b,x)=>{const u=me(x);if(!/^data:image\/jpeg;base64,/.test(b.pic||'')||b.pic.length>3e5)throw E(400,'Upload a clear JPEG photo');const d=b.desc;if(!Array.isArray(d)||d.length!=128||d.some(q=>typeof q!='number'||!isFinite(q)))throw E(400,'No face data. Use a clear front-facing photo.');u.pic=b.pic;u.fd=d.map(q=>+q.toFixed(5));save();return{ok:1}};
R['GET /api/me/pic']=(b,x)=>({pic:me(x).pic||''});
R['POST /api/sos/verify']=(b,x)=>{const u=me(x);if(lim('sv'+u.id,12,6e5,1))throw E(429,'Too many attempts. Wait a few minutes.');
 if(b.pass){if(!u.ph||!vp(String(b.pass),u.ph))throw E(403,'Wrong password');return{ok:1}}
 const d=b.desc;if(!u.fd||!Array.isArray(d)||d.length!=128)throw E(400,'Face check is not available for this account');let t=0;for(let i=0;i<128;i++){const q=(+d[i])-u.fd[i];t+=q*q}const dist=Math.sqrt(t);if(!(dist<0.55))throw E(403,'Face does not match');return{ok:1,d:+dist.toFixed(3)}};
const autoDemo=r=>{const un=D.unis.find(v=>v.id==r.uni);if(!un||!un.sandbox||r.st!='open'||Date.now()-r.ts<25000)return;const h=D.users.find(v=>v.uni==r.uni&&v.vs=='approved'&&v.on);if(!h)return;r.st='active';r.acc=h.id;r.simh=true;r.chat.push({r:'H',t:'Hi, I am a demo helper. I can help. Meet me at the lit gate lobby.',ts:Date.now()});save()};
const SAMP='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="150"><rect width="240" height="150" fill="#F4F0E6" stroke="#4A3F2A"/><text x="14" y="40" font-size="16" fill="#4A3F2A">SAMPLE ID CARD</text><text x="14" y="75" font-size="12">Demo applicant</text><text x="14" y="95" font-size="12">Reg no 2008</text></svg>');
const seedDemo=pid=>{const p=D.unis.find(u=>u.id==pid),sid=pid+'_demo',now=Date.now();D.unis=D.unis.filter(u=>u.id!=sid);D.users=D.users.filter(u=>u.uni!=sid);D.reqs=D.reqs.filter(r=>r.uni!=sid);D.reports=D.reports.filter(r=>r.uni!=sid);D.rooms=D.rooms.filter(r=>r.uni!=sid);D.pend=D.pend.filter(q=>q.uni!=sid);
 const zs=Object.keys(p.zones),cats=['tech','ess','safe','food','sup','lang'],mk=(i,o)=>({id:rnd(5),uni:sid,email:'demo'+i+'@demo.invalid',ph:'',handle:'Helper '+rnd(2).toUpperCase(),vs:'none',pts:0,on:0,cats:[],zone:zs[i%zs.length],ver:1,...o});
 D.unis.push({id:sid,name:p.name+' (Demo)',domain:'demo.invalid',sandbox:true,parent:pid,emergency:[{l:'Campus security (sample)',n:'1800 000 001'},{l:'Medical centre (sample)',n:'1800 000 002'},{l:'Counselling line (sample)',n:'1800 000 003'}],roster:[{reg:'1001',name:'Demo Helper'}],zones:p.zones,tpl:p.tpl||{kw:[],rx:''},home:p.home});
 const st=[],hs=[];for(let i=0;i<30;i++)st.push(mk(i,{handle:'Student '+(i+1)}));
 for(let i=0;i<12;i++)hs.push(mk(100+i,{vs:i<8?'approved':i<10?'pending':i==10?'hold':'blocked',on:i<6?1:0,cats:cats.filter((_,j)=>(i+j)%3!=0),pts:i*15,app:i>=8&&i<10?{name:'Demo Applicant '+i,reg:String(2000+i),img:SAMP,selfie:SAMP,roster:i==8,ocr:{s:'sample'},ts:now}:undefined}));
 D.users.push(...st,...hs);
 [['done',2],['done',5],['cancelled',3],['reported',7]].forEach(([q,n],i)=>D.reqs.push({id:rnd(5),uid:st[i].id,uni:sid,cat:cats[i%6],zone:zs[i%zs.length],urg:'Normal',st:q,acc:hs[i].id,chat:[{r:'H',t:'Hi, I can help.',ts:now},{r:'S',t:'Thanks, call me on [hidden]',ts:now}],ts:now-n*36e5,m:[]}));
 D.reports.push({id:rnd(5),rid:'sample',vid:hs[10].id,uni:sid,why:'Sample report: asked for personal details',t:now-36e5,open:1,chat:[{r:'H',t:'Can you share your number?',ts:now}]});
 D.pend.push({id:rnd(5),type:'emergency',by:'demo-admin',uni:sid,data:[{l:'Campus security (sample)',n:'1800 000 009'}],t:now});
 const mr=(title,type,k)=>{const r=rf({id:rnd(5),uni:sid,title,type,pub:true,pin:'',host:st[k].id,co:[],max:20,created:now,mem:{},msgs:[],tries:{}});[0,1,2,3].forEach(j=>{r.mem[st[k+j].id]={nick:cap(ANI[j])+' '+(j+11),av:ANI[j],t:now}});r.msgs.push({u:st[k+1].id,nick:r.mem[st[k+1].id].nick,t:'Hello everyone',ts:now});D.rooms.push(r)};
 mr('Late night chat','chat',0);mr('Startup ideas','ideas',4);mr('Playlist','music',8);mr('Talk night','talk',12);D.stats=D.stats||{};const sx={};for(let i=0;i<7;i++){const k=new Date(now-i*864e5).toISOString().slice(0,10);sx[k]={req:8+(i*5)%9,done:6+(i*3)%7,rep:i%3?0:1,c_tech:4+i%3,c_ess:2+i%2,c_safe:3,c_food:1+i%3,c_sup:2,c_lang:1}}D.stats[sid]=sx};
const sup=x=>{const a=D.admins.find(v=>v.id==(x.s&&x.s.aid));if(!x.s||!x.s.admin||!a||!a.super)throw E(403,'Only the platform admin can do this');return a};
R['GET /api/admin/unis']=(b,x)=>{sup(x);return D.unis.filter(u=>!u.sandbox).map(u=>({id:u.id,name:u.name,domain:u.domain,users:D.users.filter(v=>v.uni==u.id).length,admins:D.admins.filter(v=>v.uni==u.id).length,tid:!!(u.ms&&u.ms.tid),demoOn:!!u.demoOn,demoUntil:u.demoUntil||0,hasDemo:D.unis.some(v=>v.id==u.id+'_demo')}))};
R['POST /api/admin/uni/new']=(b,x)=>{const a=sup(x),name=String(b.name||'').trim().slice(0,60),dom=String(b.domain||'').trim().toLowerCase();if(name.length<3||!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(dom))throw E(400,'Enter a university name and its email domain, like example.edu');
 let id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,24)||rnd(3);if(D.unis.some(u=>u.id==id))id+='-'+rnd(2);
 D.unis.push({id,name,domain:dom,emergency:[{l:'Campus security',n:''},{l:'Medical centre',n:''},{l:'Counselling line',n:''}],roster:[],zones:dz(),tpl:{kw:[],rx:''}});
 const pw=rnd(6),sec=b32e(c.randomBytes(10)),aid='admin-'+id.slice(0,12);D.admins.push({id:aid,uni:id,ph:hp(pw),sec});aud(a.id,'university added: '+name);return{id,admin:aid,pw,sec}};
R['POST /api/admin/uni/demo']=(b,x)=>{const a=sup(x),u=D.unis.find(v=>v.id==b.id&&!v.sandbox);if(!u)throw E(404,'Not found');
 if(b.on){if(b.reset||!D.unis.some(v=>v.id==u.id+'_demo'))seedDemo(u.id);u.demoOn=true;u.demoUntil=Date.now()+288e5}else u.demoOn=false;aud(a.id,'demo '+(b.on?'on':'off')+' for '+u.name);return{ok:1}};
R['POST /api/admin/switch']=(b,x)=>{sup(x);if(!D.unis.some(u=>u.id==b.uni))throw E(404,'Not found');x.s.cu=b.uni;save();return{ok:1}};
R['POST /api/demo/enter']=(b,x)=>{if(lim('de'+x.ip,30,6e5,1))throw E(429,'Too many attempts');const p=D.unis.find(u=>u.id==b.uni&&u.demoOn&&!u.sandbox),sid=p&&p.id+'_demo';if(!p||!D.unis.some(u=>u.id==sid))throw E(404,'Demo is not available');
 const us=D.users.filter(u=>u.uni==sid),L=b.role=='helper'?us.filter(u=>u.vs=='approved'&&u.on):us.filter(u=>u.vs=='none'&&u.handle.startsWith('Student')),t=L[Math.floor(Math.random()*L.length)];if(!t)throw E(404,'Demo is not ready. Ask the admin to reset it.');sess(x,{uid:t.id});return{ok:1}};
const HD={bands:["Good morning, it's {t}. Early start? Help is here if you need it.","It's {t}. Need a hand? Ask here anytime.","Good evening, it's {t}. Heading back? Use well-lit paths.","It's {t}. Stay in lit areas. Helpers are on duty.","It's {t}. Stay in lit areas, walk in pairs. Help is nearby."],tips:['Walk in pairs after midnight.','Keep your phone charged.','Share your location with a friend you trust.'],terms:'All messages are deleted when the room closes. Reported messages are kept briefly for moderation. Anything shared can be copied or recorded by members. Names are temporary, but the university can identify users when a report is made.'};
const hm=u=>({...HD,...((uni(u)||{}).home||{})});
R['GET /api/home']=(b,x)=>hm(me(x));
R['GET /api/admin/home']=(b,x)=>hm({uni:adm(x).uni});
R['POST /api/admin/home']=(b,x)=>{const a=adm(x),bs=(b.bands||[]).slice(0,5).map(q=>String(q).slice(0,160));if(bs.length!=5||bs.some(q=>!q.trim()))throw E(400,'Fill all five time messages');
 return pend(a,'home',{bands:bs,tips:(b.tips||[]).map(q=>String(q).trim().slice(0,120)).filter(Boolean).slice(0,10),terms:String(b.terms||'').slice(0,1500)})};
R['GET /api/admin/lounge']=(b,x)=>{const a=adm(x);return{rooms:D.rooms.filter(r=>r.uni==a.uni).map(r=>({id:r.id,title:r.title,type:r.type,pub:r.pub,n:Object.keys(r.mem).length,created:r.created})),reports:(D.lrep||[]).filter(r=>r.uni==a.uni)}};
R['POST /api/admin/lounge/close/:id']=(b,x,id)=>{const a=adm(x);D.rooms=D.rooms.filter(r=>!(r.id==id&&r.uni==a.uni));aud(a.id,'closed a lounge room');return{ok:1}};
R['GET /api/admin/stats']=(b,x)=>{const a=adm(x),S0=(D.stats||{})[a.uni]||{},days=[],cats={};
 for(let i=6;i>=0;i--){const d=new Date(Date.now()-i*864e5),k=d.toISOString().slice(0,10),v=S0[k]||{};days.push({l:d.toLocaleDateString('en',{weekday:'short'}),req:v.req||0,done:v.done||0,rep:v.rep||0});for(const q in v)if(q.startsWith('c_'))cats[q.slice(2)]=(cats[q.slice(2)]||0)+v[q]}
 const U=D.users.filter(u=>u.uni==a.uni),n=q=>U.filter(u=>u.vs==q).length;
 return{days,cats,onduty:U.filter(u=>u.vs=='approved'&&u.on).length,status:{approved:n('approved'),pending:n('pending'),hold:n('hold'),blocked:n('blocked')},rooms:D.rooms.filter(r=>r.uni==a.uni).length,points:U.reduce((t,u)=>t+u.pts,0)}};
const MSS={get:k=>(D.mss||{})[k],set:(k,v)=>{(D.mss=D.mss||{})[k]=v;save()},delete:k=>{if(D.mss)delete D.mss[k];save()}},b64u=b=>Buffer.from(b).toString('base64url');
const msErr=(res,m)=>{res.writeHead(400,{'Content-Type':'text/html'});res.end(`<p>${m}</p><p><a href="/">Back to Night OWL</a></p>`)};
const jwt=async tok=>{const[h,p,sg]=tok.split('.'),H=JSON.parse(Buffer.from(h,'base64url')),keys=(await(await fetch('https://login.microsoftonline.com/common/discovery/v2.0/keys')).json()).keys,k=keys.find(v=>v.kid==H.kid);
 if(!k||H.alg!='RS256'||!c.verify('RSA-SHA256',Buffer.from(h+'.'+p),c.createPublicKey({key:k,format:'jwk'}),Buffer.from(sg,'base64url')))throw Error('bad token');return JSON.parse(Buffer.from(p,'base64url'))};
const msAuth=async(req,res,x,u,p)=>{const id=process.env.MS_CLIENT_ID,sec=process.env.MS_CLIENT_SECRET,ru=process.env.MS_REDIRECT_URI;
 if(!id||!sec||!ru)return msErr(res,'Microsoft sign-in is not set up yet.');
 if(p=='/auth/ms'){const un=D.unis.find(v=>v.id==u.searchParams.get('uni')),tid=un&&un.ms&&un.ms.tid;if(!tid)return msErr(res,'This university has not enabled Microsoft sign-in.');
  if(lim('ms'+x.ip,20,6e5,1))return msErr(res,'Too many attempts. Try again later.');
  const st=rnd(16),nonce=rnd(16),ver=b64u(c.randomBytes(32));MSS.set(st,{uni:un.id,nonce,ver,exp:Date.now()+6e5});
  const q=new URLSearchParams({client_id:id,response_type:'code',redirect_uri:ru,response_mode:'query',scope:'openid profile email',state:st,nonce,prompt:'select_account',code_challenge:b64u(c.createHash('sha256').update(ver).digest()),code_challenge_method:'S256'});
  res.writeHead(302,{Location:`https://login.microsoftonline.com/${tid}/oauth2/v2.0/authorize?${q}`});return res.end()}
 try{const sp=u.searchParams,S=MSS.get(sp.get('state'));MSS.delete(sp.get('state'));if(!S||S.exp<Date.now()||!sp.get('code'))throw Error('state');
  const un=D.unis.find(v=>v.id==S.uni),tid=un.ms.tid;
  const r=await fetch(`https://login.microsoftonline.com/${tid}/oauth2/v2.0/token`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:id,client_secret:sec,grant_type:'authorization_code',code:sp.get('code'),redirect_uri:ru,code_verifier:S.ver})}),j=await r.json();
  if(!j.id_token)throw Error('no token');const cl=await jwt(j.id_token),mail=String(cl.preferred_username||cl.email||'').toLowerCase();
  if(cl.tid!=tid||cl.aud!=id||cl.nonce!=S.nonce||cl.exp*1000<Date.now()||cl.iss!=`https://login.microsoftonline.com/${tid}/v2.0`||!mail.endsWith('@'+un.domain))throw Error('claims');
  const key=cl.tid+':'+cl.oid;let usr=D.users.find(v=>v.msid==key)||D.users.find(v=>v.email==mail&&v.uni==un.id);
  if(!usr){usr={id:rnd(5),uni:un.id,email:mail,ph:'',handle:'Helper '+rnd(2).toUpperCase(),vs:'none',pts:0,on:0,cats:[],zone:Object.keys(ZS(un.id))[0],ver:1};D.users.push(usr)}
  usr.msid=key;usr.ver=1;save();sess(x,{uid:usr.id});res.writeHead(302,{Location:'/'});res.end()}
 catch(e){msErr(res,'Microsoft sign-in failed. Please try again or contact your admin.')}};
const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const rb=q=>{const bd=q.body;if(bd!==undefined&&bd!==null)return Promise.resolve(typeof bd=='string'?bd:Buffer.isBuffer(bd)?bd.toString():JSON.stringify(bd));return rb2(q)};
const rb2=q=>new Promise((ok,no)=>{let d='';q.on('data',v=>{d+=v;if(d.length>2e6){no();q.destroy()}});q.on('end',()=>ok(d))});
const handler=async(req,res)=>{
 const u=new URL(req.url,'http://x'),p=u.pathname,json=(k,o)=>{res.writeHead(k,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))};
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Permissions-Policy','geolocation=(self), microphone=(self), camera=(self)');if(SEC)res.setHeader('Strict-Transport-Security','max-age=31536000');res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Content-Security-Policy',"default-src 'self';img-src 'self' data: blob:;worker-src 'self' blob:;style-src 'self' 'unsafe-inline';script-src 'self' https://www.youtube.com https://s.ytimg.com;connect-src 'self' https: wss:;frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com;frame-ancestors 'none';base-uri 'none';form-action 'self'");
 const ck=Object.fromEntries((req.headers.cookie||'').split(';').map(v=>v.trim().split('=')).filter(v=>v[0]));
 const s=SS.get(ck.sid),x={s:s&&s.exp>Date.now()?s:null,ip:(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim(),res,u,ck};
 if(p.startsWith('/adframe/')){const a=D.ads.find(v=>v.id==p.slice(9));if(!x.s||!a||!adOn(a)){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':'text/html','Content-Security-Policy':"default-src https: data: 'unsafe-inline' 'unsafe-eval';frame-ancestors 'self'",'Cache-Control':'no-store'});return res.end('<body style="margin:0">'+a.code)}
 if(p=='/auth/ms'||p=='/auth/ms/callback')return msAuth(req,res,x,u,p);
 if(p.startsWith('/api/')){
  if(req.method=='POST'&&!(req.headers['content-type']||'').startsWith('application/json'))return json(415,{e:'JSON only'});
  let b={};try{const t=req.method=='POST'?await rb(req):'';b=t?JSON.parse(t):{}}catch{return json(400,{e:'Bad request'})}
  const id=(p.match(/\/([0-9a-f]{10})$/)||[])[1],f=R[req.method+' '+p.replace(/\/[0-9a-f]{10}$/,'/:id')];
  if(!f)return json(404,{e:'Not found'});
  try{return json(200,await f(b,x,id))}catch(e){return json(e.c||500,{e:e.c?e.e:'Server error'})}}
 const rel=p=='/'?'index.html':p=='/admin'?'admin.html':p.slice(1),fp=path.join(PUB,rel);
 if(!fp.startsWith(PUB)||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){res.writeHead(404);return res.end('Not found')}
 res.writeHead(200,{'Content-Type':MT[path.extname(fp)]||'application/octet-stream'});res.end(fs.readFileSync(fp))
};
const dberr=m=>/reading 'query'/i.test(m)?'DATABASE_URL is missing':/password authentication|authentication failed/i.test(m)?'wrong database user or password':/ENOTFOUND|getaddrinfo/i.test(m)?'database host not found':/ECONNREFUSED|ETIMEDOUT|timeout/i.test(m)?'cannot reach the database':/ssl/i.test(m)?'SSL problem, check the connection string':/does not exist/i.test(m)?'database name is wrong':'other database error, see the Vercel logs';
let ready;const serverless=async(req,res)=>{
 if((req.url||'').startsWith('/api/health')){let db='ok';if(!process.env.DATABASE_URL)db='DATABASE_URL is missing';else if(!pool)db='the pg package is not installed';else try{await pool.query('select 1')}catch(e){db=dberr(e.message)}
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({ok:db=='ok',node:process.version,database:db,adminPasswordSet:!!process.env.ADMIN_PASSWORD,adminKeySet:!!process.env.ADMIN_TOTP_SECRET,testCodes:process.env.TEST_SHOW_CODES=='1',singleAdmin:process.env.SINGLE_ADMIN=='1'}))}
 try{ready=ready||pool.query('create table if not exists kv(k text primary key,v jsonb not null)');await ready;await load()}catch(e){ready=null;console.error('db error',e&&e.message);res.writeHead(500,{'Content-Type':'application/json'});return res.end(JSON.stringify({e:'Database problem: '+dberr(String(e&&e.message))}))}
 const end=res.end.bind(res);res.end=(...a)=>{flush().catch(e=>console.error('save failed',e.message)).finally(()=>end(...a))};
 try{return await handler(req,res)}catch(e){console.error('handler error',e&&e.stack||e);if(!res.headersSent){res.writeHead(500,{'Content-Type':'application/json'});res.end('{"e":"Server error"}')}}};
module.exports={serverless,handler};
if(require.main===module)init().then(()=>{const K=process.env.TLS_KEY,C=process.env.TLS_CERT,srv=K&&C?require('https').createServer({key:fs.readFileSync(K),cert:fs.readFileSync(C)},handler):http.createServer(handler);
 srv.listen(PORT,()=>console.log('NightOwl: '+(K&&C?'https':'http')+'://localhost:'+PORT+'   Admin: /admin   Store: '+(pool?'Postgres':'db.json')+'   Mail: '+(mailer?'SMTP':'console (dev)')+'   ID text check: '+(TS?'on':'off')))}).catch(e=>{console.error('Startup failed:',e.message);process.exit(1)});
