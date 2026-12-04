// Nearby Services — asosiy dastur kodi
(() => {
"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ic = n => `<svg class="i" aria-hidden="true"><use href="#ic-${n}"/></svg>`;
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const LS = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
/* Tizim sozlamalari (admin panelida o'zgartiriladi); standart qiymatlar */
const SYS_KEY="ns_sys";
const SYS_DEF={name:"Nearby",sub:"Services · O'zbekiston",lang:"uz",theme:"auto",sort:"dist",radius:0,openNow:false,
  fReviews:true,fFav:true,fShare:true,fGallery:true,fPhone:true,fKabinet:true,fCompare:true,fRoute:true,fReport:true,annOn:false,annText:"",annKind:"info",maint:false,maintText:"Saytda texnik ishlar olib borilmoqda. Tez orada qaytamiz."};
let SYS=Object.assign({},SYS_DEF,LS.get(SYS_KEY,{}));
if(SYS.sub==="Services · Toshkent") SYS.sub=SYS_DEF.sub;
/* Akkauntlar (demo): har birining o'z saralanganlari va kelgan ulashishlari bor */
const ACC_KEY="ns_acc", ACCS_KEY="ns_accounts", K_SH="ns_shares";
const ACC_DEF=[{id:"guest",name:"Mehmon"},{id:"aziz",name:"Aziz"},{id:"malika",name:"Malika"},{id:"jasur",name:"Jasur"},{id:"dilnoza",name:"Dilnoza"},{id:"sardor",name:"Sardor"}];
let ACCS=LS.get(ACCS_KEY,null); if(!Array.isArray(ACCS)||!ACCS.length) ACCS=ACC_DEF.map(a=>({...a}));
if(!ACCS.some(a=>a.id==="guest")) ACCS.unshift({...ACC_DEF[0]});
let ACC_ID="guest"; try{ ACC_ID=localStorage.getItem(ACC_KEY)||"guest"; }catch(e){} if(!ACCS.some(a=>a.id===ACC_ID)) ACC_ID="guest";
const ACC_SUF=ACC_ID==="guest"?"":"_"+ACC_ID, accById=id=>ACCS.find(a=>a.id===id), accName=id=>(accById(id)||{name:"Mehmon"}).name;
const accColor=id=>{ let h=0; for(const c of String(id)) h=(h*31+c.charCodeAt(0))>>>0; return ["#4f46e5","#db2777","#ea580c","#16a34a","#0369a1","#7c3aed","#be123c","#0d9488"][h%8]; };
let SHARES=LS.get(K_SH,[]); if(!Array.isArray(SHARES)) SHARES=[];

/* ---------- dunyo koordinatalari (metr), 24 x 18 km ---------- */
const W = 24000, H = 18000;
const ORIGIN = {x:12000, y:9000, lat:41.3111, lng:69.2797};
const toLatLng = (x,y) => ({lat: ORIGIN.lat - (y-ORIGIN.y)/111000, lng: ORIGIN.lng + (x-ORIGIN.x)/83900});
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);   // dunyo koordinatalarida tekis masofa (faqat geometriya uchun)
/* Foydalanuvchiga ko'rsatiladigan masofa: xarita nuqtalari avval haqiqiy kenglik/uzunlikka qaytariladi, so'ng haversine.
   Tekis xarita hisobi Toshkentdan uzoqda 5% gacha adashadi. */
const EARTH_R=6371008.8, RAD=Math.PI/180;
function gdist(a,b){
  const la1=(ORIGIN.lat-(a.y-ORIGIN.y)/111000)*RAD, la2=(ORIGIN.lat-(b.y-ORIGIN.y)/111000)*RAD;
  const dlo=(b.x-a.x)/83900*RAD, dla=la2-la1;
  const h=Math.sin(dla/2)**2+Math.cos(la1)*Math.cos(la2)*Math.sin(dlo/2)**2;
  return 2*EARTH_R*Math.asin(Math.min(1,Math.sqrt(h)));
}

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const rnd = mulberry32(20261022);
const pick = a => a[Math.floor(rnd()*a.length)];
const range = (a,b) => a + rnd()*(b-a);

const DISTRICTS = [
  {name:"Yunusobod",x:12900,y:4300},{name:"Olmazor",x:7600,y:5200},{name:"Shayxontohur",x:8900,y:8300},
  {name:"Mirzo Ulug'bek",x:17200,y:7000},{name:"Mirobod",x:14300,y:10600},{name:"Yakkasaroy",x:11700,y:11900},
  {name:"Chilonzor",x:7200,y:12300},{name:"Uchtepa",x:3600,y:10600},{name:"Yashnobod",x:18600,y:11900},
  {name:"Sergeli",x:10600,y:16300},{name:"Bektemir",x:21000,y:15600},{name:"Yangihayot",x:5600,y:16200}
];
function ellipsePts(cx,cy,rx,ry,n){const p=[];for(let i=0;i<=n;i++){const t=i/n*Math.PI*2;p.push([Math.round(cx+rx*Math.cos(t)),Math.round(cy+ry*Math.sin(t))]);}return p;}
const ROADS = [
  {name:"Amir Temur shoh ko'chasi",major:true,label:true,pts:[[12000,9000],[12250,6500],[12600,3800],[12900,1200],[13000,-300]]},
  {name:"Shota Rustaveli ko'chasi",major:false,label:true,pts:[[12100,9150],[12400,11500],[12700,13200],[13100,18300]]},
  {name:"Bunyodkor shoh ko'chasi",major:true,label:true,pts:[[11400,9800],[9600,11200],[7400,12600],[4600,14300],[-300,16800]]},
  {name:"Mustaqillik shoh ko'chasi",major:true,label:true,pts:[[12300,8800],[14500,7900],[17300,6600],[20200,5200],[24300,3600]]},
  {name:"Navoiy ko'chasi",major:false,label:true,pts:[[11800,8900],[10000,8500],[8000,7900],[5600,7600],[2400,7500],[-300,7600]]},
  {name:"Farg'ona yo'li",major:true,label:true,pts:[[12600,9500],[14800,11000],[17400,12700],[20300,14700],[24300,17000]]},
  {name:"Labzak ko'chasi",major:false,label:true,pts:[[8800,5400],[10700,6700],[12250,7600]]},
  {name:"Qatortol ko'chasi",major:false,label:true,pts:[[6900,9000],[6600,12500],[6300,16800]]},
  {name:"Osiyo ko'chasi",major:false,label:true,pts:[[15200,2800],[15600,6800],[15900,10800],[16400,14800]]},
  {name:"Kichik halqa yo'li",major:false,label:false,pts:ellipsePts(11900,9100,4300,3600,56)},
  {name:"Katta halqa yo'li",major:true,label:false,pts:ellipsePts(12000,9300,10200,7600,80)}
];
const WATER = [
  {name:"Anhor kanali",pts:[[10300,-300],[10900,2500],[11300,5200],[11500,7600],[11650,9200],[11900,11200],[12500,13700],[13700,16300],[14400,18300]]},
  {name:"Bo'zsuv kanali",pts:[[5800,-300],[6600,3000],[7300,6200],[7900,9400],[8500,12800],[9200,15800],[9800,18300]]},
  {name:"Salor kanali",pts:[[16000,-300],[16600,3000],[17200,6000],[18300,9000],[19600,12500],[21200,18300]]}
];
const PARKS = [
  [12000,9000,270,250,0],[12900,5750,360,260,-10],[13900,4900,720,480,15],[13250,9700,430,250,-20],
  [13700,11300,620,420,10],[10500,10600,460,330,0],[16800,8200,500,300,25],[5200,9800,520,340,-15],[19400,10100,420,300,0]
];

/* ---------- toifalar ---------- */
const CATS = {
  barber:{label:"Sartaroshxona",color:"#4f46e5"},
  shop:{label:"Do'kon",color:"#db2777"},
  food:{label:"Oziq-ovqat",color:"#ea580c"},
  pharm:{label:"Dorixona",color:"#16a34a"},
  auto:{label:"Avtoservis",color:"#57534e"},
  repair:{label:"Maishiy ta'mir",color:"#7c3aed"}
};
const CAT_KEYS = Object.keys(CATS);
const PTYPES = {
  gov:{label:"Davlat tashkilotlari",one:"Davlat tashkiloti",color:"#1e3a8a",hours:"Du–Ju, 09:00–18:00"},
  park:{label:"Parklar",one:"Park",color:"#4d7c0f",hours:"Har kuni, 07:00–23:00"},
  tour:{label:"Turistik joylar",one:"Turistik joy",color:"#b45309",hours:"Har kuni, 09:00–20:00"},
  school:{label:"Maktablar",one:"Maktab",color:"#0369a1",hours:"Du–Sh, 08:00–18:00"},
  kinder:{label:"Bog'chalar",one:"Bog'cha (DMTT)",color:"#c026d3",hours:"Du–Ju, 07:00–19:00"},
  airport:{label:"Aeroport",one:"Aeroport",color:"#334155",hours:"Har kuni, 24 soat"},
  museum:{label:"Muzeylar",one:"Muzey",color:"#7f1d1d",hours:"Se–Ya, 10:00–17:00"},
  med:{label:"Shifoxonalar",one:"Shifoxona",color:"#dc2626",hours:""},
  bank:{label:"Banklar",one:"Bank",color:"#0f766e",hours:""},
  stop:{label:"Bekatlar",one:"Avtobus bekati",color:"#a16207",hours:""}
};
const DAYS = ["Du","Se","Ch","Pa","Ju","Sh","Ya"];
const DAYS_FULL = ["dushanba","seshanba","chorshanba","payshanba","juma","shanba","yakshanba"];
const ALL=[0,1,2,3,4,5,6], WK=[0,1,2,3,4,5];

const NAMES = {
  barber:["Usta Barber","Sharq sartaroshxonasi","Kamalak barbershop","Javohir sartaroshxonasi","Klassik erkaklar","Oydin go'zallik saloni","Shox Barber","Ustoz Hair Studio","Navbahor sartaroshxonasi","Qaychi va ustara","Yangi Uslub","Bek Barber"],
  shop:["Baraka do'koni","Mahalla market","Kundalik 24","Xonadon savdo","Oila market","Nur do'koni","Yangi Kun minimarket","Do'stlik savdo","Tejamkor","Bozorcha","Orzu market","Saxovat do'koni"],
  food:["Bahor choyxonasi","Somsa uyi","Lazzat oshxonasi","Tandir non","Milliy taomlar","Sharq kafesi","Palov markazi","Mazali lavash","Qozon kabob","Tushlik vaqti","Shirin non","Do'mbira kafe"],
  pharm:["Shifo dorixonasi","Salomatlik","Dori-Darmon 24","Malham dorixonasi","Sog'lom oila","Davo dorixonasi","Hayot dorixonasi","Malhambaxsh","Sihat","Tabib"],
  auto:["Usta Avto","Tez shina","Motor servis","Avto Yordam","Moy almashtirish nuqtasi","G'ildirak ustaxonasi","Avto Diagnostika","Kuzov ustasi","Yo'lchi servis","Tormoz markazi"],
  repair:["Telefon ustasi","Poyabzal ta'miri","Soat ustaxonasi","Kalit va qulf","Maishiy texnika ta'miri","Tikuvchilik ustaxonasi","Kompyuter servis","Muzlatkich ustasi","Elektrik usta","Mebel ta'miri"]
};
const DESCS = {
  barber:["Erkaklar va bolalar uchun soch olish, soqol dizayni. Oldindan yozilish mumkin.","Klassik va zamonaviy soch turmaklari, issiq sochiq bilan soqol olish."],
  shop:["Kundalik oziq-ovqat, ichimliklar, maishiy kimyo. Kartadan to'lov qabul qilinadi.","Yangi non har kuni ertalab, sut mahsulotlari va meva-sabzavot."],
  food:["Milliy taomlar, tushlik menyusi. Olib ketish va yetkazib berish bor.","Tandir somsa, palov, sho'rva. Oilaviy xonalar mavjud."],
  pharm:["Retseptli va retseptsiz dorilar, tibbiy buyumlar. Farmatsevt maslahati.","Dorilar, vitaminlar, bolalar uchun mahsulotlar."],
  auto:["Moy almashtirish, diagnostika, yurish qismi ta'miri.","Shina montaji, balansirovka, tormoz tizimi."],
  repair:["Telefon, planshet va noutbuk ta'miri. Ehtiyot qismlar joyida.","Tez va kafolatli ta'mir, narx oldindan aytiladi."]
};
const PRICES = {
  barber:[["Erkaklar soch olishi",35000,60000],["Soqol olish",20000,35000],["Bolalar soch olishi",25000,40000]],
  shop:[["Non (dona)",3000,4500],["Sut, 1 litr",11000,14000],["Tuxum, 10 dona",15000,19000]],
  food:[["Osh (porsiya)",35000,50000],["Somsa (dona)",7000,10000],["Lag'mon",30000,42000]],
  pharm:[["Paratsetamol, 10 tabletka",4000,7000],["Tibbiy niqob, 10 dona",8000,12000],["Termometr",25000,45000]],
  auto:[["Moy almashtirish (ish haqi)",50000,90000],["Shina montaji, 4 dona",80000,140000],["Kompyuter diagnostikasi",100000,180000]],
  repair:[["Telefon ekranini almashtirish",250000,600000],["Poyabzal tagini almashtirish",60000,120000],["Kalit nusxasi",15000,30000]]
};
const REVIEWS = {
  barber:{pos:["Usta juda e'tiborli, soch olish 20 daqiqada tayyor bo'ldi.","Navbat tez yurdi, narxi ham mos.","Doim shu yerga kelaman, soqolni juda toza olishadi."],mid:["Yaxshi, lekin dam olish kunlari navbat uzun."],neg:["Yozilgan vaqtimda 30 daqiqa kutib qoldim."]},
  shop:{pos:["Mahsulotlar yangi, kassada kutish yo'q.","Narxlar atrofdagi do'konlardan arzonroq.","Kech soatlarda ham ochiq, juda qulay."],mid:["Assortiment yomon emas, lekin kechqurun non tugab qoladi."],neg:["Bir mahsulotning muddati o'tgan ekan, tekshirib oling."]},
  food:{pos:["Palovi zo'r, porsiya katta.","Somsa issiq va mazali, xizmat tez.","Oila bilan kelish uchun qulay joy."],mid:["Taom yaxshi, ammo tushlikda joy topish qiyin."],neg:["Buyurtma 40 daqiqa kechikdi."]},
  pharm:{pos:["Farmatsevt yaxshi maslahat berdi.","Kerakli dorilar doim bor.","Tunda ham yordam berishdi, rahmat."],mid:["Narxlar biroz qimmatroq."],neg:["Retseptdagi dori yo'q ekan, boshqa joyga bordim."]},
  auto:{pos:["Moy almashtirish 15 daqiqada tugadi.","Usta muammoni tez topdi, ortiqcha pul so'ramadi.","Shina montaji sifatli."],mid:["Ish yaxshi, lekin oldindan yozilish kerak."],neg:["Aytilgan vaqtda tayyor bo'lmadi."]},
  repair:{pos:["Telefon ekranini bir kunda almashtirib berishdi.","Poyabzalni yangidek qilib berishdi.","Narxi oldindan aytildi, keyin oshmadi."],mid:["Sifat yaxshi, lekin 3 kun kutdim."],neg:["Ta'mirdan keyin muammo yana takrorlandi."]}
};
const PEOPLE = ["Dilnoza R.","Jasur T.","Malika A.","Sardor X.","Nodira S.","Bekzod M.","Gulnora Q.","Otabek N.","Shahzoda U.","Aziz K.","Madina Y.","Javlon E.","Feruza B.","Sherzod I.","Kamola O.","Doniyor F."];
const MAHALLA = ["Bodomzor","Navbahor","Do'stlik","Mehrjon","Bog'ishamol","Ko'kcha","Beshyog'och","Qoratosh","Nurafshon","Guliston","Olmazor","Ziyokor","Tinchlik","Istiqlol"];
const HOURS = {
  barber:()=>({open:pick(["09:00","10:00"]),close:pick(["20:00","21:00"]),days:rnd()<.5?ALL:WK}),
  shop:()=>rnd()<.25?{h24:true,days:ALL}:{open:"07:00",close:pick(["22:00","23:00"]),days:ALL},
  food:()=>({open:pick(["08:00","09:00","11:00"]),close:pick(["22:00","23:00"]),days:ALL}),
  pharm:()=>rnd()<.3?{h24:true,days:ALL}:{open:"08:00",close:"22:00",days:ALL},
  auto:()=>({open:"09:00",close:pick(["18:00","19:00"]),days:WK}),
  repair:()=>({open:"10:00",close:"19:00",days:WK})
};

/* ---------- geometriya ---------- */
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay;const t=clamp(((px-ax)*dx+(py-ay)*dy)/((dx*dx+dy*dy)||1),0,1);return Math.hypot(px-ax-t*dx,py-ay-t*dy);}
/* ---------- Toshkent markazi: OpenStreetMap ma'lumotlari (fayl ichiga joylangan — tashqi so'rov, kutish yo'q) ---------- */
const REAL=(()=>{try{return (window.NS_DATA&&window.NS_DATA.osm)||null;}catch(e){return null;}})();
const decPts=a=>{const p=[[a[0],a[1]]];for(let i=2;i<a.length;i+=2){const l=p[p.length-1];p.push([l[0]+a[i],l[1]+a[i+1]]);}return p;};
const REAL_AREAS=REAL?REAL.areas.filter(a=>a.r.length||(a.b&&a.b.length)):[];
// viloyat bo'yicha to'liq ma'lumot ichidagi shahar hududi: chetlari so'ndirilmaydi va fon bilan yopilmaydi (ostidagi viloyat ko'chalari ko'rinib turadi)
function regCov(){ REAL_AREAS.forEach(a=>{ if(a.reg) return; if(a.rid===undefined){ const r=regionAt({x:(a.bbox[0]+a.bbox[2])/2,y:(a.bbox[1]+a.bbox[3])/2}); a.rid=r?r.id:null; } a.cov=!!a.rid&&REAL_AREAS.some(o=>o.reg&&o.rid===a.rid); }); }
/* Viloyatlar bo'yicha to'liq ko'chalar: har viloyat alohida faylda, faqat xarita o'sha viloyatga yaqinlashganda yuklanadi */
const REG_IDX=(window.NS_DATA&&window.NS_DATA.regIdx)||{}, REG_VER="3", regState={};
function addRegArea(id){
  const d=window.NS_DATA&&window.NS_DATA.reg&&window.NS_DATA.reg[id]; if(!d||!REAL) return;
  const off=REAL.names.length; for(const n of d.names) REAL.names.push(n);
  // viloyat 12 km lik kataklarga bo'linadi: xarita faqat ko'rinib turgan kataklarni chizadi va marshrut grafi kichik bo'ladi (telefonda tez)
  const CELL=12000, cells=new Map();
  for(const q of d.r){ const p=q[2], key=Math.floor(p[0]/CELL)+","+Math.floor(p[1]/CELL);
    let c=cells.get(key); if(!c){ c={r:[],x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity}; cells.set(key,c); }
    c.r.push([q[0],q[1]<0?-1:q[1]+off,p,q[3]||0]);
    let x=p[0],y=p[1]; for(let i=0;;i+=2){ if(i){ x+=p[i]; y+=p[i+1]; } if(x<c.x0)c.x0=x; if(x>c.x1)c.x1=x; if(y<c.y0)c.y0=y; if(y>c.y1)c.y1=y; if(i+2>=p.length) break; } }
  const list=[...cells.values()].map(c=>({n:d.n,bbox:[c.x0,c.y0,c.x1,c.y1],r:c.r,wl:[],reg:true,rid:id}));
  REAL.areas.unshift(...list); REAL_AREAS.unshift(...list); regCov(); delete window.NS_DATA.reg[id];
  regState[id]=2; routeCache.clear(); queueReal(true);
}
function ensureRegData(){
  if(!REAL||!pxW||window.NS_ADMIN_ONLY||view.w/pxW>=90) return;
  const vx0=view.x, vy0=view.y, vx1=view.x+view.w, vy1=view.y+view.h;
  for(const id in REG_IDX){ const b=REG_IDX[id]; if(regState[id]||b[2]<vx0||b[0]>vx1||b[3]<vy0||b[1]>vy1) continue;
    regState[id]=1; const sc=document.createElement("script"); sc.src=`js/data/reg/${id}.js?v=${REG_VER}`; sc.async=true;
    sc.onload=()=>addRegArea(id); sc.onerror=()=>{ regState[id]=0; }; document.head.appendChild(sc); }
}
// kichik hudud (masalan, Toshkent markazi) katta hududdan (butun Toshkent) ustun turadi — ro'yxatda keyinroq
function realAreaAt(x,y){for(let i=REAL_AREAS.length-1;i>=0;i--){const b=REAL_AREAS[i].bbox;if(x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3])return REAL_AREAS[i];}return null;}
function areaNamed(a){ if(!a._named) a._named=a.r.filter(r=>r[1]>=0&&r[0]!=="foot").map(r=>({name:REAL.names[r[1]],cls:r[0],pts:decPts(r[2])})); return a._named; }
function nearestRoad(x,y){let best={dist:Infinity,road:null};
  const area=realAreaAt(x,y);
  if(area){ // haqiqiy hududda — faqat haqiqiy ko'cha nomlari
    for(const r of areaNamed(area)){for(let i=0;i<r.pts.length-1;i++){const d=segDist(x,y,r.pts[i][0],r.pts[i][1],r.pts[i+1][0],r.pts[i+1][1]);if(d<best.dist)best={dist:d,road:r};}}
    if(best.road) return best;
  }
  for(const r of ROADS){for(let i=0;i<r.pts.length-1;i++){const d=segDist(x,y,r.pts[i][0],r.pts[i][1],r.pts[i+1][0],r.pts[i+1][1]);if(d<best.dist)best={dist:d,road:r};}}return best;}
/* ---------- Haqiqiy ko'chalar bo'yicha yo'l topish (A*) ----------
   Graf OSM ko'chalaridan yig'iladi (chorrahalar yo'lning umumiy nuqtalari). Piyoda: barcha yo'llar, 4,8 km/soat.
   Mashinada: yo'l toifasiga qarab shahar ichidagi o'rtacha tezlik; ma'lumotda belgilangan bir tomonlama ko'chalar hisobga olinadi. Tirbandlik hisobga olinmaydi. */
const WALK_MS=4.8/3.6;
const CAR_MS={major:42/3.6,sec:34/3.6,ter:28/3.6,min:22/3.6,svc:12/3.6};
const JUNCTION_S=7; // chorrahada o'rtacha kechikish (svetofor, burilish), faqat mashinada
class MinHeap{constructor(){this.a=[];}
  push(f,n){const a=this.a;a.push([f,n]);let i=a.length-1;while(i>0){const p=(i-1)>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p;}}
  pop(){const a=this.a,top=a[0],last=a.pop();if(a.length){a[0]=last;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<a.length&&a[l][0]<a[m][0])m=l;if(r<a.length&&a[r][0]<a[m][0])m=r;if(m===i)break;[a[m],a[i]]=[a[i],a[m]];i=m;}}return top;}
  get size(){return this.a.length;}}
function* graphGen(area){
  if(area._g) return area._g;
  const idx=new Map(), X=[], Y=[], adj=[], EI=[], EJ=[], EL=[], EC=[], EO=[], C=100, cells=new Map();
  const node=(x,y)=>{const k=(x+2000000)*4194304+(y+2000000);let i=idx.get(k);if(i===undefined){i=X.length;idx.set(k,i);X.push(x);Y.push(y);adj.push([]);}return i;};
  let gn=0;
  for(const r of area.r){ if((++gn&255)===0) yield; const cls=r[0]; if(cls==="rail") continue; const p=decPts(r[2]);
    for(let t=0;t<p.length-1;t++){
      const i=node(p[t][0],p[t][1]), j=node(p[t+1][0],p[t+1][1]); if(i===j) continue;
      const len=Math.hypot(p[t+1][0]-p[t][0],p[t+1][1]-p[t][1]), e=EI.length;
      EI.push(i);EJ.push(j);EL.push(len);EC.push(cls);EO.push(r[3]||0);adj[i].push(e);adj[j].push(e);
      const n=Math.max(1,Math.ceil(len/40)); let last=null;
      for(let q=0;q<=n;q++){const x=p[t][0]+(p[t+1][0]-p[t][0])*q/n,y=p[t][1]+(p[t+1][1]-p[t][1])*q/n,k=Math.floor(x/C)*100003+Math.floor(y/C);
        if(k===last) continue; last=k; (cells.get(k)||cells.set(k,[]).get(k)).push(e);} } }
  return area._g={X,Y,adj,EI,EJ,EL,EC,EO,C,cells};
}
function graphOf(area){ if(area._g) return area._g; const it=graphGen(area); let r; while(!(r=it.next()).done); return r.value; }
// og'ir hisoblash bo'sh vaqtda ~8 ms lik bo'laklarda bajariladi (sahifa qotmaydi)
function stepGen(it,done){ const run=()=>{ const dl=performance.now()+8; let r; do{ r=it.next(); }while(!r.done&&performance.now()<dl); if(r.done){ if(done) done(r.value); } else idle(run); }; idle(run); }
function snapTo(G,x,y,carOnly){
  const C=G.C, cx=Math.floor(x/C), cy=Math.floor(y/C); let best=null;
  for(let r=0;r<=6;r++){
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){ if(Math.max(Math.abs(i),Math.abs(j))!==r) continue;
      const arr=G.cells.get((cx+i)*100003+(cy+j)); if(!arr) continue;
      for(const e of arr){ if(carOnly&&G.EC[e]==="foot") continue;
        const ax=G.X[G.EI[e]],ay=G.Y[G.EI[e]],bx=G.X[G.EJ[e]],by=G.Y[G.EJ[e]],dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1,
          t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/L2)),px=ax+t*dx,py=ay+t*dy,d=Math.hypot(x-px,y-py);
        if(!best||d<best.d) best={e,t,px,py,d}; } }
    if(best&&best.d<=r*C) break; }
  return best&&best.d<500?best:null;
}
function solveRoute(G,S,T,mode,a,b){
  const SP=G.speeds||CAR_MS, speed=e=>mode==="walk"?WALK_MS:(SP[G.EC[e]]||SP.min||CAR_MS.min);
  const allowed=e=>mode==="walk"||G.EC[e]!=="foot";
  if(!allowed(S.e)||!allowed(T.e)) return null;
  const dir=e=>mode==="drive"&&G.EO?G.EO[e]||0:0;   // 1: faqat I→J, -1: faqat J→I
  const vmax=mode==="walk"?WALK_MS:Math.max(...Object.values(SP)), heap=new MinHeap(), NN=G.X.length, gc=new Float64Array(NN).fill(Infinity), pnA=new Int32Array(NN).fill(-2), peA=new Int32Array(NN);
  const relax=(n,c,pn,pe)=>{ if(c<gc[n]){ gc[n]=c; pnA[n]=pn; peA[n]=pe; heap.push(c+Math.hypot(G.X[n]-T.px,G.Y[n]-T.py)/vmax,n); } };
  const sl=G.EL[S.e], tl=G.EL[T.e], sv=speed(S.e), tv=speed(T.e);
  if(dir(S.e)!==1) relax(G.EI[S.e],S.t*sl/sv,-1,S.e);
  if(dir(S.e)!==-1) relax(G.EJ[S.e],(1-S.t)*sl/sv,-1,S.e);
  let best=Infinity, bestNode=-1;
  if(S.e===T.e&&(!dir(S.e)||(T.t-S.t)*dir(S.e)>=0)){ best=Math.abs(S.t-T.t)*sl/sv; }   // bir xil yo'l bo'lagida: to'g'ridan-to'g'ri
  while(heap.size){
    const [f,n]=heap.pop(), g=gc[n], h=Math.hypot(G.X[n]-T.px,G.Y[n]-T.py)/vmax;
    if(f-h>g+1e-6) continue;           // eskirgan yozuv
    if(f>=best) break;
    if(n===G.EI[T.e]&&dir(T.e)!==-1){ const c=g+T.t*tl/tv; if(c<best){best=c;bestNode=n;} }
    if(n===G.EJ[T.e]&&dir(T.e)!==1){ const c=g+(1-T.t)*tl/tv; if(c<best){best=c;bestNode=n;} }
    for(const e of G.adj[n]){ if(!allowed(e)) continue; const o=dir(e); if(o&&(o===1?G.EI[e]!==n:G.EJ[e]!==n)) continue; const m=G.EI[e]===n?G.EJ[e]:G.EI[e]; relax(m,g+G.EL[e]/speed(e)+(mode==='drive'&&G.adj[m].length>=3?JUNCTION_S:0),n,e); }
  }
  if(best===Infinity) return null;
  const pts=[[a.x,a.y],[S.px,S.py]];
  if(bestNode>=0){ const nodes=[]; let n=bestNode; for(;;){ nodes.push(n); const pn=pnA[n]; if(pn<0) break; n=pn; }
    nodes.reverse().forEach(i=>pts.push([G.X[i],G.Y[i]])); }
  pts.push([T.px,T.py],[b.x,b.y]);
  let len=0; for(let i=0;i<pts.length-1;i++) len+=gdist({x:pts[i][0],y:pts[i][1]},{x:pts[i+1][0],y:pts[i+1][1]});
  const off=(S.d+T.d)/WALK_MS; // nuqtadan ko'chagacha piyoda
  return {len,min:(best+off)/60,pts};
}
const routeCache=new Map();
/* To'liq yo'l ma'lumotli viloyat (kataklarga bo'lingan): ikkala nuqta atrofidagi barcha kataklar bitta grafga yig'iladi */
const joined=new Map();
function regRouteArea(a,b){
  const m=4000, x0=Math.min(a.x,b.x)-m, y0=Math.min(a.y,b.y)-m, x1=Math.max(a.x,b.x)+m, y1=Math.max(a.y,b.y)+m;
  for(const rid in BLD_IDX){ const ra=regionAt(a), rb=regionAt(b); if(!ra||!rb||ra.id!==rid||rb.id!==rid) continue;
    const list=REAL_AREAS.filter(z=>z.reg&&z.rid===rid&&z.bbox[2]>=x0&&z.bbox[0]<=x1&&z.bbox[3]>=y0&&z.bbox[1]<=y1); if(!list.length) continue;
    const key=rid+":"+list.map(z=>REAL_AREAS.indexOf(z)).join(",");
    let j=joined.get(key); if(!j){ j={r:[].concat(...list.map(z=>z.r))}; joined.set(key,j); if(joined.size>3) joined.delete(joined.keys().next().value); }
    return j; }
  return null;
}
/* Shaharlararo yo'l: magistral va viloyatlararo yo'llar (REAL.hw + links) grafi. Boshlang'ich va oxirgi nuqta eng yaqin yo'lga
   to'g'ri chiziq bilan ulanadi (shahar ichida ~30 km/soat, 1.3x egri). Yo'l topilmasa taxminiy hisob qoladi. */
let HWG=null, hwStarted=false;
function* hwGen(){
  const r=[]; for(const h of REAL.hw) r.push([h[0]==="major"?"major":"sec",-1,h[1]]); for(const l of (REAL.links||[])) r.push(["sec",-1,l]);
  // shahar hududlaridagi asosiy yo'llar: magistrallarni shahar ichida ulaydi
  for(const z of REAL_AREAS) for(const q of z.r) if(q[0]==="major"||q[0]==="sec"||q[0]==="ter") r.push([q[0],-1,q[2]]);
  yield;
  const G=yield* graphGen({r}); G.speeds={major:85/3.6,sec:62/3.6,ter:50/3.6,min:40/3.6};
  // aniq tutashmagan yaqin uchlarni ulash (<=700 m): bo'laklar birlashadi
  const n=G.X.length, par=new Int32Array(n); for(let i=0;i<n;i++) par[i]=i;
  const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
  for(let e=0;e<G.EI.length;e++){ const a=find(G.EI[e]),b=find(G.EJ[e]); if(a!==b) par[a]=b; }
  const CS=700, grid=new Map(), gk=(x,y)=>Math.floor(x/CS)*100003+Math.floor(y/CS);
  for(let i=0;i<n;i++){ const k=gk(G.X[i],G.Y[i]); (grid.get(k)||grid.set(k,[]).get(k)).push(i); }
  yield;
  const deg=i=>G.adj[i].length;
  for(let i=0;i<n;i++){ if((i&4095)===0) yield; if(deg(i)>2) continue;   // faqat uchlar (tutashmagan chekkalar)
    const cx=Math.floor(G.X[i]/CS), cy=Math.floor(G.Y[i]/CS); let best=-1,bd=CS*CS;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){ const arr=grid.get((cx+a)*100003+(cy+b)); if(!arr) continue;
      for(const j of arr){ if(find(j)===find(i)) continue; const d=(G.X[j]-G.X[i])**2+(G.Y[j]-G.Y[i])**2; if(d<bd){bd=d;best=j;} } }
    if(best>=0){ const e=G.EI.length; G.EI.push(i); G.EJ.push(best); G.EL.push(Math.sqrt(bd)); G.EC.push("sec"); G.adj[i].push(e); G.adj[best].push(e); par[find(i)]=find(best); } }
  return HWG=G;
}
function startHw(){
  if(hwStarted||!REAL||!REAL.hw) return; hwStarted=true;
  stepGen(hwGen(),()=>{ routeCache.clear(); try{ renderOverlays(); }catch(e){} });   // tayyor bo'lgach tanlangan marshrut yo'l bo'ylab qayta chiziladi
}
function snapFar(G,p){
  let best=null;
  for(let e=0;e<G.EI.length;e++){
    const ax=G.X[G.EI[e]],ay=G.Y[G.EI[e]],bx=G.X[G.EJ[e]],by=G.Y[G.EJ[e]],dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1,
      t=Math.max(0,Math.min(1,((p.x-ax)*dx+(p.y-ay)*dy)/L2)),px=ax+t*dx,py=ay+t*dy,d=Math.hypot(p.x-px,p.y-py);
    if(!best||d<best.d) best={e,t,px,py,d}; }
  return best&&best.d<60000?best:null;
}
function farRoute(a,b){
  try{
    const G=HWG; if(!G){ startHw(); return null; }
    const S=snapFar(G,a), T=snapFar(G,b); if(!S||!T) return null;
    const acc=S.d+T.d; S.d=0; T.d=0;
    const r=solveRoute(G,S,T,"drive",a,b); if(!r) return null;
    r.len+=acc*.3; r.min+=acc*1.3/(30/3.6)/60;
    return {walk:null,drive:r,far:true};
  }catch(e){ return null; }
}
function getRoute(a,b){
  const key=`${a.x},${a.y}>${b.x},${b.y}`; if(routeCache.has(key)) return routeCache.get(key);
  let res=null;
  if(REAL&&gdist(a,b)<30000){
    // ikkala nuqtani qamrab oladigan eng kichik haqiqiy hudud
    let area=null;
    for(const z of REAL_AREAS){ const bb=z.bbox;
      if(a.x>=bb[0]&&a.x<=bb[2]&&a.y>=bb[1]&&a.y<=bb[3]&&b.x>=bb[0]&&b.x<=bb[2]&&b.y>=bb[1]&&b.y<=bb[3]&&z.r.length){
        if(!area||(bb[2]-bb[0])*(bb[3]-bb[1])<(area.bbox[2]-area.bbox[0])*(area.bbox[3]-area.bbox[1])) area=z; } }
    const full=regRouteArea(a,b); if(full) area=full;
    if(area){ try{
      const G=graphOf(area), r={};
      for(const mode of ["walk","drive"]){ const S=snapTo(G,a.x,a.y,mode==="drive"), T=snapTo(G,b.x,b.y,mode==="drive"); r[mode]=S&&T?solveRoute(G,S,T,mode,a,b):null; }
      if(r.walk||r.drive){ res=r; res.oneway=!!full; }
    }catch(e){ res=null; } }
  }
  if(!res&&REAL&&REAL.hw){ res=farRoute(a,b); if(!res&&!HWG){ return null; } }   // graf hali qurilmoqda: keshlanmaydi
  routeCache.set(key,res); return res;
}
/* tashqi xaritalarda yo'nalish: bosilgandagina ochiladi, koordinatalar faqat shu havolaga qo'yiladi */
function mapLinks(t){
  const u=toLatLng(state.user.x,state.user.y), d=toLatLng(t.x,t.y), f=v=>v.toFixed(6);
  const g=`https://www.google.com/maps/dir/?api=1&origin=${f(u.lat)},${f(u.lng)}&destination=${f(d.lat)},${f(d.lng)}&travelmode=driving`;
  const y=`https://yandex.com/maps/?rtext=${f(u.lat)},${f(u.lng)}~${f(d.lat)},${f(d.lng)}&rtt=auto`;
  return `<a class="btn mapext g" href="${g}" target="_blank" rel="noopener noreferrer">${ic("map")} Google Maps</a><a class="btn mapext y" href="${y}" target="_blank" rel="noopener noreferrer">${ic("map")} Yandex Maps</a>`;
}
/* Joy haqida rasmlar: tashqi manba bloklanadi, shuning uchun har bir turga 3 ta illyustratsiya sahifaning o'zida chiziladi
   (tashqi ko'rinish, ichki makon, xizmat). Rang va tafsilotlar joyning id'siga qarab o'zgaradi. */
function updGalArrows(g){
  const w=g.parentNode, p=w.querySelector(".prev"), n=w.querySelector(".next"); if(!p||!n) return;
  p.disabled=g.scrollLeft<4; n.disabled=g.scrollLeft+g.clientWidth>=g.scrollWidth-4;
}
document.addEventListener("scroll",e=>{ if(e.target.classList&&e.target.classList.contains("gallery")) updGalArrows(e.target); },true);
/* Haqiqiy fotolar: Wikimedia Commons (erkin litsenziyalar), har tur uchun 4 ta; muallif va litsenziya rasmning ustida ko'rsatiladi */
let PHOTOS=null;
const photosOf=k=>{ if(PHOTOS===null){ const P=window.NS_DATA&&window.NS_DATA.photos; if(!P) return undefined; PHOTOS=P; } return PHOTOS[k]; };   // rasmlar kech yuklanadi: yuklanguncha sxematik rasm ko'rsatiladi
function photoGallery(key,seedStr){
  const ph=photosOf(key); if(!ph||ph.length<3) return null;
  const off=(parseInt(String(seedStr).replace(/\D/g,""),10)||1)%ph.length, alt=(CATS[key]&&CATS[key].label)||(PTYPES[key]&&PTYPES[key].one)||"";
  const sel=[0,1,2].map(i=>ph[(off+i)%ph.length]);
  return `<div class="galwrap"><div class="gallery" role="group" aria-label="Rasmlar">${sel.map(p=>`<figure><img src="${p.d}" alt="${esc(alt)}" loading="lazy" decoding="async"><a class="credit" href="${esc(p.u)}" target="_blank" rel="noopener noreferrer" title="${esc(p.a)} · ${esc(p.l)} · Wikimedia Commons">© ${esc(p.a)} · ${esc(p.l)}</a></figure>`).join("")}</div>
    <button type="button" class="garrow prev" data-act="gal-prev" aria-label="Oldingi rasm" disabled>${ic("back")}</button>
    <button type="button" class="garrow next" data-act="gal-next" aria-label="Keyingi rasm">${ic("back")}</button></div>
    <p class="gnote">Namunaviy foto (turga mos), Wikimedia Commons</p>`;
}
function galleryHtml(key,color,seedStr){
  const real=photoGallery(key,seedStr); if(real) return real;
  const sd=(parseInt(String(seedStr).replace(/\D/g,""),10)||1)*131, R=i=>hh(sd,i,3), id="gl"+(sd%100000);
  const ico=(x,y,w,c)=>`<svg x="${x}" y="${y}" width="${w}" height="${w}" style="color:${c};fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><use href="#ic-${key}"/></svg>`;
  const defsS=`<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".9"/><stop offset="1" stop-color="#0b1a4d"/></linearGradient></defs>`,
    defsW=`<defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f1ff"/><stop offset="1" stop-color="#b9cdf0"/></linearGradient></defs>`,
    defsR=`<defs><radialGradient id="${id}r" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#03195b"/></radialGradient></defs>`;
  // 1) tashqi ko'rinish
  const bh=62+R(1)*38, bw=176+R(2)*30, bx=(320-bw)/2, by=138-bh; let far="",win="",tree="";
  for(let i=0;i<6;i++){ const w=28+R(10+i)*26, h=30+R(20+i)*50; far+=`<rect x="${i*56-10+R(30+i)*14}" y="${138-h}" width="${w}" height="${h}" fill="#fff" opacity=".10"/>`; }
  const cols=Math.floor(bw/34), rows=Math.max(1,Math.floor((bh-46)/22));
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++) win+=`<rect x="${bx+14+c*34}" y="${by+42+r*22}" width="20" height="13" rx="2" fill="#fff" opacity="${(.22+R(40+r*9+c)*.55).toFixed(2)}"/>`;
  for(const tx of [bx-26,bx+bw+26]) tree+=`<rect x="${tx-2}" y="116" width="4" height="22" fill="#0a1538"/><circle cx="${tx}" cy="108" r="${13+R(50)*5}" fill="#2fa56a" opacity=".85"/>`;
  const ext=`<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">${defsS}<rect width="320" height="180" fill="url(#${id}s)"/><circle cx="${40+R(3)*220}" cy="${28+R(4)*20}" r="14" fill="#fff" opacity=".35"/>${far}
    <rect y="138" width="320" height="42" fill="#07122f"/><rect y="156" width="320" height="3" fill="#fff" opacity=".14"/>
    ${tree}<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="${color}"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="#fff" opacity=".08"/>
    <rect x="${bx+14}" y="${by+8}" width="${bw-28}" height="28" rx="8" fill="#fff"/>${ico(bx+bw/2-11,by+11,22,color)}
    ${win}<rect x="${bx+bw/2-12}" y="116" width="24" height="22" rx="3" fill="#07122f" opacity=".85"/></svg>`;
  // 2) ichki makon
  let shelf="";
  for(let r=0;r<3;r++){ shelf+=`<rect x="22" y="${36+r*34}" width="276" height="4" rx="2" fill="#7d93c4"/>`;
    let x=26; for(let i=0;x<286;i++){ const w=10+R(60+r*20+i)*16, h=12+R(100+r*20+i)*14; shelf+=`<rect x="${x}" y="${36+r*34-h}" width="${w}" height="${h}" rx="2" fill="${R(140+r*20+i)>.55?color:"#fff"}" opacity="${(.55+R(180+r*20+i)*.4).toFixed(2)}"/>`; x+=w+4+R(220+i)*6; } }
  const inn=`<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">${defsW}<rect width="320" height="180" fill="url(#${id}w)"/>${shelf}
    <rect y="140" width="320" height="40" fill="#8aa3d6"/><rect x="40" y="124" width="240" height="26" rx="8" fill="${color}"/><rect x="40" y="124" width="240" height="8" rx="4" fill="#fff" opacity=".25"/>
    ${[70,160,250].map((x,i)=>`<line x1="${x}" y1="0" x2="${x}" y2="${14+R(240+i)*10}" stroke="#506090" stroke-width="2"/><circle cx="${x}" cy="${20+R(240+i)*10}" r="8" fill="#ffd66b"/>`).join("")}
    ${ico(144,98,32,"#fff")}</svg>`;
  // 3) xizmat
  let dots="";
  for(let i=0;i<14;i++) dots+=`<circle cx="${R(300+i)*320}" cy="${R(320+i)*180}" r="${2+R(340+i)*6}" fill="#fff" opacity="${(.06+R(360+i)*.14).toFixed(2)}"/>`;
  const det=`<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">${defsR}<rect width="320" height="180" fill="url(#${id}r)"/>${dots}
    <circle cx="160" cy="90" r="64" fill="none" stroke="#fff" opacity=".18" stroke-width="2"/><circle cx="160" cy="90" r="46" fill="#fff" opacity=".12"/>
    <rect x="118" y="48" width="84" height="84" rx="24" fill="#fff" opacity=".95"/>${ico(132,62,56,color)}</svg>`;
  const cap=["Tashqi ko'rinish","Ichki makon","Xizmat"];
  return `<div class="galwrap"><div class="gallery" role="group" aria-label="Rasmlar">${[ext,inn,det].map((svg,i)=>`<figure>${svg}<figcaption>${cap[i]}</figcaption></figure>`).join("")}</div>
    <button type="button" class="garrow prev" data-act="gal-prev" aria-label="Oldingi rasm" disabled>${ic("back")}</button>
    <button type="button" class="garrow next" data-act="gal-next" aria-label="Keyingi rasm">${ic("back")}</button></div>
    <p class="gnote">Namuna illyustratsiya, haqiqiy foto emas</p>`;
}
function routeHtml(t){
  const u=state.user, d=gdist(u,t), rt=getRoute(u,t);
  if(!rt) return `<div>${travelTxt(d)} <span class="muted">(taxminiy: bu masofa uchun yo'l ma'lumoti yo'q)</span></div>`;
  if(rt.far) return `<div class="muted">To'g'ri chiziqda ${fmtKm(d)}</div><div>Mashinada: <b>${fmtKm(rt.drive.len)} · ~${fmtMin(rt.drive.min)}</b></div>`+
    `<div class="muted small">Magistral va viloyatlararo yo'llar bo'yicha; shahar ichidagi qismi taxminiy, tirbandlik hisobga olinmagan.</div>`;
  const line=(label,r,fallback)=>r?`<div>${label}: <b>${fmtKm(r.len)} · ~${fmtMin(r.min)}</b></div>`:`<div>${label}: <span class="muted">${fallback}</span></div>`;
  return `<div class="muted">To'g'ri chiziqda ${fmtKm(d)}</div>`+line("Piyoda",rt.walk,`~${fmtMin(walkMin(d))} (taxminiy)`)+line("Mashinada",rt.drive,`~${fmtMin(driveMin(d))} (taxminiy)`)+
    `<div class="muted small">${rt.oneway?"Haqiqiy ko'chalar bo'yicha hisob; bir tomonlama ko'chalar hisobga olingan, tirbandlik hisobga olinmagan.":"Haqiqiy ko'chalar bo'yicha hisob; chorrahadagi o'rtacha kechikish bor, tirbandlik va bir tomonlama harakat hisobga olinmagan."}</div>`;
}
function nearestDistrict(x,y){let b=DISTRICTS[0],bd=Infinity;for(const d of DISTRICTS){const dd=Math.hypot(d.x-x,d.y-y);if(dd<bd){bd=dd;b=d;}}return b.name;}
function smooth(p){
  let d=`M${p[0][0]},${p[0][1]}`;
  for(let i=0;i<p.length-1;i++){
    const p0=p[i-1]||p[i],p1=p[i],p2=p[i+1],p3=p[i+2]||p2;
    const c1=[Math.round(p1[0]+(p2[0]-p0[0])/6),Math.round(p1[1]+(p2[1]-p0[1])/6)];
    const c2=[Math.round(p2[0]-(p3[0]-p1[0])/6),Math.round(p2[1]-(p3[1]-p1[1])/6)];
    d+=`C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}
function addressFor(x,y){
  const r=nearestRoad(x,y);
  if(r.dist<420) return `${r.road.name}, ${1+Math.floor(rnd()*140)}-uy`;
  return `${pick(MAHALLA)} MFY, ${1+Math.floor(rnd()*60)}-uy`;
}

/* ---------- formatlash ---------- */
const fmtKm = m => m<995 ? `${Math.max(10,Math.round(m/10)*10)} m` : `${(m/1000).toFixed(m<10000?1:0).replace(".",",")} km`;
const fmtR = r => r.toFixed(1).replace(".",",");
const fmtSum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g," ")+" so'm";
const toMin = t => {const [h,m]=t.split(":").map(Number);return h*60+m;};
function relDays(n){if(n<=0)return"bugun";if(n===1)return"kecha";if(n<7)return`${n} kun oldin`;if(n<30)return`${Math.floor(n/7)} hafta oldin`;return`${Math.floor(n/30)} oy oldin`;}
function daysText(days){
  if(days.length===7) return "Har kuni";
  if(days.join()===WK.join()) return "Du–Sh";
  if(days.join()==="0,1,2,3,4") return "Du–Ju";
  return days.map(d=>DAYS[d]).join(", ");
}
function hoursText(s){ if(s.noHours) return s.hoursRaw?esc(s.hoursRaw):"Noma'lum"; return s.h24 ? "Har kuni, 24 soat" : `${daysText(s.days)}, ${s.open}–${s.close}`; }
const stCls=st=>st.unknown?"new":st.open?(st.soon?"soon":"open"):"closed";
function status(s){
  if(s.noHours) return {open:false,unknown:true,text:"Ish vaqti noma'lum"};
  if(s.h24) return {open:true,text:"24/7 ochiq"};
  const now=new Date(), d=(now.getDay()+6)%7, m=now.getHours()*60+now.getMinutes();
  const o=toMin(s.open), c=toMin(s.close);
  if(s.days.includes(d) && m>=o && m<c){ const left=c-m; return left<=30?{open:true,soon:true,left,text:`Tez yopiladi · ${left} daqiqa`}:{open:true,left,text:`Ochiq · ${s.close} gacha`}; }
  for(let i=0;i<8;i++){
    const dd=(d+i)%7;
    if(!s.days.includes(dd)) continue;
    if(i===0){ if(m<o) return {open:false,text:`Yopiq · ${s.open} da ochiladi`}; continue; }
    return {open:false,text: i===1 ? `Yopiq · ertaga ${s.open} da` : `Yopiq · ${DAYS_FULL[dd]} ${s.open} da`};
  }
  return {open:false,text:"Yopiq"};
}
function closeWarn(s,st,tr){
  if(!st.open||s.h24||st.left==null) return "";
  const l=st.left;
  if(tr.car>l) return `<div><dt>⚠ Eslatma</dt><dd class="cwarn">Yopilishigacha ${l} daqiqa qoldi, mashinada ~${tr.car} daqiqa yo'l. Yetib borguncha yopilishi mumkin.</dd></div>`;
  if(tr.walk>l) return `<div><dt>⚠ Eslatma</dt><dd class="cwarn">Yopilishigacha ${l} daqiqa qoldi. Piyoda (~${tr.walk} daqiqa) ulgurmaysiz, mashinada ulgurasiz (~${tr.car} daqiqa).</dd></div>`;
  return "";
}
function starsHtml(n){const r=Math.round(n);return `<span class="stars" aria-label="${fmtR(n)} yulduz">${"★".repeat(r)}<span class="off">${"★".repeat(5-r)}</span></span>`;}
function ratingHtml(s){return s.count ? `<span class="rt"><span class="star">★</span>${fmtR(s.rating)} <span class="muted">(${s.count})</span></span>` : s.osm ? `<span class="muted">Baho yo'q</span>` : `<span class="pill new">Yangi</span>`;}
/* Yo'l ma'lumoti bo'lmagan uzoq masofalar uchun taxminiy model: yo'l uzunligi to'g'ri chiziqdan ~25-35% ko'p, tezlik masofaga qarab o'zgaradi. */
const roadKm=m=>m*(m<3000?1.35:m<30000?1.3:1.25);
function driveMin(m){const r=roadKm(m)/1000;return (Math.min(r,6)/25+Math.min(Math.max(r-6,0),40)/50+Math.max(r-46,0)/75)*60;}
function walkMin(m){return roadKm(m)/1000/4.8*60;}
function fmtMin(min){
  const t=Math.max(1,Math.round(min));
  if(t<60) return `${t} daq`;
  const h=Math.floor(t/60), r=t%60;
  return r?`${h} soat ${r} daq`:`${h} soat`;
}
function travelTxt(m){
  const base=`${fmtKm(m)} to'g'ri chiziqda · yo'l ~${fmtKm(roadKm(m))}`;
  return m>25000?`${base} · mashinada ~${fmtMin(driveMin(m))}`:`${base} · piyoda ~${fmtMin(walkMin(m))} · mashinada ~${fmtMin(driveMin(m))}`;
}
function travel(m){return {walk:Math.max(1,Math.round(walkMin(m))),car:Math.max(1,Math.round(driveMin(m)))};}

/* ---------- ma'lumotlarni yaratish ---------- */
const usedNames={};
function uniqueName(cat,scope="ts"){
  const u=usedNames[scope]||(usedNames[scope]={});
  const pool=NAMES[cat].filter(n=>!u[n]);
  const base = pool.length ? pick(pool) : pick(NAMES[cat]);
  u[base]=(u[base]||0)+1;
  return u[base]>1 ? `${base} (${u[base]}-filial)` : base;
}
function distFrom(avg){
  const w=[1,2,3,4,5].map(s=>Math.exp(-((s-avg)**2)/1.1)+0.03);
  const t=w.reduce((a,b)=>a+b,0);
  return w.map(x=>x/t);
}
function makeReviews(cat,avg){
  const n=3+Math.floor(rnd()*2), out=[], names=[...PEOPLE];
  const ages=Array.from({length:n},()=>Math.floor(rnd()*120)).sort((a,b)=>a-b);
  for(let i=0;i<n;i++){
    const roll=rnd(), posP=clamp((avg-3)/2,.2,.92);
    const tone = i===0 || roll<posP ? "pos" : roll<posP+(1-posP)*.6 ? "mid" : "neg";
    const stars = tone==="pos" ? (rnd()<.7?5:4) : tone==="mid" ? (rnd()<.5?4:3) : (rnd()<.5?2:1);
    const ni=Math.floor(rnd()*names.length);
    out.push({name:names.splice(ni,1)[0],stars,text:pick(REVIEWS[cat][tone]),ago:ages[i]});
  }
  return out;
}
let sid=0;
function makeService(cat,x,y,scope="ts"){
  const avg=Math.round(range(3.5,4.95)*10)/10;
  const s={id:"s"+(++sid),cat,name:uniqueName(cat,scope),region:"ts",x:Math.round(x),y:Math.round(y),
    phone:`+998 ${pick(["90","91","93","94","95","97","99","33","88"])} 000 ${String(Math.floor(rnd()*100)).padStart(2,"0")} ${String(Math.floor(rnd()*100)).padStart(2,"0")}`,
    ...HOURS[cat](),rating:avg,count:4+Math.floor(Math.pow(rnd(),1.6)*240),
    desc:pick(DESCS[cat]),
    prices:PRICES[cat].map(([n,a,b])=>[n,Math.round(range(a,b)/1000)*1000])};
  s.dist=distFrom(avg);
  s.reviews=makeReviews(cat,avg);
  s.district=nearestDistrict(s.x,s.y);
  s.address=addressFor(s.x,s.y);
  return s;
}
const services=[];
const USER0={x:12350,y:9450};
for(let i=0;i<12;i++){
  const ang=rnd()*Math.PI*2, r=150+Math.sqrt(rnd())*1100;
  services.push(makeService(CAT_KEYS[i%6],USER0.x+Math.cos(ang)*r,USER0.y+Math.sin(ang)*r));
}
DISTRICTS.forEach((d,di)=>{
  const n=["Yunusobod","Mirobod","Yakkasaroy","Chilonzor","Shayxontohur"].includes(d.name)?9:6;
  for(let i=0;i<n;i++){
    const ang=rnd()*Math.PI*2, r=300+Math.sqrt(rnd())*2000;
    services.push(makeService(CAT_KEYS[(i+di)%6],clamp(d.x+Math.cos(ang)*r,500,W-500),clamp(d.y+Math.sin(ang)*r*.85,500,H-500)));
  }
});

const places=[];
let pid=0;
function addPlace(t,name,x,y,desc,district){places.push({id:"p"+(++pid),t,name,x:Math.round(x),y:Math.round(y),desc,region:"ts",district:district||nearestDistrict(x,y)});}
const inRegion=p=>!state.region||(p.region||"ts")===state.region;
[
  ["airport","Toshkent xalqaro aeroporti",13300,14300,"Shaharning asosiy aeroporti: ichki va xalqaro reyslar. Shahar markazidan taxminan 6 km janubda."],
  ["park","Amir Temur xiyoboni",12000,9000,"Shahar markazidagi xiyobon: sayr yo'laklari, favvoralar, o'rindiqlar."],
  ["tour","Mustaqillik maydoni",11250,8650,"Shaharning bosh maydoni, bayram tadbirlari shu yerda o'tadi."],
  ["museum","Temuriylar tarixi davlat muzeyi",12350,8780,"Amir Temur va temuriylar davri tarixiga bag'ishlangan muzey."],
  ["museum","O'zbekiston tarixi davlat muzeyi",11800,8300,"Qadimgi davrdan bugungacha bo'lgan tarixiy ekspozitsiyalar."],
  ["museum","Amaliy san'at muzeyi",13200,10050,"Kashtachilik, kulolchilik va milliy hunarmandchilik namunalari."],
  ["tour","Toshkent teleminorasi",12350,5400,"Balandligi 375 m bo'lgan minora, kuzatuv maydonchasi bor."],
  ["tour","Hazrati Imom majmuasi",9300,6500,"Eski shahardagi tarixiy-me'moriy majmua."],
  ["tour","Chorsu bozori",9850,7650,"Gumbazli an'anaviy bozor: ziravorlar, non, quruq mevalar."],
  ["tour","Alisher Navoiy nomidagi teatr",11500,9350,"Opera va balet teatri, shahar markazida."],
  ["park","Yapon bog'i",12900,5750,"Yapon uslubidagi bog': ko'l, ko'prikchalar, toshli yo'laklar."],
  ["park","Botanika bog'i",13900,4900,"Ilmiy botanika bog'i, mingdan ortiq o'simlik turi."],
  ["park","Ekopark",13250,9700,"Markazdagi yashil hudud, velosiped yo'laklari bilan."],
  ["park","Bobur bog'i",13700,11300,"Katta bog': ko'l, bolalar maydonchalari, sayr yo'laklari."],
  ["park","Navro'z bog'i",10500,10600,"Dam olish bog'i, tadbirlar uchun ochiq maydon."],
  ["gov","Toshkent shahar hokimligi",11650,9100,"Shahar ijroiya hokimiyati organi. Fuqarolarni qabul qilish kunlari belgilangan."],
  ["gov","Davlat xizmatlari markazi",14100,10400,"Pasport, ma'lumotnoma va boshqa davlat xizmatlarini bir joyda olish."]
].forEach(p=>addPlace(...p));
DISTRICTS.forEach(d=>{
  addPlace("gov",`${d.name} tumani hokimligi`,d.x+range(-250,250),d.y+range(-250,250),"Tuman hokimligi: murojaatlar, fuqarolarni qabul qilish.");
  const a1=rnd()*6.28, a2=rnd()*6.28;
  addPlace("school",`${10+Math.floor(rnd()*300)}-umumta'lim maktabi`,d.x+Math.cos(a1)*range(700,1600),d.y+Math.sin(a1)*range(700,1400),"Davlat umumta'lim maktabi, 1–11-sinflar.");
  addPlace("kinder",`${100+Math.floor(rnd()*500)}-son DMTT (bog'cha)`,d.x+Math.cos(a2)*range(600,1500),d.y+Math.sin(a2)*range(600,1300),"Davlat maktabgacha ta'lim tashkiloti, 3–7 yoshli bolalar uchun.");
});

/* ---------- foydalanuvchi sharhlari (shu brauzerda saqlanadi) ---------- */
const STORE_REV="nearby-proto-reviews-v1";
const myReviews = LS.get(STORE_REV, {});
const byId = id => services.find(s=>s.id===id);
function applyReview(s,r){ s.rating = s.count ? (s.rating*s.count + r.stars)/(s.count+1) : r.stars; s.count++; s.reviews.unshift(r); }
Object.entries(myReviews).forEach(([id,list])=>{ const s=byId(id); if(s) list.forEach(r=>applyReview(s,r)); });

/* ---------- holat ---------- */
const state={q:"",cat:"all",radius:0,minRating:0,openNow:false,ex:new Set(),sort:"dist",region:null,
  layers:new Set(Object.keys(PTYPES)),pick:new Set(),sel:null,mark:null,user:{...USER0,label:"Joylashuv aniqlanmoqda…",acc:0,pending:true}};

/* ---------- xarita ---------- */
const svg=$("#map"), svgBase=$("#mapBase"), wrap=$("#mapwrap");
/* Haqiqiy qatlam canvas'da: 10 mingdan ortiq bino SVG'da surishni sekinlashtirardi, canvas'da esa bir kadr ~bir necha ms.
   Yo'llarning eni metrda (zoomga qarab o'sadi), lekin juda uzoqda ham ko'rinib turishi uchun pikselda minimum bor. */
const rc=$("#mapReal"), rctx=rc.getContext("2d");
let drawnView=null, lastDrawT=0, locPath=null;
let RC={}, RCG={}, realQueued=false, realFont="Inter, system-ui, sans-serif";
function sizeReal(){ const dpr=Math.min(2,window.devicePixelRatio||1); rc.width=Math.max(1,Math.round(pxW*dpr)); rc.height=Math.max(1,Math.round(pxH*dpr)); drawnView=null; rc.style.transform=""; queueReal(true); }
function readColors(){ const cs=getComputedStyle(document.documentElement), g=n=>cs.getPropertyValue(n).trim();
  RC={land:g("--map-land"),road:g("--map-road"),major:g("--map-road-major"),edge:g("--map-road-edge"),park:g("--map-park"),pitch:g("--map-pitch"),
      water:g("--map-water"),bldg:g("--map-bldg"),bldgEdge:g("--map-bldg-edge"),label:g("--muted"),rail:g("--map-label"),far:g("--muted")};
  const t=document.createElement("canvas").getContext("2d"); t.fillStyle=RC.land||"#000"; const fs=t.fillStyle; let rgb;
  if(fs[0]==="#") rgb=[parseInt(fs.slice(1,3),16),parseInt(fs.slice(3,5),16),parseInt(fs.slice(5,7),16)]; else rgb=(fs.match(/[\d.]+/g)||[0,0,0]).slice(0,3).map(Number);
  const dark=(rgb[0]*.299+rgb[1]*.587+rgb[2]*.114)<110;
  RCG=dark?{land:"#123a78",road:"#69707f",major:"#a3aab8",far:"#a3aab8",edge:"#0b1220",rail:"#4b5563",bldg:"#1a2233",bldgEdge:"#3a4256"}
          :{land:"#a4cbf1",road:"#6d7fa3",major:"#3f5280",far:"#3f5280",edge:"#dbe8fb",rail:"#8590a8",bldg:"#c9d6ee",bldgEdge:"#a6b6d8"};
  realFont=getComputedStyle(document.body).fontFamily||realFont; }
function onTheme(){ readColors(); queueReal(); }
try{ matchMedia("(prefers-color-scheme: dark)").addEventListener("change",onTheme); }catch(e){}
new MutationObserver(onTheme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
// surish/zoom paytida tayyor canvas rasmi CSS transform bilan siljiydi (GPU), haqiqiy qayta chizish ~150 ms da bir marta
let realFirst=true;
function queueReal(imm){ if(realQueued) return; realQueued=true;
  const go=()=>{ if(realFirst){ realFirst=false; requestAnimationFrame(()=>requestAnimationFrame(()=>{ realQueued=false; drawReal(); })); return; }   // birinchi chizish: avval sahifa ko'rinadi
      requestAnimationFrame(()=>{ realQueued=false; drawReal(); }); }, wait=imm?0:Math.max(0,150-(performance.now()-lastDrawT));
  if(wait>0) setTimeout(go,wait); else go(); }
function syncReal(){ if(!drawnView||!pxW) return; const s=drawnView.w/view.w, tx=(drawnView.x-view.x)/view.w*pxW, ty=(drawnView.y-view.y)/view.w*pxW;
  rc.style.transformOrigin="0 0"; rc.style.transform=(Math.abs(s-1)<1e-6&&Math.abs(tx)<.01&&Math.abs(ty)<.01)?"":`translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${s})`; }
const walkP=(p,a,close)=>{let x=a[0],y=a[1];p.moveTo(x,y);for(let i=2;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.lineTo(x,y);}if(close)p.closePath();};
const polyP=list=>{const p=new Path2D();(list||[]).forEach(a=>walkP(p,a,true));return p;};
const lineP=list=>{const p=new Path2D();(list||[]).forEach(a=>walkP(p,a,false));return p;};
/* Bino ma'lumoti yo'q shaharlar uchun: haqiqiy ko'chalar bo'ylab uchastkalarga bino joylashtiriladi.
   Har bir bino ko'cha yo'nalishiga to'g'ri turadi; boshqa ko'cha va binolar bilan kesishsa tashlab yuboriladi. Natija doim bir xil (seed). */
const HALF_W={major:12,sec:8.5,ter:6.5,min:4.5};
const hh=(a,b,c)=>{let x=(Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,1440670441))|0;x=Math.imul(x^(x>>>13),1274126177);x^=x>>>16;return (x>>>0)/4294967296;};
function makeBuildingGen(a){
  const roads=a.r.filter(r=>r[0] in HALF_W).map((r,idx)=>{const pts=decPts(r[2]),cum=[0];
    for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    return {cls:r[0],pts,cum,pitch:15+(idx*7919%5)};});
  if(!roads.length) return null;
  const C=40, CS=1500, rh=new Map(), bh=new Map(), key=(x,y)=>Math.floor(x/C)*100003+Math.floor(y/C), cellSegs=new Map(), done=new Map();
  const addCell=(x,y,code)=>{const k=Math.floor(x/CS)*100003+Math.floor(y/CS);let s=cellSegs.get(k);if(!s)cellSegs.set(k,s=new Set());s.add(code);};
  roads.forEach((r,ri)=>{const h=HALF_W[r.cls];
    for(let i=0;i<r.pts.length-1;i++){const [ax,ay]=r.pts[i],[bx,by]=r.pts[i+1],L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/10)),code=ri*2000000+i;
      for(let j=0;j<=n;j++){const x=ax+(bx-ax)*j/n,y=ay+(by-ay)*j/n,k=key(x,y);(rh.get(k)||rh.set(k,[]).get(k)).push(x,y,h);
        if(j%20===0||j===n){addCell(x-45,y-45,code);addCell(x+45,y-45,code);addCell(x-45,y+45,code);addCell(x+45,y+45,code);}}}});
  // haqiqiy binolar sohasi ichkarisida (chekkadan 260 m dan keyin) generatsiya yo'q; chekkada esa haqiqiy binolarga tegmagan joylarga qo'yiladi
  const M=260, realZ=REAL_AREAS.filter(z=>z.b&&z!==a), skip=realZ.map(z=>[z.bbox[0]+M,z.bbox[1]+M,z.bbox[2]-M,z.bbox[3]-M]);
  const realHit=(cx,cy,m)=>{ for(const z of realZ){ const bb=z.bbox; if(cx<bb[0]||cx>bb[2]||cy<bb[1]||cy>bb[3]) continue;
      if(!z._rc){ const h=new Map(); for(const poly of z.b){ const pts=decPts(poly); let sx=0,sy=0; for(const q of pts){sx+=q[0];sy+=q[1];} const mx=sx/pts.length,my=sy/pts.length,k=Math.floor(mx/30)*100003+Math.floor(my/30); (h.get(k)||h.set(k,[]).get(k)).push(mx,my); } z._rc=h; }
      const k0=Math.floor(cx/30),k1=Math.floor(cy/30);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){ const arr=z._rc.get((k0+i)*100003+(k1+j)); if(!arr) continue; for(let t=0;t<arr.length;t+=2) if(Math.hypot(arr[t]-cx,arr[t+1]-cy)<m*.5+9) return true; } }
    return false; };
  const clear=(cx,cy,ux,uy,w,d)=>{const k0=Math.floor(cx/C),k1=Math.floor(cy/C);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const arr=rh.get((k0+i)*100003+(k1+j));if(!arr)continue;
      for(let t=0;t<arr.length;t+=3){const dx=arr[t]-cx,dy=arr[t+1]-cy,lx=dx*ux+dy*uy,ly=-dx*uy+dy*ux,
        ex=Math.max(Math.abs(lx)-w/2,0),ey=Math.max(Math.abs(ly)-d/2,0);if(Math.hypot(ex,ey)<arr[t+2]+2.2)return false;}}
    return true;};
  const free=(cx,cy,m)=>{const k0=Math.floor(cx/C),k1=Math.floor(cy/C);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const arr=bh.get((k0+i)*100003+(k1+j));if(!arr)continue;
      for(let t=0;t<arr.length;t+=3){if(Math.hypot(arr[t]-cx,arr[t+1]-cy)<(arr[t+2]+m)*.5)return false;}}
    return true;};
  function cell(kx,ky){
    const k=kx*100003+ky; if(done.has(k)) return done.get(k);
    const out=new Path2D(); done.set(k,out);
    const set=cellSegs.get(k); if(!set) return out;
    const x0=kx*CS,y0=ky*CS,x1=x0+CS,y1=y0+CS;
    const place=(cx,cy,ux,uy,w,d)=>{
      if(cx<x0||cx>=x1||cy<y0||cy>=y1) return false;
      for(const b of skip) if(cx>b[0]&&cx<b[2]&&cy>b[1]&&cy<b[3]) return false;
      const m=Math.min(w,d); if(realZ.length&&realHit(cx,cy,Math.max(w,d))) return false; if(!free(cx,cy,m)||!clear(cx,cy,ux,uy,w,d)) return false;
      const vx=-uy,vy=ux,hw=w/2,hd=d/2;
      out.moveTo(cx-ux*hw-vx*hd,cy-uy*hw-vy*hd);out.lineTo(cx+ux*hw-vx*hd,cy+uy*hw-vy*hd);out.lineTo(cx+ux*hw+vx*hd,cy+uy*hw+vy*hd);out.lineTo(cx-ux*hw+vx*hd,cy-uy*hw+vy*hd);out.closePath();
      const kk=key(cx,cy);(bh.get(kk)||bh.set(kk,[]).get(kk)).push(cx,cy,m); return true;};
    for(const code of set){
      const ri=Math.floor(code/2000000), i=code%2000000, r=roads[ri], h=HALF_W[r.cls];
      const [ax,ay]=r.pts[i],[bx,by]=r.pts[i+1], L=r.cum[i+1]-r.cum[i]; if(L<1) continue;
      const ux=(bx-ax)/L,uy=(by-ay)/L,nx=-uy,ny=ux, P=r.pitch;
      for(let j=Math.ceil((r.cum[i]-P/2)/P); (j+.5)*P<r.cum[i+1]; j++){
        const s=(j+.5)*P-r.cum[i]; if(s<0) continue;
        const cx=ax+ux*s,cy=ay+uy*s, w=P-3-hh(ri,j,1)*3;
        for(const sd of [1,-1]){
          const q=hh(ri,j,sd+5); if(q<.1) continue;
          const d=8+hh(ri,j,sd+9)*8, off=h+4+hh(ri,j,sd+13)*5+d/2;
          if(place(cx+nx*sd*off,cy+ny*sd*off,ux,uy,w,d)&&hh(ri,j,sd+17)<.45){const d2=7+hh(ri,j,sd+21)*6, o2=off+d/2+3+d2/2; place(cx+nx*sd*o2,cy+ny*sd*o2,ux,uy,w*(.8+hh(ri,j,sd+25)*.4),d2);}
        }
      }
    }
    return out;
  }
  // ko'rinib turgan kataklarning yo'llari (yaratilmagan bo'lsa, shu yerda yaratiladi)
  // vaqt byudjeti (deadline): yangi kataklar kadrga sig'masa keyingi kadrga qoladi (l.pending), sayt qotmaydi
  return (vx0,vy0,vx1,vy1,deadline)=>{const l=[],todo=[],mx=(vx0+vx1)/2,my=(vy0+vy1)/2;
    for(let kx=Math.floor(vx0/CS);kx<=Math.floor(vx1/CS);kx++)for(let ky=Math.floor(vy0/CS);ky<=Math.floor(vy1/CS);ky++){
      const k=kx*100003+ky; if(done.has(k)) l.push(done.get(k)); else todo.push([kx,ky,Math.hypot((kx+.5)*CS-mx,(ky+.5)*CS-my)]);}
    todo.sort((a,b)=>a[2]-b[2]);
    for(let i=0;i<todo.length;i++){ if(i>0&&deadline&&performance.now()>deadline){ l.pending=true; break; } l.push(cell(todo[i][0],todo[i][1])); }
    return l;};
}
/* Haqiqiy binolar va yer maydonlari (OpenStreetMap): binolar 6 km lik kataklarda, faqat yaqinlashganda yuklanadi.
   Bunday ma'lumoti bor viloyatda bino o'ylab chizilmaydi: manbada yo'q joy bo'sh qoladi. */
const BLD_IDX=(window.NS_DATA&&window.NS_DATA.bldIdx)||{}, BLD_VER="2", bldState={}, bldPath={}, landPath={};
function hasRealBld(a){ const rid=a.rid||(regionAt({x:(a.bbox[0]+a.bbox[2])/2,y:(a.bbox[1]+a.bbox[3])/2})||{}).id; return !!BLD_IDX[rid]; }
function loadData(key,src,done){
  if(bldState[key]) return; bldState[key]=1;
  const sc=document.createElement("script"); sc.src=`${src}?v=${BLD_VER}`; sc.async=true;
  sc.onload=()=>{ done(); queueReal(true); }; sc.onerror=()=>{ bldState[key]=0; sc.remove(); }; document.head.appendChild(sc);
}
/* Juda katta bitta Path2D telefonda sekin chiziladi: ko'pburchaklar joylashuvi bo'yicha kichik bo'laklarga ajratiladi,
   faqat ko'rinib turganlari chiziladi */
function polyChunks(list,cell){
  const m=new Map();
  for(const it of list){ const rings=Array.isArray(it[0])?it:[it], a=rings[0]; let x=a[0],y=a[1],x0=x,y0=y,x1=x,y1=y; for(let i=2;i<a.length;i+=2){ x+=a[i]; y+=a[i+1]; if(x<x0)x0=x; else if(x>x1)x1=x; if(y<y0)y0=y; else if(y>y1)y1=y; }
    const key=Math.floor(a[0]/cell)+","+Math.floor(a[1]/cell); let g=m.get(key); if(!g){ g={p:new Path2D(),x0,y0,x1,y1}; m.set(key,g); }
    for(const q of rings) walkP(g.p,q,true); if(x0<g.x0)g.x0=x0; if(y0<g.y0)g.y0=y0; if(x1>g.x1)g.x1=x1; if(y1>g.y1)g.y1=y1; }
  return [...m.values()];
}
function drawLandAndBuildings(ctx,k){
  if(k>=90||window.NS_ADMIN_ONLY) return false;
  const vx0=view.x, vy0=view.y, vx1=view.x+view.w, vy1=view.y+view.h; let any=false;
  for(const rid in BLD_IDX){ const ix=BLD_IDX[rid], bb=ix.bbox; if(bb[2]<vx0||bb[0]>vx1||bb[3]<vy0||bb[1]>vy1) continue;
    const L=landPath[rid];
    if(!L) loadData("land-"+rid,`js/data/bld/${rid}_land.js`,()=>{ const d=window.NS_DATA.land[rid]; const o={}; for(const t in d) if(t!=="br") o[t]=polyChunks(d[t],5000); o.br=(d.br||[]).map(([cls,a])=>({cls,p:lineP([a]),x:a[0],y:a[1]})); landPath[rid]=o; delete window.NS_DATA.land[rid]; });
    else { any=true; const fill=(list,col,al)=>{ ctx.globalAlpha=al; ctx.fillStyle=col; for(const g of list) if(g.x1>=vx0&&g.x0<=vx1&&g.y1>=vy0&&g.y0<=vy1&&(k<25||g.x1-g.x0>20*k||g.y1-g.y0>20*k)) ctx.fill(g.p); };
      fill(L.farm,RC.park,.34); fill(L.res,"#8aa0c8",.13); fill(L.ind,"#9a8fb0",.2); fill(L.green,RC.park,.85); fill(L.pitch,RC.pitch,1); fill(L.con,"#d98a2b",.5);
      if(k<4){ ctx.globalAlpha=.9; ctx.strokeStyle="#f0a640"; ctx.lineWidth=1.2*k; ctx.setLineDash([4*k,3*k]); for(const g of L.con) if(g.x1>=vx0&&g.x0<=vx1&&g.y1>=vy0&&g.y0<=vy1) ctx.stroke(g.p); ctx.setLineDash([]); }
      ctx.globalAlpha=1; }
    if(k>=11) continue;
    const S=ix.cell, keys=ix.set||(ix.set=new Set(ix.keys));
    for(let i=Math.floor((vx0-200)/S);i<=Math.floor(vx1/S);i++) for(let j=Math.floor((vy0-200)/S);j<=Math.floor(vy1/S);j++){
      const key=i+"_"+j; if(!keys.has(key)) continue;
      const p=bldPath[key];
      if(!p){ loadData("b-"+key,`js/data/bld/${rid}_${key}.js`,()=>{ bldPath[key]=polyChunks(window.NS_DATA.bld[key],500); delete window.NS_DATA.bld[key]; }); continue; }
      any=true; ctx.fillStyle=RC.bldg; ctx.strokeStyle=RC.bldgEdge; ctx.lineWidth=.9*k;
      for(const g of p) if(g.x1>=vx0&&g.x0<=vx1&&g.y1>=vy0&&g.y0<=vy1){ ctx.fill(g.p); if(k<3) ctx.stroke(g.p); } }
  }
  return any;
}
function areaPaths(a){
  if(a._p) return a._p;
  const by={}; a.r.forEach(([c,,d])=>(by[c]=by[c]||[]).push(d));
  const roads=!a.b&&a.r.some(r=>r[0] in HALF_W), needGen=roads&&!hasRealBld(a), det=!!a.b||roads;
  const P={detail:det,gen:null,needGen,b:polyP(a.b),g:polyP(a.g),p:polyP(a.p),w:polyP(a.w),wl:lineP(a.wl),r:{},labels:[]};
  P.by=by;   // yo'l yo'llari (Path2D) sinf bo'yicha drawReal'da kadr byudjeti bilan quriladi
  const ord={major:0,sec:1,ter:2,min:3};
  areaNamed(a).forEach(r=>{ if(!(r.cls in ord)) return; let best=null,bl=0;
    for(let i=0;i<r.pts.length-1;i++){const [ax,ay]=r.pts[i],[bx,by2]=r.pts[i+1],l=Math.hypot(bx-ax,by2-ay);if(l>bl){bl=l;best=[ax,ay,bx,by2];}}
    if(best&&bl>40) P.labels.push({name:r.name,cls:r.cls,x:(best[0]+best[2])/2,y:(best[1]+best[3])/2,a:Math.atan2(best[3]-best[1],best[2]-best[0]),len:bl}); });
  P.labels.sort((x,y)=>(ord[x.cls]-ord[y.cls])||(y.len-x.len));
  return a._p=P;
}
let HW=null;
// [sinf, eni (m), min eni (px), rang, shu masshtabdan (m/px) yaqinda ko'rinadi]
const ROAD_STYLE=[["foot",2.5,.7,"edge",3],["svc",5,1,"road",5],["min",9,1.4,"road",13],["ter",13,2,"road",28],["sec",17,2.6,"major",40],["major",24,3.2,"major",40],["rail",4,1.3,"rail",40]];
/* Haqiqiy geografiya: daryo, kanal, suv havzalari, tuman chegaralari va aholi punktlari nomlari */
let GEO=null;
function geoPaths(){
  if(GEO) return GEO;
  const w=a=>{ const o=[]; let x=a[0],y=a[1]; for(let i=0;;){ const p=ll2w(x/1e5,y/1e5); o.push(Math.round(p.x),Math.round(p.y)); i+=2; if(i>=a.length) break; x+=a[i]; y+=a[i+1]; } for(let i=o.length-2;i>=2;i-=2){ o[i]-=o[i-2]; o[i+1]-=o[i-1]; } return o; };
  return GEO=Object.values(REALDATA).map(({geo:g})=>({
    water:polyP(g.w.map(w)), rivers:lineP(g.rv.map(r=>w(r[1]))), canals:lineP(g.cn.map(r=>w(r[1]))),
    border:polyP(g.d.flatMap(d=>d[1].map(w))),
    districts:g.d.map(([name,rs])=>{ const pts=decPts(w(rs.slice().sort((a,b)=>b.length-a.length)[0])); let A=0,cx=0,cy=0; for(let i=0,j=pts.length-1;i<pts.length;j=i++){ const f=pts[j][0]*pts[i][1]-pts[i][0]*pts[j][1]; A+=f; cx+=(pts[j][0]+pts[i][0])*f; cy+=(pts[j][1]+pts[i][1])*f; } return {name,x:cx/(3*A),y:cy/(3*A)}; }),
    places:g.v.map(([name,lat,lng,rank])=>{ const p=ll2w(lng,lat); return {name,x:p.x,y:p.y,rank}; }).sort((a,b)=>b.rank-a.rank)
  }));
}
function drawGeoWater(ctx,k){
  if(k>=500) return;
  for(const g of geoPaths()){ ctx.fillStyle=RC.water; ctx.fill(g.water); ctx.strokeStyle=RC.water;
    ctx.lineWidth=Math.max(60,1.8*k); ctx.stroke(g.rivers); if(k<70){ ctx.lineWidth=Math.max(9,1*k); ctx.stroke(g.canals); } }
}
/* Ko'priklar: yo'l ustidan yon to'siqli chiziq */
function drawBridges(ctx,k){
  if(k>=8) return;
  const W={major:24,sec:17,ter:13,min:9,svc:5,foot:2.5,rail:4}, m=1500, vx0=view.x-m, vy0=view.y-m, vx1=view.x+view.w+m, vy1=view.y+view.h+m;
  ctx.lineCap="butt";
  for(const rid in landPath) for(const b of landPath[rid].br){ if(b.x<vx0||b.x>vx1||b.y<vy0||b.y>vy1) continue;
    const w=Math.max(W[b.cls]||6,1.6*k); ctx.strokeStyle="#e8ecf4"; ctx.lineWidth=w+3.2*k; ctx.stroke(b.p);
    ctx.strokeStyle=b.cls==="rail"?RC.rail:RC[b.cls==="major"?"major":"road"]; ctx.lineWidth=w; ctx.stroke(b.p); }
  ctx.lineCap="round";
}
function drawGeoBorders(ctx,k){
  drawBridges(ctx,k);
  if(k>=700) return;
  for(const g of geoPaths()){ ctx.setLineDash([6*k,5*k]); ctx.strokeStyle="rgba(255,255,255,.62)"; ctx.lineWidth=1.2*k; ctx.stroke(g.border); ctx.setLineDash([]); }
}
function drawGeoLabels(ctx,k,dpr){
  if(k>=400) return;
  ctx.setTransform(dpr,0,0,dpr,0,0); ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.lineJoin="round"; ctx.lineWidth=3.5; ctx.strokeStyle="rgba(0,0,0,.55)"; ctx.fillStyle="#ffffff";
  const placed=[];
  const put=(name,x,y,font)=>{ const sx=(x-view.x)/k, sy=(y-view.y)/k; if(sx<-60||sx>pxW+60||sy<-20||sy>pxH+20) return;
    ctx.font=`${font} ${realFont}`; const t=lang==="uz"?name:trText(name), r=ctx.measureText(t).width/2+4;
    if(placed.some(p=>Math.abs(p[0]-sx)<r+p[2]&&Math.abs(p[1]-sy)<15)) return; placed.push([sx,sy,r]); ctx.strokeText(t,sx,sy); ctx.fillText(t,sx,sy); };
  for(const g of geoPaths()){
    if(k>=45) for(const d of g.districts) put(d.name,d.x,d.y,"700 12px");
    if(k<150) for(const p of g.places) if(p.rank||k<45) put(p.name,p.x,p.y+(k<3?0:12*k),p.rank?"700 12px":"500 11px");
  }
}
function drawReal(){
  const ctx=rctx, dpr=rc.width/pxW, k=view.w/pxW;
  lastDrawT=performance.now(); drawnView={x:view.x,y:view.y,w:view.w}; rc.style.transform="";
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,rc.width,rc.height);
  if(!REAL){ $("#osmattr").hidden=true; return; }
  const s=dpr/k; ctx.setTransform(s,0,0,s,-view.x*s,-view.y*s);
  ctx.lineCap="round"; ctx.lineJoin="round";
  const vx0=view.x, vy0=view.y, vx1=view.x+view.w, vy1=view.y+view.h;
  const dl=performance.now()+10; let pend=false, fresh=false, builtRoad=false;   // kadr byudjeti: og'ir hisoblash kadrlarga bo'linadi
  // shaharlararo yo'llar: har qanday masshtabda, ingichka
  if(!HW){ HW={major:lineP(REAL.hw.filter(h=>h[0]==="major").map(h=>h[1])),sec:lineP(REAL.hw.filter(h=>h[0]!=="major").map(h=>h[1]).concat(REAL.links||[]))}; }
  const LOC=!!localLimit(), lf=LOC?.45:1;   // viloyat rejimi: butun ko'rinish bir xil fon, haqiqiy yo'llar uzoqroq masshtabgacha
  let LP=null;
  if(LOC){ ctx.fillStyle=RC.land; ctx.fillRect(vx0,vy0,view.w,view.h);
    // hudud chegarasi (shahar konturi): ichida - haqiqiy yo'llar, tashqarisi biroz to'qroq; chizma kontur bo'ylab qirqiladi
    const rid=state.region; LP=(locPath&&locPath.id===rid)?locPath.p:(locPath={id:rid,p:new Path2D(regionD(regionById(rid)))}).p;
  }
  ctx.save(); if(LP) ctx.clip(LP,"evenodd");   // viloyat rejimi: chegaradan tashqarida hech narsa chizilmaydi
  const RC0=RC; RC=Object.assign({},RC,RCG); if(!LOC) RC.land=RC0.land; else { ctx.fillStyle=RC.land; ctx.fillRect(vx0,vy0,view.w,view.h); }   // barcha chiziqlar (yo'l, temir yo'l) kulrang; chegaralar oq
  const hwW=k>150?1:k>40?1.4:2;
  const drawHW=()=>{
  if(k<40){ ctx.strokeStyle=RC.edge; ctx.lineWidth=(hwW+1.4)*k; ctx.stroke(HW.sec); ctx.stroke(HW.major); }
  // uzoqdan ko'rinish uchun ochiq rang (to'q fonda ham, yorug' fonda ham farqlanadi)
  ctx.strokeStyle=k>40?RC.far:RC.major; ctx.lineWidth=(k>40?2:hwW*.9)*k; ctx.stroke(HW.sec); ctx.lineWidth=(k>40?3:hwW*1.3)*k; ctx.stroke(HW.major);
  }; drawHW();
  ctx.globalAlpha=1;
  const real=drawLandAndBuildings(ctx,k);
  drawGeoWater(ctx,k);
  let any=REAL.hw.length>0||real;
  if(k<(LOC?90:40)) for(const a of REAL_AREAS){
    const bb=a.bbox; if(bb[2]<vx0||bb[0]>vx1||bb[3]<vy0||bb[1]>vy1) continue;
    const P=areaPaths(a); any=true;
    // viloyat rejimi: ma'lumot tugaydigan chetdagi uzilgan yo'l uchlari chizilmaydi (chekinib qirqiladi)
    const inset=LOC&&!a.b&&!a.cov&&!a.reg;   // viloyat rejimi: ma'lumot chegarasi to'rtburchak bo'lib ko'rinmasin, mayda yo'llar oval bo'ylab asta so'nadi
    if(inset){ ctx.save(); ctx.beginPath(); ctx.rect(bb[0],bb[1],bb[2]-bb[0],bb[3]-bb[1]); ctx.clip(); }   // chegaradan chiqib ketgan yo'l parchalari qirqiladi (so'nmay qolib, to'g'ri chiziq hosil qilmasin)
    if(!a.b&&!LOC&&!a.cov&&!a.reg){ ctx.fillStyle=RC.land; ctx.fillRect(bb[0],bb[1],bb[2]-bb[0],bb[3]-bb[1]); } // ostidagi sxematik chizmani yopadi (ichma-ich markaziy hudud katta hududning ustida, o'z to'rtburchagini bo'yamaydi)
    if(P.detail){ ctx.fillStyle=RC.park; ctx.fill(P.g); ctx.fillStyle=RC.pitch; ctx.fill(P.p); ctx.fillStyle=RC.water; ctx.fill(P.w); }
    ctx.strokeStyle=RC.water; ctx.lineWidth=Math.max(10,2.5*k); ctx.stroke(P.wl);
    if(P.detail&&k<11){ if(P.needGen&&!P.gen){ if(!fresh||performance.now()<dl){ P.gen=makeBuildingGen(a)||(()=>[]); fresh=true; } else pend=true; }
      const bl=P.needGen?(P.gen?P.gen(Math.max(vx0,bb[0]),Math.max(vy0,bb[1]),Math.min(vx1,bb[2]),Math.min(vy1,bb[3]),dl):[]):[P.b]; if(bl.pending) pend=true; ctx.fillStyle=RC.bldg; for(const b of bl) ctx.fill(b); if(k<3){ ctx.strokeStyle=RC.bldgEdge; ctx.lineWidth=.9*k; for(const b of bl) ctx.stroke(b); } }
    const st=[], wd=r=>Math.max(r[1],r[2]*k);
    for(const r of ROAD_STYLE){ if(k*lf>=r[4]||!P.by[r[0]]) continue;
      if(!P.r[r[0]]){ if(!builtRoad||performance.now()<dl){ P.r[r[0]]=lineP(P.by[r[0]]); builtRoad=true; } else { pend=true; continue; } }
      st.push(r); }
    for(const r of st){ if(r[0]==="foot"||r[0]==="rail") continue; ctx.strokeStyle=RC.edge; ctx.lineWidth=wd(r)+1.6*k; ctx.stroke(P.r[r[0]]); }
    for(const r of st){ ctx.strokeStyle=RC[r[3]]; ctx.lineWidth=wd(r); if(r[0]==="rail") ctx.setLineDash([7*k,6*k]); ctx.stroke(P.r[r[0]]); ctx.setLineDash([]); }
    // chegara qirrasi: ma'lumot tugaydigan joyda keskin chiziq bo'lmasligi uchun fon rangiga asta so'nadi
    if(!a.b&&!LOC&&!a.cov&&!a.reg){ const F=Math.min(Math.max(70*k,400),2500), N=10, W=bb[2]-bb[0], H=bb[3]-bb[1]; ctx.fillStyle=RC.land;
      for(let i=0;i<N;i++){ const d=F/N, a=1-i/N; ctx.globalAlpha=a*a;
        if(bb[0]+i*d<vx1&&bb[0]+(i+1)*d>vx0){ ctx.fillRect(bb[0]+i*d,bb[1],d+1,H); }
        if(bb[2]-(i+1)*d<vx1&&bb[2]-i*d>vx0){ ctx.fillRect(bb[2]-(i+1)*d-1,bb[1],d+1,H); }
        if(bb[1]+i*d<vy1&&bb[1]+(i+1)*d>vy0){ ctx.fillRect(bb[0],bb[1]+i*d,W,d+1); }
        if(bb[3]-(i+1)*d<vy1&&bb[3]-i*d>vy0){ ctx.fillRect(bb[0],bb[3]-(i+1)*d-1,W,d+1); } }
      ctx.globalAlpha=1; }
    if(inset){ const lc=rgbaOf(RC.land), cx=(bb[0]+bb[2])/2, cy=(bb[1]+bb[3])/2;
      ctx.save(); ctx.beginPath(); ctx.rect(bb[0],bb[1],bb[2]-bb[0],bb[3]-bb[1]); ctx.clip();
      ctx.translate(cx,cy); ctx.scale((bb[2]-bb[0])/2,(bb[3]-bb[1])/2);
      const g=ctx.createRadialGradient(0,0,0,0,0,1); g.addColorStop(0,lc(0)); g.addColorStop(.66,lc(0)); g.addColorStop(.84,lc(.5)); g.addColorStop(.95,lc(.92)); g.addColorStop(1,lc(1));
      ctx.fillStyle=g; ctx.fillRect(-1,-1,2,2); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(bb[0],bb[1],bb[2]-bb[0],bb[3]-bb[1]); ctx.clip(); drawHW(); ctx.restore(); ctx.restore(); }
  }
  drawGeoBorders(ctx,k);
  ctx.restore();
  if(LP){ ctx.setLineDash([]); ctx.lineJoin="round"; ctx.strokeStyle="rgba(0,0,0,.38)"; ctx.lineWidth=4.4*k; ctx.stroke(LP);
    ctx.strokeStyle="#ffffff"; ctx.lineWidth=2.2*k; ctx.stroke(LP); }
  RC=RC0;
  $("#osmattr").hidden=!any;
  if(k<3.4){ ctx.setTransform(dpr,0,0,dpr,0,0); const placed=[], seen={};
    for(const a of REAL_AREAS){ const bb=a.bbox; if(bb[2]<vx0||bb[0]>vx1||bb[3]<vy0||bb[1]>vy1) continue; drawRealLabels(ctx,k,areaPaths(a).labels,placed,seen); } }
  drawGeoLabels(ctx,k,dpr);
  if(pend) queueReal(true); else if(k<11) prefetchCells();
}
// ekran atrofidagi binolarni bo'sh vaqtda oldindan tayyorlash: tez surganda ham binolar kech chiqmaydi
let pfTok=0;
function prefetchCells(){
  const tok=++pfTok;
  const run=()=>{ if(tok!==pfTok) return; const dl=performance.now()+6; let more=false;
    const ex=.4, x0=view.x-view.w*ex, y0=view.y-view.h*ex, x1=view.x+view.w*(1+ex), y1=view.y+view.h*(1+ex);
    for(const a of REAL_AREAS){ const bb=a.bbox, P=a._p; if(!P||!P.needGen||!P.gen||bb[2]<x0||bb[0]>x1||bb[3]<y0||bb[1]>y1) continue;
      const l=P.gen(Math.max(x0,bb[0]),Math.max(y0,bb[1]),Math.min(x1,bb[2]),Math.min(y1,bb[3]),dl); if(l.pending) more=true; }
    if(more) idle(run); };
  idle(run);
}
function rgbaOf(col){ const C=rgbaOf.c||(rgbaOf.c={}); let m=C[col]; if(!m){ const cx=document.createElement("canvas").getContext("2d"); cx.fillStyle=col; const v=String(cx.fillStyle); let r,g,b; if(v[0]==="#"){ r=parseInt(v.slice(1,3),16); g=parseInt(v.slice(3,5),16); b=parseInt(v.slice(5,7),16); } else { const q=v.match(/[\d.]+/g)||[0,0,0]; r=+q[0]; g=+q[1]; b=+q[2]; } m=C[col]=a=>"rgba("+r+","+g+","+b+","+a+")"; } return m; }
const idle=f=>("requestIdleCallback" in window)?requestIdleCallback(f,{timeout:250}):setTimeout(f,40);
function drawRealLabels(ctx,k,labels,placed,seen){
  ctx.font=`600 11px ${realFont}`; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.lineJoin="round";
  for(const L of labels){
    if(L.cls==="min"&&k>1.8) continue;
    const sx=(L.x-view.x)/k, sy=(L.y-view.y)/k;
    if(sx<-60||sx>pxW+60||sy<-20||sy>pxH+20) continue;
    const w=ctx.measureText(L.name).width; if(w>L.len/k*1.15) continue; // nom ko'cha bo'lagidan uzun bo'lsa yozilmaydi
    if((seen[L.name]||[]).some(p=>Math.hypot(p[0]-sx,p[1]-sy)<260)) continue;
    const r=w/2+6; if(placed.some(p=>Math.hypot(p[0]-sx,p[1]-sy)<r+p[2])) continue;
    placed.push([sx,sy,r]); (seen[L.name]=seen[L.name]||[]).push([sx,sy]);
    let a=L.a; if(a>Math.PI/2) a-=Math.PI; if(a<-Math.PI/2) a+=Math.PI;
    ctx.save(); ctx.translate(sx,sy); ctx.rotate(a);
    ctx.lineWidth=3.5; ctx.strokeStyle=RC.land; ctx.strokeText(L.name,0,0); ctx.fillStyle=RC.label; ctx.fillText(L.name,0,0);
    ctx.restore();
  }
}
let view={x:0,y:0,w:14000,h:10000}, pxW=800, pxH=600, anim=0, markersDirty=true, scaledEls=[], lastScaleK=-1;
const kpx=()=>view.w/pxW;
const W_MIN=1200, W_MAX=2200000;
function setCenter(cx,cy,w){view.w=clamp(w,W_MIN,W_MAX);view.h=view.w*pxH/pxW;view.x=cx-view.w/2;view.y=cy-view.h/2;clampView();}
/* "Faqat mening hududim" rejimida xarita hududdan tashqariga chiqmaydi va undan uzoqqa uzoqlashmaydi; "Butun davlat" bosilganda erkin */
const boxCache={};
function regionBox(r){
  if(boxCache[r.id]) return boxCache[r.id];
  let x0=1e12,y0=1e12,x1=-1e12,y1=-1e12; const add=(x,y)=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);};
  const g=typeof REG_RINGS!=="undefined"&&HAVE_REAL_REG?REG_RINGS[r.id]:null;
  if(g) g.o.forEach(ring=>ring.forEach(q=>add(q.x,q.y)));
  else if(r===TASH_CITY){ add(r.cx-r.rx,r.cy-r.ry); add(r.cx+r.rx,r.cy+r.ry); }
  else if(r.seeds) r.seeds.forEach(([a,b])=>{ const w=ll2w(a,b); add(w.x,w.y); });
  if(x1<x0) return null;
  return boxCache[r.id]={x0,y0,x1,y1};
}
function localLimit(){
  if(!state||!state.region||!state.user) return null;   // tanlangan har qanday viloyat (o'zimniki yoki boshqasi)
  const b=regionBox(regionById(state.region)); if(!b) return null;
  const px=(b.x1-b.x0)*.02, py=(b.y1-b.y0)*.02, x0=b.x0-px, x1=b.x1+px, y0=b.y0-py, y1=b.y1+py;
  return {x0,y0,x1,y1,w:Math.max(x1-x0,(y1-y0)*pxW/pxH)};   // eng uzoq ko'rinish: hudud ekranga aynan sig'adi
}
function clampView(){
  const L=localLimit();
  if(L&&view.w>L.w){ const mx=view.x+view.w/2,my=view.y+view.h/2; view.w=L.w; view.h=view.w*pxH/pxW; view.x=mx-view.w/2; view.y=my-view.h/2; }
  let cx=clamp(view.x+view.w/2,-1150000,420000),cy=clamp(view.y+view.h/2,-520000,540000);
  if(L){   // ko'rinish hudud ichida qoladi; hudud ekrandan kichik bo'lsa markazda turadi
    cx=(L.x1-L.x0<=view.w)?(L.x0+L.x1)/2:clamp(cx,L.x0+view.w/2,L.x1-view.w/2);
    cy=(L.y1-L.y0<=view.h)?(L.y0+L.y1)/2:clamp(cy,L.y0+view.h/2,L.y1-view.h/2);
  }
  view.x=cx-view.w/2;view.y=cy-view.h/2;
}
function toWorld(cx,cy){const r=svg.getBoundingClientRect();return {x:view.x+(cx-r.left)/pxW*view.w,y:view.y+(cy-r.top)/pxH*view.h};}
function applyView(){
  try{ ensureRegData(); }catch(_){}
  svg.setAttribute("viewBox",`${view.x} ${view.y} ${view.w} ${view.h}`); svgBase.setAttribute("viewBox",`${view.x} ${view.y} ${view.w} ${view.h}`);
  const k=kpx();
  const zl = k<6 ? "near" : k<13 ? "mid" : k<40 ? "far" : k<150 ? "region" : "country";
  const small = zl==="region"||zl==="country"; // uzoqda xizmat belgilari kichik nuqtaga aylanadi
  // belgilar o'lchami faqat masshtabga bog'liq: surishda (pan) qayta hisoblanmaydi — 1000+ element uchun tezlik
  // 2000+ element: belgilar qayta chizilganda hammasi bir marta, keyin faqat ko'rinib turganlari yangilanadi
  const all=markersDirty||k!==lastScaleK; lastScaleK=k;  // masshtab o'zgarsa hamma belgi yangilanadi: aks holda ko'rinmay turgan shahar nomlari eski (juda katta) o'lchamda qolib, yaqinlashganda ekranni to'sib qo'yadi
  if(markersDirty){ scaledEls=[...wrap.querySelectorAll("[data-sx]")].map(g=>({g,x:+g.dataset.sx,y:+g.dataset.sy,mk:g.classList.contains("mk"),pm:g.classList.contains("pm"),s:-1})); markersDirty=false; }
  const mx=view.w*.2,my=view.h*.2,x0=view.x-mx,x1=view.x+view.w+mx,y0=view.y-my,y1=view.y+view.h+my;
  for(const e of scaledEls){
    if(!all&&(e.x<x0||e.x>x1||e.y<y0||e.y>y1)) continue;
    const s=small&&e.mk?k*(state.pick.size&&e.pm?(zl==="country"?.7:.95):zl==="country"?.3:.42):k;
    if(e.s!==s){ e.s=s; e.g.setAttribute("transform",`translate(${e.x} ${e.y}) scale(${s})`); }
  }
  wrap.dataset.zoom = zl;
  layoutCityLabels(k,zl);
  queueReal(); syncReal();
  checkMarkerWindow(k);
  const rl=$("#gRoadLabels"); rl.setAttribute("font-size",(11*k).toFixed(1)); rl.setAttribute("stroke-width",(3.5*k).toFixed(1));
  const target=100*k, steps=[50,100,200,500,1000,2000,5000,10000,20000,50000,100000,200000,500000];
  const m=steps.filter(s=>s<=target).pop()||50;
  const sb=$("#scaleBar"), sw=(m/k).toFixed(0)+"px"; if(sb.style.width!==sw) sb.style.width=sw;
  const st=$("#scaleTxt"), stx=m>=1000?`${m/1000} km`:`${m} m`; if(st.textContent!==stx) st.textContent=stx;
}
/* Shahar nomlari ustma-ust tushmasligi uchun: hamma shahar nuqtasi doim ko'rinadi, nomi esa joy bo'lsa
   o'ngga, bo'lmasa chapga yoziladi; ikkalasida ham joy bo'lmasa yashiriladi (yaqinlashtirsa chiqadi).
   Joylashuv faqat masshtabga bog'liq, shuning uchun faqat k o'zgarganda hisoblanadi. */
let lblK=-1, lblSel="";
function layoutCityLabels(k,zl){
  if(zl==="near") return;   // yaqin ko'rinishda shahar nomlari yashirin
  const sel=state.region||"";
  if(k===lblK&&sel===lblSel) return; lblK=k; lblSel=sel;
  const boxes=[], hit=b=>boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
  const cities=[...document.querySelectorAll("#gCountry .city")].map(g=>({g,t:g.querySelector("text"),x:+g.dataset.sx/k,y:+g.dataset.sy/k,
    town:g.classList.contains("town"),cap:g.classList.contains("capital"),on:g.classList.contains("on")}));
  cities.forEach(c=>boxes.push([c.x-5,c.y-5,c.x+5,c.y+5]));
  // mamlakat va viloyat yozuvlari ham to'siq
  if(zl==="country"||zl==="region") document.querySelectorAll("#gCountry .ctry,#gCountry .rlbl").forEach(t=>{
    if(getComputedStyle(t).display==="none") return; const g=t.parentNode, w=t.textContent.length*8.5;
    const x=+g.dataset.sx/k, y=+g.dataset.sy/k; boxes.push([x-w/2,y-10,x+w/2,y+3]); });
  const rank=c=>c.cap?0:!c.town?1:c.on?2:3;
  cities.sort((a,b)=>rank(a)-rank(b));
  for(const c of cities){
    if(c.cap){ c.g.classList.remove("hidelbl"); const w=c.t.textContent.length*7.2; boxes.push([c.x-10-w,c.y-8,c.x-8,c.y+6]); continue; }
    const w=c.t.textContent.length*(c.town?(zl==="country"?5.8:6.4):7), R=[c.x+7,c.y-8,c.x+9+w,c.y+6], L=[c.x-9-w,c.y-8,c.x-7,c.y+6];
    let place=!hit(R)?"r":!hit(L)?"l":(c.town?"":"r"); // viloyat markazi nomi doim yoziladi
    c.g.classList.toggle("hidelbl",!place);
    if(place){ const left=place==="l"; c.t.setAttribute("x",left?-8:(c.town?8:9)); c.t.setAttribute("text-anchor",left?"end":"start"); boxes.push(left?L:R); }
  }
}
function flyTo(cx,cy,w,ms=420){
  cancelAnimationFrame(anim);
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){setCenter(cx,cy,w);applyView();return;}
  const s={cx:view.x+view.w/2,cy:view.y+view.h/2,w:view.w},t0=performance.now();
  const step=t=>{const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-p,3);setCenter(s.cx+(cx-s.cx)*e,s.cy+(cy-s.cy)*e,s.w*Math.pow(w/s.w,e));applyView();if(p<1)anim=requestAnimationFrame(step);};
  anim=requestAnimationFrame(step);
}
/* Telefonda pastki panel xaritaning pastini yopadi: nuqta panel ostida qolib ketmasin — xaritaning ko'rinib turgan qismi o'rtasiga qo'yiladi */
function phoneShiftPx(){
  try{ if(!matchMedia("(max-width:860px)").matches) return 0;
    const r=svg.getBoundingClientRect(), pn=document.getElementById("panel"), ly=document.getElementById("layers");
    if(!r.height||!pn) return 0;
    const pt=pn.getBoundingClientRect().top, lb=ly&&ly.offsetParent?ly.getBoundingClientRect().bottom:r.top;
    const top=Math.max(r.top,lb), bot=pt>top+80&&pt<r.bottom?pt:r.bottom;
    return Math.max(0,(r.top+r.bottom)/2-(top+bot)/2);
  }catch(_){ return 0; }
}
function focusOn(x,y,w,ms){ const wc=clamp(w,W_MIN,W_MAX); flyTo(x,y+phoneShiftPx()*wc/(pxW||1),wc,ms); }
function fitPoints(pts,pad=1.35){
  if(!pts.length)return;
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const w=Math.max((maxX-minX)*pad,((maxY-minY)*pad)*pxW/pxH,2600);
  flyTo((minX+maxX)/2,(minY+maxY)/2,w);
}
function inView(p,m=.12){return p.x>view.x+view.w*m&&p.x<view.x+view.w*(1-m)&&p.y>view.y+view.h*m&&p.y<view.y+view.h*(1-m);}

/* ---------- O'zbekiston (uzoqlashtirganda ko'rinadi) ---------- */
const ll2w=(lng,lat)=>({x:Math.round(ORIGIN.x+(lng-ORIGIN.lng)*83900),y:Math.round(ORIGIN.y+(ORIGIN.lat-lat)*111000)});
// Chegara soddalashtirilgan (Natural Earth 1:110m asosida), taxminiy
const UZB_OLD=[[66.52,37.36],[66.55,37.97],[65.22,38.40],[64.17,38.89],[63.52,39.36],[62.37,40.05],[61.88,41.08],[61.55,41.27],[60.47,41.22],[60.08,41.43],[59.98,42.22],[58.63,42.75],[57.79,42.17],[56.93,41.83],[57.10,41.32],[55.97,41.31],[55.93,45.00],[58.50,45.59],[58.69,45.50],[60.24,44.78],[61.06,44.41],[62.01,43.50],[63.19,43.65],[64.90,43.73],[66.10,43.00],[66.02,41.99],[66.51,41.99],[66.71,41.17],[67.99,41.14],[68.26,40.66],[68.63,40.67],[69.07,41.38],[70.39,42.08],[70.96,42.27],[71.26,42.17],[70.42,41.52],[71.16,41.14],[71.87,41.39],[73.06,40.87],[71.77,40.15],[71.01,40.24],[70.60,40.22],[70.46,40.50],[70.67,40.96],[69.33,40.73],[69.01,40.09],[68.54,39.53],[67.70,39.58],[67.44,39.14],[68.18,38.90],[68.39,38.16],[67.83,37.14],[67.08,37.36]].map(([a,b])=>ll2w(a,b));
/* Haqiqiy chegaralar (OpenStreetMap, 120 m aniqlikda soddalashtirilgan; fayl ichiga joylangan) */
const BOUNDS=(()=>{try{return window.NS_DATA.bounds;}catch(e){return null;}})();
const decRing=a=>{const p=[{x:a[0],y:a[1]}];for(let i=2;i<a.length;i+=2){const l=p[p.length-1];p.push({x:l.x+a[i],y:l.y+a[i+1]});}return p;};
const UZB_RINGS=BOUNDS?BOUNDS.country.map(decRing):[UZB_OLD];
const UZB=UZB_RINGS.slice().sort((a,b)=>b.length-a.length)[0];
const ringsD=rs=>rs.map(r=>`M${r.map(p=>`${p.x},${p.y}`).join("L")}Z`).join("");
const inRing=(r,p)=>{let ins=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)ins=!ins;}return ins;};
const CITIES=[
  ["Toshkent","Toshkent shahri",69.280,41.311],["Nurafshon","Toshkent viloyati",69.36,41.04],["Guliston","Sirdaryo viloyati",68.78,40.49],
  ["Jizzax","Jizzax viloyati",67.842,40.116],["Samarqand","Samarqand viloyati",66.976,39.654],["Qarshi","Qashqadaryo viloyati",65.789,38.861],
  ["Termiz","Surxondaryo viloyati",67.278,37.224],["Buxoro","Buxoro viloyati",64.421,39.768],["Navoiy","Navoiy viloyati",65.374,40.103],
  ["Urganch","Xorazm viloyati",60.63,41.55],["Nukus","Qoraqalpog'iston Respublikasi",59.61,42.46],["Namangan","Namangan viloyati",71.672,40.998],
  ["Andijon","Andijon viloyati",72.344,40.783],["Farg'ona","Farg'ona viloyati",71.786,40.384]
].map(([name,region,lng,lat],i)=>({id:"c"+i,name,region,capital:i===0,lat,lng,...ll2w(lng,lat)}));
const NEIGHBORS=[["Qozog'iston",65.5,45.2],["Turkmaniston",60.2,39.3],["Afg'oniston",66.5,36.8],["Tojikiston",70.3,38.6],["Qirg'iziston",73.6,41.9]];
function inUzb(p){return UZB_RINGS.some(r=>inRing(r,p));}
function nearestCity(p){let b=CITIES[0],bd=Infinity;for(const c of CITIES.concat(TOWNS)){const d=gdist(c,p);if(d<bd){bd=d;b=c;}}return {city:b,d:bd};}
/* Viloyatlar: har biriga bir nechta "urug'" nuqta beriladi, hudud = eng yaqin urug' (Voronoi), so'ng mamlakat chegarasi bilan kesiladi.
   Natija taxminiy, lekin viloyatlarning joylashuvi va qo'shnichiligi to'g'ri chiqadi. */
const RCOL=["#3b82f6","#16a34a","#8b5cf6","#ec4899","#0d9488","#ef4444"];
const REGIONS=[
  {id:"qq",name:"Qoraqalpog'iston Respublikasi",short:"Qoraqalpog'iston",center:"Nukus",c:0,lbl:[58.3,43.7],seeds:[[56.8,44.6],[56.8,42.6],[58.3,43.2],[58.6,44.8],[60.0,44.2],[61.0,43.4],[59.6,42.5],[60.3,42.6],[61.4,41.75]]},
  {id:"xo",name:"Xorazm viloyati",short:"Xorazm",center:"Urganch",c:3,small:true,lbl:[60.75,41.25],seeds:[[60.35,41.42],[60.7,41.6],[61.0,41.3]]},
  {id:"nv",name:"Navoiy viloyati",short:"Navoiy",center:"Navoiy",c:1,lbl:[64.0,42.4],seeds:[[62.6,42.9],[63.8,43.0],[65.0,43.1],[63.2,41.9],[64.6,41.9],[65.6,41.6],[65.4,40.5],[66.0,40.8]]},
  {id:"bx",name:"Buxoro viloyati",short:"Buxoro",center:"Buxoro",c:2,lbl:[63.2,40.45],seeds:[[64.4,39.75],[63.6,39.6],[63.2,40.3],[62.4,40.9],[64.1,40.4]]},
  {id:"sm",name:"Samarqand viloyati",short:"Samarqand",center:"Samarqand",c:4,small:true,lbl:[66.35,40.0],seeds:[[66.95,39.6],[66.2,39.85],[66.6,40.15],[67.4,39.4]]},
  {id:"jz",name:"Jizzax viloyati",short:"Jizzax",center:"Jizzax",c:2,small:true,lbl:[67.5,40.55],seeds:[[67.85,40.1],[67.3,40.6],[68.3,39.95],[67.9,40.7]]},
  {id:"sd",name:"Sirdaryo viloyati",short:"Sirdaryo",center:"Guliston",c:3,small:true,lbl:[68.62,40.68],seeds:[[68.8,40.45],[68.55,40.85],[68.8,40.2]]},
  {id:"tv",name:"Toshkent viloyati",short:"Toshkent vil.",center:"Nurafshon",c:0,small:true,lbl:[70.1,41.3],seeds:[[69.3,40.45],[69.0,41.15],[69.6,41.0],[70.15,41.0],[69.7,41.45],[70.1,41.7],[70.5,41.9]]},
  {id:"nm",name:"Namangan viloyati",short:"Namangan",center:"Namangan",c:1,small:true,lbl:[71.25,41.2],seeds:[[71.65,41.05],[71.1,40.95],[71.95,41.15]]},
  {id:"an",name:"Andijon viloyati",short:"Andijon",center:"Andijon",c:4,small:true,lbl:[72.75,40.95],seeds:[[72.35,40.78],[72.8,40.75]]},
  {id:"fg",name:"Farg'ona viloyati",short:"Farg'ona",center:"Farg'ona",c:2,small:true,lbl:[71.2,40.25],seeds:[[71.75,40.4],[71.0,40.5],[71.35,40.35],[72.05,40.45]]},
  {id:"qd",name:"Qashqadaryo viloyati",short:"Qashqadaryo",center:"Qarshi",c:0,lbl:[65.5,38.32],seeds:[[65.8,38.85],[66.6,38.95],[65.0,39.1],[66.3,38.4],[65.3,38.55],[64.6,38.9]]},
  {id:"sx",name:"Surxondaryo viloyati",short:"Surxondaryo",center:"Termiz",c:3,lbl:[67.75,38.15],seeds:[[67.3,37.4],[67.0,37.8],[67.6,38.1],[67.9,38.5],[67.9,37.9]]}
];
const TASH_CITY={id:"ts",name:"Toshkent shahri",short:"Toshkent sh.",center:"Toshkent",c:2,cx:12000,cy:9300,rx:12500,ry:9500};
const SEEDS=[]; REGIONS.forEach(r=>r.seeds.forEach(([lng,lat])=>SEEDS.push({...ll2w(lng,lat),r})));
function clipHalf(poly,a,b){
  const nx=b.x-a.x, ny=b.y-a.y, c=((a.x+b.x)/2)*nx+((a.y+b.y)/2)*ny, f=p=>p.x*nx+p.y*ny-c, out=[];
  for(let i=0;i<poly.length;i++){
    const P=poly[i], Q=poly[(i+1)%poly.length], fp=f(P), fq=f(Q);
    if(fp<=0) out.push(P);
    if((fp<0&&fq>0)||(fp>0&&fq<0)){const t=fp/(fp-fq);out.push({x:P.x+(Q.x-P.x)*t,y:P.y+(Q.y-P.y)*t});}
  }
  return out;
}
const CELLS=(()=>{
  const xs=UZB.map(p=>p.x), ys=UZB.map(p=>p.y);
  const x0=Math.min(...xs)-200000, x1=Math.max(...xs)+200000, y0=Math.min(...ys)-200000, y1=Math.max(...ys)+200000;
  return SEEDS.map((s,i)=>{let poly=[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}];
    SEEDS.forEach((o,j)=>{ if(j!==i&&poly.length) poly=clipHalf(poly,s,o); }); return poly;});
})();
const RING_ID={"Navoiy Region":"nv","Xorazm Region":"xo","Bukhara Region":"bx","Surxondaryo Region":"sx","Samarqand Region":"sm","Jizzakh Region":"jz","Qashqadaryo Region":"qd","Namangan Region":"nm","Fergana Region":"fg","Tashkent Region":"tv","Sirdaryo Region":"sd","Tashkent":"ts","Andijan Region":"an","Republic of Karakalpakstan":"qq"};
const REG_RINGS={}; // id -> {o:[halqalar], i:[ichki halqalar]}
if(BOUNDS) Object.values(BOUNDS.regions).forEach(v=>{const id=RING_ID[v.alt[0]]; if(id) REG_RINGS[id]={o:v.o.map(decRing),i:v.i.map(decRing)};});
const HAVE_REAL_REG=Object.keys(REG_RINGS).length>=13;
const polyD=poly=>poly.length?`M${poly.map(p=>`${Math.round(p.x)},${Math.round(p.y)}`).join("L")}Z`:"";
const ellD=e=>`M${e.cx-e.rx},${e.cy}a${e.rx},${e.ry} 0 1 0 ${2*e.rx},0a${e.rx},${e.ry} 0 1 0 ${-2*e.rx},0Z`;
const regionD=r=>HAVE_REAL_REG&&REG_RINGS[r.id]?ringsD(REG_RINGS[r.id].o)+ringsD(REG_RINGS[r.id].i):r===TASH_CITY?ellD(r):SEEDS.map((s,i)=>s.r===r?polyD(CELLS[i]):"").join("")+(r.id==="tv"?ellD(TASH_CITY):""); // Toshkent viloyatidan shahar "teshik" qilib chiqariladi (evenodd)
function regionAt(p){
  if(HAVE_REAL_REG){
    for(const id in REG_RINGS){const g=REG_RINGS[id]; if(g.o.some(r=>inRing(r,p))&&!g.i.some(r=>inRing(r,p))) return regionById(id);}
  }
  const e=TASH_CITY; if(((p.x-e.cx)/e.rx)**2+((p.y-e.cy)/e.ry)**2<=1) return e;
  let b=SEEDS[0],bd=Infinity; for(const s of SEEDS){const d=dist(s,p);if(d<bd){bd=d;b=s;}} return b.r;
}
const realBorderD=()=>Object.values(REG_RINGS).map(g=>ringsD(g.o)+ringsD(g.i)).join("");
function regionsSvg(){
  let fill=REGIONS.map(r=>`<path d="${regionD(r)}" style="fill:${RCOL[r.c]};stroke:${RCOL[r.c]}"/>`).join("");
  fill+=`<path class="tsfill" d="${regionD(TASH_CITY)}" style="fill:${RCOL[TASH_CITY.c]};stroke:${RCOL[TASH_CITY.c]}"/>`;
  let bd="";
  CELLS.forEach((poly,i)=>{
    for(let k=0;k<poly.length;k++){
      const P=poly[k], Q=poly[(k+1)%poly.length], m={x:(P.x+Q.x)/2,y:(P.y+Q.y)/2}, di=dist(m,SEEDS[i]);
      let bj=-1,bdj=Infinity; SEEDS.forEach((s,j)=>{ if(j===i)return; const d=dist(m,s); if(d<bdj){bdj=d;bj=j;} });
      if(bj>i&&Math.abs(bdj-di)<5&&SEEDS[bj].r!==SEEDS[i].r) bd+=`M${Math.round(P.x)},${Math.round(P.y)}L${Math.round(Q.x)},${Math.round(Q.y)}`;
    }
  });
  if(HAVE_REAL_REG) bd="";
  return `<g class="regions" clip-path="url(#uzbClip)"><g class="rfill">${fill}</g><path class="rborder" d="${bd}"/><path class="rborder" d="${HAVE_REAL_REG?realBorderD():ellD(TASH_CITY)}"/><path class="rsel" id="rsel" d=""/></g>`;
}
function selectRegion(r){ const el=document.getElementById("rsel"); if(el) el.setAttribute("d",r?regionD(r):"");
  document.querySelectorAll(".city.town").forEach(t=>t.classList.toggle("on",!!r&&t.dataset.rid===r.id)); }
const regionById=id=>REGIONS.find(r=>r.id===id)||TASH_CITY;
function curRegion(){ return state.region?regionById(state.region):null; }
const locality=s=>(s.region||"ts")==="ts"?`${s.district} tumani, Toshkent`:`${s.district}, ${regionById(s.region).name}`;

/* ---------- Viloyat markazlari: Toshkentdagidek ko'chalar, park, kanal, aeroport, jamoat joylari va xizmatlar ----------
   (Toshkent ma'lumotlaridan keyin yaratiladi, ularning id'lari o'zgarmasin. Shahar sxemasi umumlashtirilgan, taxminiy.) */
const STREETS=["Amir Temur ko'chasi","Alisher Navoiy ko'chasi","Mustaqillik ko'chasi","Bobur ko'chasi","Ibn Sino ko'chasi"];
const CITY_GRIDS=[], AIRPORTS=[{x:13300,y:14300,a:-8}];
const regionOfCity=c=>c.capital?TASH_CITY:c.rid?REGIONS.find(r=>r.id===c.rid):(REGIONS.find(r=>r.center===c.name)||regionAt(c));
// Taniqli joylar: [tur, nom, lng, lat, tavsif, joylashgan shahar (markazdan tashqarida bo'lsa)] — koordinatalar taxminiy
const LANDMARKS={
  "Samarqand":[["tour","Registon maydoni",66.9755,39.6547,"Uchta madrasa o'rab turgan tarixiy maydon, shaharning ramzi."],["tour","Go'ri Amir maqbarasi",66.9688,39.6485,"Amir Temur va temuriylar dafn etilgan maqbara."],["tour","Shohi Zinda majmuasi",66.9877,39.6630,"XI–XIX asrlarga oid maqbaralar ko'chasi."],["tour","Bibixonim masjidi",66.9790,39.6610,"Amir Temur davrida qurilgan ulkan jome masjidi."],["museum","Ulug'bek rasadxonasi muzeyi",67.0055,39.6748,"XV asr rasadxonasi qoldiqlari va muzey."]],
  "Buxoro":[["tour","Ark qal'asi",64.4097,39.7779,"Buxoro amirlarining qadimiy qal'asi."],["tour","Poyi Kalon majmuasi",64.4144,39.7757,"Minorai Kalon, masjid va madrasadan iborat majmua."],["tour","Labi Hovuz",64.4203,39.7741,"Hovuz atrofidagi madrasa va xonaqoh ansambli."],["tour","Somoniylar maqbarasi",64.4012,39.7774,"IX–X asrlarga oid g'ishtin maqbara."]],
  "Urganch":[["tour","Ichan Qal'a",60.3594,41.3783,"Devor bilan o'ralgan tarixiy ichki shahar.","Xiva"]],
  "Nukus":[["museum","Savitskiy nomidagi san'at muzeyi",59.6100,42.4650,"Qoraqalpog'iston davlat san'at muzeyi, avangard to'plami bilan mashhur."]],
  "Qarshi":[["tour","Oqsaroy",66.8270,39.0600,"Amir Temur saroyi qoldiqlari.","Shahrisabz"]],
  "Farg'ona":[["tour","Xudoyorxon o'rdasi",70.9420,40.5450,"Qo'qon xonlarining XIX asr saroyi.","Qo'qon"]],
  "Andijon":[["museum","Bobur adabiy-memorial muzeyi",72.3500,40.7850,"Zahiriddin Muhammad Boburga bag'ishlangan muzey."]],
  "Jizzax":[["park","Zomin milliy bog'i",68.40,39.62,"Tog'li milliy bog': archazorlar va dam olish maskanlari.","Zomin"]]
};
const HAS_AIRPORT=new Set(["Samarqand","Buxoro","Urganch","Nukus","Termiz","Qarshi","Navoiy","Andijon","Namangan","Farg'ona"]);
// Tuman markazlari va boshqa shaharlar (koordinatalar taxminiy) — viloyat faqat markazidan iborat bo'lib qolmasligi uchun
const TOWN_LIST={
  qq:[["Beruniy",60.75,41.69],["To'rtko'l",61.00,41.55],["Xo'jayli",59.45,42.40],["Qo'ng'irot",58.90,43.07],["Mo'ynoq",59.02,43.77],["Chimboy",59.78,42.94]],
  xo:[["Xiva",60.36,41.38],["Xonqa",60.79,41.47],["Hazorasp",61.07,41.32]],
  nv:[["Zarafshon",64.20,41.57],["Uchquduq",63.55,42.16],["Nurota",65.69,40.56]],
  bx:[["G'ijduvon",64.68,40.10],["Kogon",64.55,39.72],["Qorako'l",63.85,39.50]],
  sm:[["Kattaqo'rg'on",66.26,39.90],["Urgut",67.24,39.40]],
  jz:[["Zomin",68.40,39.96],["G'allaorol",67.59,40.02]],
  sd:[["Yangiyer",68.82,40.27],["Shirin",69.05,40.23],["Sirdaryo",68.66,40.84]],
  tv:[["Chirchiq",69.58,41.47],["Angren",70.14,41.02],["Olmaliq",69.60,40.85],["Bekobod",69.22,40.22],["Yangiyo'l",69.05,41.11]],
  nm:[["Chust",71.24,41.00],["Chortoq",71.82,41.07],["Pop",71.11,40.87]],
  an:[["Asaka",72.24,40.64],["Xonobod",72.93,40.80],["Shahrixon",72.06,40.71]],
  fg:[["Qo'qon",70.94,40.53],["Marg'ilon",71.72,40.47],["Quvasoy",71.98,40.30],["Rishton",71.28,40.36]],
  qd:[["Shahrisabz",66.83,39.06],["G'uzor",66.25,38.62],["Koson",65.58,39.04],["Muborak",65.15,39.26]],
  sx:[["Denov",67.90,38.27],["Sherobod",67.03,37.67],["Boysun",67.20,38.21],["Sho'rchi",67.79,38.00]]
};
const TOWNS=[];
Object.entries(TOWN_LIST).forEach(([rid,arr])=>arr.forEach(([name,lng,lat])=>TOWNS.push({id:"t"+TOWNS.length,name,rid,town:true,lng,lat,...ll2w(lng,lat)})));
const REALDATA=(window.NS_DATA&&window.NS_DATA.real)||{};
const CITY_LABELS=[]; // shahar ichidagi mahalla nomlari (Toshkentdagi tuman yozuvlari kabi)
function buildCity(c,f=1){
  const own=!!REALDATA[regionOfCity(c).id], real=own||!!realAreaAt(c.x,c.y);   // haqiqiy ko'chalar bor: sxematik ko'cha/park/kanal faqat ma'lumot uchun saqlanadi, chizilmaydi
  const rot=rnd()*Math.PI, streets=STREETS;
  const mh=[...MAHALLA];
  for(let i=0;i<5;i++){ const a=rot+i*1.257+range(-.3,.3), r=range(1600,4200)*f, ni=Math.floor(rnd()*mh.length);
    if(!own) CITY_LABELS.push({x:Math.round(c.x+Math.cos(a)*r),y:Math.round(c.y+Math.sin(a)*r),name:mh.splice(ni,1)[0]}); }
  streets.forEach((name,i)=>{
    const a=rot+i*2*Math.PI/streets.length+range(-.2,.2), L=range(7000,9000)*f, pts=[];
    for(let t=0;t<=4;t++){const r=L*t/4, w=t>0&&t<4?range(-300,300)*f:0;pts.push([Math.round(c.x+Math.cos(a)*r-Math.sin(a)*w),Math.round(c.y+Math.sin(a)*r+Math.cos(a)*w)]);}
    ROADS.push({name,major:i<2,label:true,pts,city:c.name,skip:real});
  });
  ROADS.push({name:"Halqa yo'li",major:false,label:false,pts:ellipsePts(c.x,c.y,Math.round(range(3600,4600)*f),Math.round(range(3000,3800)*f),48),city:c.name,skip:real});
  if(!real) CITY_GRIDS.push({x:c.x,y:c.y,r:Math.round(6500*f),rot});
  for(let i=0;i<3;i++){const a=rnd()*6.28,r=range(900,3600)*f;PARKS.push([Math.round(c.x+Math.cos(a)*r),Math.round(c.y+Math.sin(a)*r),Math.round(range(260,520)),Math.round(range(180,360)),Math.round(range(-30,30)),real?1:0]);}
  const wa=rot+Math.PI/2+range(-.4,.4);
  WATER.push({name:"kanal",skip:real,pts:[-1,-.5,0,.5,1].map((t,i)=>{const off=(i%2?range(-600,600):0)+1200*f;return [Math.round(c.x+Math.cos(wa)*t*9000*f-Math.sin(wa)*off),Math.round(c.y+Math.sin(wa)*t*9000*f+Math.cos(wa)*off)];})});
  if(HAS_AIRPORT.has(c.name)){const a=rnd()*6.28;AIRPORTS.push({x:Math.round(c.x+Math.cos(a)*6800),y:Math.round(c.y+Math.sin(a)*6800),a:Math.round(range(-40,40)),city:c});}
}
function populate(c){
  const town=!!c.town;
  buildCity(c,town?.8:1);
  const r=regionOfCity(c), rs=r.short.replace(" vil.","");
  const near=(d0,d1)=>{const a=rnd()*6.28,rr=range(d0,d1);return [c.x+Math.cos(a)*rr,c.y+Math.sin(a)*rr];};
  const P=(t,name,xy,desc,town)=>{addPlace(t,name,xy[0],xy[1],desc,town||c.name);const p=places[places.length-1];p.city=c.name;p.region=r.id;p.area=`${town||c.name}${town?"":" shahri"}, ${r.name}`;};
  const addServices=(n,rad0)=>{for(let i=0;i<n;i++){
    const ang=rnd()*Math.PI*2, rad=200+Math.sqrt(rnd())*rad0;
    const s=makeService(CAT_KEYS[i%6],c.x+Math.cos(ang)*rad,c.y+Math.sin(ang)*rad,c.name);
    s.region=r.id; s.district=c.name;
    services.push(s);
    (myReviews[s.id]||[]).forEach(rv=>applyReview(s,rv));
  }};
  // Viloyat markazi ham, tuman shahri ham bir xil to'liq to'plamni oladi; markazda qo'shimcha viloyat muassasalari bor
  const pk=PARKS.length-3, f=town?.8:1;
  if(!town) P("gov",r.id==="qq"?"Qoraqalpog'iston Respublikasi Vazirlar Kengashi":`${rs} viloyati hokimligi`,near(200,700),"Hududiy ijroiya hokimiyati: murojaatlar, fuqarolarni qabul qilish.");
  P("gov",`${c.name} shahar hokimligi`,near(300,1300*f),"Shahar hokimligi: murojaatlar va fuqarolarni qabul qilish.");
  P("gov","Davlat xizmatlari markazi",near(600,2200*f),"Pasport, ma'lumotnoma va boshqa davlat xizmatlarini bir joyda olish.");
  for(let i=0;i<3;i++) P("school",`${1+Math.floor(rnd()*60)}-umumta'lim maktabi`,near(800,4800*f),"Davlat umumta'lim maktabi, 1–11-sinflar.");
  for(let i=0;i<2;i++) P("kinder",`${1+Math.floor(rnd()*90)}-son DMTT (bog'cha)`,near(700,4500*f),"Davlat maktabgacha ta'lim tashkiloti, 3–7 yoshli bolalar uchun.");
  P("park",`${c.name} markaziy bog'i`,[PARKS[pk][0],PARKS[pk][1]],"Shahar markaziy bog'i: sayr yo'laklari, bolalar maydonchalari.");
  P("park",`${c.name} istirohat bog'i`,[PARKS[pk+1][0],PARKS[pk+1][1]],"Dam olish bog'i, oilaviy sayr uchun.");
  P("museum",town?`${c.name} tarix muzeyi`:r.id==="qq"?"Qoraqalpog'iston o'lkashunoslik muzeyi":`${rs} viloyat o'lkashunoslik muzeyi`,near(300,1800*f),"Hudud tarixi, tabiati va madaniyatiga oid ekspozitsiyalar.");
  if(!town) (LANDMARKS[c.name]||[]).forEach(([t,name,lng,lat,desc,lt])=>{const p=ll2w(lng,lat);P(t,name,[p.x,p.y],desc,lt);});
  const ap=AIRPORTS.find(a=>a.city===c);
  if(ap) P("airport",`${c.name} aeroporti`,[ap.x,ap.y],"Viloyat aeroporti: ichki va xalqaro reyslar.");
  addServices(town?18:c.name==="Nurafshon"?14:24,town?4400:5500);
}
CITIES.forEach(c=>{ if(!c.capital) populate(c); });
TOWNS.forEach(populate);
/* Xizmatlar faqat shahar markazida emas, butun viloyat bo'ylab: har viloyatning shahar va tumanlari atrofida 25 km gacha */
REGIONS.forEach(r=>{
  const hubs=CITIES.concat(TOWNS).filter(c=>!c.capital&&regionOfCity(c)===r); if(!hubs.length) return;
  const n=Math.min(90,28+hubs.length*8); let made=0, tries=0;
  while(made<n&&tries<n*12){ tries++;
    const h=hubs[Math.floor(rnd()*hubs.length)], ang=rnd()*Math.PI*2, rad=3000+Math.sqrt(rnd())*22000;
    const x=h.x+Math.cos(ang)*rad, y=h.y+Math.sin(ang)*rad;
    if(regionAt({x,y})!==r) continue;
    let nh=h, nd=Infinity; for(const c of hubs){ const dd=Math.hypot(c.x-x,c.y-y); if(dd<nd){ nd=dd; nh=c; } }
    const s=makeService(CAT_KEYS[made%6],x,y,h.name); s.region=r.id; s.district=nh.name;
    services.push(s); (myReviews[s.id]||[]).forEach(rv=>applyReview(s,rv)); made++;
  }
});

/* ===== Haqiqiy ma'lumotli viloyatlar (OpenStreetMap): to'qima xizmat va joylar olib tashlanadi, o'rniga faqat haqiqiylari qo'yiladi.
   Baho, narx, telefon, ish vaqti o'ylab topilmaydi: manbada yo'q bo'lsa, "noma'lum" ko'rsatiladi. */
const OSM_DAYS={"Mo-Su":ALL,"Mo-Sa":WK,"Mo-Fr":[0,1,2,3,4]};
function osmHours(o,raw){
  o.hoursRaw=raw||"";
  if(raw==="24/7"){ o.h24=true; o.days=ALL; return; }
  const m=/^(?:(Mo-Su|Mo-Sa|Mo-Fr) )?(\d\d:\d\d) ?- ?(\d\d:\d\d);?$/.exec(raw||"");
  if(m&&m[2]<m[3]){ o.days=OSM_DAYS[m[1]||"Mo-Su"]; o.open=m[2]; o.close=m[3]; return; }
  o.noHours=true; o.days=[];
}
const osmUrl=id=>`https://www.openstreetmap.org/${{n:"node",w:"way",r:"relation"}[id[2]]}/${id.slice(3)}`;
Object.entries(REALDATA).forEach(([rid,d])=>{
  const reg=regionById(rid);
  for(const arr of [services,places]) for(let i=arr.length-1;i>=0;i--) if(arr[i].region===rid) arr.splice(i,1);
  for(let i=AIRPORTS.length-1;i>=0;i--) if(AIRPORTS[i].city&&regionOfCity(AIRPORTS[i].city)===reg) AIRPORTS.splice(i,1);
  const base=r=>{ const [id,type,name,lat,lng,dist,phone,hrs,addr,web]=r, w=ll2w(lng,lat);
    const o={id,name,x:Math.round(w.x),y:Math.round(w.y),region:rid,district:dist||reg.short,phone,address:addr,web,osm:true}; osmHours(o,hrs); return [o,type]; };
  d.s.forEach(r=>{ const [o,cat]=base(r); Object.assign(o,{cat,desc:r[10],rating:0,count:0,reviews:[],prices:[]}); services.push(o); (myReviews[o.id]||[]).forEach(rv=>applyReview(o,rv)); });
  d.p.forEach(r=>{ const [o,t]=base(r); Object.assign(o,{t,desc:"",area:`${o.district}, ${reg.name}`}); places.push(o); });
  const x=((window.NS_DATA&&window.NS_DATA.realx)||{})[rid]; if(!x) return;
  (x.stops||[]).forEach(([id,name,lat,lng,dist])=>{ const [o]=base([id,"stop",name||"Avtobus bekati",lat,lng,dist,"","","",""]); Object.assign(o,{t:"stop",desc:"Yo'nalish raqamlari va qatnov jadvali haqida ma'lumot yo'q.",area:`${o.district}, ${reg.name}`}); places.push(o); });
  (x.places||[]).forEach(([id,t,name,lat,lng,dist,src])=>{ const [o]=base([id,t,name,lat,lng,dist,"","","",""]); Object.assign(o,{t,src,desc:"",area:`${o.district}, ${reg.name}`}); places.push(o); });
  for(const arr of [services,places]) arr.forEach(o=>{ if(o.region!==rid) return; if(x.tags[o.id]) o.ex=x.tags[o.id]; if(x.photos[o.id]) o.photos=x.photos[o.id]; const own=(((window.NS_DATA.realu||{})[rid])||{})[o.id]; if(own) o.photos=own.concat(o.photos||[]).slice(0,6); });
});

function drawCountry(){
  let h=NEIGHBORS.map(([n,lng,lat])=>{const p=ll2w(lng,lat);return `<g data-sx="${p.x}" data-sy="${p.y}"><text class="ctry" text-anchor="middle">${esc(n)}</text></g>`;}).join("");
  h+=REGIONS.map(r=>{const p=ll2w(...r.lbl);return `<g data-sx="${p.x}" data-sy="${p.y}"><text class="rlbl${r.small?" small":""}" text-anchor="middle">${esc(r.short)}</text></g>`;}).join("");
  h+=CITIES.map(c=>`<g class="city${c.capital?" capital":""}" data-kind="city" data-id="${c.id}" data-sx="${c.x}" data-sy="${c.y}">
    <circle class="cdot" r="${c.capital?6:4.5}"/><text x="${c.capital?-10:9}" y="4" text-anchor="${c.capital?"end":"start"}">${esc(c.name)}</text></g>`).join("");
  h+=TOWNS.map(c=>`<g class="city town" data-kind="city" data-id="${c.id}" data-rid="${c.rid}" data-sx="${c.x}" data-sy="${c.y}"><circle class="cdot" r="3.5"/><text x="8" y="4">${esc(c.name)}</text></g>`).join("");
  $("#gCountry").innerHTML=h;
}

function drawBase(){
  let h=`<rect class="out" x="-3000000" y="-2000000" width="5000000" height="4000000"/>`;
  h+=`<path class="uzb" d="${ringsD(UZB_RINGS)}"/>`;
  h+=regionsSvg();
  let gd="";
  for(let x=600;x<W;x+=1100){const j=((x*7)%320)-160;gd+=`M${x+j},-300L${x-j},${H+300}`;}
  for(let y=500;y<H;y+=1000){const j=((y*5)%260)-130;gd+=`M-300,${y+j}L${W+300},${y-j}`;}
  CITY_GRIDS.forEach(g=>[g.rot,g.rot+Math.PI/2].forEach(th=>{
    const ux=Math.cos(th),uy=Math.sin(th);
    for(let k=-g.r+450;k<g.r;k+=950){const half=Math.sqrt(g.r*g.r-k*k);
      gd+=`M${Math.round(g.x-uy*k-ux*half)},${Math.round(g.y+ux*k-uy*half)}L${Math.round(g.x-uy*k+ux*half)},${Math.round(g.y+ux*k+uy*half)}`;}
  }));
  h+=`<path class="minor" d="${gd}"/>`;
  PARKS.forEach(([x,y,rx,ry,a,sk])=>{ if(!sk) h+=`<ellipse class="park" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})"/>`;});
  AIRPORTS.forEach(a=>h+=`<g transform="rotate(${a.a} ${a.x} ${a.y})"><rect class="air" x="${a.x-1400}" y="${a.y-550}" width="2800" height="1100" rx="160"/><line class="runway" x1="${a.x-1150}" y1="${a.y+120}" x2="${a.x+1150}" y2="${a.y+120}"/><line class="runway" x1="${a.x-950}" y1="${a.y-220}" x2="${a.x+950}" y2="${a.y-220}"/></g>`);
  WATER.forEach(w=>{ if(!w.skip) h+=`<path class="water" d="${smooth(w.pts)}"/>`; });
  ROADS.forEach(r=>{ if(!r.skip) h+=`<path class="road-edge${r.major?" major":""}" d="${smooth(r.pts)}"/>`; });
  ROADS.forEach(r=>{ if(!r.skip) h+=`<path class="road${r.major?" major":""}" d="${smooth(r.pts)}"/>`; });
  $("#gBase").innerHTML=h;
  let defs="",lbl="";
  ROADS.forEach((r,i)=>{ if(!r.label||r.skip)return; let p=r.pts; if(p[0][0]>p[p.length-1][0]) p=[...p].reverse();
    defs+=`<path id="rp${i}" d="${smooth(p)}"/>`;
    lbl+=`<text class="roadlbl" dy="-0.7em"><textPath href="#rp${i}" startOffset="58%" text-anchor="middle">${esc(r.name)}</textPath></text>`; });
  defs+=`<clipPath id="uzbClip"><path d="${ringsD(UZB_RINGS)}"/></clipPath>`;
  $("#mapDefs").innerHTML=defs; $("#gRoadLabels").innerHTML=lbl;
  $("#gDistricts").innerHTML=DISTRICTS.map(d=>`<g data-sx="${d.x}" data-sy="${d.y}"><text class="dlbl" text-anchor="middle" y="-24">${esc(d.name)}</text></g>`).join("")
    ;
}

const markerEls={};
/* Tezlik: belgilar ekrandagi hudud (+50% chegara) uchun to'liq chiziladi; uzoq ko'rinishda (k>=40) har biri bitta nuqta.
   Xarita surilganda/masshtab o'zgarganda oyna tashqarisiga chiqsa, qisqa kechikish bilan qayta chiziladi. */
let lastMarkerList=[], mWin=null, mTimer=0;
function renderMarkers(list){
  lastMarkerList=list;
  const k=kpx(), dot=k>=40, mx=view.w*.5, my=view.h*.5, x0=view.x-mx, x1=view.x+view.w+mx, y0=view.y-my, y1=view.y+view.h+my;
  mWin={x0,y0,x1,y1,dot,w:view.w};
  const inWin=o=>o.x>=x0&&o.x<=x1&&o.y>=y0&&o.y<=y1, selId=state.sel&&state.sel.id, visible=new Set(list.map(r=>r.s.id));
  let h=""; const cs=k*9, seenP=new Set(), seenS=new Set(), gk=(x,y)=>Math.floor(x/cs)*100003+Math.floor(y/cs);
  places.forEach(p=>{
    if(!state.layers.has(p.t)||!inRegion(p))return;
    const sel=selId===p.id;
    if(dot){
      if(k>=150&&!state.region&&!sel&&!state.pick.size) return;     // butun mamlakat ko'rinishida jamoat joylari faqat viloyat tanlanganda
      if(!sel){ const g=gk(p.x,p.y); if(seenP.has(g)) return; seenP.add(g); }
      h+=`<g class="mk pm dot${sel?" sel":""}" data-kind="place" data-id="${p.id}" data-sx="${p.x}" data-sy="${p.y}">${sel?'<rect class="halo" x="-14" y="-14" width="28" height="28" rx="9"/>':""}<rect class="ring" x="-10" y="-10" width="20" height="20" rx="6" style="fill:${PTYPES[p.t].color}"/></g>`;
      return;
    }
    if(!sel&&!inWin(p)) return;
    h+=`<g class="mk pm${sel?" sel":""}" data-kind="place" data-id="${p.id}" data-sx="${p.x}" data-sy="${p.y}">
      <rect class="halo" x="-14" y="-14" width="28" height="28" rx="9"/>
      <rect class="ring" x="-10" y="-10" width="20" height="20" rx="6" style="fill:${PTYPES[p.t].color}"/>
      <use href="#ic-${p.t}" x="-6.5" y="-6.5" width="13" height="13"/>
      <text class="lbl" x="15" y="4">${esc(p.name)}</text></g>`;
  });
  $("#gPlaces").innerHTML=h;
  h="";
  services.forEach(s=>{
    if(state.pick.size&&s.id!==selId) return;
    if(!visible.has(s.id))return;
    const sel=selId===s.id;
    if(dot){
      if(!sel){ const g=gk(s.x,s.y); if(seenS.has(g)) return; seenS.add(g); }
      h+=`<g class="mk sm dot${sel?" sel":""}" data-kind="service" data-id="${s.id}" data-sx="${s.x}" data-sy="${s.y}">${sel?'<circle class="halo" r="16"/>':""}<circle class="ring" r="11.5" style="fill:${CATS[s.cat].color}"/></g>`;
      return;
    }
    if(!sel&&!inWin(s)) return;
    h+=`<g class="mk sm${sel?" sel":""}" data-kind="service" data-id="${s.id}" data-sx="${s.x}" data-sy="${s.y}">
      <circle class="halo" r="16"/>
      <circle class="ring" r="11.5" style="fill:${CATS[s.cat].color}"/>
      <use href="#ic-${s.cat}" x="-7" y="-7" width="14" height="14"/>
      <text class="lbl" x="16" y="4">${esc(s.name)}</text></g>`;
  });
  $("#gServices").innerHTML=h;
  // tanlangan belgi eng ustda turishi uchun
  const selEl=svg.querySelector(".mk.sel"); if(selEl) selEl.parentNode.appendChild(selEl);
  for(const kk in markerEls) delete markerEls[kk];
  svg.querySelectorAll(".mk").forEach(el=>markerEls[el.dataset.id]=el);
  renderOverlays();
  applyView();
  declutterLabels();
}
/* Zich joylarda yozuvlar ustma-ust tushmasin: ekran markaziga yaqinlari qoladi, joyi band bo'lganlari yashiriladi (belgi o'zi qoladi) */
function declutterLabels(){
  const k=kpx(), cx=view.x+view.w/2, cy=view.y+view.h/2, C=40, grid=new Map();
  const items=[...svg.querySelectorAll(".mk:not(.dot)")].map(el=>{ const x=+el.dataset.sx/k, y=+el.dataset.sy/k, t=el.querySelector(".lbl"); return {el,t,x,y,d:el.classList.contains("sel")?-1:Math.hypot(el.dataset.sx-cx,el.dataset.sy-cy)}; });
  const cells=(a,fn)=>{ for(let i=Math.floor(a[0]/C);i<=Math.floor(a[2]/C);i++) for(let j=Math.floor(a[1]/C);j<=Math.floor(a[3]/C);j++) if(fn(i*100003+j)) return true; return false; };
  const add=a=>cells(a,key=>{ (grid.get(key)||grid.set(key,[]).get(key)).push(a); });
  const hit=(a,own)=>cells(a,key=>(grid.get(key)||[]).some(b=>b!==own&&a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]));
  items.forEach(m=>{ m.box=[m.x-10,m.y-10,m.x+10,m.y+10]; add(m.box); });
  items.sort((a,b)=>a.d-b.d).forEach(m=>{ if(!m.t) return; const r=[m.x+13,m.y-8,m.x+17+m.t.textContent.length*6.4,m.y+8];
    const show=m.d<0||!hit(r,m.box); m.t.style.display=show?"":"none"; if(show) add(r); });
}
function checkMarkerWindow(k){
  if(!mWin) return;
  const dot=k>=40;
  if(view.x<mWin.x0||view.y<mWin.y0||view.x+view.w>mWin.x1||view.y+view.h>mWin.y1||dot!==mWin.dot||view.w>mWin.w*1.35||view.w<mWin.w/1.6){
    clearTimeout(mTimer); mTimer=setTimeout(()=>renderMarkers(lastMarkerList), dot!==mWin.dot?20:90);
  }
}
function renderOverlays(){
  markersDirty=true;
  const u=state.user;
  $("#gUser").innerHTML=u.pending?"":(u.acc>5?`<circle class="acc" cx="${u.x}" cy="${u.y}" r="${u.acc}"/>`:"")+`<g class="user" data-sx="${u.x}" data-sy="${u.y}"><circle class="pulse" r="24"/><circle class="dot" r="8"/><text class="lbl" x="14" y="-10">Siz</text></g>`;
  { const lat=ORIGIN.lat-(u.y-ORIGIN.y)/111000, rm=state.radius*1000, rx=rm*83900/(111320*Math.cos(lat*RAD)), ry=rm*111000/111195;
    $("#gRadius").innerHTML=state.radius?`<ellipse class="radius" cx="${u.x}" cy="${u.y}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}"/>`:""; }
  const t=selectedPoint();
  let routeSvg="";
  if(t){ const rt=getRoute(u,t), pd=r=>`M${r.pts.map(q=>`${Math.round(q[0])},${Math.round(q[1])}`).join("L")}`;
    if(rt&&(rt.drive||rt.walk)){
      if(rt.walk&&(!rt.drive||Math.abs(rt.walk.len-rt.drive.len)>rt.drive.len*.05)) routeSvg+=`<path class="route-walk" d="${pd(rt.walk)}"/>`;
      if(rt.drive) routeSvg+=`<path class="route-case" d="${pd(rt.drive)}"/><path class="route-car" d="${pd(rt.drive)}"/>`; }
    else routeSvg=`<line class="route" x1="${u.x}" y1="${u.y}" x2="${t.x}" y2="${t.y}"/>`; }
  $("#gRoute").innerHTML=routeSvg;
  const m=state.mark;
  $("#gMark").innerHTML=m?`<g data-sx="${m.x}" data-sy="${m.y}" style="pointer-events:none"><path class="markpin" d="M0,0 C-2,-7 -11,-11 -11,-20 A11,11 0 1 1 11,-20 C11,-11 2,-7 0,0Z"/><circle class="markpin-dot" cy="-20" r="4"/></g>`:"";
  const k=kpx(); // yangi belgilar darhol o'lchamlanadi: ko'rinish o'zgarishini kutsa, "Siz" nuqtasi ko'rinmay qoladi
  wrap.querySelectorAll("#gUser [data-sx],#gMark [data-sx]").forEach(g=>g.setAttribute("transform",`translate(${g.dataset.sx} ${g.dataset.sy}) scale(${k})`));
}
/* Hisoblash nuqtasi: barcha masofalar shu nuqtadan. GPS bo'lsa aniq joylashuv, bo'lmasa koordinata yoki xaritadan tanlash. */
let userPickT=0;
document.addEventListener("click",e=>{ const t=e.target.closest&&e.target.closest("#ftoggle"); if(!t) return; const box=document.getElementById("filtersBox"); if(!box) return; const open=!box.classList.contains("open"); box.classList.toggle("open",open); t.setAttribute("aria-expanded",String(open)); });
function followUserRegion(){ const nr=userRegion(); if(state.region&&nr&&state.region!==nr.id){ state.region=nr.id; selectRegion(nr); render(); } }
function setUser(x,y,label,acc,quiet){
  const was=state.user?userRegion():null, follow=!!was&&state.region===was.id;
  state.user={x:Math.round(x),y:Math.round(y),label,acc:acc||0}; routeCache.clear();
  LS.set("ns_loc",{x:state.user.x,y:state.user.y,label,acc:state.user.acc,t:Date.now()});
  if(follow){ const nr=userRegion(); state.region=nr.id; selectRegion(nr); }
  renderOrigin(); renderOverlays(); render();
  const ll=toLatLng(state.user.x,state.user.y);
  if(!quiet) toast(`Hisoblash nuqtasi: ${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`);
}
function renderOrigin(){ renderOrigin0(); enhanceSelects(); }
function renderOrigin0(){
  const u=state.user, ll=toLatLng(u.x,u.y), open=!$("#ocoord")||!$("#ocoord").hidden;
  $("#originBar").innerHTML=`<div class="origin"><div class="ot"><span class="eyebrow">Masofa shu nuqtadan hisoblanadi</span><b>${esc(u.label)}</b>
    ${u.pending?`<span class="muted">Ruxsat bering yoki shaharni tanlang</span>`:`<span class="muted oxy">${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}${u.acc>5?` · ±${Math.round(u.acc)} m`:""}</span>`}${!u.pending&&u.acc>100?`<span class="acchint">Aniqroq nuqta uchun xaritada turgan joyingizni bosing</span>`:""}</div>
    <div class="oa"><button class="btn sm" data-act="geolocate">${ic("locate")} Joylashuvimni aniqlash</button><button class="btn sm" data-act="coord-toggle">${ic("pin")} Koordinata kiritish</button>
      <select class="citysel csel" id="citySel" aria-label="Shaharni tanlang"><option value="">Shaharni tanlang</option>${CITIES.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></div>
    <form class="ocoord" id="ocoord" hidden novalidate><input class="input" id="ocin" inputmode="decimal" autocomplete="off" placeholder="41.29950, 69.24010" aria-label="Koordinata (kenglik, uzunlik)"><button class="btn btn-accent sm" type="submit">Qo'yish</button><em class="err" id="ocerr"></em></form></div>`;
}
document.addEventListener("change",e=>{
  if(!e.target||e.target.id!=="citySel"||!e.target.value) return;
  const c=CITIES.concat(TOWNS).find(x=>x.id===e.target.value); if(!c) return;
  userPickT=Date.now(); setUser(c.x,c.y,`${c.name} markazi`,0); followUserRegion(); focusOn(c.x,c.y,W_MIN,700);
});
function parseCoord(txt){
  const n=(txt.replace(/[°NSEWnsew]/g," ").match(/-?\d+(?:[.,]\d+)?/g)||[]).map(v=>parseFloat(v.replace(",",".")));
  if(n.length<2) return null;
  let lat=n[0], lng=n[1];
  if(lat>46&&lng<46) [lat,lng]=[lng,lat];            // teskari yozilgan bo'lsa (uzunlik, kenglik)
  if(!(lat>=36&&lat<=46&&lng>=55&&lng<=74)) return {bad:true,lat,lng};
  return {lat,lng};
}
function originHelp(msg){
  const f=$("#ocoord"); if(f){ f.hidden=false; $("#ocerr").textContent=msg; $("#ocin").focus(); }
}
/* foydalanuvchi turgan hududni ko'rsatish: hudud tanlanadi, xizmatlar masofa bo'yicha saralanadi */
function useUserArea(){
  const r=userRegion(); state.region=r?r.id:null; state.sel=null; state.mark=null; selectRegion(r);
  state.sort="dist"; const so=document.getElementById("sort"); if(so) so.value="dist";
  render();
}
function unknownLoc(){ if(state.user&&state.user.pending){ state.user.label="Joylashuv aniqlanmadi: shaharni tanlang"; renderOrigin(); } }
let geoBusy=false, mapTouchT=0;
["pointerdown","wheel"].forEach(ev=>svg.addEventListener(ev,()=>{ mapTouchT=Date.now(); },{passive:true}));
/* Joylashuv: birinchi topilgan nuqta darhol ko'rsatiladi, so'ng qurilma aniqroq nuqta bergan sari yangilanib boradi
   (±20 m ga yetguncha yoki ko'pi bilan 40 soniya). Eski keshlangan joy ishlatilmaydi. */
const GEO_GOOD=20, GEO_MAX_MS=40000, GEO_FIRST_MS=14000;
function geolocate(auto){
  if(!navigator.geolocation){ originHelp("Bu brauzerda joylashuv aniqlanmaydi. Pastdagi \"Shaharni tanlang\" ro'yxatidan shahringizni tanlang yoki koordinatani kiriting."); return; }
  if(geoBusy) return;
  geoBusy=true;
  toast("Joylashuv aniqlanmoqda…");
  let done=false, wid=null, tm=null, tmFirst=null, best=null; const t0=Date.now();
  const picked=()=>userPickT>t0;
  const stop=()=>{ if(wid!=null){ try{navigator.geolocation.clearWatch(wid);}catch(e){} wid=null; } clearTimeout(tm); clearTimeout(tmFirst); geoBusy=false; };
  const finish=()=>{
    if(done) return; done=true; stop();
    if(picked()||!best) return;
    toast(best.acc>100?"Aniqlik past: xaritada turgan joyingizni bosib \"Joylashuvim shu yerda\" ni tanlang":`Joylashuv aniqlandi: ±${Math.max(1,Math.round(best.acc))} m`);
  };
  const zoomFor=acc=>Math.max(W_MIN,Math.min(60000,acc*5));
  const ok=pos=>{
    if(done) return;
    if(picked()){ done=true; stop(); return; }
    const c=pos.coords, w=ll2w(c.longitude,c.latitude), acc=c.accuracy||9999;
    if(!best){
      best={x:w.x,y:w.y,acc}; clearTimeout(tmFirst);
      setUser(w.x,w.y,"Mening joylashuvim",acc,true); useUserArea();
      if(!inUzb(w)) toast("Siz O'zbekiston tashqarisidasiz: masofalar baribir shu nuqtadan hisoblanadi");
      focusOn(w.x,w.y,zoomFor(acc),700);
    } else {
      const moved=Math.hypot(w.x-best.x,w.y-best.y);
      if(!(acc<best.acc*.85||(moved>Math.max(best.acc,acc)&&acc<=best.acc*1.5))) return;
      best={x:w.x,y:w.y,acc};
      setUser(w.x,w.y,"Mening joylashuvim",acc,true);
      if(mapTouchT<t0&&!state.sel){ useUserArea(); focusOn(w.x,w.y,zoomFor(acc),500); }
    }
    if(best.acc<=GEO_GOOD) finish();
  };
  const ipFind=async()=>{
    const ask=async(url,pick)=>{
      const ac=new AbortController(), t=setTimeout(()=>ac.abort(),6000);
      try{ const r=await fetch(url,{signal:ac.signal,cache:"no-store"}); if(!r.ok) return null; return pick(await r.json()); }
      catch(e){ return null; } finally{ clearTimeout(t); }
    };
    const ok=p=>p&&isFinite(p.lat)&&isFinite(p.lng)&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180?p:null;
    return ok(await ask("https://get.geojs.io/v1/ip/geo.json",j=>({lat:parseFloat(j.latitude),lng:parseFloat(j.longitude),city:j.city||""})))
        || ok(await ask("https://ipwho.is/",j=>j&&j.success!==false?({lat:parseFloat(j.latitude),lng:parseFloat(j.longitude),city:j.city||""}):null));
  };
  const fail=code=>{
    if(done) return; done=true; stop();
    const alt=" Yoki pastdagi \"Shaharni tanlang\" ro'yxatidan shahringizni tanlang.";
    const msg=code===1
      ? "Joylashuvga ruxsat berilmagan: brauzer sozlamalarida bu sayt uchun joylashuvni \"Ruxsat\" qiling va sahifani yangilang."+alt
      : code===2
        ? "Qurilma joylashuvni topa olmadi (Wi-Fi va Joylashuv xizmatlari yoqilganini tekshiring)."+alt
        : "Joylashuvni aniqlash uzoq cho'zildi."+alt;
    const manual=()=>{ unknownLoc(); originHelp(msg); const sel=document.getElementById("citySel"); if(sel) sel.focus(); };
    if(code===1){ if(auto){ unknownLoc(); toast("Joylashuvga ruxsat berilmagan: shaharni tanlang yoki \"Joylashuvimni aniqlash\" ni bosing"); return; } manual(); return; }
    if(picked()) return;
    if(auto){ if(state.user.pending){ unknownLoc(); toast("Joylashuv aniqlanmadi: xaritada turgan joyingizni bosing"); } else toast("Qurilma joylashuvi topilmadi: oxirgi tanlangan joy ishlatilmoqda"); return; }   // internet manzili bo'yicha taxmin faqat tugma bosilganda
    toast("Qurilma joylashuvi topilmadi, internet manzili bo'yicha taxminiy joy qidirilmoqda…");
    ipFind().then(p=>{
      if(picked()) return;
      if(!p){ manual(); return; }
      const w=ll2w(p.lng,p.lat);
      setUser(w.x,w.y,p.city?`Taxminiy joy: ${p.city}`:"Taxminiy joylashuv",5000); useUserArea();
      focusOn(w.x,w.y,Math.min(view.w,14000));
      toast("Joylashuv taxminiy (internet manzili bo'yicha). Aniqroq nuqta uchun shahar yoki koordinatani tanlang");
    });
  };
  // 1) aniq kuzatuv; 2) hech narsa kelmasa oddiy usul (Wi-Fi, ba'zi Mac/Safari); 3) internet manzili bo'yicha taxminiy joy
  const fallback=()=>{
    if(done||best) return;
    navigator.geolocation.getCurrentPosition(p=>{ ok(p); finish(); },e=>{ if(!best) fail(e&&e.code||3); },{enableHighAccuracy:false,timeout:12000,maximumAge:600000});
  };
  try{
    wid=navigator.geolocation.watchPosition(ok,e=>{ if(e&&e.code===1) fail(1); },{enableHighAccuracy:true,timeout:30000,maximumAge:0});
  }catch(e){ fail(2); return; }
  tmFirst=setTimeout(fallback,GEO_FIRST_MS);
  tm=setTimeout(()=>{ if(best) finish(); },GEO_MAX_MS);
}

function selectedPoint(){
  if(!state.sel)return null;
  if(state.sel.kind==="service")return byId(state.sel.id);
  if(state.sel.kind==="place")return places.find(p=>p.id===state.sel.id);
  if(state.sel.kind==="point")return state.mark;
  return null;
}

/* ---------- filtrlash va ro'yxat ---------- */
const norm = s => String(s).toLowerCase().replace(/[‘’ʻʼ`´]/g,"'").trim();
function matches(s,q){ return norm(`${s.name} ${CATS[s.cat].label} ${s.district} ${regionById(s.region||"ts").name} ${s.address} ${s.desc||""} ${lang!=="uz"?trText(CATS[s.cat].label)+" "+trText(s.desc||"")+" "+trText(s.district)+" "+trText(regionById(s.region||"ts").name):""}`).includes(q); }
/* Qo'shimcha filtrlar: faqat ma'lumotda belgilangani hisobga olinadi */
const EXF={h24:["24/7",s=>!!s.h24],phone:["Telefoni bor",s=>!!s.phone],dl:["Yetkazib berish",s=>!!(s.ex&&s.ex.dl)],card:["Karta bilan to'lov",s=>!!(s.ex&&s.ex.card)],wc:["Aravachaga qulay",s=>!!(s.ex&&s.ex.wc)]};
function filtered(ignoreCat){
  const q=norm(state.q);
  let arr=services.map(s=>({s,d:gdist(s,state.user)})).filter(({s,d})=>
    (ignoreCat||state.cat==="all"||s.cat===state.cat) &&
    (!state.radius||d<=state.radius*1000) &&
    (!state.minRating||(s.count>0&&s.rating>=state.minRating)) &&
    (!state.openNow||status(s).open) &&
    [...state.ex].every(k=>EXF[k][1](s)) &&
    (!q||matches(s,q)) &&
    (!state.fav||FAV.has(s.id)) &&
    (!state.region||(s.region||"ts")===state.region));
  if(!ignoreCat){
    const by={dist:(a,b)=>a.d-b.d,rating:(a,b)=>(b.s.rating-a.s.rating)||(b.s.count-a.s.count)||(a.d-b.d),reviews:(a,b)=>(b.s.count-a.s.count)||(a.d-b.d)}[state.sort];
    arr.sort(by);
  }
  return arr;
}
/* Har bir xizmatning o'z logotipi: s.logo (rasm manzili yoki data:) bo'lsa o'sha, bo'lmasa nomidan noyob belgi yaratiladi
   (bosh harflar, rang, shakl va bezak nomdan olingan hash'ga bog'liq; turi - burchakdagi kichik belgi) */
const LOGO_PAL=[["#1951fc","#6db4ff"],["#7c3aed","#c4a7ff"],["#0d9488","#5eead4"],["#ea580c","#fdba74"],["#db2777","#f9a8d4"],["#16a34a","#86efac"],["#0b2cb1","#3781fc"],["#be123c","#fda4af"],["#0369a1","#7dd3fc"],["#a16207","#fde047"]];
const logoCache=new Map();
let LOGO_N=0;
/* Umumiy rang juftliklari: [och, to'q] */
const LOGO_COL=[["#93c5fd","#1d4ed8"],["#a5b4fc","#3730a3"],["#c4b5fd","#6d28d9"],["#f0abfc","#a21caf"],["#f9a8d4","#be185d"],["#fda4af","#be123c"],["#fca5a5","#b91c1c"],["#fdba74","#c2410c"],["#fcd34d","#a16207"],["#bef264","#4d7c0f"],["#86efac","#15803d"],["#5eead4","#0f766e"],["#67e8f9","#0e7490"],["#7dd3fc","#0369a1"],["#cbd5e1","#334155"],["#a8a29e","#292524"]];
const LOGO_SHAPES=[
  'M15 0h18a15 15 0 0 1 15 15v18a15 15 0 0 1-15 15H15A15 15 0 0 1 0 33V15A15 15 0 0 1 15 0z',
  'M24 0A24 24 0 1 1 24 48 24 24 0 0 1 24 0z',
  'M20 0h8c14 0 20 6 20 20v8c0 14-6 20-20 20h-8C6 48 0 42 0 28v-8C0 6 6 0 20 0z',
  'M10 0h28a10 10 0 0 1 10 10v28a10 10 0 0 1-10 10H10A10 10 0 0 1 0 38V10A10 10 0 0 1 10 0z'
];
const LOGO_ART={
  barber:[
    (A,u)=>`<defs><clipPath id="p${u}"><rect x="8" y="5.200" width="8" height="13.600" rx="1"/></clipPath></defs><rect x="7.500" y="2.600" width="9" height="3" rx="1.500" fill="#fff"/><rect x="7.500" y="18.400" width="9" height="3" rx="1.500" fill="#fff"/><rect x="8" y="5.200" width="8" height="13.600" fill="#fff"/><g clip-path="url(#p${u})"><path d="M7 5l10-3.500v4L7 9.500z" fill="#ef4444"/><path d="M7 11.500l10-3.500v4L7 15.500z" fill="#ef4444"/><path d="M7 8.200l10-3.500v3.800L7 12z" fill="#2563eb"/><path d="M7 14.700l10-3.500V15L7 18.700z" fill="#2563eb"/><path d="M7 20l10-3.500V20z" fill="#ef4444"/></g>`,
    (A)=>`<circle cx="7" cy="18" r="3" fill="none" stroke="#fff" stroke-width="1.900"/><circle cx="17" cy="18" r="3" fill="none" stroke="#fff" stroke-width="1.900"/><path d="M8.800 15.400L17.500 2.500M15.200 15.400L6.500 2.500" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><circle cx="12" cy="10.500" r="1.100" fill="${A}"/>`,
    (A)=>`<rect x="2.500" y="4" width="19" height="6" rx="2" fill="#fff"/><path d="M5 11v8M8 11v8M11 11v8M14 11v8M17 11v8M20 11v6" stroke="#fff" stroke-width="1.700" stroke-linecap="round"/><rect x="5" y="6" width="14" height="2" rx="1" fill="${A}" opacity=".55"/>`,
    (A)=>`<path d="M12 12.500c-1.600-3-4.300-3.800-7-2.400C3 11.200 2.200 13.500 2.800 16c1.700-1.300 3.800-1.500 5.400-.6 1.600.9 2.600 1.500 3.800 3.600 1.200-2.100 2.200-2.700 3.800-3.600 1.600-.9 3.700-.7 5.400.6.600-2.500-.2-4.800-2.200-5.900-2.700-1.400-5.400-.6-7 2.400z" fill="#fff"/><circle cx="12" cy="7" r="2.600" fill="none" stroke="#fff" stroke-width="1.700"/>`
  ],
  shop:[
    (A)=>`<path d="M4.500 8.500h15l-1.200 12.300a1 1 0 0 1-1 .9H6.700a1 1 0 0 1-1-.9z" fill="#fff"/><path d="M8.600 8.500V7a3.400 3.400 0 0 1 6.800 0v1.500" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round"/><path d="M12 18.600l-2.900-2.700a1.800 1.800 0 0 1 2.900-2.100 1.800 1.800 0 0 1 2.900 2.100z" fill="${A}"/>`,
    (A)=>`<path d="M2 4h3.200l2.300 10.800h10.600l2.100-7.800H6.200" fill="none" stroke="#fff" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19" r="1.900" fill="#fff"/><circle cx="17" cy="19" r="1.900" fill="#fff"/><path d="M7 9.500h12.500l-1.300 4.300H8.100z" fill="#fff" opacity=".35"/>`,
    (A)=>`<path d="M3 12.200V4.800A1.800 1.800 0 0 1 4.800 3h7.400L21 11.800l-8.200 8.200z" fill="#fff"/><circle cx="7.600" cy="7.600" r="1.800" fill="${A}"/><path d="M11 12.500l3.500 3.500" stroke="${A}" stroke-width="1.500" stroke-linecap="round"/>`,
    (A)=>`<rect x="3.500" y="10" width="17" height="11" rx="1.600" fill="#fff"/><rect x="2.500" y="6.500" width="19" height="4.200" rx="1.200" fill="#fff"/><path d="M12 6.500V21" stroke="${A}" stroke-width="2.200"/><path d="M12 6.500c-1-3.500-5-4-5-1.500s3.500 2 5 1.500zM12 6.500c1-3.500 5-4 5-1.500s-3.500 2-5 1.500z" fill="none" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/>`
  ],
  food:[
    (A)=>`<circle cx="12" cy="5.600" r="1.600" fill="#fff"/><path d="M3.600 16.600a8.400 8.400 0 0 1 16.800 0z" fill="#fff"/><rect x="2" y="17.500" width="20" height="2.300" rx="1.150" fill="#fff"/><path d="M7.200 14.600a5 5 0 0 1 3.300-3.300" fill="none" stroke="${A}" stroke-width="1.500" stroke-linecap="round"/>`,
    (A)=>`<path d="M3.800 11a8.200 6.600 0 0 1 16.400 0z" fill="#fff"/><circle cx="8.500" cy="8" r=".8" fill="${A}"/><circle cx="12" cy="6.600" r=".8" fill="${A}"/><circle cx="15.500" cy="8" r=".8" fill="${A}"/><rect x="3" y="12.300" width="18" height="3" rx="1.500" fill="${A}" stroke="#fff" stroke-width="1"/><path d="M3.800 16.800h16.400a2.200 2.200 0 0 1-2.200 3.400H6a2.200 2.200 0 0 1-2.200-3.400z" fill="#fff"/>`,
    (A)=>`<path d="M6 2.500v6a2.200 2.200 0 0 0 2.200 2.200V21.500h1.600V10.700A2.200 2.200 0 0 0 12 8.500v-6h-1.400v4.600h-.9V2.500H8.300v4.600h-.9V2.500z" fill="#fff"/><path d="M17.500 2.500c-2.300 1.600-3.500 4.300-3.500 7.700h3v11.300h1.800V2.500z" fill="#fff"/>`,
    (A)=>`<path d="M4.500 9h11.500v6.200a5.300 5.300 0 0 1-5.300 5.300H9.800a5.300 5.300 0 0 1-5.300-5.300z" fill="#fff"/><path d="M16 10.500h1.600a2.800 2.800 0 0 1 0 5.600H16" fill="none" stroke="#fff" stroke-width="1.800"/><path d="M8 3.500c-.9 1.100.9 1.800 0 3M11.800 3.500c-.9 1.100.9 1.800 0 3" fill="none" stroke="#fff" stroke-width="1.400" stroke-linecap="round"/><path d="M6.800 12.500h6.600" stroke="${A}" stroke-width="1.500" stroke-linecap="round"/>`
  ],
  pharm:[
    (A)=>`<path d="M3.500 12.500h17a8.500 8.500 0 0 1-17 0z" fill="#fff"/><rect x="2.500" y="11.300" width="19" height="2" rx="1" fill="#fff"/><path d="M15.600 2.700l2.900 2.900-6 6.500-2.900-2.900z" fill="#fff"/><path d="M10.900 14.100h2.200v1.900h1.900v2.200h-1.900v1.900h-2.200v-1.900H9v-2.200h1.900z" fill="${A}"/>`,
    (A)=>`<g transform="rotate(-45 12 12)"><rect x="2.500" y="7.500" width="19" height="9" rx="4.500" fill="#fff"/><path d="M12 7.500h5a4.500 4.500 0 0 1 0 9h-5z" fill="${A}" stroke="#fff" stroke-width="1"/></g>`,
    (A)=>`<rect x="3" y="3" width="18" height="18" rx="4.500" fill="#fff"/><path d="M10.200 6.500h3.600v3.700h3.700v3.600h-3.700v3.700h-3.600v-3.700H6.500v-3.600h3.700z" fill="${A}"/>`,
    (A)=>`<rect x="8.500" y="2.500" width="7" height="3.200" rx="1" fill="#fff"/><path d="M7.500 6.800h9V19a2.200 2.200 0 0 1-2.200 2.200H9.700A2.200 2.200 0 0 1 7.500 19z" fill="#fff"/><path d="M11 10.500h2v2h2v2h-2v2h-2v-2H9v-2h2z" fill="${A}"/>`
  ],
  auto:[
    (A)=>`<path d="M2.600 15.600v-3.400l2.100-4.700a2.200 2.200 0 0 1 2-1.300h10.600a2.200 2.200 0 0 1 2 1.300l2.100 4.700v3.400a1.100 1.100 0 0 1-1.100 1.100H3.700a1.100 1.100 0 0 1-1.100-1.100z" fill="#fff"/><path d="M6 8.200h12l1.300 3.200H4.700z" fill="${A}"/><circle cx="7.200" cy="17" r="2.500" fill="#fff" stroke="${A}" stroke-width="1.300"/><circle cx="16.800" cy="17" r="2.500" fill="#fff" stroke="${A}" stroke-width="1.300"/>`,
    (A)=>`<circle cx="12" cy="12" r="9.500" fill="#fff"/><circle cx="12" cy="12" r="6" fill="${A}"/><circle cx="12" cy="12" r="1.900" fill="#fff"/><path d="M12 6v4.100M12 13.900V18M6 12h4.100M13.900 12H18M7.800 7.800l2.900 2.900M13.300 13.300l2.900 2.900M16.200 7.800l-2.900 2.900M10.700 13.300l-2.900 2.900" stroke="#fff" stroke-width="1.200"/>`,
    (A)=>`<path d="M12 2.500c4.200 5.100 6.500 8.400 6.500 11.600a6.500 6.500 0 0 1-13 0C5.500 10.900 7.800 7.600 12 2.500z" fill="#fff"/><path d="M8.800 14.600a3.300 3.300 0 0 0 3 3.300" fill="none" stroke="${A}" stroke-width="1.800" stroke-linecap="round"/>`,
    (A)=>`<g fill="#fff"><rect x="10.200" y="1.800" width="3.600" height="20.400" rx="1"/><rect x="10.200" y="1.800" width="3.600" height="20.400" rx="1" transform="rotate(60 12 12)"/><rect x="10.200" y="1.800" width="3.600" height="20.400" rx="1" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="7"/></g><circle cx="12" cy="12" r="3.300" fill="${A}"/>`
  ],
  repair:[
    (A)=>`<g transform="rotate(45 12 12)"><rect x="10.800" y="9" width="2.400" height="12.500" rx="1.200" fill="#fff"/><path d="M8.400 2.500h2.300v3.600h2.600V2.500h2.300v5.200a3.600 3.600 0 0 1-7.200 0z" fill="#fff"/></g><g transform="rotate(-45 12 12)"><rect x="11.100" y="2.500" width="1.800" height="10" rx=".6" fill="#fff"/><rect x="9.800" y="11.500" width="4.400" height="9.500" rx="2" fill="${A}" stroke="#fff" stroke-width="1"/></g>`,
    (A)=>`<g transform="rotate(45 12 12)"><rect x="10.800" y="8" width="2.400" height="14" rx="1.200" fill="#fff"/><rect x="5.500" y="2.500" width="13" height="6" rx="1.600" fill="${A}" stroke="#fff" stroke-width="1.100"/></g>`,
    (A)=>`<path d="M2.500 12.200L12 3.800l9.500 8.400h-2.700V20H5.200v-7.800z" fill="#fff"/><rect x="10" y="13.500" width="4" height="6.500" rx="1" fill="${A}"/><path d="M9.500 9.500h5" stroke="${A}" stroke-width="1.500" stroke-linecap="round"/>`,
    (A)=>`<path d="M13.600 1.800L5.500 13.200h5.300l-1.300 9 9.200-12.500h-5.600z" fill="#fff"/><path d="M10.600 15.500l3-4.200" stroke="${A}" stroke-width="1.300" stroke-linecap="round"/>`
  ]
};
function serviceLogo(s){
  if(s.logo) return `<img class="logoimg" src="${esc(s.logo)}" alt="${esc(s.name)}" loading="lazy" decoding="async">`;
  const cat=CATS[s.cat]?s.cat:"barber";
  const words=String(s.name||"?").replace(/['’ʻ`]/g,"").split(/[\s\-–]+/).filter(Boolean);
  let brand=(words[0]||"?"); if(brand.length<3&&words[1]) brand+=" "+words[1]; brand=brand.toUpperCase(); if(brand.length>9) brand=brand.slice(0,8)+".";
  let h=2166136261; for(const ch of String(s.name)+"|"+s.id){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619); h^=h>>>13; } h>>>=0;
  const pal=LOGO_COL[h%LOGO_COL.length], arts=LOGO_ART[cat], art=arts[(h>>>8)%arts.length];
  const mode=(h>>>11)%4, deco=(h>>>14)%3, uid=h+"_"+(++LOGO_N), gid="g"+uid, cid="c"+uid;
  /* rejimlar: 0 - rangli gradient + oq belgi; 1 - och fon + to'q belgi; 2 - qorong'i fon + yorqin belgi; 3 - tekis to'q rang + oq belgi */
  const bgStops=[[pal[0],pal[1]],["#ffffff",pal[0]],["#111827",pal[1]],[pal[1],pal[1]]][mode];
  const main=["#fff",pal[1],pal[0],"#fff"][mode], acc=[pal[1],pal[0],"#111827",pal[0]][mode], tcol=mode===1?pal[1]:"#fff", dcol=mode===1?pal[1]:"#fff";
  const decoSvg=deco===0?"":deco===1?`<circle cx="42" cy="6" r="22" fill="${dcol}" opacity=".10"/>`:`<path d="M-4 52L52 -4" stroke="${dcol}" stroke-opacity=".12" stroke-width="10"/>`;
  const glyph=art(acc,uid).replace(/#fff/g,main);
  /* yozuv doira ichiga to'liq sig'adi: shrift uzunlikka qarab kichrayadi, uzun nomlar kengligi bilan cheklanadi */
  const L=brand.length, fs=L<=4?7.200:L===5?6.600:L===6?6.100:L===7?5.500:4.900, tl=L>=8?27.500:0;
  return `<svg viewBox="0 0 48 48" role="img" aria-label="${esc(s.name)}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bgStops[0]}"/><stop offset="1" stop-color="${bgStops[1]}"/></linearGradient><clipPath id="${cid}"><circle cx="24" cy="24" r="24"/></clipPath></defs>
    <circle cx="24" cy="24" r="24" fill="url(#${gid})"/><g clip-path="url(#${cid})">${decoSvg}</g><circle cx="24" cy="24" r="22.300" fill="none" stroke="${dcol}" stroke-opacity="${mode===1?".22":".28"}" stroke-width=".9"/>
    <svg x="12" y="5.500" width="24" height="24" viewBox="0 0 24 24">${glyph}</svg>
    <text x="24" y="38.600" text-anchor="middle" font-family="Manrope,Inter,system-ui,sans-serif" font-size="${fs}" font-weight="800" fill="${tcol}" letter-spacing=".5"${tl?` textLength="${tl}" lengthAdjust="spacingAndGlyphs"`:""}>${esc(brand)}</text></svg>`;
}
function cardHtml(s,d){
  const c=CATS[s.cat],st=status(s);
  return `<li><button class="card" data-open="${s.id}"><span class="cicon logo">${serviceLogo(s)}</span>
    <span class="cbody"><span class="cname">${esc(s.name)}</span><span class="cmeta">${c.label} · ${esc(s.district)}</span>
    <span class="cline">${ratingHtml(s)}<span class="pill ${stCls(st)}">${st.text}</span></span></span>
    <span class="dist">${fmtKm(d)}</span></button><button type="button" class="cmp-add" data-act="cmp" data-id="${s.id}" aria-pressed="${CMP.includes(s.id)}" aria-label="Taqqoslashga qo'shish" title="Taqqoslashga qo'shish">⇄</button></li>`;
}
/* Jamoat joylari reytingi (namunaviy, har joy uchun doimiy) */
const PR_CACHE={};
function placeRating(p){
  if(p.osm) return {r:0,n:0};
  if(PR_CACHE[p.id]) return PR_CACHE[p.id];
  let h=2166136261; for(const ch of String(p.id)+"|"+p.name){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619); } h>>>=0;
  return PR_CACHE[p.id]={r:Math.round((3.7+(h%121)/100)*10)/10, n:15+(h>>>8)%420};
}
/* Yaqinlik + reyting: har 0,1 yulduz ~200 m ga teng */
function placeScore(p,d){ return d/1000+(p.osm?1:(5-placeRating(p).r)*2); }
function placeCardHtml(p,d){
  const t=PTYPES[p.t];
  return `<li><button class="card" data-open="${p.id}"><span class="cicon sq" style="background:${t.color}">${ic(p.t)}</span>
    <span class="cbody"><span class="cname">${esc(p.name)}</span><span class="cmeta">${t.one} · ${esc(p.district)}</span></span>
    <span class="dist pdist">${fmtKm(d)}${p.osm?"":`<span class="rt">★${fmtR(placeRating(p).r)} <span class="cnt">(${placeRating(p).n})</span></span>`}</span></button></li>`;
}
function renderCats(){
  const base=filtered(true), cnt={all:base.length};
  CAT_KEYS.forEach(k=>cnt[k]=base.filter(r=>r.s.cat===k).length);
  $("#cats").innerHTML=[["all","Barchasi",null],...CAT_KEYS.map(k=>[k,CATS[k].label,CATS[k].color])].map(([k,l,c])=>
    `<button class="chip" data-cat="${k}" aria-pressed="${state.cat===k}">${c?`<span class="cico" style="color:${c}">${ic(k)}</span>`:""}${l} <span class="n">${cnt[k]}</span></button>`).join("")+
    `<button class="chip" data-fav="1" aria-pressed="${!!state.fav}"><span class="cico" style="color:#e11d48">\u2665</span>Saralanganlar <span class="n">${base.filter(r=>FAV.has(r.s.id)).length}</span></button>`;
}
function userRegion(){ return regionAt(state.user); }
function syncScope(){
  const ur=userRegion(), pos=state.region?0:1;
  for(const sw of document.querySelectorAll(".sw")){
    sw.dataset.pos=pos;
    const bs=sw.querySelectorAll("button"); bs[0].setAttribute("aria-pressed",String(pos===0)); bs[1].setAttribute("aria-pressed",String(pos===1)); bs[0].title=ur.name;
  }
}
function scopeLocal(toggle){ if(state.region){ if(toggle){ state.pickOpen=!state.pickOpen; renderPick(); } } else { state.pickOpen=true; setRegion(userRegion()); } }
function scopeCountry(){ state.pickOpen=false; setRegion(null); fitPoints(CITIES.map(c=>({x:c.x,y:c.y})),1.25); }
/* suriladigan tanlagich: tutqichni sudrash yoki bosish; qo'yib yuborganda eng yaqin tomonga o'rnashadi */
let swDrag=null, swNoClick=false;
document.addEventListener("pointerdown",e=>{
  const sw=e.target.closest&&e.target.closest(".sw"); if(!sw||e.button>0) return;
  const th=sw.querySelector(".sthumb"); swDrag={sw,th,x0:e.clientX,pos:+sw.dataset.pos,step:th.offsetWidth+6,moved:false,off:0,id:e.pointerId};
});
document.addEventListener("pointermove",e=>{
  const d=swDrag; if(!d||e.pointerId!==d.id) return;
  const dx=e.clientX-d.x0;
  if(!d.moved&&Math.abs(dx)>6){ d.moved=true; try{ d.sw.setPointerCapture(e.pointerId); }catch(_){} d.th.style.transition="none"; d.sw.classList.add("dragging"); }
  if(d.moved){ d.off=Math.max(0,Math.min(d.step,d.pos*d.step+dx)); d.th.style.transform=`translateX(${d.off}px)`; }
});
function endSwDrag(e){
  const d=swDrag; if(!d||e.pointerId!==d.id) return; swDrag=null;
  if(!d.moved) return;
  d.th.style.transition=""; d.th.style.transform=""; d.sw.classList.remove("dragging"); swNoClick=true; setTimeout(()=>swNoClick=false,0);
  const pos=d.off>d.step/2?1:0;
  d.sw.dataset.pos=pos;
  if(pos===0) scopeLocal(false); else scopeCountry();
}
document.addEventListener("pointerup",endSwDrag); document.addEventListener("pointercancel",endSwDrag);
/* "Viloyatni ko'rish" bosilganda tugma ustida viloyat tanlash paneli ochiladi */
function renderPick(){
  const el=$("#regPick"); if(!el) return;
  if(!state.pickOpen){ el.hidden=true; return; }
  el.hidden=false;
  el.innerHTML=`<div class="rp-t">Viloyatni tanlang</div><div class="rp-g">${[TASH_CITY,...REGIONS].map(r=>`<button type="button" data-act="pick-region" data-id="${r.id}" aria-pressed="${state.region===r.id}">${esc(r.name)}</button>`).join("")}</div>`;
}
// boshqa viloyat shaharlari va yozuvlari viloyat rejimida yashiriladi
let cityReg=null;
function syncOutside(){
  const wrap=$("#mapwrap"); wrap.classList.toggle("not-ts",!!state.region&&state.region!=="ts");
  if(!cityReg){ cityReg={}; for(const c of CITIES.concat(TOWNS)) cityReg[c.id]=regionAt(c).id; }
  document.querySelectorAll("#gCountry .city").forEach(g=>g.classList.toggle("outr",!!state.region&&cityReg[g.dataset.id]!==state.region));
}
function regionBarHtml(){
  const ur=userRegion(), local=state.region===ur.id, all=!state.region;
  let h="";
  if(state.region&&!local){
    const r=regionById(state.region), cc=CITIES.find(c=>c.name===r.center);
    h+=`<div class="rbanner"><span class="rsw" style="background:${RCOL[r.c]}"></span>
    <div class="rbt"><span class="eyebrow">Tanlangan hudud</span><b>${esc(r.name)}</b>${cc?`<span class="muted">Markazi: ${esc(cc.name)} · sizdan ${fmtKm(gdist(cc,state.user))}</span>`:""}</div>
    <button class="btn sm" data-act="clear-region">${ic("close")} Barcha hududlar</button></div>`;
  }
  return h;
}
let curList=[];
const moreLi=n=>`<li class="more"><button class="btn sm" data-act="more-list">Yana ${n} tasini ko'rsatish</button></li>`;
// ro'yxat oxiriga yetganda keyingi kartalar o'zi qo'shiladi (tugmasiz, cheklovsiz); faqat yangilari chiziladi
let moreT=0;
function checkMore(){
  const el=document.querySelector("#results .more"); if(!el) return;
  if(el.getBoundingClientRect().top<innerHeight+900) loadMore();
}
function onScrollMore(){ const n=performance.now(); if(n-moreT<60) return; moreT=n; checkMore(); }
$("#panel").addEventListener("scroll",onScrollMore,{passive:true}); addEventListener("scroll",onScrollMore,{passive:true});
function armMore(){ checkMore(); }
function loadMore(){
  const ul=$("#results"), el=ul.querySelector(".more"); if(!el) return;
  const from=state.listLimit; state.listLimit+=40; el.remove();
  const rest=curList.length-state.listLimit;
  ul.insertAdjacentHTML("beforeend",curList.slice(from,state.listLimit).map(r=>cardHtml(r.s,r.d)).join("")+(rest>0?moreLi(Math.min(40,rest)):""));
  armMore();
}
function updFilterBtn(){ const b=document.getElementById("fcnt"); if(!b) return; const n=(state.radius?1:0)+(state.minRating?1:0)+(state.openNow?1:0)+state.ex.size+(state.sort&&state.sort!=="dist"?1:0); b.textContent=n; b.hidden=!n; }
function render(){
  updFilterBtn();
  $("#regionBar").innerHTML=regionBarHtml();
  syncScope(); renderPick(); syncOutside();
  renderCats();
  const list=filtered(false);
  const q=norm(state.q);
  let sub=[];
  if(state.region) sub.push(regionById(state.region).short);
  if(state.radius) sub.push(`${state.radius} km radiusda`);
  if(state.minRating) sub.push(`reyting ${fmtR(state.minRating)}+`);
  if(state.openNow) sub.push("hozir ochiq");
  state.ex.forEach(k=>sub.push(EXF[k][0]));
  document.querySelectorAll("#segExtra button").forEach(b=>b.setAttribute("aria-pressed",String(state.ex.has(b.dataset.x))));
  sub.push("to'g'ri chiziq masofasi"); sub.push({dist:"eng yaqini birinchi",rating:"reyting bo'yicha",reviews:"sharhlar soni bo'yicha"}[state.sort]);
  $("#rcount").textContent=`${list.length} ta xizmat`;
  $("#rsub").textContent=sub.join(" · ");
  // ro'yxat 1000+ bo'lishi mumkin: 80 tadan ko'rsatiladi; filtr o'zgarsa hisob boshidan
  const lkey=JSON.stringify([state.q,state.cat,state.radius,state.minRating,state.openNow,state.sort,state.region,[...state.ex]]);
  if(lkey!==state.listKey){ const first=state.listKey===undefined||state.listKey===null; state.listKey=lkey; state.listLimit=40; if(!first) $("#panel").scrollTop=0; }
  curList=list;
  $("#results").innerHTML=list.length?list.slice(0,state.listLimit).map(r=>cardHtml(r.s,r.d)).join("")+
    (list.length>state.listLimit?moreLi(Math.min(40,list.length-state.listLimit)):""):
    `<li class="empty"><span>Bu filtrlarga mos xizmat topilmadi. Radiusni kengaytiring yoki filtrlarni tozalang.</span><button class="btn sm" data-act="reset">Filtrlarni tozalash</button></li>`;
  armMore();
  // Jamoat joylari: qidiruvda yoki viloyat tanlanganda — xarita qatlamlari (Davlat, Park, Muzey…) bo'yicha
  wrap.classList.toggle("has-region",!!state.region);
  wrap.classList.toggle("local-scope",!!state.region);
  renderLayers();
  wrap.classList.toggle("has-pick",!!state.pick.size);
  if(state.pick.size||((q||state.region)&&state.cat==="all")){
    const all=places.filter(p=>state.layers.has(p.t)&&inRegion(p)&&(!q||norm(`${p.name} ${PTYPES[p.t].one} ${p.district} ${p.area||""} ${lang!=="uz"?trText(p.name)+" "+trText(PTYPES[p.t].one)+" "+trText(p.district):""}`).includes(q)))
      .map(p=>({p,d:gdist(p,state.user)})).sort(state.sort==="rating"?(a,b)=>placeRating(b.p).r-placeRating(a.p).r||a.d-b.d:state.sort==="reviews"?(a,b)=>placeRating(b.p).n-placeRating(a.p).n||a.d-b.d:(a,b)=>placeScore(a.p,a.d)-placeScore(b.p,b.d));
    const lim=state.allPlaces?all.length:(matchMedia("(max-width:860px)").matches?5:24), shown=all.slice(0,lim);
    $("#placeHits").innerHTML=all.length?`<div class="sec"><div class="subhead"><span>${state.pick.size===1?PTYPES[[...state.pick][0]].label:"Jamoat joylari"}</span><span class="muted">${all.length} ta</span></div>
      <ul class="results">${shown.map(r=>placeCardHtml(r.p,r.d)).join("")}</ul>
      ${all.length>lim?`<button class="btn sm" data-act="more-places">Yana ${all.length-lim} tasini ko'rsatish</button>`:""}</div>`
      :(state.region&&!q?`<p class="muted" style="margin:0">Xaritada jamoat joylari qatlami yoqilmagan.</p>`:"");
  } else $("#placeHits").innerHTML="";
  renderMarkers(list);
}
function setPressed(group,val){group.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.v===String(val))));}

/* ---------- tafsilot ko'rinishlari ---------- */
const vList=$("#viewList"), vDetail=$("#viewDetail"), panel=$("#panel");
function showDetail(html){
  vDetail.innerHTML=html; vList.hidden=true; vDetail.hidden=false; panel.scrollTop=0; selectRegion(curRegion());
}
function setRegion(r){
  state.region=r?r.id:null; state.sel=null; state.mark=null; state.allPlaces=false;
  vDetail.hidden=true; vList.hidden=false; vDetail.innerHTML="";
  render(); selectRegion(r); panel.scrollTop=0;
  if(r){
    // xarita viloyatdagi xizmatlarga yaqinlashadi (belgilar to'liq ko'rinishi uchun); xizmat bo'lmasa — butun viloyatga
    const pts=services.filter(s=>(s.region||"ts")===r.id).map(s=>({x:s.x,y:s.y}));
    if(!pts.length){ if(r===TASH_CITY) pts.push({x:r.cx-r.rx,y:r.cy-r.ry},{x:r.cx+r.rx,y:r.cy+r.ry}); else r.seeds.forEach(([a,b])=>pts.push(ll2w(a,b))); }
    fitPoints(pts,1.25);
  }
}
function showList(){
  selectRegion(curRegion());
  state.sel=null; state.mark=null;
  vDetail.hidden=true; vList.hidden=false; vDetail.innerHTML="";
  render();
}
function revealPanelOnPhone(){ if(matchMedia("(max-width:860px)").matches) panel.scrollIntoView({behavior:"smooth",block:"start"}); }
function nearbyServicesHtml(pt,maxM,limit,excludeId){
  const arr=services.filter(s=>s.id!==excludeId).map(s=>({s,d:gdist(s,pt)})).filter(r=>r.d<=maxM).sort((a,b)=>a.d-b.d).slice(0,limit);
  return arr.length?`<ul class="mini">${arr.map(r=>cardHtml(r.s,r.d)).join("")}</ul>`:`<p class="muted" style="margin:0">${fmtKm(maxM)} ichida xizmat topilmadi.</p>`;
}
function nearbyPlacesHtml(pt,maxM,limit,excludeId){
  const arr=places.filter(p=>p.id!==excludeId).map(p=>({p,d:gdist(p,pt)})).filter(r=>r.d<=maxM).sort((a,b)=>a.d-b.d).slice(0,limit);
  return arr.length?`<ul class="mini">${arr.map(r=>placeCardHtml(r.p,r.d)).join("")}</ul>`:`<p class="muted" style="margin:0">${fmtKm(maxM)} ichida jamoat joyi yo'q.</p>`;
}
const dsec=(icon,title,rows)=>`<section class="dsec"><h3>${ic(icon)} ${title}</h3><dl class="info">${rows}</dl></section>`;
const telHref=ph=>"tel:"+String(ph).replace(/[^\d+]/g,"");
/* Aynan shu joyning rasmi (Wikimedia Commons): muallif va litsenziya rasm ustida */
function realGallery(o){
  if(!o.photos||!o.photos.length) return "";
  const many=o.photos.length>1, wiki=o.photos.some(p=>p[1]);   // sahifa manzili bor rasm - Wikimedia Commons'dan, bo'lmasa o'zimizniki
  return `<div class="galwrap"><div class="gallery${many?"":" one"}" role="group" aria-label="Rasmlar">${o.photos.map(([src,page,a,l])=>`<figure><img src="${esc(src)}" alt="${esc(o.name)}" loading="lazy" decoding="async">${page?`<a class="credit" href="${esc(page)}" target="_blank" rel="noopener noreferrer" title="${esc(a)} · ${esc(l)} · Wikimedia Commons">© ${esc(a)} · ${esc(l)}</a>`:`<span class="credit">© ${esc(a)}</span>`}</figure>`).join("")}</div>
    ${many?`<button type="button" class="garrow prev" data-act="gal-prev" aria-label="Oldingi rasm" disabled>${ic("back")}</button>
    <button type="button" class="garrow next" data-act="gal-next" aria-label="Keyingi rasm">${ic("back")}</button>`:""}</div>
    <p class="gnote">${wiki?"Haqiqiy foto, Wikimedia Commons":"Haqiqiy foto"}</p>`;
}
function exRows(o){
  const x=o.ex||{}, ll=toLatLng(o.x,o.y);
  const has=[x.dl&&"Yetkazib berish",x.card&&"Karta bilan to'lov",x.wc&&"Aravachaga qulay",x.wifi&&"Wi-Fi"].filter(Boolean);
  const soc=[x.tg&&["Telegram",x.tg],x.ig&&["Instagram",x.ig]].filter(Boolean);
  const a=(t,u)=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
  return (has.length?`<div><dt>${ic("star")} Qulayliklar</dt><dd>${has.map(h=>`<span class="pill">${h}</span>`).join(" ")}</dd></div>`:"")+
    (soc.length?`<div><dt>${ic("copy")} Ijtimoiy tarmoq</dt><dd>${soc.map(s=>a(s[0],s[1])).join(" · ")}</dd></div>`:"")+
    `<div><dt>${ic("pin")} Ma'lumot yetishmayaptimi?</dt><dd>${a("OpenStreetMap'ga yozib yuboring",`https://www.openstreetmap.org/note/new#map=19/${ll.lat.toFixed(6)}/${ll.lng.toFixed(6)}`)}</dd></div>`;
}
const srcRow=o=>exRows(o)+`<div><dt>${ic("map")} Manba</dt><dd><a href="${o.src?esc(o.src):osmUrl(o.id)}" target="_blank" rel="noopener noreferrer">${o.src?"Wikimedia Commons":"OpenStreetMap"}</a>${o.web?` · <a href="${esc(o.web)}" target="_blank" rel="noopener noreferrer">Veb-sayt</a>`:""}</dd></div>`;
const noPhoneRow=()=>`<div><dt>${ic("phone")} Telefon</dt><dd><span class="muted">Kiritilmagan</span></dd></div>`;
const phoneRow=(ph,real)=>`<div><dt>${ic("phone")} Telefon</dt><dd><a class="tel" href="${telHref(ph)}">${esc(ph)}</a><button class="btn sm" data-act="copy" data-copy="${esc(ph)}">${ic("copy")} Nusxa</button>${real?"":`<span class="phnote">Namuna raqam, haqiqiy emas</span>`}</dd></div>`;
function coordRow(p){
  const ll=toLatLng(p.x,p.y), txt=`${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`;
  return `<div><dt>${ic("map")} Koordinata</dt><dd><span class="mono">${txt}</span><button class="btn sm" data-act="copy" data-copy="${txt}">${ic("copy")} Nusxa</button></dd></div>`;
}

function openService(id,opts={}){
  const s=byId(id); if(!s)return;
  state.sel={kind:"service",id}; state.mark=null;
  const c=CATS[s.cat], st=status(s), d=gdist(s,state.user), tr=travel(d);
  const total=s.count;
  const bars=[5,4,3,2,1].map(n=>{const p=s.count?Math.round((s.dist?s.dist[n-1]:0)*100):0;return `<div class="bar"><span>${n}</span><i><b style="width:${p}%"></b></i><span>${p}%</span></div>`;}).join("");
  const revs=sortRevs(s).map(r=>`<li class="rev"><div class="rv-h"><span class="av">${esc((r.name||"?")[0])}</span><b>${esc(r.name)}</b>${starsHtml(r.stars)}<span class="muted">${r.ts?relDays(Math.floor((Date.now()-r.ts)/864e5)):relDays(r.ago)}</span></div><p>${esc(r.text)}</p>${voteBtn(s.id,r)}</li>`).join("");
  showDetail(`
    <button class="back" data-act="back">${ic("back")} Ro'yxatga qaytish</button>
    <div class="dhead"><span class="dicon logo">${serviceLogo(s)}</span>
      <div class="dtitle"><span class="eyebrow">${c.label}</span><h2>${esc(s.name)}</h2>
      <div class="cline">${ratingHtml(s)}<span class="pill ${stCls(st)}">${st.text}</span></div></div></div>
    ${s.osm?realGallery(s):galleryHtml(s.cat,c.color,s.id)}
    <div class="actions">
      ${mapLinks(s)}<button class="btn btn-primary" data-act="route">${ic("route")} Yo'nalish</button>
      ${s.phone?`<a class="btn btn-accent" href="${telHref(s.phone)}">${ic("phone")} Qo'ng'iroq qilish</a>`:""}
      <button class="btn" data-act="share">${ic("copy")} Ulashish</button><button class="btn" data-act="fav" data-id="${s.id}" aria-pressed="${FAV.has(s.id)}"><span class="fh">${FAV.has(s.id)?"\u2665":"\u2661"}</span> <span class="ft">${FAV.has(s.id)?"Saralangan":"Saralash"}</span></button><button class="btn" data-act="cmp" data-id="${s.id}" aria-pressed="${CMP.includes(s.id)}">⇄ <span class="ct">${cmpLabel(s.id)}</span></button><button class="btn" data-act="rt" data-id="${s.id}" aria-pressed="${ROUTE.includes(s.id)}"><span class="ri">${ROUTE.includes(s.id)?"\u2714":"\u2795"}</span> <span class="rt">${ROUTE.includes(s.id)?"Marshrutda":"Marshrutga"}</span></button><button class="btn" data-act="report" data-id="${s.id}">⚑ Xato haqida</button>
      <button class="btn" data-act="to-review">${ic("star")} Sharh yozish</button>
    </div>
    ${dsec("phone","Aloqa",(s.phone?phoneRow(s.phone,s.osm):noPhoneRow())+`<div><dt>${ic("pin")} Manzil</dt><dd>${s.address?`${esc(s.address)}, `:""}${esc(locality(s))}</dd></div>`+(s.osm?srcRow(s):""))}
    ${s.osm&&!(s.prices&&s.prices.length)?(s.desc&&s.desc!==c.label?`<p class="desc">${esc(s.desc)}</p>`:""):`<section class="dsec"><h3>${ic("shop")} Narxlar <span class="note-t">taxminiy</span></h3>
      ${s.desc?`<p class="desc dsec-desc">${esc(s.desc)}</p>`:""}
      ${s.prices&&s.prices.length?`<ul class="prices pr-in">${s.prices.map(([n,p])=>`<li><span>${esc(n)}</span><b>${fmtSum(p)}</b></li>`).join("")}</ul>`:`<p class="muted pr-in" style="margin:0">Narxlar hali kiritilmagan.</p>`}
    </section>`}
    ${dsec("clock","Ish vaqti",`<div><dt>${ic("clock")} Jadval</dt><dd>${hoursText(s)}${weekHtml(s)}</dd></div><div><dt>${ic("star")} Holati</dt><dd><span class="pill ${stCls(st)}">${st.text}</span></dd></div>${closeWarn(s,st,tr)}`)}
    ${dsec("route","Masofa va yo'l",`<div><dt>${ic("route")} Sizdan</dt><dd>${routeHtml(s)}</dd></div>`)}
    <section class="sec" id="revSec"><h3>Sharhlar <span class="muted">${total}</span></h3>
      ${s.count?`<div class="rsum"><div class="rbig"><b>${fmtR(s.rating)}</b>${starsHtml(s.rating)}<small>${s.count} ta baho</small></div><div class="bars">${bars}</div></div>`:`<p class="muted" style="margin:0">Hali sharh yo'q. Birinchi bo'lib baho bering.</p>`}
      <form class="revform" id="revForm" novalidate>
        <div class="starpick" role="radiogroup" aria-label="Bahongiz">${[5,4,3,2,1].map(n=>`<input type="radio" name="rs" id="rs${n}" value="${n}"><label for="rs${n}" title="${n} yulduz">★</label>`).join("")}</div>
        <input class="input" id="revName" maxlength="40" placeholder="Ismingiz (ixtiyoriy)" aria-label="Ismingiz">
        <textarea class="input" id="revText" rows="3" maxlength="500" placeholder="Xizmat sizga qanday yoqdi?" aria-label="Sharh matni"></textarea>
        <em class="err" id="errRev"></em>
        <div><button class="btn btn-accent" type="submit">Sharhni yuborish</button></div>
      </form>
      <ul class="revs">${revs}</ul>
    </section>
    ${noteBox(s.id)}<section class="sec"><h3>Yaqin atrofda</h3>${nearbyServicesHtml(s,1200,4,s.id)}</section>`);
  renderMarkers(filtered(false));
  ensureVisible(s);
  if(opts.fromMap) revealPanelOnPhone();
}
function openPlace(id,opts={}){
  const p=places.find(x=>x.id===id); if(!p)return;
  state.sel={kind:"place",id}; state.mark=null;
  const t=PTYPES[p.t], d=gdist(p,state.user), tr=travel(d);
  showDetail(`
    <button class="back" data-act="back">${ic("back")} Ro'yxatga qaytish</button>
    <div class="dhead"><span class="dicon sq" style="background:${t.color}">${ic(p.t)}</span>
      <div class="dtitle"><span class="eyebrow">${t.one}</span><h2>${esc(p.name)}</h2>${p.osm?"":`<span class="muted"><span class="rt">★ ${fmtR(placeRating(p).r)}</span> · <span>${placeRating(p).n} ta baho</span></span>`}</div></div>
    ${p.desc?`<p class="desc">${esc(p.desc)}</p>`:""}
    ${p.osm?realGallery(p):galleryHtml(p.t,t.color,p.id)}
    <div class="actions">${mapLinks(p)}<button class="btn btn-primary" data-act="route">${ic("route")} Yo'nalish</button><button class="btn" data-act="share">${ic("copy")} Ulashish</button><button class="btn" data-act="rt" data-id="${p.id}" aria-pressed="${ROUTE.includes(p.id)}"><span class="ri">${ROUTE.includes(p.id)?"\u2714":"\u2795"}</span> <span class="rt">${ROUTE.includes(p.id)?"Marshrutda":"Marshrutga"}</span></button><button class="btn" data-act="report" data-id="${p.id}">⚑ Xato haqida</button></div>
    ${dsec("building","Umumiy ma'lumot",`<div><dt>${ic("building")} Hudud</dt><dd>${esc(p.area||`${p.district} tumani, Toshkent`)}</dd></div><div><dt>${ic("clock")} Ish vaqti</dt><dd>${p.osm?hoursText(p):`${t.hours} <span class="muted small">(taxminiy)</span>`}</dd></div>`+(p.osm?(p.phone?phoneRow(p.phone,true):noPhoneRow())+(p.address?`<div><dt>${ic("pin")} Manzil</dt><dd>${esc(p.address)}</dd></div>`:"")+srcRow(p):""))}
    ${dsec("route","Masofa va yo'l",`<div><dt>${ic("route")} Sizdan</dt><dd>${routeHtml(p)}</dd></div>`)}
    ${dsec("map","Joylashuv",coordRow(p))}
    <section class="sec"><h3>Yaqin xizmatlar <span class="muted">1,5 km ichida</span></h3>${nearbyServicesHtml(p,1500,5)}</section>
    <section class="sec"><h3>Yaqin jamoat joylari</h3>${nearbyPlacesHtml(p,2000,4,p.id)}</section>`);
  renderMarkers(filtered(false));
  ensureVisible(p);
  if(opts.fromMap) revealPanelOnPhone();
}
function farHtml(p,eyebrow,title,sub){
  const d=gdist(p,state.user), drive=`~${fmtMin(driveMin(d))}`;
  return `
    <button class="back" data-act="back">${ic("back")} Ro'yxatga qaytish</button>
    <div class="dhead"><span class="dicon" style="background:#be123c">${ic("pin")}</span>
      <div class="dtitle"><span class="eyebrow">${eyebrow}</span><h2>${esc(title)}</h2>${sub?`<span class="muted">${esc(sub)}</span>`:""}</div></div>
    ${dsec("map","Joylashuv",coordRow(p))}
    ${dsec("route","Masofa va yo'l",`<div><dt>${ic("route")} Sizdan</dt><dd>${fmtKm(d)} · mashinada ${drive} (taxminan)</dd></div>`)}
    <p class="desc">Bu nuqta O'zbekiston hududidan tashqarida. Xizmatlar faqat O'zbekiston bo'yicha ko'rsatiladi.</p>
    <div class="actions"><button class="btn btn-primary" data-act="to-tashkent">${ic("locate")} Joylashuvimga qaytish</button></div>`;
}
function openCity(id){
  const c=CITIES.concat(TOWNS).find(x=>x.id===id); if(!c)return;
  if(c.town){ setRegion(regionOfCity(c)); flyTo(c.x,c.y,8000,700); revealPanelOnPhone(); return; }
  setRegion(c.capital?TASH_CITY:(REGIONS.find(r=>r.center===c.name)||regionAt(c)));
  revealPanelOnPhone();
}
/* Aholi punktlaridan uzoqdagi nuqta: odam shu yerda bo'lsa nima kerak — eng yaqin shahar, xizmat va jamoat joylari, qancha masofa */
function ruralPoint(m){
  state.mark=m; state.sel={kind:"point"};
  const reg=regionAt(m), rd=nearestRoad(m.x,m.y);
  const cities=CITIES.concat(TOWNS).map(c=>({c,d:gdist(c,m)})).sort((a,b)=>a.d-b.d).slice(0,3);
  const sv=services.map(s=>({s,d:gdist(s,m)})).sort((a,b)=>a.d-b.d).slice(0,5);
  const pl=places.map(p=>({p,d:gdist(p,m)})).sort((a,b)=>a.d-b.d).slice(0,3);
  const near=cities[0];
  const cityCard=({c,d})=>`<li><button class="card" data-city="${c.id}"><span class="cicon sq" style="background:#475569">${ic("building")}</span>
    <span class="cbody"><span class="cname">${esc(c.name)}</span><span class="cmeta">${c.town?"Tuman shahri":"Viloyat markazi"} · ${esc(regionOfCity(c).short)}</span><span class="cmeta">yo'l ~${fmtKm(roadKm(d))} · mashinada ~${fmtMin(driveMin(d))}</span></span>
    <span class="dist">${fmtKm(d)}</span></button></li>`;
  showDetail(`
    <button class="back" data-act="back">${ic("back")} Ro'yxatga qaytish</button>
    <div class="dhead"><span class="dicon" style="background:#be123c">${ic("pin")}</span>
      <div class="dtitle"><span class="eyebrow">Belgilangan joy</span><h2>Aholi punktlaridan tashqarida</h2>
      <span class="muted">${esc(reg.name)}</span></div></div>
    <p class="desc">Bu atrofda xizmatlar yo'q. Eng yaqin shahar: <b>${esc(near.c.name)}</b>, ${fmtKm(near.d)} narida (mashinada ~${fmtMin(driveMin(near.d))}).</p>
    ${dsec("map","Joylashuv",coordRow(m)+`<div><dt>${ic("building")} Viloyat</dt><dd>${esc(reg.name)}</dd></div>`+(rd.road&&rd.dist<3000?`<div><dt>${ic("map")} Yaqin yo'l</dt><dd>${esc(rd.road.name)} · ${fmtKm(rd.dist)}</dd></div>`:""))}
    ${dsec("route","Masofa va yo'l",`<div><dt>${ic("route")} Sizdan</dt><dd>${routeHtml(m)}</dd></div>`)}
    <div class="actions">
      ${mapLinks(m)}
      <button class="btn btn-primary" data-city="${near.c.id}">${ic("route")} ${esc(near.c.name)} shahriga</button>
      <button class="btn" data-act="set-user">${ic("locate")} Joylashuvim shu yerda</button>
    </div>
    <section class="sec"><h3>Eng yaqin shaharlar</h3><ul class="mini">${cities.map(cityCard).join("")}</ul></section>
    <section class="sec"><h3>Eng yaqin xizmatlar</h3><ul class="mini">${sv.map(r=>cardHtml(r.s,r.d)).join("")}</ul></section>
    <section class="sec"><h3>Eng yaqin jamoat joylari</h3><ul class="mini">${pl.map(r=>placeCardHtml(r.p,r.d)).join("")}</ul></section>`);
  renderMarkers(filtered(false)); renderOverlays();
  // belgi va eng yaqin shahar ikkalasi ko'rinishi uchun
  fitPoints([m,near.c],1.9);
}
function openPoint(pt){
  const m={x:Math.round(pt.x),y:Math.round(pt.y)};
  const inTash=Math.hypot(m.x-ORIGIN.x,m.y-ORIGIN.y)<=20000;
  const nc=nearestCity(m), inCity=!inTash&&!nc.city.capital&&nc.d<=(nc.city.town?7000:12000);
  if(!inTash&&!inCity){
    if(inUzb(m)){ ruralPoint(m); return; }
    state.mark=m; state.sel={kind:"point"};
    showDetail(farHtml(m,"Belgilangan joy","O'zbekiston hududidan tashqarida",`Eng yaqin O'zbekiston shahri: ${nc.city.name} · ${fmtKm(nc.d)}`));
    renderMarkers(filtered(false)); return;
  }
  state.mark=m; state.sel={kind:"point"};
  const rd=nearestRoad(m.x,m.y), dn=inTash?nearestDistrict(m.x,m.y):nc.city.name, d=gdist(m,state.user);
  const area=inTash?`${dn} tumani, Toshkent`:`${dn} shahri, ${regionOfCity(nc.city).name}`;
  const title = rd.dist<500 ? rd.road.name : inTash?`${dn} tumani`:`${dn} shahri`;
  const inAirport = AIRPORTS.some(a=>Math.hypot(m.x-a.x,m.y-a.y)<1300);
  const inWaterLike = WATER.some(w=>{for(let i=0;i<w.pts.length-1;i++){if(segDist(m.x,m.y,w.pts[i][0],w.pts[i][1],w.pts[i+1][0],w.pts[i+1][1])<90)return true;}return false;});
  const hint = inAirport?"Aeroport hududi.":inWaterLike?"Kanal bo'yi.":"";
  showDetail(`
    <button class="back" data-act="back">${ic("back")} Ro'yxatga qaytish</button>
    <div class="dhead"><span class="dicon" style="background:#be123c">${ic("pin")}</span>
      <div class="dtitle"><span class="eyebrow">Belgilangan joy</span><h2>${esc(title)}</h2>${hint?`<span class="muted">${hint}</span>`:""}</div></div>
    ${dsec("map","Joylashuv",coordRow(m)+`<div><dt>${ic("building")} Hudud</dt><dd>${esc(area)}</dd></div><div><dt>${ic("map")} Yaqin ko'cha</dt><dd>${esc(rd.road.name)} · ${fmtKm(rd.dist)}</dd></div>`)}
    ${dsec("route","Masofa va yo'l",`<div><dt>${ic("route")} Sizdan</dt><dd>${routeHtml(m)}</dd></div>`)}
    <div class="actions">
      ${mapLinks(m)}
      <button class="btn" data-act="set-user">${ic("locate")} Joylashuvim shu yerda</button>
    </div>
    <section class="sec"><h3>Yaqin xizmatlar <span class="muted">1 km ichida</span></h3>${nearbyServicesHtml(m,1000,6)}</section>
    <section class="sec"><h3>Yaqin jamoat joylari <span class="muted">2 km ichida</span></h3>${nearbyPlacesHtml(m,2000,5)}</section>`);
  renderMarkers(filtered(false));
}
function ensureVisible(p){ if(!inView(p)||view.w>40000) flyTo(p.x,p.y,Math.min(view.w,9000)); }

/* ---------- xarita bilan ishlash ---------- */
const pointers=new Map(); let down=null, dragging=false, pinch=null;
let vq=0; function applyViewSoon(){ if(vq) return; vq=requestAnimationFrame(()=>{ vq=0; applyView(); }); }
let tipQ=0,tipX=0,tipY=0;
function tipSoon(x,y){ tipX=x; tipY=y; if(tipQ) return; tipQ=requestAnimationFrame(()=>{ tipQ=0; const ll=toLatLng(...Object.values(toWorld(tipX,tipY))); const t=`${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`; const el=$("#coordtip"); if(el.textContent!==t) el.textContent=t; }); }
function zoomAtScreen(sx,sy,newW){
  const r=svg.getBoundingClientRect(), fx=(sx-r.left)/pxW, fy=(sy-r.top)/pxH;
  const wx=view.x+fx*view.w, wy=view.y+fy*view.h;
  view.w=clamp(newW,W_MIN,W_MAX); view.h=view.w*pxH/pxW; view.x=wx-fx*view.w; view.y=wy-fy*view.h;
  clampView(); applyViewSoon();
}
svg.addEventListener("pointerdown",e=>{
  if(e.button>0)return;
  cancelAnimationFrame(anim);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===1){down={x:e.clientX,y:e.clientY,vx:view.x,vy:view.y,target:e.target};dragging=false;}
  else if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,w:view.w};down=null;dragging=true;}
});
svg.addEventListener("pointermove",e=>{
  tipSoon(e.clientX,e.clientY);
  if(!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()];const d=Math.hypot(a.x-b.x,a.y-b.y)||1;zoomAtScreen((a.x+b.x)/2,(a.y+b.y)/2,pinch.w*pinch.d/d);pinch={d,w:view.w};return;}
  if(down){
    const dx=e.clientX-down.x, dy=e.clientY-down.y;
    if(!dragging&&Math.hypot(dx,dy)>5){dragging=true;try{svg.setPointerCapture(e.pointerId);}catch(_){}svg.classList.add("drag");}
    if(dragging){view.x=down.vx-dx*view.w/pxW;view.y=down.vy-dy*view.h/pxH;clampView();applyViewSoon();}
  }
});
function endPointer(e){
  if(!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  if(pointers.size<2)pinch=null;
  if(e.type==="pointerup"&&down&&!dragging) handleMapClick(e,down.target);
  if(pointers.size===0){down=null;dragging=false;svg.classList.remove("drag");}
}
svg.addEventListener("pointerup",endPointer);
svg.addEventListener("pointercancel",endPointer);
svg.addEventListener("wheel",e=>{e.preventDefault();cancelAnimationFrame(anim);zoomAtScreen(e.clientX,e.clientY,view.w*Math.pow(1.0018,e.deltaY*(e.deltaMode===1?33:1)));},{passive:false});
/* Safari (Mac trackpad / iPhone) qisish: butun sahifa emas, faqat xarita yaqinlashadi va chegaradan o'tmaydi */
{ const mw=document.getElementById("mapwrap")||svg; let gW=0;
  mw.addEventListener("gesturestart",e=>{ e.preventDefault(); if(pointers.size) { gW=0; return; } cancelAnimationFrame(anim); gW=view.w; },{passive:false});
  mw.addEventListener("gesturechange",e=>{ e.preventDefault(); if(gW&&!pointers.size&&e.scale>0) zoomAtScreen(e.clientX,e.clientY,gW/e.scale); },{passive:false});
  mw.addEventListener("gestureend",e=>{ e.preventDefault(); gW=0; },{passive:false});
  mw.addEventListener("wheel",e=>{ if(e.target.closest&&e.target.closest("#map,#layers")) return; if(e.ctrlKey){ e.preventDefault(); cancelAnimationFrame(anim); zoomAtScreen(e.clientX,e.clientY,view.w*Math.pow(1.0018,e.deltaY)); } },{passive:false});
}


function handleMapClick(e,target){
  const p=toWorld(e.clientX,e.clientY);
  const mk=target&&target.closest?target.closest("[data-kind]"):null;
  if(mk){ const k=mk.dataset.kind; k==="service"?openService(mk.dataset.id,{fromMap:true}):k==="city"?openCity(mk.dataset.id):openPlace(mk.dataset.id,{fromMap:true}); return; }
  const z=wrap.dataset.zoom;
  if((z==="region"||z==="country")&&inUzb(p)){
    const nc=nearestCity(p); // shahardan uzoq nuqta — viloyat ro'yxati emas, shu joy haqida ma'lumot (eng yaqin shahar, xizmat...)
    if(nc.d>Math.max(nc.city.town?7000:12000,18*(view.w/pxW))){ openPoint(p); revealPanelOnPhone(); return; }
    setRegion(regionAt(p)); revealPanelOnPhone(); return; }
  openPoint(p); revealPanelOnPhone();
}

/* ---------- qatlam tugmalari ----------
   Hech biri yonmagan bo'lsa xaritada hammasi ko'rinadi; bosilgani yonadi va faqat o'sha turlar qoladi (bir nechtasini yoqsa bo'ladi). */
function syncPick(){ state.layers=new Set(state.pick.size?state.pick:Object.keys(PTYPES)); state.allPlaces=false; }
function pickLayer(k){
  const on=!state.pick.delete(k); if(on) state.pick.add(k);
  syncPick();
  if(!vDetail.hidden) showList();
  render();
  if(!on) return;
  const near=places.filter(p=>p.t===k&&inRegion(p)).map(p=>({p,d:gdist(p,state.user)})).sort((a,b)=>a.d-b.d);
  if(!near.length){ toast("Bu hududda bunday joy topilmadi"); return; }
  const top=$("#panel"); if(top) top.scrollTop=0;
  const inView=({p})=>p.x>view.x&&p.x<view.x+view.w&&p.y>view.y+view.h*.2&&p.y<view.y+view.h*.55;
  if(near.some(inView)) return;   // ko'rinib turgan bo'lsa xarita joyidan siljimaydi
  fitPoints([state.user,near[0].p],1.7);
}
function renderLayers(){
  $("#layers").innerHTML=`<span class="lchip lead">${ic("map")} Xaritada</span><button type="button" class="lchip lclear" data-act="layers-clear" aria-label="Tanlovni tozalash" title="Tanlovni tozalash"${state.pick.size?"":" disabled"}><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`+Object.entries(PTYPES).map(([k,t])=>
    `<button class="lchip" data-layer="${k}" aria-pressed="${state.pick.has(k)}"><span class="sq" style="background:${t.color}">${ic(k)}</span>${t.label} <span class="n">${places.filter(p=>p.t===k&&inRegion(p)).length}</span></button>`).join("");
}

/* ---------- sharh ---------- */
document.addEventListener("submit",e=>{
  if(e.target.id==="ocoord"){
    e.preventDefault();
    const c=parseCoord($("#ocin").value);
    if(!c){ $("#ocerr").textContent="Koordinatani shunday yozing: 41.29950, 69.24010"; return; }
    if(c.bad){ $("#ocerr").textContent="Bu nuqta O'zbekiston hududidan tashqarida ko'rinadi. Tekshiring: kenglik 37–45, uzunlik 56–73."; return; }
    const w=ll2w(c.lng,c.lat); userPickT=Date.now(); setUser(w.x,w.y,"Kiritilgan koordinata"); followUserRegion(); focusOn(w.x,w.y,W_MIN,700); return;
  }
  if(e.target.id!=="revForm")return;
  e.preventDefault();
  const s=byId(state.sel&&state.sel.id); if(!s)return;
  const st=e.target.querySelector('input[name="rs"]:checked'), text=$("#revText").value.trim();
  if(!st||text.length<3){$("#errRev").textContent=!st?"Yulduzcha bilan baho bering.":"Sharh matnini yozing (kamida 3 belgi).";return;}
  const r={name:$("#revName").value.trim()||"Mehmon",stars:+st.value,text,ts:Date.now()};
  const prevAvg=s.count?s.rating:0;
  applyReview(s,r);
  if(!s.dist||!prevAvg) s.dist=distFrom(s.rating);
  (myReviews[s.id]=myReviews[s.id]||[]).push(r); LS.set(STORE_REV,myReviews);
  openService(s.id);
  const sec=$("#revSec"); sec&&sec.scrollIntoView({block:"start"});
  toast("Sharhingiz qo'shildi");
});

/* ---------- umumiy tugmalar ---------- */
let toastT=0;
function toast(msg){const t=$("#toast");t.textContent=msg;
  // Kompyuterda xabar xarita o'rtasida chiqadi (ro'yxat ustiga tushmaydi)
  try{ const mw=document.getElementById("mapwrap"), r=mw&&mw.getBoundingClientRect();
    if(r&&innerWidth>860&&r.width>200){ t.classList.add("tmid"); t.style.left=Math.round(r.left+r.width/2)+"px"; t.style.top=Math.round(r.top+r.height/2)+"px"; t.style.maxWidth=Math.round(r.width-48)+"px"; }
    else { t.classList.remove("tmid"); t.style.left=t.style.top=t.style.maxWidth=""; } }catch(_){}
  t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2600);}
function copyText(txt){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(()=>toast(`Nusxalandi: ${txt}`)).catch(()=>toast("Nusxalab bo'lmadi — matnni belgilab, Ctrl+C bosing"));
  } else toast("Nusxalab bo'lmadi — matnni belgilab, Ctrl+C bosing");
}
document.addEventListener("click",e=>{
  const cityBtn=e.target.closest("[data-city]");
  if(cityBtn){ openCity(cityBtn.dataset.city); return; }
  const open=e.target.closest("[data-open]");
  if(open){ const id=open.dataset.open; id.startsWith("p")?openPlace(id):openService(id); return; }
  const fv=e.target.closest("[data-fav]"); if(fv){ state.fav=!state.fav; render(); return; }
  const cat=e.target.closest("[data-cat]");
  if(cat){ state.cat=cat.dataset.cat; render(); return; }
  const layer=e.target.closest("[data-layer]");
  if(layer){ pickLayer(layer.dataset.layer); return; }
  if(e.target.closest('[data-act="more-places"]')){ state.allPlaces=true; render(); return; }
  const rb=e.target.closest("#segRadius button");
  if(rb){ state.radius=+rb.dataset.v; setPressed($("#segRadius"),rb.dataset.v); render();
    if(state.radius){const r=state.radius*1000;flyTo(state.user.x,state.user.y,Math.max(2.3*r,2.3*r*pxW/pxH));} return; }
  const xb=e.target.closest("#segExtra button");
  if(xb){ const k=xb.dataset.x; if(!state.ex.delete(k)) state.ex.add(k); render(); return; }
  const gb=e.target.closest("#segRating button");
  if(gb){ state.minRating=+gb.dataset.v; setPressed($("#segRating"),gb.dataset.v); render(); return; }
  if(state.pickOpen&&!e.target.closest("#regPick,#mapScope,#panelScope,#regionBar")){ state.pickOpen=false; renderPick(); }
  const act=e.target.closest("[data-act]"); if(!act)return;
  const a=act.dataset.act;
  if(a==="back") showList();
  else if(a==="zoom-in"){ if(view.w<=W_MIN+1){ toast("Eng yaqin ko'rinish"); } else flyTo(view.x+view.w/2,view.y+view.h/2,view.w/1.8,260); }
  else if(a==="zoom-out") flyTo(view.x+view.w/2,view.y+view.h/2,view.w*1.8,260);
  else if(a==="locate") focusOn(state.user.x,state.user.y,W_MIN,view.w>40000?900:500);
  else if(a==="country") fitPoints(UZB,1.08);
  else if(a==="to-tashkent"){ showList(); focusOn(state.user.x,state.user.y,W_MIN,800); }
  else if(a==="share") shareThis();
  else if(a==="fav") toggleFav(act.dataset.id);
  else if(a==="cmp") cmpToggle(act.dataset.id);
  else if(a==="rt") rtToggle(act.dataset.id);
  else if(a==="vote") toggleVote(act);
  else if(a==="report") reportOpen(act.dataset.id);
  else if(a==="copy") copyText(act.dataset.copy);
  else if(a==="route"){ const t=selectedPoint(); if(t) fitPoints([state.user,t],1.5); }
  else if(a==="to-review"){ const f=$("#revForm"); if(f){f.scrollIntoView({behavior:"smooth",block:"center"}); setTimeout(()=>$("#rs5").focus({preventScroll:true}),350);} }
  else if(a==="set-user"){ const m=state.mark; state.mark=null; showList(); userPickT=Date.now(); setUser(m.x,m.y,"Xaritadan tanlangan nuqta"); }
  else if(a==="geolocate") geolocate();
  else if(a==="coord-toggle"){ const f=$("#ocoord"); f.hidden=!f.hidden; $("#ocerr").textContent=""; if(!f.hidden) $("#ocin").focus(); }
  else if(a==="clear-region") setRegion(null);
  else if(a==="layers-clear"){ state.pick.clear(); syncPick(); render(); }
  else if(a==="gal-prev"||a==="gal-next"){ const g=act.closest(".galwrap").querySelector(".gallery"), f=g.firstElementChild; g.scrollBy({left:(a==="gal-next"?1:-1)*(f.offsetWidth+10),behavior:"smooth"}); }
  else if(a==="scope-local"){ if(!swNoClick) scopeLocal(true); }
  else if(a==="pick-region"){ state.pickOpen=false; setRegion(regionById(act.dataset.id)); }
  else if(a==="scope-country"){ if(!swNoClick) scopeCountry(); }
  else if(a==="more-list"){ loadMore(); }
  else if(a==="reset"){ state.region=null;selectRegion(null);state.cat="all";state.radius=0;state.minRating=0;state.openNow=false;state.ex.clear();state.pick.clear();syncPick();state.fav=false;state.q="";$("#q").value="";$("#openNow").checked=false;setPressed($("#segRadius"),0);setPressed($("#segRating"),0);render(); }
});
document.addEventListener("mouseover",e=>{
  const c=e.target.closest(".card[data-open]");
  svg.querySelectorAll(".mk.hl").forEach(m=>m.classList.remove("hl"));
  if(c&&markerEls[c.dataset.open]) markerEls[c.dataset.open].classList.add("hl");
});
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape")return;
  if(!vDetail.hidden) showList();
});
let qTimer=0;
$("#q").addEventListener("input",e=>{ state.q=e.target.value; if(!vDetail.hidden){vDetail.hidden=true;vList.hidden=false;state.sel=null;state.mark=null;} clearTimeout(qTimer); qTimer=setTimeout(render,140); });
$("#q").addEventListener("keydown",e=>{ if(e.key==="Enter"){ const l=filtered(false); if(l.length) fitPoints(l.slice(0,30).map(r=>r.s)); } });
// Qatlam tugmalari qatori: sichqoncha g'ildiragi (tepaga/pastga) qatorni chapga/o'ngga suradi
$("#layers").addEventListener("wheel",e=>{
  const el=e.currentTarget, d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;
  if(el.scrollWidth<=el.clientWidth) return;
  e.preventDefault(); e.stopPropagation();
  el.scrollLeft+=d*(e.deltaMode===1?30:1);
},{passive:false});
$("#openNow").addEventListener("change",e=>{ state.openNow=e.target.checked; render(); });
/* Ovozli qidiruv: faqat brauzer qo'llasa tugma chiqadi (Android ilova ichida odatda yo'q) */
{ const SR=window.SpeechRecognition||window.webkitSpeechRecognition, box=document.querySelector(".search");
  if(SR&&box){
    const b=document.createElement("button"); b.type="button"; b.className="micbtn"; b.setAttribute("aria-label","Ovozli qidiruv"); b.title="Ovozli qidiruv"; b.setAttribute("aria-pressed","false"); b.innerHTML=ic("mic");
    box.appendChild(b); box.classList.add("has-mic");
    let rec=null;
    b.addEventListener("click",()=>{
      if(rec){ rec.stop(); return; }
      rec=new SR(); rec.lang={uz:"uz-UZ",en:"en-US",ru:"ru-RU",fr:"fr-FR",de:"de-DE"}[lang]||"uz-UZ"; rec.interimResults=false; rec.maxAlternatives=1;
      rec.onresult=e=>{ const t=e.results[0][0].transcript.replace(/[.!?]+$/,"").trim(), q=$("#q"); q.value=t; q.focus(); q.dispatchEvent(new Event("input",{bubbles:true})); };
      rec.onerror=e=>toast(e.error==="not-allowed"||e.error==="service-not-allowed"?"Mikrofonga ruxsat berilmagan":"Ovoz tanilmadi, qayta urinib ko'ring");
      rec.onend=()=>{ rec=null; b.setAttribute("aria-pressed","false"); };
      try{ rec.start(); b.setAttribute("aria-pressed","true"); }catch(_){ rec=null; }
    });
  }
}
$("#sort").addEventListener("change",e=>{ state.sort=e.target.value; render(); });

/* ---------- ishga tushirish ---------- */
let initPending=false; // sahifa ochilganda xarita hali o'lchamsiz bo'lsa, boshlang'ich ko'rinish o'lcham kelganda qo'yiladi
function measure(){ const r=svg.getBoundingClientRect(); const cx=view.x+view.w/2, cy=view.y+view.h/2, k=pxW?view.w/pxW:14; pxW=Math.max(1,r.width); pxH=Math.max(1,r.height); sizeReal();
  if(initPending&&r.width>=50){ initPending=false; const w0=state.user.pending?clamp(pxW*5.5,3200,6500):W_MIN; setCenter(state.user.x,state.user.y+phoneShiftPx()*w0/(pxW||1),w0); } else setCenter(cx,cy,k*pxW); applyView(); }

/* ---------- tillar: O'zbekcha (asl), English, Русский, Français, Deutsch ----------
   Sahifadagi har bir matn (va placeholder/title/aria-label) asl o'zbekcha ko'rinishida saqlanadi va lug'at bo'yicha almashtiriladi.
   Lug'atda topilmagan matn (xizmat nomi, ko'cha nomi va h.k.) o'zgarmaydi. */
const LANG_KEY="nearby-proto-lang";
let lang=["uz","en","ru","fr","de"].includes(SYS.lang)?SYS.lang:"uz"; try{ const l=localStorage.getItem(LANG_KEY); if(["uz","en","ru","fr","de"].includes(l)) lang=l; }catch(e){}
const LI={en:1,ru:2,fr:3,de:4};
const DICT={en:new Map(),ru:new Map(),fr:new Map(),de:new Map()}, RULES=[], tcache={}, MISS=new Set();
let EXO={};
try{ const D=((window.NS_DATA&&window.NS_DATA.i18n)||{}); EXO=D.x||{}; for(const e of (D.e||[])) for(const L in LI) if(e[LI[L]]!==undefined&&e[LI[L]]!=="") DICT[L].set(e[0],e[LI[L]]); }catch(e){}
const UNIT={
  en:{min:"min",h:"h",km:"km",m:"m",sum:"UZS",dec:"."},
  ru:{min:"мин",h:"ч",km:"км",m:"м",sum:"сум",dec:","},
  fr:{min:"min",h:"h",km:"km",m:"m",sum:"UZS",dec:","},
  de:{min:"Min.",h:"Std.",km:"km",m:"m",sum:"UZS",dec:","}
};
function unitsFix(s){
  const U=UNIT[lang]; if(!U||!/\d/.test(s)) return s;
  return s.replace(/(\d) ?daq\b/g,"$1 "+U.min).replace(/(\d) ?soat\b/g,"$1 "+U.h)
          .replace(/(\d) km\b/g,"$1 "+U.km).replace(/(\d) m\b/g,"$1 "+U.m).replace(/(\d) so'm\b/g,"$1 "+U.sum)
          .replace(/(\d),(\d)/g,(m0,a,b)=>a+U.dec+b);
}
function plRu(n,a,b,c){ n=Math.abs(n)%100; const d=n%10; return n>10&&n<20?c:d===1?a:d>=2&&d<=4?b:c; }
let BIZ=null;
const isBizName=s=>{ if(!BIZ) BIZ=new Set([...services.map(x=>x.name),...places.map(x=>x.name)]); return BIZ.has(s); };
function trCore(s){
  const d=DICT[lang]; if(d.has(s)) return d.get(s);
  const ex=EXO[s]; if(ex) return ex[LI[lang]-1];
  if(lang==="ru"&&isBizName(s)) return uz2ru(s);   // korxona va joy nomlari ruscha yoziladi (kirillcha)
  for(const r of RULES){ const m=r[0].exec(s); if(m){ const o=r[1](m,lang); if(o!=null) return unitsFix(o); } }
  if(s.includes(" · ")) return s.split(" · ").map(trText).join(" · ");
  if(s.includes(", ")&&!/^[\d.,\s+-]+$/.test(s)) return s.split(", ").map(trText).join(", ");
  return unitsFix(s);
}
function trText(s){
  if(lang==="uz") return s;
  const c=tcache[lang]||(tcache[lang]=new Map()); let r=c.get(s); if(r!==undefined) return r;
  r=trCore(s); c.set(s,r);
  if(r===s&&/[A-Za-z']{3,}/.test(s)&&!/^[\d\s.,:;·+\-–—/()%°±~'’"№#★✓|]+$/.test(s)) MISS.add(s);
  return r;
}

/* ----- nomlar: ekzonim yoki (ruscha uchun) lotindan kirillga ----- */
function uz2ru(s){
  const pairs=[["O'","У"],["o'","у"],["G'","Г"],["g'","г"],["Sh","Ш"],["sh","ш"],["Ch","Ч"],["ch","ч"],["Yo'","Ю"],["yo'","ю"],["Yu","Ю"],["yu","ю"],["Ya","Я"],["ya","я"],["Ye","Е"],["ye","е"],["Yo","Ё"],["yo","ё"],["Ng","Нг"],["ng","нг"]];
  const L={a:"а",b:"б",d:"д",e:"е",f:"ф",g:"г",h:"х",i:"и",j:"дж",k:"к",l:"л",m:"м",n:"н",o:"о",p:"п",q:"к",r:"р",s:"с",t:"т",u:"у",v:"в",x:"х",y:"й",z:"з"};
  s=s.replace(/obod\b/g,"абад").replace(/Obod\b/g,"Абад");
  let out="",i=0;
  while(i<s.length){
    let hit=false;
    for(const [a,b] of pairs){ if(s.startsWith(a,i)){ out+=b; i+=a.length; hit=true; break; } }
    if(hit) continue;
    const c=s[i], lc=c.toLowerCase();
    if(c==="'"||c==="’"||c==="ʻ"||c==="ʼ"||c==="`"){ i++; continue; }
    if(L[lc]!==undefined){ let t=L[lc]; if(lc==="e"&&(i===0||/[\s-]/.test(s[i-1]))) t="э"; out+=c!==lc?t[0].toUpperCase()+t.slice(1):t; }
    else out+=c;
    i++;
  }
  return out;
}
function nm(x){ const e=EXO[x]; if(e) return e[LI[lang]-1]; return lang==="ru"?uz2ru(x):x; }
const DAYTOK={en:{Du:"Mon",Se:"Tue",Ch:"Wed",Pa:"Thu",Ju:"Fri",Sh:"Sat",Ya:"Sun"},ru:{Du:"Пн",Se:"Вт",Ch:"Ср",Pa:"Чт",Ju:"Пт",Sh:"Сб",Ya:"Вс"},fr:{Du:"lun.",Se:"mar.",Ch:"mer.",Pa:"jeu.",Ju:"ven.",Sh:"sam.",Ya:"dim."},de:{Du:"Mo",Se:"Di",Ch:"Mi",Pa:"Do",Ju:"Fr",Sh:"Sa",Ya:"So"}};
const DAYFULL={dushanba:["Monday","в понедельник","lundi","Montag"],seshanba:["Tuesday","во вторник","mardi","Dienstag"],chorshanba:["Wednesday","в среду","mercredi","Mittwoch"],payshanba:["Thursday","в четверг","jeudi","Donnerstag"],juma:["Friday","в пятницу","vendredi","Freitag"],shanba:["Saturday","в субботу","samedi","Samstag"],yakshanba:["Sunday","в воскресенье","dimanche","Sonntag"]};
const dayTr=t=>t.replace(/\b(Du|Se|Ch|Pa|Ju|Sh|Ya)\b/g,x=>DAYTOK[lang][x]);
const R=(re,f)=>RULES.push([re,(m,L)=>{ const o=f(m); return o?o[L]:null; }]);
const RD=(re,f)=>R(re,m=>/ · /.test(m[1])?null:f(m));   // ' · ' bor satr oldin bo'laklarga bo'linadi
const NR=(re,f)=>R(re,m=>/, | · /.test(m[1])?null:f(nm(m[1]),m));   // vergul/nuqta bor satr bo'laklarga bo'linadi, butun nom sifatida o'qilmaydi
const s1=n=>n==="1";
/* sonlar */
R(/^(\d+) ta xizmat$/,m=>({en:`${m[1]} service${s1(m[1])?"":"s"}`,ru:`${m[1]} ${plRu(+m[1],"услуга","услуги","услуг")}`,fr:`${m[1]} service${+m[1]>1?"s":""}`,de:`${m[1]} ${s1(m[1])?"Dienst":"Dienste"}`}));
R(/^(\d+) ta baho$/,m=>({en:`${m[1]} rating${s1(m[1])?"":"s"}`,ru:`${m[1]} ${plRu(+m[1],"оценка","оценки","оценок")}`,fr:`${m[1]} note${+m[1]>1?"s":""}`,de:`${m[1]} Bewertung${s1(m[1])?"":"en"}`}));
R(/^(\d+) ta$/,m=>({en:m[1],ru:m[1],fr:m[1],de:m[1]}));
R(/^Yana (\d+) tasini ko'rsatish · jami (\d+)$/,m=>({en:`Show ${m[1]} more · ${m[2]} in total`,ru:`Показать ещё ${m[1]} · всего ${m[2]}`,fr:`Afficher ${m[1]} de plus · ${m[2]} au total`,de:`${m[1]} weitere anzeigen · insgesamt ${m[2]}`}));
R(/^(\d+) km radiusda$/,m=>({en:`within ${m[1]} km`,ru:`в радиусе ${m[1]} км`,fr:`dans un rayon de ${m[1]} km`,de:`im Umkreis von ${m[1]} km`}));
RD(/^reyting (.+)$/,m=>({en:`rating ${m[1]}`,ru:`рейтинг ${m[1]}`,fr:`note ${m[1]}`,de:`Bewertung ${m[1]}`}));
R(/^(\d+) kun oldin$/,m=>({en:`${m[1]} day${s1(m[1])?"":"s"} ago`,ru:`${m[1]} ${plRu(+m[1],"день","дня","дней")} назад`,fr:`il y a ${m[1]} jour${+m[1]>1?"s":""}`,de:`vor ${m[1]} Tag${s1(m[1])?"":"en"}`}));
R(/^(\d+) hafta oldin$/,m=>({en:`${m[1]} week${s1(m[1])?"":"s"} ago`,ru:`${m[1]} ${plRu(+m[1],"неделю","недели","недель")} назад`,fr:`il y a ${m[1]} semaine${+m[1]>1?"s":""}`,de:`vor ${m[1]} Woche${s1(m[1])?"":"n"}`}));
R(/^(\d+) oy oldin$/,m=>({en:`${m[1]} month${s1(m[1])?"":"s"} ago`,ru:`${m[1]} ${plRu(+m[1],"месяц","месяца","месяцев")} назад`,fr:`il y a ${m[1]} mois`,de:`vor ${m[1]} Monat${s1(m[1])?"":"en"}`}));
/* holat va jadval */
R(/^Ochiq · (\d\d:\d\d) gacha$/,m=>({en:`Open until ${m[1]}`,ru:`Открыто до ${m[1]}`,fr:`Ouvert jusqu'à ${m[1]}`,de:`Geöffnet bis ${m[1]}`}));
R(/^Yopiq · (\d\d:\d\d) da ochiladi$/,m=>({en:`Closed · opens at ${m[1]}`,ru:`Закрыто · откроется в ${m[1]}`,fr:`Fermé · ouvre à ${m[1]}`,de:`Geschlossen · öffnet um ${m[1]}`}));
R(/^Yopiq · ertaga (\d\d:\d\d) da$/,m=>({en:`Closed · opens tomorrow at ${m[1]}`,ru:`Закрыто · откроется завтра в ${m[1]}`,fr:`Fermé · ouvre demain à ${m[1]}`,de:`Geschlossen · öffnet morgen um ${m[1]}`}));
R(/^Yopiq · (dushanba|seshanba|chorshanba|payshanba|juma|shanba|yakshanba) (\d\d:\d\d) da$/,m=>{const d=DAYFULL[m[1]];return {en:`Closed · opens ${d[0]} at ${m[2]}`,ru:`Закрыто · откроется ${d[1]} в ${m[2]}`,fr:`Fermé · ouvre ${d[2]} à ${m[2]}`,de:`Geschlossen · öffnet ${d[3]} um ${m[2]}`};});
R(/^(Har kuni|(?:Du|Se|Ch|Pa|Ju|Sh|Ya)(?:–(?:Du|Se|Ch|Pa|Ju|Sh|Ya))?(?:, (?:Du|Se|Ch|Pa|Ju|Sh|Ya))*), (\d\d:\d\d)–(\d\d:\d\d)$/,m=>{const d=m[1]==="Har kuni"?trText("Har kuni"):dayTr(m[1]),t=`${m[2]}–${m[3]}`;return {en:`${d}, ${t}`,ru:`${d}, ${t}`,fr:`${d}, ${t}`,de:`${d}, ${t}`};});
/* masofa */
RD(/^To'g'ri chiziqda (.+)$/,m=>({en:`Straight line: ${m[1]}`,ru:`По прямой: ${m[1]}`,fr:`À vol d'oiseau : ${m[1]}`,de:`Luftlinie: ${m[1]}`}));
RD(/^(.+) to'g'ri chiziqda$/,m=>({en:`${m[1]} in a straight line`,ru:`${m[1]} по прямой`,fr:`${m[1]} à vol d'oiseau`,de:`${m[1]} Luftlinie`}));
RD(/^yo'l ~(.+)$/,m=>({en:`road ~${m[1]}`,ru:`по дороге ~${m[1]}`,fr:`route ~${m[1]}`,de:`Straße ~${m[1]}`}));
RD(/^mashinada ~(.+)$/,m=>({en:`by car ~${m[1]}`,ru:`на машине ~${m[1]}`,fr:`en voiture ~${m[1]}`,de:`mit dem Auto ~${m[1]}`}));
RD(/^piyoda ~(.+)$/,m=>({en:`on foot ~${m[1]}`,ru:`пешком ~${m[1]}`,fr:`à pied ~${m[1]}`,de:`zu Fuß ~${m[1]}`}));
RD(/^sizdan (.+)$/,m=>({en:`${m[1]} from you`,ru:`${m[1]} от вас`,fr:`${m[1]} de vous`,de:`${m[1]} von Ihnen`}));
R(/^Markazi: (.+)$/,m=>{const x=trText(m[1]);return {en:`Center: ${x}`,ru:`Центр: ${x}`,fr:`Centre : ${x}`,de:`Zentrum: ${x}`};});
R(/^Eng yaqin O'zbekiston shahri: (.+)$/,m=>{const x=trText(m[1]);return {en:`Nearest city in Uzbekistan: ${x}`,ru:`Ближайший город Узбекистана: ${x}`,fr:`Ville ouzbèke la plus proche : ${x}`,de:`Nächste usbekische Stadt: ${x}`};});
R(/^, (.+) narida \(mashinada ~(.+)\)\.$/,m=>({en:`, ${m[1]} away (by car ~${m[2]}).`,ru:`, ${m[1]} отсюда (на машине ~${m[2]}).`,fr:`, à ${m[1]} (en voiture ~${m[2]}).`,de:`, ${m[1]} entfernt (mit dem Auto ~${m[2]}).`}));
RD(/^(.+) ichida xizmat topilmadi\.$/,m=>({en:`No services within ${m[1]}.`,ru:`В пределах ${m[1]} услуг нет.`,fr:`Aucun service à moins de ${m[1]}.`,de:`Keine Dienste innerhalb von ${m[1]}.`}));
RD(/^(.+) ichida jamoat joyi yo'q\.$/,m=>({en:`No public places within ${m[1]}.`,ru:`В пределах ${m[1]} общественных мест нет.`,fr:`Aucun lieu public à moins de ${m[1]}.`,de:`Keine öffentlichen Orte innerhalb von ${m[1]}.`}));
RD(/^(.+) ichida$/,m=>({en:`within ${m[1]}`,ru:`в пределах ${m[1]}`,fr:`à moins de ${m[1]}`,de:`innerhalb von ${m[1]}`}));
RD(/^Nusxalandi: (.+)$/,m=>({en:`Copied: ${m[1]}`,ru:`Скопировано: ${m[1]}`,fr:`Copié : ${m[1]}`,de:`Kopiert: ${m[1]}`}));
R(/^Joylashuv aniqlandi: ±(.+) m$/,m=>({en:`Location found: ±${m[1]} m`,ru:`Местоположение найдено: ±${m[1]} м`,fr:`Position trouvée : ±${m[1]} m`,de:`Standort gefunden: ±${m[1]} m`}));
R(/^Hisoblash nuqtasi: (.+)$/,m=>({en:`Distance origin: ${m[1]}`,ru:`Точка отсчёта: ${m[1]}`,fr:`Point de départ : ${m[1]}`,de:`Ausgangspunkt: ${m[1]}`}));
/* qo'shimcha dinamik matnlar (joylashuv, taqqoslash, marshrut, jadval) */
R(/^(.+) markazi$/,m=>{ if(!CITIES.concat(TOWNS).some(c=>c.name===m[1])) return null; const N=nm(m[1]); return {en:`${N} center`,ru:`${N} (центр)`,fr:`Centre de ${N}`,de:`Zentrum ${N}`}; });
R(/^Taxminiy joy: (.+)$/,m=>{const x=nm(m[1]);return {en:`Approximate location: ${x}`,ru:`Примерное местоположение: ${x}`,fr:`Position approximative : ${x}`,de:`Ungefährer Standort: ${x}`};});
R(/^(.+) ni olib tashlash$/,m=>({en:`Remove ${m[1]}`,ru:`Убрать: ${m[1]}`,fr:`Retirer ${m[1]}`,de:`${m[1]} entfernen`}));
R(/^Marshrut: (.+)$/,m=>({en:`Route: ${m[1]}`,ru:`Маршрут: ${m[1]}`,fr:`Itinéraire : ${m[1]}`,de:`Route: ${m[1]}`}));
R(/^Marshrutga qo'shildi: (\d+)-joy$/,m=>({en:`Added to route: stop ${m[1]}`,ru:`Добавлено в маршрут: точка ${m[1]}`,fr:`Ajouté à l'itinéraire : étape ${m[1]}`,de:`Zur Route hinzugefügt: Stopp ${m[1]}`}));
R(/^Taqqoslashga qo'shish \((\d)\/3\)$/,m=>({en:`Add to comparison (${m[1]}/3)`,ru:`Добавить к сравнению (${m[1]}/3)`,fr:`Ajouter à la comparaison (${m[1]}/3)`,de:`Zum Vergleich hinzufügen (${m[1]}/3)`}));
R(/^Yana (\d+) ta tanlang$/,m=>({en:`Pick ${m[1]} more`,ru:`Выберите ещё ${m[1]}`,fr:`Choisissez-en encore ${m[1]}`,de:`Noch ${m[1]} wählen`}));
R(/^(Dushanba|Seshanba|Chorshanba|Payshanba|Juma|Shanba|Yakshanba) \(bugun\)$/,m=>{const d=trText(m[1]);return {en:`${d} (today)`,ru:`${d} (сегодня)`,fr:`${d} (aujourd'hui)`,de:`${d} (heute)`};});
R(/^👍 Foydali(?: (\d+))?$/,m=>{const n=m[1]?` ${m[1]}`:"";return {en:`👍 Helpful${n}`,ru:`👍 Полезно${n}`,fr:`👍 Utile${n}`,de:`👍 Hilfreich${n}`};});
/* joy va muassasa nomlari */
NR(/^(.+) tumani hokimligi$/,N=>({en:`${N} District Administration`,ru:`Хокимият района ${N}`,fr:`Mairie du district de ${N}`,de:`Bezirksverwaltung ${N}`}));
NR(/^(.+) viloyati hokimligi$/,N=>({en:`${N} Regional Administration`,ru:`Областной хокимият: ${N}`,fr:`Administration régionale de ${N}`,de:`Gebietsverwaltung ${N}`}));
NR(/^(.+) shahar hokimligi$/,N=>({en:`${N} City Administration`,ru:`Городской хокимият: ${N}`,fr:`Mairie de ${N}`,de:`Stadtverwaltung ${N}`}));
NR(/^(.+) hokimligi$/,N=>({en:`${N} Administration`,ru:`Хокимият: ${N}`,fr:`Administration de ${N}`,de:`Verwaltung ${N}`}));
R(/^(\d+)-umumta'lim maktabi$/,m=>({en:`School No. ${m[1]}`,ru:`Школа №${m[1]}`,fr:`École n° ${m[1]}`,de:`Schule Nr. ${m[1]}`}));
R(/^(\d+)-son DMTT \(bog'cha\)$/,m=>({en:`Kindergarten No. ${m[1]}`,ru:`Детский сад №${m[1]}`,fr:`Maternelle n° ${m[1]}`,de:`Kindergarten Nr. ${m[1]}`}));
NR(/^(.+) markaziy bog'i$/,N=>({en:`${N} Central Park`,ru:`Центральный парк: ${N}`,fr:`Parc central de ${N}`,de:`Zentralpark ${N}`}));
NR(/^(.+) istirohat bog'i$/,N=>({en:`${N} Recreation Park`,ru:`Парк отдыха: ${N}`,fr:`Parc de loisirs de ${N}`,de:`Erholungspark ${N}`}));
NR(/^(.+) aeroporti$/,N=>({en:`${N} Airport`,ru:`Аэропорт: ${N}`,fr:`Aéroport de ${N}`,de:`Flughafen ${N}`}));
NR(/^(.+) viloyat o'lkashunoslik muzeyi$/,N=>({en:`${N} Regional Museum`,ru:`Краеведческий музей: ${N}`,fr:`Musée régional de ${N}`,de:`Regionalmuseum ${N}`}));
NR(/^(.+) tarix muzeyi$/,N=>({en:`${N} History Museum`,ru:`Исторический музей: ${N}`,fr:`Musée d'histoire de ${N}`,de:`Geschichtsmuseum ${N}`}));
NR(/^(.+) tumani$/,N=>({en:`${N} District`,ru:`район ${N}`,fr:`arrondissement de ${N}`,de:`Bezirk ${N}`}));
NR(/^(.+) shahriga$/,N=>({en:`To ${N}`,ru:`В ${N}`,fr:`Vers ${N}`,de:`Nach ${N}`}));
NR(/^(.+) shahri$/,N=>({en:`${N} city`,ru:`город ${N}`,fr:`ville de ${N}`,de:`Stadt ${N}`}));
NR(/^(.+) viloyati$/,N=>({en:`${N} Region`,ru:`${N}ская область`,fr:`région de ${N}`,de:`Gebiet ${N}`}));
/* manzillar va ko'chalar */
R(/^(\d+)-uy$/,m=>({en:`house ${m[1]}`,ru:`д. ${m[1]}`,fr:`n° ${m[1]}`,de:`Haus ${m[1]}`}));
NR(/^(.+) MFY$/,N=>({en:`${N} neighbourhood`,ru:`махалля ${N}`,fr:`quartier ${N}`,de:`Viertel ${N}`}));
R(/^(.+?) (\d+)-o'tish ko'chasi$/,m=>{const N=nm(m[1]);return {en:`${N} Lane ${m[2]}`,ru:`${N}, проезд ${m[2]}`,fr:`Passage ${m[2]} ${N}`,de:`${N} Gasse ${m[2]}`};});
NR(/^(.+) shoh ko'chasi$/,N=>({en:`${N} Avenue`,ru:`проспект ${N}`,fr:`Avenue ${N}`,de:`${N}-Allee`}));
NR(/^(.+) ko'chasi$/,N=>({en:`${N} Street`,ru:`улица ${N}`,fr:`Rue ${N}`,de:`${N}-Straße`}));
NR(/^(.+) yo'li$/,N=>({en:`${N} Road`,ru:`дорога ${N}`,fr:`Route de ${N}`,de:`${N}-Straße`}));
R(/^(.+) \((\d+)-filial\)$/,m=>{const b=trText(m[1]);return {en:`${b} (branch ${m[2]})`,ru:`${b} (филиал ${m[2]})`,fr:`${b} (succursale ${m[2]})`,de:`${b} (Filiale ${m[2]})`};});
R(/^[A-Z][a-z'ʻ’]+ [A-Z]\.$/,m=>({ru:uz2ru(m[0])}));
R(/^(\d+(?:[.,]\d+)?) yulduz$/,m=>{ const frac=/[.,]/.test(m[1]), n=parseFloat(m[1].replace(",",".")), d=m[1].replace(",","."), c=m[1];
  return {en:`${d} star${n===1?"":"s"}`,ru:`${c} ${frac?"звезды":plRu(n,"звезда","звезды","звёзд")}`,fr:`${c} étoile${n>1?"s":""}`,de:`${c} Stern${n===1?"":"e"}`}; });
R(/^Yana (\d+) tasini ko'rsatish$/,m=>({en:`Show ${m[1]} more`,ru:`Показать ещё ${m[1]}`,fr:`Afficher ${m[1]} de plus`,de:`${m[1]} weitere anzeigen`}));

const origT=new WeakMap(), lastT=new WeakMap(), origA=new WeakMap();
const ATTRS=["placeholder","title","aria-label"];
function tNode(n){
  const p=n.parentNode; if(!p||p.nodeName==="SCRIPT"||p.nodeName==="STYLE") return;
  const cur=n.nodeValue; let o=origT.get(n);
  if(o===undefined||cur!==lastT.get(n)){ o=cur; origT.set(n,o); }
  const core=o.trim(); if(!core||!/[A-Za-zЀ-ӿ]/.test(core)){ lastT.set(n,o); return; }
  const out=trText(core), res=out===core?o:o.slice(0,o.indexOf(core))+out+o.slice(o.indexOf(core)+core.length);
  lastT.set(n,res); if(cur!==res) n.nodeValue=res;
}
function tAttr(el,a){
  const v=el.getAttribute(a); if(v==null) return;
  let m=origA.get(el); if(!m){ m={}; origA.set(el,m); }
  if(m[a]===undefined||m[a].last!==v) m[a]={orig:v,last:v};
  const out=trText(m[a].orig.trim()); const res=out===m[a].orig.trim()?m[a].orig:out;
  m[a].last=res; if(v!==res) el.setAttribute(a,res);
}
function tWalk(root){
  if(root.nodeType===3){ tNode(root); return; }
  if(root.nodeType!==1) return;
  for(const a of ATTRS) if(root.hasAttribute(a)) tAttr(root,a);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT); let n;
  while((n=w.nextNode())){ if(n.nodeType===3) tNode(n); else for(const a of ATTRS) if(n.hasAttribute(a)) tAttr(n,a); }
}
/* zamonaviy ro'yxatlar (saralash, shahar tanlash): haqiqiy <select> yashirin, o'rnida til menyusi uslubidagi tugma va menyu */
let selMenu=null;
function closeSelMenu(){ if(!selMenu) return; selMenu.m.remove(); selMenu.btn.setAttribute("aria-expanded","false"); selMenu=null; }
function syncSelLabels(){
  document.querySelectorAll(".selbtn").forEach(b=>{ const sel=b._sel; if(!sel||!sel.isConnected) return; const o=sel.options[sel.selectedIndex]; const t=b.querySelector(".sbl"); if(o&&t&&t.textContent!==o.textContent) t.textContent=o.textContent; });
}
function enhanceSelects(){
  document.querySelectorAll("select.csel:not([data-enh])").forEach(sel=>{
    sel.dataset.enh="1"; sel.classList.add("selhid"); sel.tabIndex=-1; sel.setAttribute("aria-hidden","true");
    const b=document.createElement("button"); b.type="button"; b.className="selbtn"; b._sel=sel; b.setAttribute("aria-haspopup","listbox"); b.setAttribute("aria-expanded","false");
    b.setAttribute("aria-label",sel.getAttribute("aria-label")||"");
    b.innerHTML=`<span class="sbl"></span><svg class="i" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>`;
    sel.insertAdjacentElement("afterend",b);
    sel.addEventListener("change",syncSelLabels);
  });
  syncSelLabels();
}
function openSelMenu(btn){
  const sel=btn._sel; if(!sel) return; const same=selMenu&&selMenu.btn===btn; closeSelMenu(); if(same) return;
  const m=document.createElement("ul"); m.className="langmenu selmenu"; m.setAttribute("role","listbox");
  m.innerHTML=[...sel.options].map((o,i)=>`<li role="option" tabindex="-1" data-i="${i}" aria-selected="${i===sel.selectedIndex}"><span class="ln">${esc(o.textContent)}</span><svg class="i ck" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg></li>`).join("");
  document.body.appendChild(m);
  const r=btn.getBoundingClientRect(); m.style.minWidth=Math.max(r.width,180)+"px";
  const mh=m.offsetHeight, below=innerHeight-r.bottom-12, top=(below>=Math.min(mh,260)||r.top<mh)?r.bottom+8:r.top-mh-8;
  m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+"px"; m.style.top=top+"px"; m.style.maxHeight=Math.max(160,Math.min(340,(top>r.top?below:r.top-20)))+"px";
  btn.setAttribute("aria-expanded","true"); selMenu={m,btn};
  const li=m.querySelector('[aria-selected="true"]')||m.firstElementChild; li&&li.focus();
}
function pickSel(i){ const {btn}=selMenu; const sel=btn._sel; sel.selectedIndex=i; sel.dispatchEvent(new Event("change",{bubbles:true})); closeSelMenu(); btn.focus(); }
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest(".selbtn"), li=e.target.closest&&e.target.closest(".selmenu li");
  if(li&&selMenu){ pickSel(+li.dataset.i); return; }
  if(b){ openSelMenu(b); return; }
  if(selMenu) closeSelMenu();
});
document.addEventListener("keydown",e=>{
  if(e.target.classList&&e.target.classList.contains("selbtn")&&(e.key==="ArrowDown"||e.key==="ArrowUp")){ e.preventDefault(); openSelMenu(e.target); return; }
  if(!selMenu) return;
  const items=[...selMenu.m.querySelectorAll("li")], i=items.indexOf(document.activeElement);
  if(e.key==="Escape"){ const b=selMenu.btn; closeSelMenu(); b.focus(); }
  else if(e.key==="ArrowDown"){ e.preventDefault(); items[(i+1)%items.length].focus(); }
  else if(e.key==="ArrowUp"){ e.preventDefault(); items[(i-1+items.length)%items.length].focus(); }
  else if((e.key==="Enter"||e.key===" ")&&i>=0){ e.preventDefault(); pickSel(i); }
});
addEventListener("scroll",e=>{ if(selMenu&&e.target&&e.target.nodeType===1&&selMenu.m.contains(e.target)) return; closeSelMenu(); },true); addEventListener("resize",closeSelMenu);   // menyuning o'z aylanishi uni yopmaydi
/* zamonaviy til menyusi: haqiqiy <select> yashirin holda saqlanadi (mantiq o'zgarmaydi) */
const LANG_LIST=[["uz","UZ","O'zbekcha"],["en","EN","English"],["ru","RU","Русский"],["fr","FR","Français"],["de","DE","Deutsch"]];
function syncLangUi(){
  const cur=LANG_LIST.find(x=>x[0]===lang)||LANG_LIST[0];
  $("#langCode").textContent=cur[1]; $("#langName").textContent=cur[2];
  document.querySelectorAll("#langMenu li").forEach(li=>li.setAttribute("aria-selected",String(li.dataset.lang===lang)));
}
function buildLangMenu(){
  $("#langMenu").innerHTML=LANG_LIST.map(([c,k,n])=>`<li role="option" tabindex="-1" data-lang="${c}" aria-selected="${c===lang}"><span class="lc">${k}</span><span class="ln">${n}</span><svg class="i ck" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg></li>`).join("");
}
function langMenu(open,focusSel){
  const menu=$("#langMenu"), btn=$("#langBtn"); menu.hidden=!open; btn.setAttribute("aria-expanded",String(open));
  if(open&&focusSel){ const li=menu.querySelector('[aria-selected="true"]')||menu.firstElementChild; li&&li.focus(); }
}
function pickLang(c){ const sel=$("#langSel"); sel.value=c; sel.dispatchEvent(new Event("change",{bubbles:true})); langMenu(false); $("#langBtn").focus(); }
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("#langBtn"), li=e.target.closest&&e.target.closest("#langMenu li");
  if(b){ langMenu($("#langMenu").hidden,false); return; }
  if(li){ pickLang(li.dataset.lang); return; }
  if(!$("#langMenu").hidden) langMenu(false);
});
document.addEventListener("keydown",e=>{
  const menu=$("#langMenu"); if(!menu) return;
  if(e.target.id==="langBtn"&&(e.key==="ArrowDown"||e.key==="ArrowUp")){ e.preventDefault(); langMenu(true,true); return; }
  if(menu.hidden) return;
  const items=[...menu.querySelectorAll("li")], i=items.indexOf(document.activeElement);
  if(e.key==="Escape"){ langMenu(false); $("#langBtn").focus(); }
  else if(e.key==="ArrowDown"){ e.preventDefault(); items[(i+1)%items.length].focus(); }
  else if(e.key==="ArrowUp"){ e.preventDefault(); items[(i-1+items.length)%items.length].focus(); }
  else if((e.key==="Enter"||e.key===" ")&&i>=0){ e.preventDefault(); pickLang(items[i].dataset.lang); }
});
function setLang(l){
  lang=l; try{ localStorage.setItem(LANG_KEY,l); }catch(e){}
  document.documentElement.lang=l; const ls=$("#langSel"); if(ls) ls.value=l; syncLangUi();
  tWalk(document.body); syncSelLabels();
  if(typeof render==="function") render();
}
function initI18n(){
  const ls=$("#langSel"); ls.value=lang; ls.addEventListener("change",e=>setLang(e.target.value)); buildLangMenu(); syncLangUi(); enhanceSelects();
  document.documentElement.lang=lang;
  new MutationObserver(ms=>{ for(const m of ms){
    if(m.type==="childList") m.addedNodes.forEach(tWalk);
    else if(m.type==="characterData") tNode(m.target);
    else if(m.type==="attributes") tAttr(m.target,m.attributeName);
  }}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  tWalk(document.body);
}
window.__i18n={MISS,get lang(){return lang;},setLang,RULES,DICT};

/* ---------- kunduzgi / tungi rejim ---------- */
const THEME_KEY="nearby-proto-theme", THEMES=[["auto","Avto","theme-auto"],["light","Kunduzgi","sun"],["dark","Tungi","moon"]];
let theme=["auto","light","dark"].includes(SYS.theme)?SYS.theme:"auto"; try{ const t=localStorage.getItem(THEME_KEY); if(THEMES.some(x=>x[0]===t)) theme=t; }catch(e){}
function applyTheme(){
  const r=document.documentElement; if(theme==="auto") r.removeAttribute("data-theme"); else r.setAttribute("data-theme",theme);
  const [,label,icon]=THEMES.find(x=>x[0]===theme);
  $("#themeBtn").innerHTML=`${ic(icon)}<span class="tlabel">${label}</span>`;
  $("#themeBtn").title=theme==="auto"?"Qurilma sozlamasiga qarab (hozir: "+(matchMedia("(prefers-color-scheme: dark)").matches?"tungi":"kunduzgi")+")":label+" rejim";
}
$("#themeBtn").addEventListener("click",()=>{
  theme=THEMES[(THEMES.findIndex(x=>x[0]===theme)+1)%THEMES.length][0];
  try{ localStorage.setItem(THEME_KEY,theme); }catch(e){}
  applyTheme();
});
/* ===== Saralanganlar, ulashish, havola orqali ochish va "orqaga" tugmasi ===== */
const FAV_KEY="ns_fav"+ACC_SUF; let FAV=new Set(); try{ FAV=new Set(JSON.parse(localStorage.getItem(FAV_KEY)||"[]")); }catch(e){}
function toggleFav(id){
  if(FAV.has(id)){ FAV.delete(id); toast("Saralanganlardan olib tashlandi"); } else { FAV.add(id); toast("Saralanganlarga qo'shildi"); }
  try{ localStorage.setItem(FAV_KEY,JSON.stringify([...FAV])); }catch(e){}
  document.querySelectorAll('[data-act="fav"]').forEach(b=>{ const on=FAV.has(b.dataset.id); b.setAttribute("aria-pressed",String(on)); const t=b.querySelector(".ft"), h=b.querySelector(".fh"); if(t) t.textContent=on?"Saralangan":"Saralash"; if(h) h.textContent=on?"\u2665":"\u2661"; });
  if(state.fav&&vDetail.hidden) render(); else renderCats();
}
function hashNow(){ const s=state.sel; if(s&&(s.kind==="service"||s.kind==="place")&&s.id&&!vDetail.hidden) return "#s-"+s.id; if(state.region&&state.region!==userRegion().id) return "#r-"+state.region; return ""; }
let navPushed=false;
function syncHash(){
  try{
    const h=hashNow(), cur=location.hash||""; if(cur===h) return;
    const url=location.pathname+location.search+h;
    if(h.startsWith("#s-")&&!cur.startsWith("#s-")){ history.pushState(null,"",url); navPushed=true; } else history.replaceState(null,"",url);
  }catch(e){}
}
function shareThis(){
  const s=state.sel, o=s?(byId(s.id)||places.find(p=>p.id===s.id)):null, name=o?o.name:"Nearby Services";
  const url=location.href.split("#")[0]+hashNow(), text=name+" — Nearby Services", eu=encodeURIComponent(url), et=encodeURIComponent(text);
  const apps=[["Telegram","#229ED9","T","https://t.me/share/url?url="+eu+"&text="+et],["WhatsApp","#25D366","W","https://wa.me/?text="+encodeURIComponent(text+" "+url)],["Facebook","#1877F2","f","https://www.facebook.com/sharer/sharer.php?u="+eu],["X","#111827","X","https://twitter.com/intent/tweet?url="+eu+"&text="+et],["Email","#6b7280","@","mailto:?subject="+et+"&body="+encodeURIComponent(text+"\n"+url)],["SMS","#16a34a","S","sms:?body="+encodeURIComponent(text+" "+url)]];
  const prev=document.activeElement, d=document.createElement("div"); d.className="pn-cf sh-dlg"; d.setAttribute("role","dialog"); d.setAttribute("aria-modal","true"); d.setAttribute("aria-label","Ulashish");
  d.innerHTML='<div class="pn-cfbox sh-box"><button type="button" class="sh-x" data-sh="x" aria-label="Yopish">×</button><h3>Ulashish</h3><p class="sh-name"></p>'+shAccHtml()+'<div class="sh-apps">'+apps.map(([n,c,l,h])=>`<a class="sh-app" href="${esc(h)}" target="_blank" rel="noopener noreferrer"><i style="background:${c}">${l}</i><span>${n}</span></a>`).join("")+'</div><div class="sh-link"><input class="input" readonly aria-label="Havola"><button type="button" class="btn btn-primary" data-sh="copy">Nusxa olish</button></div>'+(navigator.share?'<button type="button" class="btn sh-more" data-sh="native">Boshqa ilovalar orqali yuborish…</button>':"")+'<p class="sh-hint">Havolani olgan odam xizmatni to\'g\'ridan-to\'g\'ri ochadi. Demo akkauntlarga yuborish shu brauzerda ishlaydi. Boshqa odamga Telegram, WhatsApp kabi ilovalar orqali yuboring.</p></div>';
  d.querySelector(".sh-name").textContent=name; d.querySelector(".sh-link input").value=url;
  const key=e=>{ if(e.key==="Escape"){ e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  const close=()=>{ d.remove(); window.removeEventListener("keydown",key,true); if(prev&&prev.focus){ try{ prev.focus({preventScroll:true}); }catch(e){} } };
  d.addEventListener("click",e=>{
    if(e.target===d||e.target.closest('[data-sh="x"]')){ close(); return; }
    const b=e.target.closest("[data-sh]"); if(!b) return;
    if(b.dataset.sh==="send"){ const ids=[...d.querySelectorAll(".sh-ac input:checked")].map(i=>i.value); if(!ids.length){ toast("Avval akkauntni tanlang"); return; } sendShares(ids,s&&s.id,d.querySelector("#sh-msg").value); toast("Yuborildi: "+ids.map(accName).join(", ")); close(); return; }
    if(b.dataset.sh==="copy") copyText(url);
    else if(b.dataset.sh==="native"){ navigator.share({title:name,text,url}).then(close).catch(()=>{}); }
  });
  d.querySelector(".sh-link input").addEventListener("focus",e=>e.target.select());
  window.addEventListener("keydown",key,true); document.body.appendChild(d); d.querySelector(".sh-app").focus();
}
function routeFromHash(){
  const h=location.hash||""; let m;
  if((m=h.match(/^#s-([A-Za-z0-9_]+)$/))){
    const id=m[1]; if(state.sel&&state.sel.id===id&&!vDetail.hidden) return;
    const s=byId(id), p=s?null:places.find(x=>x.id===id);
    const o=s||p; if(!o) return;
    if(o.region&&state.region&&state.region!==o.region){ state.region=o.region; selectRegion(regionById(o.region)); render(); }
    if(s) openService(id); else openPlace(id);
  } else if((m=h.match(/^#r-([a-z]+)$/))){
    const r=regionById(m[1]); if(r&&state.region!==r.id) setRegion(r); else if(!vDetail.hidden) showList();
  } else if(!vDetail.hidden) showList();
}
{ const _os=openService, _op=openPlace, _sl=showList, _sr=setRegion;
  openService=function(id,o){ _os(id,o); syncHash(); };
  openPlace=function(id,o){ _op(id,o); syncHash(); };
  showList=function(){ _sl(); if(navPushed&&(location.hash||"").startsWith("#s-")){ navPushed=false; try{ history.back(); }catch(e){} } else syncHash(); };
  setRegion=function(r){ _sr(r); syncHash(); };
}
addEventListener("popstate",routeFromHash); addEventListener("hashchange",routeFromHash);
addEventListener("ns-photos",()=>{ PHOTOS=null; if(state.sel&&!vDetail.hidden){ const sc=panel.scrollTop; if(state.sel.kind==="service") openService(state.sel.id); else if(state.sel.kind==="place") openPlace(state.sel.id); panel.scrollTop=sc; } });
/* ===== Foydalanuvchi paneli (Kabinet) va Admin paneli: demo, ma'lumot shu brauzerda saqlanadi ===== */
const K_PROF="ns_profile"+ACC_SUF, K_RECENT="ns_recent"+ACC_SUF, K_ADD="ns_admin_add", K_EDIT="ns_admin_edit", K_DEL="ns_admin_del", K_HID="ns_admin_hidrev", K_PASS="ns_admin_pass";
const LSX={ get(k,d){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} } };
let PROF=LSX.get(K_PROF,{name:""}), RECENT=LSX.get(K_RECENT,[]); if(!PROF.name&&ACC_ID!=="guest") PROF.name=accName(ACC_ID);
let A_ADD=LSX.get(K_ADD,[]), A_EDIT=LSX.get(K_EDIT,{}), A_DEL=LSX.get(K_DEL,[]), A_HID=LSX.get(K_HID,[]);
const revSig=(sid,r)=>sid+"|"+(r.name||"")+"|"+r.stars+"|"+String(r.text||"").slice(0,40);
function dropRating(s,r){ if(s.count>1){ s.rating=Math.max(1,(s.rating*s.count-r.stars)/(s.count-1)); s.count--; } else { s.count=0; s.rating=0; } }
function adminApply(){
  for(const id of A_DEL){ const i=services.findIndex(s=>s.id===id); if(i>=0) services.splice(i,1); }
  for(const [id,ch] of Object.entries(A_EDIT)){ const s=byId(id); if(s) Object.assign(s,ch); }
  for(const n of A_ADD) if(!byId(n.id)) services.push(n);
  for(const sig of A_HID){ const id=sig.split("|")[0], s=byId(id); if(!s) continue; const i=s.reviews.findIndex(r=>revSig(id,r)===sig); if(i>=0){ dropRating(s,s.reviews[i]); s.reviews.splice(i,1); } }
}
adminApply();
{ const _o=openService; openService=function(id,o){ _o(id,o); if(byId(id)){ RECENT=[id,...RECENT.filter(x=>x!==id)].slice(0,12); LSX.set(K_RECENT,RECENT); VIEWS[id]=(VIEWS[id]||0)+1; LS.set(K_VIEWS,VIEWS); const rn=document.getElementById("revName"); if(rn&&!rn.value&&PROF.name) rn.value=PROF.name; } }; }

let PN=null, PKIND="", PTAB="", PEDIT=null, PLIM=40, PSRCH="", PCAT="", PONLY=false, PARM=0;
const pAuth=()=>{ try{ return sessionStorage.getItem("ns_admin_ok")==="1"; }catch(e){ return false; } };
const pPass=()=>LSX.get(K_PASS,"Starboy007bnm");
const regionList=()=>{ const seen=new Set(), out=[]; for(const r of [TASH_CITY,...REGIONS]){ if(!seen.has(r.id)){ seen.add(r.id); out.push(r); } } return out; };
const pStat=(n,l)=>`<div class="pn-stat"><b>${n}</b><span>${l}</span></div>`;
const pRow=(main,sub,acts)=>`<li class="pn-row"><div class="pn-rm"><b>${main}</b><small>${sub}</small></div><div class="pn-ra">${acts}</div></li>`;
const pBtn=(act,label,data="",cls="")=>`<button type="button" class="btn sm ${cls}" data-pa="${act}" ${data}>${label}</button>`;
const myRevAll=()=>{ const out=[]; for(const [id,list] of Object.entries(myReviews)){ const s=byId(id); if(!s) continue; list.forEach((r,i)=>out.push({s,r,i})); } return out; };

function pBuild(){
  PN=document.createElement("div"); PN.className="pnl"; PN.hidden=true; PN.setAttribute("role","dialog"); PN.setAttribute("aria-modal","true");
  PN.innerHTML='<div class="pn-box"><header class="pn-h"><b class="pn-t"></b><button type="button" class="pn-x" aria-label="Yopish">×</button></header><nav class="pn-tabs" role="tablist"></nav><div class="pn-body"></div></div>';
  document.body.appendChild(PN);
  PN.addEventListener("click",pClick);
  PN.addEventListener("submit",pSubmit);
  PN.addEventListener("input",e=>{ const t=e.target; if(t.closest&&t.closest("form[data-f=svc]")) pPreview(); if(t.id==="pn-q"){ PSRCH=t.value; PLIM=40; pRenderBody(true); } });
  PN.addEventListener("change",e=>{ const t=e.target; if(t.closest&&t.closest("form[data-f=svc]")) pPreview(); if(t.id==="pn-cat"){ PCAT=t.value; PLIM=40; pRenderBody(); } else if(t.id==="pn-only"){ PONLY=t.checked; pRenderBody(); } });
}
function pOpen(kind,fromHash){
  if(!PN) pBuild(); const was=PN.hidden===false&&PKIND===kind;
  PKIND=kind; if(!was){ PTAB=kind==="user"?"profile":"stats"; PEDIT=null; PLIM=40; PSRCH=""; PCAT=""; PONLY=false; }
  PN.hidden=false; document.documentElement.classList.add("pn-open"); pRender(); if(PKIND==="user"&&PTAB==="inbox") markRead();
  if(!fromHash){ try{ history.pushState(null,"","#"+(kind==="user"?"kabinet":"admin")); }catch(e){} }
  const x=PN.querySelector(".pn-x"); if(x) x.focus({preventScroll:true});
}
function pClose(fromHash){
  if(window.NS_ADMIN_ONLY&&PKIND==="admin") return;
  if(!PN||PN.hidden) return; PN.hidden=true; document.documentElement.classList.remove("pn-open");
  if(!fromHash&&/^#(kabinet|admin)$/.test(location.hash)){ try{ history.back(); }catch(e){} }
}
function pRender(){
  PN.querySelector(".pn-t").textContent=PKIND==="user"?"Kabinet":"Admin panel";
  const tabs=PKIND==="user"?[["profile","Profil"],["recs","Siz uchun"],["fav","Saralanganlar"],["notes","Eslatmalar"],["rev","Sharhlarim"],["recent","Ko'rilganlar"],["set","Sozlamalar"]]
    :(pAuth()?[["stats","Statistika"],["svc","Xizmatlar"],["rev","Sharhlar"],["rep","Xabarlar"+(repNew()?" ("+repNew()+")":"")],["set","Sozlamalar"],["sec","Xavfsizlik"]]:[]);
  PN.querySelector(".pn-tabs").innerHTML=tabs.map(([k,l])=>`<button type="button" role="tab" class="pn-tab" data-pa="tab" data-k="${k}" aria-selected="${PTAB===k}">${l}</button>`).join("");
  PN.querySelector(".pn-tabs").hidden=!tabs.length;
  pRenderBody();
}
function pRenderBody(keepFocus){
  const b=PN.querySelector(".pn-body"), sc=b.scrollTop; const fid=keepFocus&&document.activeElement&&document.activeElement.id, pos=fid&&document.activeElement.selectionStart;
  b.innerHTML=PKIND==="user"?pUser():pAdmin(); b.scrollTop=sc;
  pPreview();
  if(fid){ const el=document.getElementById(fid); if(el){ el.focus({preventScroll:true}); try{ el.setSelectionRange(pos,pos); }catch(e){} } }
}

/* ----- foydalanuvchi paneli ----- */
function pUser(){
  const favs=[...FAV].map(byId).filter(Boolean), mine=myRevAll(), rec=RECENT.map(byId).filter(Boolean);
  if(PTAB==="recs") return pRecs();
  if(PTAB==="notes") return pNotes();
  if(PTAB==="profile") return `<form class="pn-form" data-f="profile"><label>Ismingiz<input class="input" id="pn-name" maxlength="40" value="${esc(PROF.name||"")}" placeholder="Masalan, Aziz"></label>
    <p class="muted">Ism sharh yozganda avtomatik qo'yiladi. Ma'lumot faqat shu brauzerda saqlanadi.</p><div><button class="btn btn-primary" type="submit">Saqlash</button></div></form>
    <div class="pn-stats">${pStat(favs.length,"Saralanganlar")}${pStat(mine.length,"Sharhlarim")}${pStat(rec.length,"Ko'rilganlar")}</div>`;
  const svcRow=(s,acts)=>pRow(esc(s.name),`${CATS[s.cat]?CATS[s.cat].label:""} · ${esc(s.district||"")} · ★ ${s.count?fmtR(s.rating):"-"}`,pBtn("open","Ochish",`data-id="${s.id}"`,"btn-primary")+(acts||""));
  if(PTAB==="fav") return favs.length?`<ul class="pn-list">${favs.map(s=>svcRow(s,pBtn("unfav","Olib tashlash",`data-id="${s.id}"`))).join("")}</ul>`:`<p class="muted">Hali saralangan xizmat yo'q. Xizmat tafsilotida <b>♥ Saralash</b> tugmasini bosing.</p>`;
  if(PTAB==="rev") return mine.length?`<ul class="pn-list">${mine.map(({s,r,i})=>pRow(esc(s.name)+" "+starsHtml(r.stars),esc(r.text||""),pBtn("open","Ochish",`data-id="${s.id}"`)+pBtn("delmine","O'chirish",`data-id="${s.id}" data-i="${i}"`,"danger"))).join("")}</ul>`:`<p class="muted">Siz hali sharh yozmagansiz.</p>`;
  if(PTAB==="recent") return rec.length?`<ul class="pn-list">${rec.map(s=>svcRow(s)).join("")}</ul>`:`<p class="muted">Hali xizmat ko'rmagansiz.</p>`;
  return `<p class="muted">Bu yerdagi hamma ma'lumot (ism, saralanganlar, ko'rilganlar) shu brauzerda saqlanadi.</p>
    <div>${pBtn("clearme","Mening ma'lumotlarimni tozalash","","danger")}</div>`;
}

/* ----- admin paneli ----- */
function pAdmin(){
  if(!pAuth()) return `<form class="pn-form pn-login" data-f="login"><p class="muted">Admin paneliga kirish uchun parolni kiriting.</p>
    <label>Parol<input class="input" id="pn-pass" type="password" autocomplete="current-password" required></label><em class="err" id="pn-err"></em>
    <div><button class="btn btn-primary" type="submit">Kirish</button></div>
    <p class="muted pn-demo">Demo rejim: bu haqiqiy himoya emas, ma'lumot shu brauzerda saqlanadi. Parolni Xavfsizlik bo'limida o'zgartirish mumkin.</p></form>`;
  if(PEDIT) return pSvcForm(PEDIT==="new"?null:byId(PEDIT));
  if(PTAB==="stats") return pStats();
  if(PTAB==="svc") return pSvcList();
  if(PTAB==="rev") return pRevList();
  if(PTAB==="rep") return pRepList();
  if(PTAB==="set") return pSysForm();
  return pAdminSettings();
}
function pStats(){
  const rated=services.filter(s=>s.count>0), tot=services.reduce((a,s)=>a+s.count,0), avg=rated.length?rated.reduce((a,s)=>a+s.rating,0)/rated.length:0;
  const byCat=CAT_KEYS.map(k=>[CATS[k].label,services.filter(s=>s.cat===k).length]), mx=Math.max(1,...byCat.map(x=>x[1]));
  const top=(arr,f)=>arr.slice().sort(f).slice(0,5).map(s=>`<li>${esc(s.name)} <small class="muted">★ ${s.count?fmtR(s.rating):"-"} · ${s.count} baho</small></li>`).join("");
  return `<div class="pn-stats">${pStat(services.length,"Xizmatlar")}${pStat(places.length,"Jamoat joylari")}${pStat(tot,"Baholar jami")}${pStat(rated.length?fmtR(avg):"-","O'rtacha reyting")}${pStat(myRevAll().length,"Foydalanuvchi sharhlari")}${pStat(A_ADD.length,"Admin qo'shgan")}${pStat(A_DEL.length,"O'chirilgan")}${pStat(FAV.size,"Saralanganlar (shu brauzer)")}</div>
    <h4 class="pn-h4">Toifalar bo'yicha</h4><ul class="pn-bars">${byCat.map(([l,n])=>`<li><span>${esc(l)}</span><i><b style="width:${Math.round(n/mx*100)}%"></b></i><em>${n}</em></li>`).join("")}</ul>
    <h4 class="pn-h4">Eng ko'p baholanganlar</h4><ol class="pn-top">${top(services,(a,b)=>b.count-a.count)}</ol>
    <h4 class="pn-h4">Eng yuqori reyting (20+ baho)</h4><ol class="pn-top">${top(services.filter(s=>s.count>=20),(a,b)=>b.rating-a.rating)}</ol>${viewsStat()}`;
}
function pSvcList(){
  const q=norm(PSRCH); let arr=services.filter(s=>(!PCAT||s.cat===PCAT)&&(!q||norm(s.name+" "+(s.district||"")+" "+(s.address||"")).includes(q)));
  const shown=arr.slice(0,PLIM), more=arr.length>PLIM;
  return `<div class="pn-hero"><div><b>Xizmatlarni boshqarish</b><span>${services.length} ta xizmat · ${A_ADD.length} tasi siz qo'shgan</span></div>${pBtn("new","+ Yangi xizmat qo'shish","","pn-cta")}</div>
    <div class="pn-bar"><input class="input" id="pn-q" type="search" placeholder="Nomi yoki tuman bo'yicha qidirish" value="${esc(PSRCH)}" aria-label="Qidirish">
    <select class="input" id="pn-cat" aria-label="Toifa"><option value="">Barcha toifalar</option>${CAT_KEYS.map(k=>`<option value="${k}"${PCAT===k?" selected":""}>${CATS[k].label}</option>`).join("")}</select></div>
    <p class="muted">${arr.length} ta xizmat</p>
    <ul class="pn-list">${shown.map(s=>`<li class="pn-row"><span class="pn-ico logo">${serviceLogo(s)}</span><div class="pn-rm"><b>${esc(s.name)}${s.id[0]==="a"?' <span class="pill open">yangi</span>':""}</b><small>${CATS[s.cat]?CATS[s.cat].label:""} · ${esc(regionById(s.region||"ts").short)} · ${esc(s.district||"")} · ★ ${s.count?fmtR(s.rating):"-"} (${s.count})</small></div><div class="pn-ra">${pBtn("open","Saytda ko'rish",`data-id="${s.id}"`)}${pBtn("edit","Tahrirlash",`data-id="${s.id}"`)}${pBtn("del","O'chirish",`data-id="${s.id}"`,"danger")}</div></li>`).join("")}</ul>
    ${more?`<div class="pn-more">${pBtn("more","Yana ko'rsatish")}</div>`:""}`;
}
const pPriceRow=(n="",p="")=>`<div class="pn-price"><input class="input pn-pn" maxlength="60" placeholder="Xizmat nomi" value="${esc(n)}"><input class="input pn-pp" inputmode="numeric" placeholder="Narxi, so'm" value="${p?esc(p):""}"><button type="button" class="pn-del" data-pa="delprice" aria-label="Olib tashlash">×</button></div>`;
function pPreview(){
  const el=PN.querySelector("#pn-prev"); if(!el) return; const g=id=>{ const e=PN.querySelector("#"+id); return e?e.value:""; };
  const cat=(PN.querySelector('input[name="f-catr"]:checked')||{}).value||"barber", c=CATS[cat], name=g("f-name").trim()||"Xizmat nomi", dis=g("f-district").trim(), h24=PN.querySelector("#f-h24")&&PN.querySelector("#f-h24").checked;
  el.innerHTML=`<span class="pn-ico lg logo">${serviceLogo({id:"prev",name,cat})}</span><div class="pn-rm"><b>${esc(name)}</b><small>${c.label}${dis?" · "+esc(dis):""}</small><small>${h24?"24 soat ochiq":esc(g("f-open")||"09:00")+" – "+esc(g("f-close")||"18:00")} · <span class="pill open">Yangi</span></small></div>`;
}
function pSvcForm(s){
  const ll=s?toLatLng(s.x,s.y):toLatLng(state.user.x,state.user.y), v=(k,d="")=>esc(s&&s[k]!=null?s[k]:d), curCat=s?s.cat:"barber";
  const prices=(s&&s.prices&&s.prices.length?s.prices:[["",""]]).map(([n,p])=>pPriceRow(n,p)).join("");
  return `<form class="pn-form pn-svcform" data-f="svc" data-id="${s?s.id:""}">
    <div class="pn-ftop"><button type="button" class="pn-back" data-pa="cancel">‹ Ro'yxatga qaytish</button><h3>${s?"Xizmatni tahrirlash":"Yangi xizmat qo'shish"}</h3></div>
    <div class="pn-prev" id="pn-prev"></div>
    <section class="pn-sec"><h4><i>1</i> Asosiy ma'lumot</h4>
      <label>Xizmat nomi<input class="input" id="f-name" maxlength="80" required value="${v("name")}" placeholder="Masalan, Sartaroshxona Zebo"></label>
      <div class="pn-lbl">Toifa</div><div class="pn-cats">${CAT_KEYS.map(k=>`<label class="pn-cat"><input type="radio" name="f-catr" value="${k}"${curCat===k?" checked":""}><span style="--c:${CATS[k].color}"><i></i>${CATS[k].label}</span></label>`).join("")}</div>
      <label>Tavsif<textarea class="input" id="f-desc" rows="3" maxlength="400" placeholder="Xizmat haqida qisqacha">${v("desc")}</textarea></label></section>
    <section class="pn-sec"><h4><i>2</i> Joylashuv va aloqa</h4>
      <div class="pn-2"><label>Hudud<select class="input" id="f-region">${regionList().map(r=>`<option value="${r.id}"${((s&&s.region)||"ts")===r.id?" selected":""}>${esc(r.short)}</option>`).join("")}</select></label>
      <label>Tuman<input class="input" id="f-district" maxlength="60" value="${v("district")}" placeholder="Masalan, Chilonzor"></label></div>
      <label>Manzil<input class="input" id="f-address" maxlength="120" value="${v("address")}" placeholder="Ko'cha va uy raqami"></label>
      <label>Telefon<input class="input" id="f-phone" maxlength="30" value="${v("phone","+998 ")}" inputmode="tel"></label>
      <div class="pn-2"><label>Kenglik (lat)<input class="input" id="f-lat" inputmode="decimal" value="${ll.lat.toFixed(5)}"></label><label>Uzunlik (lng)<input class="input" id="f-lng" inputmode="decimal" value="${ll.lng.toFixed(5)}"></label></div>
      <div class="pn-acts">${pBtn("usecenter","⌖ Xarita markazi")}${pBtn("useuser","● Mening nuqtam")}</div>
      <p class="muted pn-hint">Maslahat: panelni yoping, xaritani kerakli joyga suring, so'ng "Xarita markazi" tugmasini bosing.</p></section>
    <section class="pn-sec"><h4><i>3</i> Ish vaqti</h4>
      <label class="pn-chk"><input type="checkbox" id="f-h24"${s&&s.h24?" checked":""}> Kecha-kunduz ochiq (24 soat)</label>
      <div class="pn-2"><label>Ochilishi<input class="input" id="f-open" type="time" value="${v("open","09:00")}"></label><label>Yopilishi<input class="input" id="f-close" type="time" value="${v("close","18:00")}"></label></div></section>
    <section class="pn-sec"><h4><i>4</i> Narxlar <small>ixtiyoriy</small></h4><div id="f-prices">${prices}</div>${pBtn("addprice","+ Narx qo'shish")}</section>
    <em class="err" id="pn-err"></em>
    <div class="pn-sticky"><button class="btn pn-save" type="submit">${s?"Saqlash":"Xizmatni qo'shish"}</button>${pBtn("cancel","Bekor qilish")}</div></form>`;
}
function pRevList(){
  const q=norm(PSRCH); const mineSig=new Set(myRevAll().map(x=>revSig(x.s.id,x.r))); const rows=[];
  for(const s of services){ if(PONLY&&!myRevAll().some(x=>x.s===s)) continue; for(const r of s.reviews){ if(PONLY&&!mineSig.has(revSig(s.id,r))) continue; if(q&&!norm(s.name+" "+(r.name||"")+" "+(r.text||"")).includes(q)) continue; rows.push({s,r}); } }
  const shown=rows.slice(0,PLIM);
  return `<div class="pn-bar"><input class="input" id="pn-q" type="search" placeholder="Xizmat, muallif yoki matn bo'yicha" value="${esc(PSRCH)}" aria-label="Qidirish"><label class="pn-chk"><input type="checkbox" id="pn-only"${PONLY?" checked":""}> Faqat foydalanuvchi sharhlari</label></div>
    <p class="muted">${rows.length} ta sharh</p><ul class="pn-list">${shown.map(({s,r})=>pRow(`${esc(s.name)} ${starsHtml(r.stars)}`,`<b>${esc(r.name||"Mehmon")}:</b> ${esc(r.text||"")}`,pBtn("hide","O'chirish",`data-sig="${esc(revSig(s.id,r))}"`,"danger"))).join("")}</ul>
    ${rows.length>PLIM?`<div class="pn-more">${pBtn("more","Yana ko'rsatish")}</div>`:""}`;
}
function pAdminSettings(){
  return `<form class="pn-form" data-f="pass"><h4 class="pn-h4">Parolni o'zgartirish</h4><label>Yangi parol (kamida 6 belgi)<input class="input" id="pn-newpass" type="password" minlength="6" autocomplete="new-password"></label><em class="err" id="pn-err"></em><div><button class="btn btn-primary" type="submit">Saqlash</button></div></form>
    <h4 class="pn-h4">Ma'lumotlar</h4><p class="muted">Admin o'zgarishlari (qo'shilgan, tahrirlangan, o'chirilgan xizmatlar va sharhlar) shu brauzerda saqlanadi.</p>
    <div class="pn-acts">${pBtn("export","Nusxa olish (JSON)")}${pBtn("reset","Admin o'zgarishlarini bekor qilish","","danger")}${pBtn("logout","Chiqish")}</div>\n    <h4 class="pn-h4">Xavfli amal</h4><p class="muted">Barcha sozlamalar, saralanganlar, sharhlar va admin o'zgarishlari shu brauzerdan o'chiriladi.</p>\n    <div>${pBtn("factory","Butun tizimni zavod holiga qaytarish","","danger")}</div>`;
}
/* ----- tizim sozlamalari ----- */
function applySys(){
  const R=document.documentElement.classList;
  R.toggle("sys-no-reviews",!SYS.fReviews); R.toggle("sys-no-fav",!SYS.fFav); R.toggle("sys-no-share",!SYS.fShare); R.toggle("sys-no-gallery",!SYS.fGallery); R.toggle("sys-no-phone",!SYS.fPhone); R.toggle("sys-no-kab",!SYS.fKabinet); R.toggle("sys-no-cmp",!SYS.fCompare); R.toggle("sys-no-rt",!SYS.fRoute); R.toggle("sys-no-rep",!SYS.fReport);
  if(!SYS.fFav&&state.fav) state.fav=false;
  const nm=String(SYS.name||"").trim()||"Nearby", b=document.querySelector(".brand b"); if(b) b.textContent=nm;
  const sm=document.querySelector(".brand small"); if(sm&&SYS.sub) sm.textContent=SYS.sub;
  document.title=nm==="Nearby"?"Nearby Services":nm;
  const admin=SYS.maint&&pAuth(), txt=admin?"Texnik ishlar rejimi yoqilgan: foydalanuvchilar sayt o'rniga xabar ko'radi (siz adminsiz).":(SYS.annOn&&String(SYS.annText||"").trim()?String(SYS.annText).trim():"");
  let ann=document.getElementById("sysAnn");
  if(txt){ if(!ann){ ann=document.createElement("div"); ann.id="sysAnn"; ann.setAttribute("role","status"); document.body.prepend(ann); } ann.className="sys-ann "+(admin?"warn":(SYS.annKind==="warn"?"warn":"info")); ann.textContent=txt; } else if(ann) ann.remove();
  let m=document.getElementById("sysMaint");
  if(SYS.maint&&!pAuth()){ if(!m){ m=document.createElement("div"); m.id="sysMaint"; m.className="sys-maint"; m.innerHTML='<div><span class="sys-mi">⚙</span><h2>Texnik ishlar</h2><p></p></div>'; document.body.appendChild(m); } m.querySelector("p").textContent=SYS.maintText||SYS_DEF.maintText; } else if(m) m.remove();
  try{ render(); }catch(e){}
}
function pSysForm(){
  const sw=(id,label,on,hint)=>`<label class="pn-sw"><span><b>${label}</b>${hint?`<small>${hint}</small>`:""}</span><input type="checkbox" id="${id}"${on?" checked":""}><i aria-hidden="true"></i></label>`;
  const sel=(id,opts,cur)=>`<select class="input" id="${id}">${opts.map(([v,l])=>`<option value="${v}"${String(cur)===String(v)?" selected":""}>${l}</option>`).join("")}</select>`;
  return `<form class="pn-form pn-sysform" data-f="sys"><div class="pn-hero pn-hero2"><div><b>Tizim sozlamalari</b><span>O'zgarishlar saqlangach darhol saytga qo'llanadi</span></div></div>
    <section class="pn-sec"><h4><i>1</i> Umumiy</h4>
      <div class="pn-2"><label>Sayt nomi<input class="input" id="sys-name" maxlength="30" value="${esc(SYS.name)}"></label><label>Qisqa izoh (nom ostida)<input class="input" id="sys-sub" maxlength="50" value="${esc(SYS.sub)}"></label></div>
      <div class="pn-2"><label>Standart til${sel("sys-lang",[["uz","O'zbekcha"],["en","English"],["ru","Русский"],["fr","Français"],["de","Deutsch"]],SYS.lang)}</label><label>Standart mavzu${sel("sys-theme",[["auto","Avtomatik"],["light","Kunduzgi"],["dark","Tungi"]],SYS.theme)}</label></div>
      <p class="muted pn-hint">Foydalanuvchi o'zi til yoki mavzu tanlagan bo'lsa, uning tanlovi saqlanadi. Yangi tashrif buyuruvchilar standartni ko'radi.</p></section>
    <section class="pn-sec"><h4><i>2</i> Standart filtrlar</h4>
      <div class="pn-2"><label>Tartiblash${sel("sys-sort",[["dist","Eng yaqini"],["rating","Reytingi yuqori"],["reviews","Ko'p sharhlangan"]],SYS.sort)}</label><label>Masofa${sel("sys-radius",[[0,"Hammasi"],[1,"1 km"],[5,"5 km"],[10,"10 km"]],SYS.radius)}</label></div>
      ${sw("sys-open","Faqat hozir ochiq xizmatlar",SYS.openNow,"Sayt ochilganda shu filtr yoqilgan bo'ladi")}</section>
    <section class="pn-sec"><h4><i>3</i> Imkoniyatlar</h4>
      ${sw("sys-reviews","Sharh yozish",SYS.fReviews,"O'chirilsa, yangi sharh yozib bo'lmaydi")}${sw("sys-fav","Saralanganlar",SYS.fFav,"♥ tugmasi va filtr")}${sw("sys-share","Ulashish tugmasi",SYS.fShare)}${sw("sys-gallery","Rasmlar galereyasi",SYS.fGallery)}${sw("sys-phone","\"Namuna raqam\" izohi",SYS.fPhone,"Telefon raqami yonidagi eslatma")}${sw("sys-kab","Kabinet tugmasi",SYS.fKabinet,"Tepadagi foydalanuvchi paneli")}${sw("sys-cmp","Taqqoslash",SYS.fCompare,"Xizmatlarni yonma-yon solishtirish")}${sw("sys-rt","Marshrut rejasi",SYS.fRoute,"Bir necha joyga ketma-ket yo'l")}${sw("sys-rep","Xato haqida xabar",SYS.fReport,"Foydalanuvchilar xatolarni adminga yuboradi")}</section>
    <section class="pn-sec"><h4><i>4</i> E'lon</h4>
      ${sw("sys-ann","Saytning tepasida e'lon ko'rsatish",SYS.annOn)}
      <label>E'lon matni<textarea class="input" id="sys-anntext" rows="2" maxlength="200" placeholder="Masalan, Bayram kunlari ish vaqti o'zgargan">${esc(SYS.annText||"")}</textarea></label>
      <label>Turi${sel("sys-annkind",[["info","Xabar (ko'k)"],["warn","Ogohlantirish (sariq)"]],SYS.annKind)}</label></section>
    <section class="pn-sec"><h4><i>5</i> Texnik ishlar rejimi</h4>
      ${sw("sys-maint","Saytni vaqtincha yopish",SYS.maint,"Foydalanuvchilar faqat xabarni ko'radi. Admin kirib ishlashda davom etadi (logotipni 5 marta bosing, Ctrl+Shift+A yoki #admin)")}
      <label>Xabar matni<textarea class="input" id="sys-mainttext" rows="2" maxlength="200">${esc(SYS.maintText||"")}</textarea></label></section>
    <em class="err" id="pn-err"></em>
    <div class="pn-sticky"><button class="btn pn-save" type="submit">Saqlash</button>${pBtn("sysreset","Standart holatga qaytarish")}</div></form>`;
}
/* ----- akkauntlar va kelgan ulashishlar ----- */
const myInbox=()=>SHARES.filter(x=>x.to===ACC_ID);
const unread=()=>myInbox().filter(x=>!x.read).length;
function sendShares(ids,target,msg){ const t=Date.now(); ids.forEach((to,i)=>SHARES.unshift({id:"m"+t+"_"+i,from:ACC_ID,to,item:target,msg:String(msg||"").slice(0,120),ts:t,read:false})); SHARES=SHARES.slice(0,300); LS.set(K_SH,SHARES); }
function updBadge(){ const b=document.querySelector("[data-pn=user]"); if(!b) return; let sp=b.querySelector(".pn-badge"); const n=unread(); if(n){ if(!sp){ sp=document.createElement("span"); sp.className="pn-badge"; sp.setAttribute("aria-label","O'qilmagan ulashishlar"); b.appendChild(sp); } sp.textContent=n>9?"9+":String(n); } else if(sp) sp.remove(); }
function markRead(){ let ch=false; SHARES.forEach(x=>{ if(x.to===ACC_ID&&!x.read){ x.read=true; ch=true; } }); if(ch) LS.set(K_SH,SHARES); updBadge(); }
function timeAgo(ts){ const m=Math.max(0,Math.round((Date.now()-ts)/60000)); if(m<1) return "hozirgina"; if(m<60) return m+" daqiqa oldin"; const h=Math.round(m/60); if(h<24) return h+" soat oldin"; return Math.round(h/24)+" kun oldin"; }
const itemOf=id=>byId(id)||places.find(p=>p.id===id);
function shAccHtml(){
  const o=ACCS.filter(a=>a.id!==ACC_ID); if(!o.length) return "";
  return `<div class="sh-sec"><div class="sh-t">Akkauntga yuborish${ACC_ID!=="guest"?` <small>(siz: ${esc(accName(ACC_ID))})</small>`:""}</div><div class="sh-accs">${o.map(a=>`<label class="sh-ac"><input type="checkbox" value="${a.id}"><span class="ac-av" style="background:${accColor(a.id)}">${esc(a.name[0])}</span><span>${esc(a.name)}</span></label>`).join("")}</div><div class="sh-send"><input class="input" id="sh-msg" maxlength="120" placeholder="Xabar (ixtiyoriy)" aria-label="Xabar"><button type="button" class="btn btn-primary" data-sh="send">Yuborish</button></div></div>`;
}
function pInbox(){
  const list=myInbox();
  if(!list.length) return `<p class="muted">Hali sizga hech narsa ulashilmagan. Boshqa akkaunt xizmatni <b>Ulashish</b> orqali sizga yuborsa, shu yerda ko'rinadi.</p>`;
  return `<div class="pn-bar"><span class="muted">${list.length} ta xabar</span>${pBtn("inbox-clear","Hammasini tozalash","","danger")}</div><ul class="pn-list">${list.map(x=>{ const it=itemOf(x.item), nm=it?esc(it.name):"(o'chirilgan)"; return `<li class="pn-row${x.read?"":" pn-unread"}"><span class="ac-av" style="background:${accColor(x.from)}">${esc(accName(x.from)[0])}</span><div class="pn-rm"><b>${nm}</b><small>${esc(accName(x.from))} yubordi · ${timeAgo(x.ts)}${x.msg?" · «"+esc(x.msg)+"»":""}</small></div><div class="pn-ra">${it?pBtn("inbox-open","Ochish",`data-id="${esc(x.item)}"`,"btn-primary"):""}${pBtn("inbox-del","O'chirish",`data-id="${x.id}"`,"danger")}</div></li>`; }).join("")}</ul>`;
}
function pAccounts(){
  return `<ul class="pn-list">${ACCS.map(a=>`<li class="pn-row"><span class="ac-av" style="background:${accColor(a.id)}">${esc(a.name[0])}</span><div class="pn-rm"><b>${esc(a.name)}${a.id===ACC_ID?' <span class="pill open">hozirgi</span>':""}</b><small>${a.id==="guest"?"Asosiy akkaunt":"Demo akkaunt"}</small></div><div class="pn-ra">${a.id===ACC_ID?"":pBtn("acc-login","Kirish",`data-id="${a.id}"`,"btn-primary")}${(a.id==="guest"||a.id===ACC_ID)?"":pBtn("acc-del","O'chirish",`data-id="${a.id}"`,"danger")}</div></li>`).join("")}</ul>
  <form class="pn-form" data-f="newacc" style="margin-top:16px"><h4 class="pn-h4">Yangi akkaunt qo'shish</h4><label>Ism<input class="input" id="pn-accname" maxlength="24" placeholder="Masalan, Bobur"></label><em class="err" id="pn-err"></em><div><button class="btn btn-primary" type="submit">Qo'shish</button></div>
  <p class="muted pn-hint">Demo: akkauntlar shu brauzerda saqlanadi, parol yo'q. Akkaunt almashtirilsa, saralanganlar va kelgan ulashishlar ham o'zgaradi.</p></form>`;
}
function pPersist(){ LSX.set(K_ADD,A_ADD); LSX.set(K_EDIT,A_EDIT); LSX.set(K_DEL,A_DEL); LSX.set(K_HID,A_HID); }
function pRefreshSite(){ try{ if(!vDetail.hidden&&state.sel&&!byId(state.sel.id)&&state.sel.kind==="service") showList(); render(); }catch(e){} }
function pConfirm(o,onOk){
  const prev=document.activeElement, d=document.createElement("div"); d.className="pn-cf"; d.setAttribute("role","alertdialog"); d.setAttribute("aria-modal","true");
  d.innerHTML='<div class="pn-cfbox"><div class="pn-cfico" aria-hidden="true">!</div><h3></h3><p></p><div class="pn-cfa"><button type="button" class="btn" data-c="no">Bekor qilish</button><button type="button" class="btn pn-cfok" data-c="ok"></button></div></div>';
  d.querySelector("h3").textContent=o.title; d.querySelector("p").textContent=o.text; d.querySelector(".pn-cfok").textContent=o.ok||"Tasdiqlash";
  const key=e=>{ if(e.key==="Escape"){ e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  const close=()=>{ d.remove(); window.removeEventListener("keydown",key,true); if(prev&&prev.focus){ try{ prev.focus({preventScroll:true}); }catch(e){} } };
  d.addEventListener("click",e=>{ const b=e.target.closest("[data-c]"); if(b){ const ok=b.dataset.c==="ok"; close(); if(ok) onOk(); } else if(e.target===d) close(); });
  window.addEventListener("keydown",key,true); document.body.appendChild(d); d.querySelector('[data-c="no"]').focus();
}
let pArmT=0; const pArm=v=>{ PARM=v; clearTimeout(pArmT); pArmT=setTimeout(()=>{ PARM=0; if(PN&&!PN.hidden) pRenderBody(); },4000); };

function pClick(e){
  if(e.target===PN||e.target.closest(".pn-x")){ pClose(); return; }
  const el=e.target.closest("[data-pa]"); if(!el) return; const a=el.dataset.pa, id=el.dataset.id;
  if(a==="tab"){ PTAB=el.dataset.k; PEDIT=null; PLIM=40; PSRCH=""; PONLY=false; PARM=0; pRender(); if(PTAB==="inbox") markRead(); return; }
  if(a==="open"){ pClose(true); try{ if(/^#(kabinet|admin)$/.test(location.hash)) history.replaceState(null,"",location.pathname+location.search); }catch(_){} const s=byId(id); if(s&&s.region&&state.region&&state.region!==s.region){ state.region=s.region; selectRegion(regionById(s.region)); render(); } openService(id); return; }
  if(a==="unfav"){ toggleFav(id); pRenderBody(); return; }
  if(a==="delmine"){ const list=myReviews[id]||[], i=+el.dataset.i, r=list[i], s=byId(id); if(r&&s){ list.splice(i,1); if(!list.length) delete myReviews[id]; LS.set(STORE_REV,myReviews); const k=s.reviews.findIndex(x=>x.ts===r.ts&&x.text===r.text); if(k>=0) s.reviews.splice(k,1); dropRating(s,r); toast("Sharh o'chirildi"); pRefreshSite(); pRenderBody(); } return; }
  if(a==="clearme"){ pConfirm({title:"Ma'lumotlarni tozalash",text:"Ismingiz, saralanganlar va ko'rilganlar ro'yxati shu brauzerdan o'chiriladi.",ok:"Ha, tozalash"},()=>{ FAV.clear(); try{ localStorage.removeItem(FAV_KEY); localStorage.removeItem(K_PROF); localStorage.removeItem(K_RECENT); }catch(_){} PROF={name:""}; RECENT=[]; toast("Ma'lumotlar tozalandi"); renderCats(); pRenderBody(); }); return; }
  if(a==="acc-login"){ try{ localStorage.setItem(ACC_KEY,id); }catch(_){} try{ history.replaceState(null,"",location.pathname+location.search+"#kabinet"); }catch(_){} location.reload(); return; }
  if(a==="acc-del"){ pConfirm({title:"Akkauntni o'chirish",text:"«"+accName(id)+"» akkaunti va unga tegishli ulashishlar o'chiriladi.",ok:"Ha, o'chirish"},()=>{ ACCS=ACCS.filter(x=>x.id!==id); LS.set(ACCS_KEY,ACCS); SHARES=SHARES.filter(x=>x.to!==id&&x.from!==id); LS.set(K_SH,SHARES); try{ ["ns_fav_","ns_profile_","ns_recent_","ns_recent_q_"].forEach(p=>localStorage.removeItem(p+id)); }catch(_){} toast("Akkaunt o'chirildi"); pRenderBody(); }); return; }
  if(a==="inbox-open"){ pClose(true); try{ if(/^#(kabinet|admin)$/.test(location.hash)) history.replaceState(null,"",location.pathname+location.search); }catch(_){} location.hash="#s-"+id; return; }
  if(a==="inbox-del"){ SHARES=SHARES.filter(x=>x.id!==id); LS.set(K_SH,SHARES); updBadge(); pRenderBody(); return; }
  if(a==="inbox-clear"){ pConfirm({title:"Xabarlarni tozalash",text:"Sizga kelgan barcha ulashishlar o'chiriladi.",ok:"Ha, tozalash"},()=>{ SHARES=SHARES.filter(x=>x.to!==ACC_ID); LS.set(K_SH,SHARES); updBadge(); pRenderBody(); }); return; }
  if(a==="rep-ok"){ const r=REPORTS.find(x=>x.id===id); if(r){ r.status="resolved"; LS.set(K_REP,REPORTS); } pRender(); return; }
  if(a==="rep-del"){ REPORTS=REPORTS.filter(x=>x.id!==id); LS.set(K_REP,REPORTS); pRender(); return; }
  if(a==="rep-clear"){ REPORTS=REPORTS.filter(x=>x.status==="new"); LS.set(K_REP,REPORTS); pRender(); return; }
  if(a==="rep-open"){ pClose(true); try{ if(/^#(kabinet|admin)$/.test(location.hash)) history.replaceState(null,"",location.pathname+location.search); }catch(_){} location.hash="#s-"+id; return; }
  if(a==="note-del"){ delete NOTES[id]; LS.set(K_NOTES,NOTES); pRenderBody(); return; }
  if(a==="usecenter"||a==="useuser"){ const p=a==="usecenter"?{x:view.x+view.w/2,y:view.y+view.h/2}:state.user, ll=toLatLng(p.x,p.y); PN.querySelector("#f-lat").value=ll.lat.toFixed(5); PN.querySelector("#f-lng").value=ll.lng.toFixed(5); const rg=regionAt(p); if(rg&&PN.querySelector("#f-region")) PN.querySelector("#f-region").value=rg.id; if(!PN.querySelector("#f-district").value) PN.querySelector("#f-district").value=nearestDistrict(Math.round(p.x),Math.round(p.y)); toast(a==="usecenter"?"Xarita markazi olindi":"Sizning nuqtangiz olindi"); pPreview(); return; }
  if(a==="addprice"){ PN.querySelector("#f-prices").insertAdjacentHTML("beforeend",pPriceRow()); const r=PN.querySelectorAll(".pn-pn"); r[r.length-1].focus(); return; }
  if(a==="delprice"){ const row=el.closest(".pn-price"), box=row.parentElement; if(box.children.length>1) row.remove(); else row.querySelectorAll("input").forEach(i=>i.value=""); return; }
  if(a==="new"){ PEDIT="new"; pRenderBody(); PN.querySelector(".pn-body").scrollTop=0; return; }
  if(a==="edit"){ PEDIT=id; pRenderBody(); PN.querySelector(".pn-body").scrollTop=0; return; }
  if(a==="cancel"){ PEDIT=null; pRenderBody(); return; }
  if(a==="more"){ PLIM+=40; pRenderBody(); return; }
  if(a==="del"){ const s0=byId(id); pConfirm({title:"Xizmatni o'chirish",text:"«"+(s0?s0.name:"")+"» xizmati o'chiriladi.",ok:"Ha, o'chirish"},()=>{ const s=byId(id); if(s){ const ai=A_ADD.findIndex(x=>x.id===id); if(ai>=0) A_ADD.splice(ai,1); else A_DEL.push(id); delete A_EDIT[id]; services.splice(services.indexOf(s),1); FAV.delete(id); pPersist(); toast("Xizmat o'chirildi"); pRefreshSite(); } pRenderBody(); }); return; }
  if(a==="hide"){ const sig=el.dataset.sig, sid=sig.split("|")[0], s=byId(sid); if(s){ const i=s.reviews.findIndex(r=>revSig(sid,r)===sig); if(i>=0){ const r=s.reviews[i]; dropRating(s,r); s.reviews.splice(i,1); A_HID.push(sig); pPersist(); toast("Sharh o'chirildi"); pRefreshSite(); } } pRenderBody(); return; }
  if(a==="sysreset"){ SYS=Object.assign({},SYS_DEF); LS.set(SYS_KEY,SYS); state.sort=SYS.sort; state.radius=SYS.radius; state.openNow=SYS.openNow; { const so=$("#sort"); if(so) so.value=state.sort; const on=$("#openNow"); if(on) on.checked=false; try{ setPressed($("#segRadius"),0); }catch(_){} } applySys(); toast("Standart sozlamalar qaytarildi"); pRenderBody(); return; }
  if(a==="factory"){ pConfirm({title:"Zavod holiga qaytarish",text:"Barcha sozlamalar, saralanganlar, sharhlar va admin o'zgarishlari shu brauzerdan o'chiriladi. Buni qaytarib bo'lmaydi.",ok:"Ha, qaytarish"},()=>{ try{ Object.keys(localStorage).filter(k=>/^(ns_|nearby-proto)/.test(k)).forEach(k=>localStorage.removeItem(k)); sessionStorage.clear(); }catch(_){} toast("Tizim zavod holiga qaytarildi. Sahifa yangilanadi"); setTimeout(()=>location.reload(),700); }); return; }
  if(a==="logout"){ try{ sessionStorage.removeItem("ns_admin_ok"); }catch(_){} PTAB="stats"; applySys(); pRender(); return; }
  if(a==="reset"){ pConfirm({title:"Admin o'zgarishlarini bekor qilish",text:"Qo'shilgan, tahrirlangan va o'chirilgan xizmatlar hamda o'chirilgan sharhlar asl holatiga qaytadi.",ok:"Ha, bekor qilish"},()=>{ for(const k of [K_ADD,K_EDIT,K_DEL,K_HID]) try{ localStorage.removeItem(k); }catch(_){} toast("Admin o'zgarishlari bekor qilindi. Sahifa yangilanadi"); setTimeout(()=>location.reload(),700); }); return; }
  if(a==="export"){ const txt=JSON.stringify({settings:SYS,added:A_ADD,edited:A_EDIT,deleted:A_DEL,hiddenReviews:A_HID}); copyText(txt); return; }
}
function pSubmit(e){
  const f=e.target.closest("form[data-f]"); if(!f) return; e.preventDefault(); const kind=f.dataset.f, err=PN.querySelector("#pn-err");
  const fail=m=>{ if(err) err.textContent=m; };
  if(kind==="newacc"){ const nm=PN.querySelector("#pn-accname").value.trim(); if(nm.length<2) return fail("Ism kamida 2 belgi bo'lsin"); if(ACCS.length>=12) return fail("Akkauntlar soni 12 tadan oshmasin"); if(ACCS.some(a=>a.name.toLowerCase()===nm.toLowerCase())) return fail("Bunday ismli akkaunt bor");
    let id=nm.toLowerCase().replace(/[^a-z0-9]+/g,"")||"user", base=id, n=1; while(accById(id)) id=base+(++n); ACCS.push({id,name:nm}); LS.set(ACCS_KEY,ACCS); toast("Akkaunt qo'shildi"); pRenderBody(); return; }
  if(kind==="profile"){ PROF.name=PN.querySelector("#pn-name").value.trim().slice(0,40); LSX.set(K_PROF,PROF); toast("Saqlandi"); return; }
  if(kind==="login"){ if(PN.querySelector("#pn-pass").value===pPass()){ try{ sessionStorage.setItem("ns_admin_ok","1"); }catch(_){} PTAB="stats"; applySys(); pRender(); } else fail("Parol noto'g'ri"); return; }
  if(kind==="pass"){ const v=PN.querySelector("#pn-newpass").value; if(v.length<6){ fail("Kamida 6 belgi kiriting"); return; } LSX.set(K_PASS,v); toast("Parol o'zgartirildi"); PN.querySelector("#pn-newpass").value=""; return; }
  if(kind==="sys"){
    const g=id=>PN.querySelector("#"+id), name=g("sys-name").value.trim();
    if(name.length<2) return fail("Sayt nomi kamida 2 belgi bo'lsin");
    SYS=Object.assign({},SYS_DEF,{name,sub:g("sys-sub").value.trim(),lang:g("sys-lang").value,theme:g("sys-theme").value,sort:g("sys-sort").value,radius:+g("sys-radius").value,openNow:g("sys-open").checked,
      fReviews:g("sys-reviews").checked,fFav:g("sys-fav").checked,fShare:g("sys-share").checked,fGallery:g("sys-gallery").checked,fPhone:g("sys-phone").checked,fKabinet:g("sys-kab").checked,fCompare:g("sys-cmp").checked,fRoute:g("sys-rt").checked,fReport:g("sys-rep").checked,
      annOn:g("sys-ann").checked,annText:g("sys-anntext").value.trim(),annKind:g("sys-annkind").value,maint:g("sys-maint").checked,maintText:g("sys-mainttext").value.trim()||SYS_DEF.maintText});
    if(SYS.annOn&&!SYS.annText) return fail("E'lon yoqilgan, lekin matni bo'sh");
    LS.set(SYS_KEY,SYS); applySys(); toast("Sozlamalar saqlandi"); pRenderBody(); return;
  }
  if(kind==="svc"){
    const g=id=>PN.querySelector("#"+id), name=g("f-name").value.trim(), lat=parseFloat(g("f-lat").value.replace(",",".")), lng=parseFloat(g("f-lng").value.replace(",","."));
    if(name.length<2) return fail("Nomi kamida 2 belgi bo'lsin");
    if(!(lat>=37&&lat<=46)||!(lng>=55&&lng<=74)) return fail("Koordinata O'zbekiston ichida bo'lsin (lat 37–46, lng 55–74)");
    const h24=g("f-h24").checked, pr=[...PN.querySelectorAll(".pn-price")].map(r=>[r.querySelector(".pn-pn").value.trim(),parseInt(String(r.querySelector(".pn-pp").value).replace(/\D/g,""),10)]).filter(x=>x[0]&&x[1]>0), catEl=PN.querySelector('input[name="f-catr"]:checked'), ch={name,cat:catEl?catEl.value:"barber",prices:pr,region:g("f-region").value,district:g("f-district").value.trim(),address:g("f-address").value.trim(),phone:g("f-phone").value.trim(),desc:g("f-desc").value.trim()};
    if(h24){ ch.h24=true; } else { ch.h24=false; ch.open=g("f-open").value||"09:00"; ch.close=g("f-close").value||"18:00"; }
    const id=f.dataset.id, s=id?byId(id):null, w=ll2w(lng,lat);
    if(s){ const old=toLatLng(s.x,s.y); if(old.lat.toFixed(5)!==lat.toFixed(5)||old.lng.toFixed(5)!==lng.toFixed(5)){ ch.x=w.x; ch.y=w.y; } Object.assign(s,ch);
      const ai=A_ADD.findIndex(x=>x.id===id); if(ai>=0) Object.assign(A_ADD[ai],ch); else A_EDIT[id]=Object.assign(A_EDIT[id]||{},ch); toast("Xizmat yangilandi"); }
    else { const nid="a"+(A_ADD.reduce((m,x)=>Math.max(m,+x.id.slice(1)||0),0)+1); const n=Object.assign({id:nid,x:w.x,y:w.y,days:ALL,rating:0,count:0,prices:[],dist:[0,0,0,0,0],reviews:[]},ch); if(!n.district) n.district=nearestDistrict(n.x,n.y); if(!n.address) n.address=addressFor(n.x,n.y); A_ADD.push(n); services.push(n); toast("Yangi xizmat qo'shildi"); }
    pPersist(); PEDIT=null; pRefreshSite(); pRenderBody(); return;
  }
}
function pHeaderButtons(){
  const tb=document.getElementById("themeBtn"); if(!tb||document.querySelector("[data-pn]")) return;
  const mk=(k,label,path)=>{ const b=document.createElement("button"); b.type="button"; b.className="btn pn-btn"; b.dataset.pn=k; b.setAttribute("aria-label",label);
    b.innerHTML='<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg><span class="pn-l">'+label+'</span>'; return b; };
  tb.insertAdjacentElement("beforebegin",mk("user",ACC_ID==="guest"?"Kabinet":accName(ACC_ID),'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>'));
}
document.addEventListener("click",e=>{ const b=e.target.closest("[data-pn]"); if(b) pOpen(b.dataset.pn); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&PN&&!PN.hidden){ e.preventDefault(); e.stopImmediatePropagation(); pClose(); } },true);
function pRoute(){ const h=location.hash; if(h==="#kabinet") pOpen("user",true); else if(h==="#admin") pOpen("admin",true); else if(PN&&!PN.hidden) pClose(true); }
addEventListener("popstate",pRoute); addEventListener("hashchange",pRoute);
pHeaderButtons(); updBadge();
/* Admin paneliga yashirin kirish: logotipni 3 soniyada 5 marta bosing, Ctrl/Cmd+Shift+A yoki #admin havolasi */
{ let clicks=[];
  document.addEventListener("click",e=>{ if(!e.target.closest(".brand .mk")) return; const t=Date.now(); clicks=clicks.filter(x=>t-x<3000); clicks.push(t); if(clicks.length>=5){ clicks=[]; pOpen("admin"); } });
  document.addEventListener("keydown",e=>{ if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==="A"||e.key==="a")){ e.preventDefault(); pOpen("admin"); } });
}
/* Tizim sozlamalari standart qiymatlari */
state.sort=["dist","rating","reviews"].includes(SYS.sort)?SYS.sort:"dist"; state.radius=[0,1,5,10].includes(+SYS.radius)?+SYS.radius:0; state.openNow=!!SYS.openNow;
{ const so=$("#sort"); if(so) so.value=state.sort; const on=$("#openNow"); if(on) on.checked=state.openNow; try{ setPressed($("#segRadius"),state.radius); }catch(e){} }
applySys();
/* ===== Qidiruv takliflari va oxirgi qidiruvlar ===== */
const K_QS="ns_recent_q"+ACC_SUF; let RQ=LS.get(K_QS,[]);
const qBox=$("#q"), qWrap=qBox.closest(".search"), sg=document.createElement("div");
sg.className="sugg"; sg.id="sugg"; sg.setAttribute("role","listbox"); sg.setAttribute("aria-label","Qidiruv takliflari"); sg.hidden=true; qWrap.appendChild(sg);
qBox.setAttribute("role","combobox"); qBox.setAttribute("aria-expanded","false"); qBox.setAttribute("aria-controls","sugg"); qBox.setAttribute("aria-autocomplete","list");
let sgItems=[], sgIdx=-1;
function rqAdd(t){ t=String(t||"").trim(); if(t.length<2) return; RQ=[t,...RQ.filter(x=>x.toLowerCase()!==t.toLowerCase())].slice(0,6); LS.set(K_QS,RQ); }
function sgHide(){ sg.hidden=true; qBox.setAttribute("aria-expanded","false"); sgIdx=-1; qBox.removeAttribute("aria-activedescendant"); }
function sgMark(){ sg.querySelectorAll(".sg-i").forEach((el,i)=>{ const on=i===sgIdx; el.setAttribute("aria-selected",String(on)); if(on){ qBox.setAttribute("aria-activedescendant",el.id); el.scrollIntoView({block:"nearest"}); } }); if(sgIdx<0) qBox.removeAttribute("aria-activedescendant"); }
function sgShow(){
  const nq=norm(qBox.value), items=[]; let html="";
  if(!nq){
    html='<div class="sg-h"><span>Tez tanlov: hozir ochiq, eng yaqin</span></div><div class="sg-q">'+CAT_KEYS.map(k=>`<button type="button" class="sg-qb" data-q="${k}"><span class="cico" style="color:${CATS[k].color}">${ic(k)}</span>${esc(CATS[k].label)}</button>`).join("")+'</div>';
    if(RQ.length){ RQ.forEach(t=>items.push({k:"recent",t})); html+='<div class="sg-h"><span>Oxirgi qidiruvlar</span><button type="button" data-sg-clear="1">Tozalash</button></div>'; }
  } else {
    CAT_KEYS.forEach(k=>{ if(norm(CATS[k].label).includes(nq)) items.push({k:"cat",cat:k,t:CATS[k].label}); });
    services.filter(s=>matches(s,nq)).map(s=>({s,d:gdist(s,state.user)})).sort((a,b)=>a.d-b.d).slice(0,6).forEach(({s,d})=>items.push({k:"svc",s,d}));
  }
  sgItems=items; sgIdx=-1;
  if(!items.length&&nq){ html+='<div class="sg-none">Hech narsa topilmadi</div>'; }
  html+=items.map((it,i)=>{
    const id='sg-'+i;
    if(it.k==="recent") return `<div class="sg-i" role="option" id="${id}" data-i="${i}"><span class="sg-ic">↺</span><span class="sg-t">${esc(it.t)}</span><button type="button" class="sg-x" data-rx="${i}" aria-label="Olib tashlash">×</button></div>`;
    if(it.k==="cat") return `<div class="sg-i" role="option" id="${id}" data-i="${i}"><span class="sg-ic" style="background:${CATS[it.cat].color}">${ic(it.cat)}</span><span class="sg-t">Toifa: <b>${esc(it.t)}</b></span></div>`;
    const s=it.s, c=CATS[s.cat];
    return `<div class="sg-i" role="option" id="${id}" data-i="${i}"><span class="sg-ic logo">${serviceLogo(s)}</span><span class="sg-t"><b>${esc(s.name)}</b><small>${c.label} · ${esc(s.district||"")}</small></span><span class="sg-d">${fmtKm(it.d)}</span></div>`;
  }).join("");
  sg.innerHTML=html; sg.hidden=false; qBox.setAttribute("aria-expanded","true");
}
function sgPick(i){
  const it=sgItems[i]; if(!it) return; sgHide();
  if(it.k==="recent"){ qBox.value=it.t; state.q=it.t; if(!vDetail.hidden){ vDetail.hidden=true; vList.hidden=false; state.sel=null; state.mark=null; } render(); rqAdd(it.t); return; }
  if(it.k==="cat"){ qBox.value=""; state.q=""; state.cat=it.cat; if(!vDetail.hidden) showList(); render(); return; }
  if(it.k==="svc"){ const s=it.s; rqAdd(s.name); qBox.value=""; state.q=""; if(s.region&&state.region&&state.region!==s.region){ state.region=s.region; selectRegion(regionById(s.region)); } render(); openService(s.id); qBox.blur(); }
}
qBox.addEventListener("focus",sgShow);
qBox.addEventListener("input",sgShow);
qBox.addEventListener("keydown",e=>{
  if(sg.hidden){ if(e.key==="ArrowDown"){ sgShow(); } return; }
  const n=sgItems.length;
  if(e.key==="ArrowDown"&&n){ e.preventDefault(); sgIdx=(sgIdx+1)%n; sgMark(); }
  else if(e.key==="ArrowUp"&&n){ e.preventDefault(); sgIdx=(sgIdx-1+n)%n; sgMark(); }
  else if(e.key==="Enter"){ if(sgIdx>=0){ e.preventDefault(); e.stopImmediatePropagation(); sgPick(sgIdx); } else { rqAdd(qBox.value); sgHide(); } }
  else if(e.key==="Escape"){ e.stopImmediatePropagation(); sgHide(); }
},true);
sg.addEventListener("mousedown",e=>{
  e.preventDefault();
  if(e.target.closest("[data-sg-clear]")){ RQ=[]; LS.set(K_QS,RQ); sgHide(); return; }
  const x=e.target.closest("[data-rx]"); if(x){ RQ.splice(+x.dataset.rx,1); LS.set(K_QS,RQ); sgShow(); return; }
  const qb=e.target.closest("[data-q]"); if(qb){ quickPick(qb.dataset.q); return; }
  const it=e.target.closest(".sg-i"); if(it) sgPick(+it.dataset.i);
});
document.addEventListener("click",e=>{ if(!e.target.closest(".search")) sgHide(); });
/* ===== Taqqoslash: 2-3 xizmatni yonma-yon solishtirish ===== */
const K_CMP="ns_cmp"; let CMP=LS.get(K_CMP,[]).filter(id=>byId(id)).slice(0,3);
function cmpLabel(id){ return CMP.includes(id)?"Taqqoslashda ✓":(CMP.length?"Taqqoslashga qo'shish ("+CMP.length+"/3)":"Taqqoslash"); }
function cmpSave(){
  LS.set(K_CMP,CMP); cmpBar();
  document.querySelectorAll('[data-act="cmp"]').forEach(b=>{ const on=CMP.includes(b.dataset.id); b.setAttribute("aria-pressed",String(on)); const t=b.querySelector(".ct"); if(t) t.textContent=cmpLabel(b.dataset.id); });
}
function cmpToggle(id){
  if(CMP.includes(id)){ CMP=CMP.filter(x=>x!==id); }
  else { if(CMP.length>=3){ toast("Eng ko'pi bilan 3 ta xizmatni taqqoslash mumkin"); return; } CMP.push(id); if(CMP.length===2) toast("Ikkinchi xizmat qo'shildi: pastdagi Taqqoslash tugmasini bosing"); }
  cmpSave();
}
function cmpBar(){
  let b=document.getElementById("cmpBar");
  if(!CMP.length||!SYS.fCompare){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement("div"); b.id="cmpBar"; b.className="cmp-bar"; b.setAttribute("role","region"); b.setAttribute("aria-label","Taqqoslash"); document.body.appendChild(b);
    b.addEventListener("click",e=>{ const a=e.target.closest("[data-cb]"); if(!a) return; const k=a.dataset.cb;
      if(k==="open") cmpOpen(); else if(k==="clear"){ CMP=[]; cmpSave(); } else if(k==="rm"){ CMP=CMP.filter(x=>x!==a.dataset.id); cmpSave(); } }); }
  const chips=CMP.map(id=>{ const s=byId(id); return s?`<span class="cmp-chip"><span>${esc(s.name)}</span><button type="button" data-cb="rm" data-id="${id}" aria-label="${esc(s.name)} ni olib tashlash">×</button></span>`:""; }).join("");
  b.innerHTML=`<span class="cmp-n">${CMP.length}/3</span><span class="cmp-chips">${chips}</span><button type="button" class="btn btn-primary sm" data-cb="open"${CMP.length<2?" disabled":""}>${CMP.length<2?"Yana 1 ta tanlang":"Taqqoslash"}</button><button type="button" class="btn sm" data-cb="clear" aria-label="Hammasini tozalash">×</button>`;
}
function cmpOpen(){
  document.querySelectorAll(".cmp-dlg:not(.rt-dlg)").forEach(x=>x.remove());
  const list=CMP.map(byId).filter(Boolean); if(list.length<2){ toast("Kamida 2 ta xizmat tanlang"); return; }
  const prev=document.activeElement, d=document.createElement("div"); d.className="pn-cf cmp-dlg"; d.setAttribute("role","dialog"); d.setAttribute("aria-modal","true"); d.setAttribute("aria-label","Xizmatlarni taqqoslash");
  const dist=list.map(s=>gdist(s,state.user)), avg=list.map(s=>s.prices&&s.prices.length?Math.round(s.prices.reduce((a,p)=>a+p[1],0)/s.prices.length):null);
  const rated=list.map(s=>s.count?s.rating:0), bestR=Math.max(...rated), bestD=Math.min(...dist), avgs=avg.filter(x=>x!=null), bestP=avgs.length>1?Math.min(...avgs):null;
  const iR=rated.indexOf(bestR), iD=dist.indexOf(bestD), iP=bestP!=null?avg.indexOf(bestP):-1;
  const rows=[
    ["Toifa",s=>esc(CATS[s.cat].label),true],
    ["Reyting",(s,i)=>s.count?`<b class="${rated[i]===bestR&&bestR>0?"cmp-best":""}">★ ${fmtR(s.rating)}</b> <small>(${s.count})</small>`:s.osm?"-":"Yangi"],
    ["Masofa",(s,i)=>`<b class="${dist[i]===bestD?"cmp-best":""}">${fmtKm(dist[i])}</b>`],
    ["Holati",s=>{ const st=status(s); return `<span class="pill ${stCls(st)}">${esc(st.text)}</span>`; }],
    ["Ish vaqti",s=>esc(hoursText(s))],
    ["O'rtacha narx",(s,i)=>avg[i]!=null?`<b class="${bestP!=null&&avg[i]===bestP?"cmp-best":""}">${fmtSum(avg[i])}</b>`:"-"],
    ["Tuman",s=>esc(s.district||"-")],
    ["Telefon",s=>esc(s.phone||"-")],
    ["Narxlar",s=>s.prices&&s.prices.length?s.prices.slice(0,3).map(([n,p])=>`<span>${esc(n)}</span>: <b>${fmtSum(p)}</b>`).join("<br>"):"-",true]
  ];
  const win=[iR>=0&&bestR>0?`★ Eng yuqori reyting: <b>${esc(list[iR].name)}</b>`:"",`⌖ Eng yaqin: <b>${esc(list[iD].name)}</b>`,iP>=0?`₸ Eng arzon (o'rtacha): <b>${esc(list[iP].name)}</b>`:""].filter(Boolean).map(x=>`<li>${x}</li>`).join("");
  const base=list[0].cat, sim=CMP.length<3?services.filter(s=>s.cat===base&&!CMP.includes(s.id)&&s.count>=5).map(s=>({s,d:gdist(s,state.user)})).sort((a,b)=>b.s.rating-a.s.rating||a.d-b.d).slice(0,3):[];
  const addRow=sim.length?`<div class="cmp-add-row"><span>Yana qo'shish:</span>${sim.map(({s,d})=>`<button type="button" class="cmp-sug" data-cm="add" data-id="${s.id}">+ ${esc(s.name)} <small>★ ${fmtR(s.rating)} · ${fmtKm(d)}</small></button>`).join("")}</div>`:"";
  d.innerHTML=`<div class="pn-cfbox cmp-box"><button type="button" class="sh-x" data-cm="x" aria-label="Yopish">×</button><h3>Taqqoslash</h3><ul class="cmp-win">${win}</ul>${addRow}<div class="cmp-scroll"><table class="cmp-t"><thead><tr><th></th>${list.map(s=>`<th><span class="cmp-logo">${serviceLogo(s)}</span><b>${esc(s.name)}</b><span class="cmp-btns"><button type="button" class="btn sm btn-primary" data-cm="open" data-id="${s.id}">Ochish</button><button type="button" class="btn sm" data-cm="route" data-id="${s.id}">Yo'nalish</button><button type="button" class="btn sm" data-cm="rt" data-id="${s.id}" aria-label="Marshrutga qo'shish">➕</button><button type="button" class="btn sm" data-cm="rm" data-id="${s.id}" aria-label="Olib tashlash">×</button></span></th>`).join("")}</tr></thead><tbody>${rows.map(([l,f,skip])=>{ const cells=list.map((s,i)=>f(s,i)); const same=!skip&&cells.every(c=>c.replace(/<[^>]*>/g,"")===cells[0].replace(/<[^>]*>/g,"")); return `<tr${same?' class="cmp-same"':""}><th scope="row">${l}</th>${cells.map(c=>`<td>${c}</td>`).join("")}</tr>`; }).join("")}</tbody></table></div><p class="sh-hint">Yashil: eng yaxshi ko'rsatkich. Xira qatorlar: hamma xizmatda bir xil.</p></div>`;
  const key=e=>{ if(e.key==="Escape"){ e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  const close=()=>{ d.remove(); window.removeEventListener("keydown",key,true); if(prev&&prev.focus){ try{ prev.focus({preventScroll:true}); }catch(e){} } };
  d.addEventListener("click",e=>{
    if(e.target===d||e.target.closest('[data-cm="x"]')){ close(); return; }
    const b=e.target.closest("[data-cm]"); if(!b) return; const id=b.dataset.id, k=b.dataset.cm;
    if(k==="add"){ if(CMP.length<3) CMP.push(id); cmpSave(); close(); cmpOpen(); return; }
    if(k==="rm"){ CMP=CMP.filter(x=>x!==id); cmpSave(); close(); if(CMP.length>=2) cmpOpen(); return; }
    if(k==="rt"){ rtToggle(id); toast(ROUTE.includes(id)?"Marshrutga qo'shildi":"Marshrutdan olib tashlandi"); return; }
    if(k==="open"||k==="route"){ close(); const s=byId(id); if(s&&s.region&&state.region&&state.region!==s.region){ state.region=s.region; selectRegion(regionById(s.region)); render(); } openService(id); if(k==="route"&&s) fitPoints([state.user,s],1.5); }
  });
  window.addEventListener("keydown",key,true); document.body.appendChild(d); d.querySelector('[data-cm="x"]').focus();
}
cmpBar();
/* ===== Marshrut rejasi: bir nechta joyga ketma-ket yo'l ===== */
const K_RT="ns_route"; let ROUTE=LS.get(K_RT,[]).filter(id=>itemOf(id)).slice(0,6), RT_SHOW=false, RT_MODE=LS.get("ns_route_mode","car");
function rtLeg(a,b){
  const d=gdist(a,b); let rt=null; try{ rt=getRoute(a,b); }catch(e){}
  if(rt&&!rt.far&&(rt.walk||rt.drive)) return {len:(rt.drive||rt.walk).len,walk:rt.walk?rt.walk.min:walkMin(d),car:rt.drive?rt.drive.min:driveMin(d),rt};
  return {len:d,walk:walkMin(d),car:driveMin(d),rt:null};
}
function rtPlan(){ const out=[]; let prev=state.user; for(const id of ROUTE){ const t=itemOf(id); if(!t) continue; out.push({id,t,L:rtLeg(prev,t)}); prev=t; } return out; }
function rtSave(){
  LS.set(K_RT,ROUTE); rtBar();
  document.querySelectorAll('[data-act="rt"]').forEach(b=>{ const on=ROUTE.includes(b.dataset.id); b.setAttribute("aria-pressed",String(on)); const t=b.querySelector(".rt"); if(t) t.textContent=on?"Marshrutda":"Marshrutga"; const ri=b.querySelector(".ri"); if(ri) ri.textContent=on?"\u2714":"\u2795"; });
  if(!ROUTE.length) RT_SHOW=false;
  try{ renderOverlays(); }catch(e){}
}
function rtToggle(id){
  if(ROUTE.includes(id)) ROUTE=ROUTE.filter(x=>x!==id);
  else { if(ROUTE.length>=6){ toast("Marshrutga eng ko'pi bilan 6 ta joy qo'shish mumkin"); return; } ROUTE.push(id); toast("Marshrutga qo'shildi: "+ROUTE.length+"-joy"); }
  rtSave();
}
function rtBar(){
  let b=document.getElementById("rtBar"), R=document.documentElement.classList;
  if(!ROUTE.length||!SYS.fRoute){ if(b) b.remove(); R.remove("has-rt"); return; }
  R.add("has-rt");
  if(!b){ b=document.createElement("div"); b.id="rtBar"; b.className="cmp-bar rt-bar"; b.setAttribute("role","region"); b.setAttribute("aria-label","Marshrut rejasi"); document.body.appendChild(b);
    b.addEventListener("click",e=>{ const a=e.target.closest("[data-rb]"); if(!a) return; if(a.dataset.rb==="open") rtOpen(); else if(a.dataset.rb==="clear"){ ROUTE=[]; rtSave(); } }); }
  b.innerHTML=`<span class="cmp-n rt-n">${ROUTE.length}</span><span class="cmp-names">Marshrut: ${ROUTE.map(id=>esc((itemOf(id)||{}).name||"")).join(" → ")}</span><button type="button" class="btn btn-primary sm" data-rb="open">Marshrut</button><button type="button" class="btn sm" data-rb="clear" aria-label="Tozalash">×</button>`;
}
function rtLinks(plan){
  const ll=o=>{ const p=toLatLng(o.x,o.y); return p.lat.toFixed(6)+","+p.lng.toFixed(6); };
  if(!plan.length) return {g:"",y:""};
  const mode=RT_MODE==="walk"?"walking":"driving", last=plan[plan.length-1].t, way=plan.slice(0,-1).map(p=>ll(p.t)).join("|");
  const g="https://www.google.com/maps/dir/?api=1&origin="+ll(state.user)+"&destination="+ll(last)+(way?"&waypoints="+encodeURIComponent(way):"")+"&travelmode="+mode;
  const y="https://yandex.com/maps/?rtext="+[ll(state.user),...plan.map(p=>ll(p.t))].join("~")+"&rtt="+(RT_MODE==="walk"?"pd":"auto");
  return {g,y};
}
function rtOpen(){
  document.querySelectorAll(".rt-dlg").forEach(x=>x.remove());
  const plan=rtPlan(); if(!plan.length){ toast("Marshrut bo'sh"); return; }
  const prev=document.activeElement, d=document.createElement("div"); d.className="pn-cf cmp-dlg rt-dlg"; d.setAttribute("role","dialog"); d.setAttribute("aria-modal","true"); d.setAttribute("aria-label","Marshrut rejasi");
  const km=m=>fmtKm(m), tot=plan.reduce((a,p)=>({len:a.len+p.L.len,walk:a.walk+p.L.walk,car:a.car+p.L.car}),{len:0,walk:0,car:0}), mode=RT_MODE==="walk"?"walk":"car", L=rtLinks(plan);
  const leg=p=>`${km(p.L.len)} · ~${fmtMin(p.L[mode])}`;
  d.innerHTML=`<div class="pn-cfbox cmp-box rt-box"><button type="button" class="sh-x" data-rt="x" aria-label="Yopish">×</button><h3>Marshrut rejasi</h3>
    <div class="rt-sum"><div><b>${km(tot.len)}</b><span>jami masofa</span></div><div><b>~${fmtMin(tot[mode])}</b><span>${mode==="walk"?"piyoda":"mashinada"}</span></div><div class="rt-mode" role="group" aria-label="Yurish usuli"><button type="button" data-rt="mode-car" aria-pressed="${mode==="car"}">Mashinada</button><button type="button" data-rt="mode-walk" aria-pressed="${mode==="walk"}">Piyoda</button></div></div>
    <ol class="rt-list"><li class="rt-start"><span class="rt-no">A</span><div class="rt-m"><b>${esc(state.user.label||"Siz turgan joy")}</b><small>Boshlanish nuqtasi</small></div></li>${plan.map((p,i)=>`<li><span class="rt-no">${i+1}</span><span class="rt-logo">${p.t.cat?serviceLogo(p.t):""}</span><div class="rt-m"><b>${esc(p.t.name)}</b><small>${leg(p)}</small></div><div class="rt-ops"><button type="button" class="btn sm" data-rt="up" data-i="${i}" aria-label="Yuqoriga"${i===0?" disabled":""}>↑</button><button type="button" class="btn sm" data-rt="down" data-i="${i}" aria-label="Pastga"${i===plan.length-1?" disabled":""}>↓</button><button type="button" class="btn sm" data-rt="rm" data-i="${i}" aria-label="Olib tashlash">×</button></div></li>`).join("")}</ol>
    <div class="rt-acts"><button type="button" class="btn btn-primary" data-rt="show">${RT_SHOW?"Xaritadan yashirish":"Xaritada ko'rsatish"}</button><button type="button" class="btn" data-rt="opt">Eng qisqa tartib</button></div>
    <div class="rt-acts"><a class="btn" href="${esc(L.g)}" target="_blank" rel="noopener noreferrer">Google Maps</a><a class="btn" href="${esc(L.y)}" target="_blank" rel="noopener noreferrer">Yandex Maps</a><button type="button" class="btn" data-rt="clear">Tozalash</button></div>
    <p class="sh-hint">Vaqt taxminiy: tirbandlik hisobga olinmagan. "Eng qisqa tartib" joylarni sizdan boshlab eng yaqinidan boshlab joylashtiradi.</p></div>`;
  const key=e=>{ if(e.key==="Escape"){ e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  const close=()=>{ d.remove(); window.removeEventListener("keydown",key,true); if(prev&&prev.focus){ try{ prev.focus({preventScroll:true}); }catch(e){} } };
  d.addEventListener("click",e=>{
    if(e.target===d||e.target.closest('[data-rt="x"]')){ close(); return; }
    const b=e.target.closest("[data-rt]"); if(!b) return; const a=b.dataset.rt, i=+b.dataset.i;
    if(a==="mode-car"||a==="mode-walk"){ RT_MODE=a==="mode-walk"?"walk":"car"; LS.set("ns_route_mode",RT_MODE); close(); rtOpen(); return; }
    if(a==="up"&&i>0){ [ROUTE[i-1],ROUTE[i]]=[ROUTE[i],ROUTE[i-1]]; rtSave(); close(); rtOpen(); return; }
    if(a==="down"&&i<ROUTE.length-1){ [ROUTE[i+1],ROUTE[i]]=[ROUTE[i],ROUTE[i+1]]; rtSave(); close(); rtOpen(); return; }
    if(a==="rm"){ ROUTE.splice(i,1); rtSave(); close(); if(ROUTE.length) rtOpen(); return; }
    if(a==="clear"){ ROUTE=[]; rtSave(); close(); return; }
    if(a==="opt"){ const left=ROUTE.map(id=>itemOf(id)).filter(Boolean), out=[]; let cur=state.user; while(left.length){ let bi=0; left.forEach((t,k)=>{ if(gdist(cur,t)<gdist(cur,left[bi])) bi=k; }); cur=left.splice(bi,1)[0]; out.push(cur.id); } ROUTE=out; rtSave(); toast("Joylar eng qisqa tartibda joylashtirildi"); close(); rtOpen(); return; }
    if(a==="show"){ RT_SHOW=!RT_SHOW; rtSave(); close(); if(RT_SHOW){ fitPoints([state.user,...plan.map(p=>p.t)],1.4); if(matchMedia("(max-width:860px)").matches){ try{ document.getElementById("mapwrap").scrollIntoView({behavior:"smooth",block:"start"}); }catch(_){} } } return; }
  });
  window.addEventListener("keydown",key,true); document.body.appendChild(d); d.querySelector('[data-rt="x"]').focus();
}
function rtDraw(){
  if(!RT_SHOW||!ROUTE.length||!SYS.fRoute) return;
  const pd=r=>"M"+r.pts.map(q=>Math.round(q[0])+","+Math.round(q[1])).join("L"); let path="", pins="", prev=state.user;
  ROUTE.forEach((id,i)=>{ const t=itemOf(id); if(!t) return; const L=rtLeg(prev,t), r=L.rt&&!L.rt.far?(L.rt.drive||L.rt.walk):null;
    path+=r?`<path class="route-case" d="${pd(r)}"/><path class="route-car" d="${pd(r)}"/>`:`<line class="route" x1="${prev.x}" y1="${prev.y}" x2="${t.x}" y2="${t.y}"/>`;
    pins+=`<g data-sx="${t.x}" data-sy="${t.y}" style="pointer-events:none"><circle class="rp-dot" r="13"/><text class="rp-n" y="4.500" text-anchor="middle">${i+1}</text></g>`; prev=t; });
  $("#gRoute").insertAdjacentHTML("beforeend",path); $("#gMark").insertAdjacentHTML("beforeend",pins);
}
{ const _ro=renderOverlays; renderOverlays=function(){ _ro(); rtDraw(); }; }
rtBar();
/* ===== Haftalik jadval, xato haqida xabar, sharhlarga "Foydali" ===== */
function weekHtml(s){
  if(s.noHours) return "";
  const today=(new Date().getDay()+6)%7;
  const rows=DAYS_FULL.map((n,i)=>{ const on=s.h24||(s.days||[]).includes(i), t=s.h24?"24 soat":on?`${s.open}–${s.close}`:"Yopiq"; return `<tr${i===today?' class="wk-today"':""}><th>${n[0].toUpperCase()+n.slice(1)}${i===today?" (bugun)":""}</th><td${on?"":' class="wk-off"'}>${t}</td></tr>`; }).join("");
  return `<details class="wk"><summary>Haftalik jadval</summary><table class="wk-t"><tbody>${rows}</tbody></table></details>`;
}
const K_VOTES="ns_votes", K_MYV="ns_myvotes"+ACC_SUF; let VOTES=LS.get(K_VOTES,{}), MYV=new Set(LS.get(K_MYV,[]));
const vcount=sig=>VOTES[sig]||0;
function voteBtn(sid,r){ const sig=revSig(sid,r), n=vcount(sig), on=MYV.has(sig); return `<button type="button" class="btn sm vote" data-act="vote" data-sig="${esc(sig)}" aria-pressed="${on}">👍 Foydali${n?` <span>${n}</span>`:""}</button>`; }
function sortRevs(s){ const arr=s.reviews.slice(); if(arr.some(r=>vcount(revSig(s.id,r))>0)) arr.sort((a,b)=>vcount(revSig(s.id,b))-vcount(revSig(s.id,a))); return arr; }
function toggleVote(btn){
  const sig=btn.dataset.sig;
  if(MYV.has(sig)){ MYV.delete(sig); VOTES[sig]=Math.max(0,(VOTES[sig]||1)-1); } else { MYV.add(sig); VOTES[sig]=(VOTES[sig]||0)+1; }
  LS.set(K_VOTES,VOTES); LS.set(K_MYV,[...MYV]);
  const n=vcount(sig); btn.setAttribute("aria-pressed",String(MYV.has(sig))); btn.innerHTML="👍 Foydali"+(n?` <span>${n}</span>`:"");
}
const K_REP="ns_reports"; let REPORTS=LS.get(K_REP,[]);
const REP_WHY=["Telefon raqami noto'g'ri","Manzil yoki joylashuv noto'g'ri","Ish vaqti noto'g'ri","Xizmat yopilgan yoki mavjud emas","Boshqa muammo"];
const repNew=()=>REPORTS.filter(x=>x.status==="new").length;
function reportOpen(id){
  const o=itemOf(id); if(!o) return;
  const prev=document.activeElement, d=document.createElement("div"); d.className="pn-cf rep-dlg"; d.setAttribute("role","dialog"); d.setAttribute("aria-modal","true"); d.setAttribute("aria-label","Xato haqida xabar");
  d.innerHTML=`<div class="pn-cfbox sh-box"><button type="button" class="sh-x" data-rp="x" aria-label="Yopish">×</button><h3>Xato haqida xabar</h3><p class="sh-name"></p>
    <label class="rp-l">Muammo turi<select class="input" id="rp-why">${REP_WHY.map(w=>`<option>${esc(w)}</option>`).join("")}</select></label>
    <label class="rp-l">Izoh (ixtiyoriy)<textarea class="input" id="rp-text" rows="3" maxlength="300" placeholder="To'g'ri ma'lumotni yozing"></textarea></label>
    <div class="pn-cfa"><button type="button" class="btn" data-rp="x">Bekor qilish</button><button type="button" class="btn btn-primary" data-rp="send">Yuborish</button></div><p class="sh-hint">Xabar admin paneliga tushadi.</p></div>`;
  d.querySelector(".sh-name").textContent=o.name;
  const key=e=>{ if(e.key==="Escape"){ e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  const close=()=>{ d.remove(); window.removeEventListener("keydown",key,true); if(prev&&prev.focus){ try{ prev.focus({preventScroll:true}); }catch(e){} } };
  d.addEventListener("click",e=>{
    if(e.target===d||e.target.closest('[data-rp="x"]')){ close(); return; }
    if(e.target.closest('[data-rp="send"]')){ REPORTS.unshift({id:"r"+Date.now(),item:id,why:d.querySelector("#rp-why").value,text:d.querySelector("#rp-text").value.trim().slice(0,300),from:ACC_ID,ts:Date.now(),status:"new"}); REPORTS=REPORTS.slice(0,200); LS.set(K_REP,REPORTS); toast("Xabar yuborildi. Rahmat!"); close(); }
  });
  window.addEventListener("keydown",key,true); document.body.appendChild(d); d.querySelector("#rp-why").focus();
}
function pRepList(){
  if(!REPORTS.length) return `<p class="muted">Hali xabar yo'q. Foydalanuvchilar xizmatdagi xatolar haqida shu yerga yozadi (xizmat tafsilotida <b>Xato haqida</b> tugmasi).</p>`;
  return `<div class="pn-bar"><span class="muted">${REPORTS.length} ta xabar · ${repNew()} tasi yangi</span>${pBtn("rep-clear","Hal qilinganlarni tozalash")}</div><ul class="pn-list">${REPORTS.map(x=>{ const it=itemOf(x.item); return `<li class="pn-row${x.status==="new"?" pn-unread":""}"><div class="pn-rm"><b>${it?esc(it.name):"(o'chirilgan)"}</b><small>${esc(x.why)}${x.text?": «"+esc(x.text)+"»":""} · ${esc(accName(x.from))} · ${timeAgo(x.ts)}</small></div><div class="pn-ra">${it?pBtn("rep-open","Saytda ko'rish",`data-id="${esc(x.item)}"`):""}${x.status==="new"?pBtn("rep-ok","Hal qilindi",`data-id="${x.id}"`,"btn-primary"):'<span class="pill open">hal qilindi</span>'}${pBtn("rep-del","O'chirish",`data-id="${x.id}"`,"danger")}</div></li>`; }).join("")}</ul>`;
}
/* ===== Siz uchun tavsiyalar, tez tanlov, shaxsiy eslatmalar, ko'rishlar hisobi ===== */
const K_NOTES="ns_notes"+ACC_SUF, K_VIEWS="ns_views"; let NOTES=LS.get(K_NOTES,{}), VIEWS=LS.get(K_VIEWS,{});
const noteBox=id=>`<section class="sec"><h3>Mening eslatmam <small class="muted">faqat sizga ko'rinadi</small></h3><textarea class="input note" data-note="${esc(id)}" rows="2" maxlength="300" placeholder="Masalan, narxni so'rash kerak">${esc(NOTES[id]||"")}</textarea></section>`;
let noteT=0;
document.addEventListener("input",e=>{
  const t=e.target; if(!(t.matches&&t.matches("textarea.note"))) return;
  const id=t.dataset.note, v=t.value; clearTimeout(noteT);
  noteT=setTimeout(()=>{ if(v.trim()) NOTES[id]=v.slice(0,300); else delete NOTES[id]; LS.set(K_NOTES,NOTES); },400);
});
function pNotes(){
  const ids=Object.keys(NOTES).filter(id=>NOTES[id]&&byId(id));
  if(!ids.length) return `<p class="muted">Hali eslatma yo'q. Xizmat tafsilotining pastidagi <b>Mening eslatmam</b> maydoniga yozing.</p>`;
  return `<ul class="pn-list">${ids.map(id=>{ const it=byId(id); return pRow(esc(it.name),esc(NOTES[id]),pBtn("open","Ochish",`data-id="${esc(id)}"`,"btn-primary")+pBtn("note-del","O'chirish",`data-id="${esc(id)}"`,"danger")); }).join("")}</ul>`;
}
function pRecs(){
  const hist=[...FAV,...RECENT].map(byId).filter(Boolean);
  if(!hist.length) return `<p class="muted">Tavsiyalar ko'rgan va saralagan xizmatlaringizga qarab chiqadi. Bir necha xizmatni oching yoki \u2665 bilan belgilang.</p>`;
  const w={}; hist.forEach(s=>{ w[s.cat]=(w[s.cat]||0)+1; }); const seen=new Set([...FAV,...RECENT]);
  const cand=services.filter(s=>!seen.has(s.id)&&w[s.cat]&&s.count>=5).map(s=>{ const d=gdist(s,state.user); return {s,d,sc:w[s.cat]*(s.rating||0)*Math.log(2+s.count)/(1+d/3000)}; }).sort((a,b)=>b.sc-a.sc).slice(0,8);
  if(!cand.length) return `<p class="muted">Hozircha mos tavsiya topilmadi.</p>`;
  const top=Object.entries(w).sort((a,b)=>b[1]-a[1])[0][0];
  return `<p class="muted">Ko'p ko'rgan toifangiz: <b>${esc(CATS[top].label)}</b>. Shunga o'xshash, yuqori baholangan va yaqin xizmatlar:</p><ul class="pn-list">${cand.map(({s,d})=>pRow(esc(s.name),`${esc(CATS[s.cat].label)} \u00b7 ${esc(s.district||"")} \u00b7 \u2605 ${fmtR(s.rating)} (${s.count}) \u00b7 ${fmtKm(d)}`,pBtn("open","Ochish",`data-id="${s.id}"`,"btn-primary"))).join("")}</ul>`;
}
function viewsStat(){
  const arr=Object.entries(VIEWS).map(([id,n])=>[byId(id),n]).filter(x=>x[0]).sort((a,b)=>b[1]-a[1]).slice(0,5);
  return `<h4 class="pn-h4">Eng ko'p ko'rilganlar <small class="muted">(shu brauzerda)</small></h4>`+(arr.length?`<ol class="pn-top">${arr.map(([s,n])=>`<li>${esc(s.name)} <small class="muted">${n} marta</small></li>`).join("")}</ol>`:`<p class="muted">Hali xizmat ochilmagan.</p>`);
}
function quickPick(k){
  sgHide(); qBox.value=""; state.q=""; state.cat=k; state.openNow=true; state.sort="dist";
  const so=$("#sort"); if(so) so.value="dist"; const on=$("#openNow"); if(on) on.checked=true;
  if(!vDetail.hidden) showList(); render();
  const l=filtered(false), nm=CATS[k].label.toLowerCase();
  toast(l.length?`Eng yaqin ochiq ${nm}: ${l[0].s.name}`:`Hozir ochiq ${nm} topilmadi`);
  if(l.length) fitPoints([state.user,l[0].s],1.6);
  qBox.blur();
}
/* oxirgi aniqlangan joy (30 kun ichida) bilan ochiladi */
{ const sv=LS.get("ns_loc",null);
  if(sv&&isFinite(sv.x)&&isFinite(sv.y)&&Date.now()-(+sv.t||0)<30*864e5&&!String(sv.label||"").startsWith("Taxminiy"))
    state.user={x:Math.round(sv.x),y:Math.round(sv.y),label:sv.label==="Mening joylashuvim"?"Oxirgi joylashuvingiz":String(sv.label||"Oxirgi joylashuvingiz"),acc:+sv.acc||0};
  else state.user={...ll2w(71.672,40.998),label:"Joylashuv aniqlanmoqda…",acc:0,pending:true}; }   // joy hali noma'lum: xarita Namangan markazidan boshlanadi
applyTheme();
drawBase(); drawCountry(); renderLayers(); renderOrigin();
const r0=svg.getBoundingClientRect(); pxW=Math.max(1,r0.width); pxH=Math.max(1,r0.height); sizeReal(); readColors();
// boshlang'ich ko'rinish: foydalanuvchining oxirgi joyi, bo'lmasa Namangan markazi
initPending=r0.width<50;
{ const w0=state.user.pending?clamp(pxW*5.5,3200,6500):W_MIN; setCenter(state.user.x,state.user.y+phoneShiftPx()*w0/(pxW||1),w0); }
{ const r0=userRegion(); state.region=r0.id; selectRegion(r0); }   // boshlanishda faqat foydalanuvchi turgan hudud
render();
if("ResizeObserver" in window) new ResizeObserver(measure).observe(svg); else addEventListener("resize",measure);
/* Kompyuterda panel va xarita orasidagi chegarani surib, panel enini o'zgartirish (tanlov eslab qolinadi; ikki marta bosish - standart) */
{ const app=document.querySelector(".app"), pn=document.getElementById("panel");
  if(app&&pn){
    const g=document.createElement("div"); g.className="pgrip"; g.tabIndex=0; g.setAttribute("role","separator"); g.setAttribute("aria-orientation","vertical"); g.setAttribute("aria-label","Panel enini o'zgartirish"); g.title="Panel enini o'zgartirish";
    app.appendChild(g);
    const KEY="ns_pw", wide=matchMedia("(min-width:861px)"), MIN=320;
    let want=+LS.get(KEY,0)||0;
    const max=()=>Math.max(MIN,Math.min(760,Math.round(app.clientWidth*.65)));
    const place=()=>{ if(!wide.matches) return; const w=pn.getBoundingClientRect().width; g.style.left=(pn.offsetLeft+pn.offsetWidth)+"px"; g.style.top=pn.offsetTop+"px"; g.style.height=pn.offsetHeight+"px"; g.setAttribute("aria-valuenow",String(Math.round(w))); };
    const apply=()=>{ if(want&&wide.matches) app.style.setProperty("--pw",clamp(want,MIN,max())+"px"); else app.style.removeProperty("--pw"); place(); };
    const save=()=>{ LS.set(KEY,want); };
    let drag=null;
    g.addEventListener("pointerdown",e=>{ if(e.button) return; drag={x:e.clientX,w:pn.offsetWidth}; try{ g.setPointerCapture(e.pointerId); }catch(_){} g.classList.add("on"); document.documentElement.classList.add("pgrip-drag"); e.preventDefault(); });
    g.addEventListener("pointermove",e=>{ if(!drag) return; want=Math.round(clamp(drag.w+e.clientX-drag.x,MIN,max())); apply(); });
    const end=()=>{ if(!drag) return; drag=null; g.classList.remove("on"); document.documentElement.classList.remove("pgrip-drag"); save(); };
    g.addEventListener("pointerup",end); g.addEventListener("pointercancel",end); g.addEventListener("lostpointercapture",end);
    g.addEventListener("dblclick",()=>{ want=0; save(); apply(); });
    g.addEventListener("keydown",e=>{ const d=e.key==="ArrowLeft"?-24:e.key==="ArrowRight"?24:0; if(!d) return; e.preventDefault(); want=clamp(pn.offsetWidth+d,MIN,max()); save(); apply(); });
    if("ResizeObserver" in window){ const ro=new ResizeObserver(place); ro.observe(pn); ro.observe(app); }
    addEventListener("resize",apply); wide.addEventListener("change",apply); apply();
  }
}
initI18n();
routeFromHash();
pRoute();
if(window.NS_ADMIN_ONLY){ document.documentElement.classList.add("admin-only"); pOpen("admin",true); }
/* sayt ochilishi bilan foydalanuvchining haqiqiy joyini aniqlash */
if(!window.NS_ADMIN_ONLY) setTimeout(()=>{ try{
  if(navigator.permissions&&navigator.permissions.query)
    navigator.permissions.query({name:"geolocation"}).then(p=>{ if(p.state==="denied"){ if(state.user.pending){ unknownLoc(); } toast("Joylashuv ruxsati o'chirilgan: shaharni tanlang yoki brauzerda ruxsat bering"); } else geolocate(true); }).catch(()=>geolocate(true));
  else geolocate(true);
}catch(e){} },700);
setTimeout(()=>idle(()=>{ try{
  startHw();   // shaharlararo yo'l grafi
  // foydalanuvchi turgan hududning ko'cha grafi (birinchi marshrut qotmasin)
  let area=null; for(const z of REAL_AREAS){ const bb=z.bbox; if(state.user.x>=bb[0]&&state.user.x<=bb[2]&&state.user.y>=bb[1]&&state.user.y<=bb[3]&&z.r.length&&(!area||(bb[2]-bb[0])*(bb[3]-bb[1])<(area.bbox[2]-area.bbox[0])*(area.bbox[3]-area.bbox[1]))) area=z; }
  if(area&&!area._g) stepGen(graphGen(area));
}catch(e){} }),2500);
})();
// telefon: pastdan tortib chiqariladigan panel (yashirin / peek / yarim / to'liq)
(function(){
  const mq=matchMedia("(max-width:860px)"), app=document.querySelector(".app"), panel=document.getElementById("panel");
  if(!app||!panel) return;
  const hd=document.createElement("div"); hd.className="sheet-h"; hd.setAttribute("role","button"); hd.setAttribute("aria-label","Panelni ochish yoki yopish"); hd.innerHTML="<i></i>"; panel.prepend(hd);
  let idx=2, cur=0;
  const HIDE=30;   // to'liq pastga surilganda faqat o'rtadagi chiziq qoladi
  const pts=()=>{ const H=app.clientHeight; return [HIDE,Math.min(250,H*.36),H*.52,H-6]; };
  function set(px,anim){ cur=px; const H=app.clientHeight; app.style.setProperty("--sh",Math.round(px)+"px"); if(!drag) app.style.setProperty("--mb",Math.round(px>H-40?pts()[2]:px)+"px"); panel.style.transition=anim?"height .28s cubic-bezier(.2,.8,.2,1)":"none"; app.dataset.snap=px>H-40?"full":px>H*.4?"half":px>HIDE+40?"peek":"hidden"; }
  function go(i){ idx=i; if(!i) panel.scrollTop=0; set(pts()[i],true); }
  function apply(){ if(mq.matches) go(idx); else { app.style.removeProperty("--sh"); app.style.removeProperty("--mb"); delete app.dataset.snap; panel.style.transition=""; } }
  let sy=0,sh=0,drag=false,moved=false;
  hd.addEventListener("pointerdown",e=>{ drag=true; moved=false; sy=e.clientY; sh=cur; try{hd.setPointerCapture(e.pointerId);}catch(_){} });
  hd.addEventListener("pointermove",e=>{ if(!drag) return; const dy=sy-e.clientY; if(Math.abs(dy)>4) moved=true; const H=app.clientHeight; set(Math.max(HIDE,Math.min(H-6,sh+dy)),false); });
  // chiziqni bosish: yashirin -> yarim; qolganida peek -> yarim -> to'liq. Yashirindan ozgina yuqoriga surilsa ham panel chiqadi.
  const end=e=>{ if(!drag) return; drag=false; if(!moved){ go(idx===0?2:idx%3+1); return; } const p=pts(), from=sh<=HIDE+4&&cur>HIDE+24?1:0; let b=from; p.forEach((v,i)=>{ if(i>=from&&Math.abs(v-cur)<Math.abs(p[b]-cur)) b=i; }); go(b); };
  hd.addEventListener("pointerup",end); hd.addEventListener("pointercancel",end);
  mq.addEventListener("change",apply); addEventListener("resize",()=>{ if(mq.matches) set(pts()[idx],false); });
  const vd=document.getElementById("viewDetail");
  if(vd) new MutationObserver(ms=>{ if(mq.matches&&!vd.hidden&&(idx===0||(idx===1&&ms.some(m=>m.type==="attributes")))) go(2); }).observe(vd,{attributes:true,attributeFilter:["hidden"],childList:true});
  const q=document.getElementById("q"); if(q) q.addEventListener("focus",()=>{ if(mq.matches&&idx<=1) go(2); });
  apply();
})();
