// Wealthline v9 — npm install recharts xlsx
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { AreaChart, Area,  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import * as XLSX from "xlsx";

// ─── SALARY DB ────────────────────────────────────────────────────────────────
const SALARY_DB = [
  { kw:["software engineer","developer","programmer","full stack","backend","frontend","devops","sre"], base:38000,peak:90000,sector:"Technology" },
  { kw:["data scientist","data analyst","data engineer","ml engineer","machine learning"], base:36000,peak:82000,sector:"Technology" },
  { kw:["product manager","product owner","scrum master"], base:42000,peak:95000,sector:"Technology" },
  { kw:["ux designer","ui designer","product designer","graphic designer","designer"], base:32000,peak:65000,sector:"Creative" },
  { kw:["it manager","cto","tech lead","engineering manager","head of engineering"], base:55000,peak:130000,sector:"Technology" },
  { kw:["accountant","bookkeeper","financial accountant"], base:34000,peak:70000,sector:"Finance" },
  { kw:["financial analyst","finance analyst","investment analyst"], base:38000,peak:85000,sector:"Finance" },
  { kw:["controller","financial controller"], base:45000,peak:92000,sector:"Finance" },
  { kw:["cfo","chief financial","finance director"], base:70000,peak:160000,sector:"Finance" },
  { kw:["financial advisor","wealth manager","financial planner"], base:38000,peak:90000,sector:"Finance" },
  { kw:["nurse","verpleegkundige","nursing"], base:30000,peak:52000,sector:"Healthcare" },
  { kw:["doctor","physician","gp","huisarts","specialist"], base:70000,peak:145000,sector:"Healthcare" },
  { kw:["physiotherapist","fysiotherapeut"], base:30000,peak:54000,sector:"Healthcare" },
  { kw:["psychologist","therapist","counselor","psychiatrist"], base:36000,peak:75000,sector:"Healthcare" },
  { kw:["dentist","tandarts"], base:55000,peak:110000,sector:"Healthcare" },
  { kw:["teacher","leraar","docent"], base:28000,peak:58000,sector:"Education" },
  { kw:["professor","lecturer","academic","researcher"], base:42000,peak:90000,sector:"Education" },
  { kw:["lawyer","advocaat","attorney","legal counsel"], base:45000,peak:120000,sector:"Legal" },
  { kw:["compliance officer","compliance manager"], base:42000,peak:85000,sector:"Legal" },
  { kw:["marketing manager","head of marketing","cmo"], base:38000,peak:90000,sector:"Marketing" },
  { kw:["content","copywriter","journalist","editor"], base:28000,peak:58000,sector:"Marketing" },
  { kw:["social media","digital marketer","seo","sem"], base:30000,peak:65000,sector:"Marketing" },
  { kw:["sales manager","head of sales","vp sales"], base:42000,peak:100000,sector:"Sales" },
  { kw:["account manager","account executive","business development"], base:32000,peak:75000,sector:"Sales" },
  { kw:["hr manager","human resources","head of hr","people manager"], base:38000,peak:80000,sector:"HR" },
  { kw:["recruiter","talent acquisition"], base:32000,peak:65000,sector:"HR" },
  { kw:["project manager","programme manager","pmo"], base:40000,peak:80000,sector:"Operations" },
  { kw:["operations manager","coo","operations director"], base:48000,peak:100000,sector:"Operations" },
  { kw:["supply chain","logistics","procurement"], base:34000,peak:68000,sector:"Operations" },
  { kw:["ceo","chief executive","managing director","general manager"], base:70000,peak:200000,sector:"Executive" },
  { kw:["civil engineer","mechanical engineer","electrical engineer"], base:36000,peak:75000,sector:"Engineering" },
  { kw:["architect","urban planner"], base:34000,peak:72000,sector:"Engineering" },
  { kw:["entrepreneur","founder","startup","freelance","zzp","consultant"], base:35000,peak:120000,sector:"Entrepreneurship" },
];
const CITY_MULT = {Amsterdam:1.13,Utrecht:1.09,"Den Haag":1.07,"The Hague":1.07,Rotterdam:1.05,Eindhoven:1.04,Haarlem:1.08,Leiden:1.06,Groningen:0.96,Tilburg:0.97,Breda:0.97,Arnhem:0.97,Nijmegen:0.97,Maastricht:0.98,Zwolle:0.97,Enschede:0.95,Almere:1.02};

function lookupSalary(jobTitle, yearsExp, city) {
  if (!jobTitle) return null;
  const lower = jobTitle.toLowerCase();
  let match = null, best = 0;
  for (const e of SALARY_DB) for (const k of e.kw)
    if ((lower.includes(k)||k.includes(lower)) && k.length>best) { best=k.length; match=e; }
  if (!match) return null;
  const t = Math.min(1, Math.max(0, Number(yearsExp)||0)/25);
  const raw = match.base+(match.peak-match.base)*Math.pow(t,0.55);
  const gross = Math.round(raw*(CITY_MULT[city]||1)/1000)*1000;
  return {gross, net:grossToNet(gross), sector:match.sector, rangeMin:match.base, rangeMax:match.peak};
}

// ─── DUTCH TAX 2025 ───────────────────────────────────────────────────────────
function grossToNet(g) {
  g=Number(g)||0; if(g<=0) return 0;
  const tax = g<=75518 ? g*0.3697 : 75518*0.3697+(g-75518)*0.495;
  let ahk = g<=24813?3068:g<=75518?Math.max(0,3068-(g-24813)*0.06095):0;
  let ak=0;
  if(g<=10741) ak=g*0.08;
  else if(g<=23201) ak=859+(g-10741)*0.29814;
  else if(g<=37691) ak=Math.min(5158,4574+(g-23201)*0.04);
  else if(g<=124935) ak=Math.max(0,5158-(g-37691)*0.0651);
  return Math.round(Math.max(0,g-tax+ahk+ak));
}

// Detailed tax breakdown
function taxBreakdown(g) {
  g=Number(g)||0;
  if(g<=0) return {gross:0,bracket1Tax:0,bracket2Tax:0,totalTax:0,ahk:0,ak:0,net:0,effectiveRate:0,bracket1Income:0,bracket2Income:0};
  const bracket1Income = Math.min(g, 75518);
  const bracket2Income = Math.max(0, g - 75518);
  const bracket1Tax = bracket1Income * 0.3697;
  const bracket2Tax = bracket2Income * 0.495;
  const totalTax = bracket1Tax + bracket2Tax;
  let ahk = g<=24813?3068:g<=75518?Math.max(0,3068-(g-24813)*0.06095):0;
  let ak=0;
  if(g<=10741) ak=g*0.08;
  else if(g<=23201) ak=859+(g-10741)*0.29814;
  else if(g<=37691) ak=Math.min(5158,4574+(g-23201)*0.04);
  else if(g<=124935) ak=Math.max(0,5158-(g-37691)*0.0651);
  const net = Math.round(Math.max(0, g - totalTax + ahk + ak));
  const effectiveRate = g > 0 ? ((g - net) / g * 100) : 0;
  return {gross:g, bracket1Income, bracket2Income, bracket1Tax:Math.round(bracket1Tax), bracket2Tax:Math.round(bracket2Tax), totalTax:Math.round(totalTax), ahk:Math.round(ahk), ak:Math.round(ak), net, effectiveRate:effectiveRate.toFixed(1)};
}

// ─── COST CATEGORIES ─────────────────────────────────────────────────────────
const COST_CATS = [
  {id:"housing",label:"Housing",icon:"🏠",color:"#c8a96e",dual:false,items:[
    {id:"rent",label:"Rent / Mortgage",hasEndDate:true},
    {id:"utilities",label:"Utilities"},
    {id:"homeIns",label:"Home insurance"},
    {id:"internet",label:"Internet & phone"},
    {id:"maint",label:"Maintenance"},
  ]},
  {id:"transport",label:"Transport",icon:"🚗",color:"#5b9bd5",dual:false,items:[
    {id:"carLease",label:"Car lease / loan"},
    {id:"fuel",label:"Fuel"},
    {id:"carIns",label:"Car insurance"},
    {id:"ov",label:"Public transport (OV)"},
    {id:"parking",label:"Parking & tolls"},
  ]},
  {id:"food",label:"Food & Groceries",icon:"🛒",color:"#52b788",dual:false,items:[
    {id:"groceries",label:"Supermarket"},
    {id:"dining",label:"Dining out"},
    {id:"delivery",label:"Food delivery"},
    {id:"coffee",label:"Coffee & snacks"},
  ]},
  {id:"health",label:"Health & Wellness",icon:"💊",color:"#e07070",dual:false,items:[
    {id:"healthIns",label:"Health insurance"},
    {id:"gym",label:"Gym & sport"},
    {id:"medical",label:"Medical / dental"},
    {id:"pharma",label:"Pharmacy"},
  ]},
  {id:"family",label:"Family & Kids",icon:"👨‍👩‍👧",color:"#9b8ed4",dual:false,
    showIf:p=>Number(p.dependents)>0||p.dependents==="4+",items:[
    {id:"childcare",label:"Childcare / daycare"},
    {id:"school",label:"School fees"},
    {id:"activities",label:"Kids activities"},
    {id:"kidsCloth",label:"Kids clothing"},
  ]},
  {id:"personal",label:"Personal",icon:"👤",color:"#f0a070",dual:true,items:[
    {id:"clothing",label:"Clothing & accessories"},
    {id:"grooming",label:"Hair & grooming"},
    {id:"subs",label:"Subscriptions"},
    {id:"gifts",label:"Gifts & occasions"},
    {id:"hobbies",label:"Hobbies & leisure"},
  ]},
  {id:"entertainment",label:"Entertainment & Travel",icon:"✈️",color:"#70c8c8",dual:true,items:[
    {id:"holidays",label:"Holidays & travel"},
    {id:"goingOut",label:"Going out & events"},
    {id:"culture",label:"Culture & experiences"},
  ]},
  {id:"financial",label:"Financial Obligations",icon:"📊",color:"#7b9edb",dual:true,items:[
    {id:"studentLoan",label:"Student loan repayment",hasEndDate:true},
    {id:"otherDebt",label:"Other debt",hasEndDate:true},
    {id:"pension",label:"Extra pension / investment"},
  ]},
];

function visCats(profile) {
  return COST_CATS.filter(c=>!c.showIf||c.showIf(profile));
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fmt = n=>n>=1e6?`€${(n/1e6).toFixed(1)}M`:n>=1000?`€${(n/1000).toFixed(0)}K`:`€${Math.round(Math.abs(n)).toLocaleString()}`;
const fmtFull = n=>`€${Math.round(n).toLocaleString()}`;
const fmtMo = ym=>{const[y,m]=ym.split("-");return`${MONTHS[Number(m)-1]} ${y}`;};
const mkym=(y,m)=>`${y}-${String(m).padStart(2,"0")}`;
const nowYM=()=>{const d=new Date();return mkym(d.getFullYear(),d.getMonth()+1);};
const nowYear=()=>new Date().getFullYear();
const uid=()=>Math.random().toString(36).slice(2,8);
function addMo(ym,n){let[y,m]=ym.split("-").map(Number);m+=n;while(m>12){m-=12;y++;}while(m<1){m+=12;y--;}return mkym(y,m);}

// Storage
const stor={
  get:async k=>{try{return await window.storage.get(k);}catch{return null;}},
  set:async(k,v)=>{try{return await window.storage.set(k,v);}catch{return null;}},
  list:async p=>{try{return await window.storage.list(p);}catch{return{keys:[]};}}
};

// ─── INITIAL STATES ───────────────────────────────────────────────────────────
const DATA_VERSION = "v9";
const STORAGE_PREFIX = "wl9:";

const initProfile=()=>({
  firstName:"",age:"",city:"",relationship:"",dependents:"0",
  hasPartner:false,partnerName:"",partnerAge:"",partnerJob:"",partnerYears:"",partnerType:"",
  jobTitle:"",yearsExp:"",employmentType:"",industry:"",
  goal:"",concern:"",confidence:"",
  grossIncome:"",netIncome:"",partnerGrossIncome:"",partnerNetIncome:"",
  retireAge:"65",apiKey:"",
  salarySource:null,partnerSalarySource:null,
});

// Budget categories — must sum to 100. Removed "buffer" per request.
const initBudget=()=>({
  categories:[
    {id:"savings",label:"Savings",pct:40,fixed:true,color:"#52b788"},
    {id:"personal",label:"Personal Spending",pct:30,fixed:false,color:"#f0a070"},
    {id:"family",label:"Family Spending",pct:30,fixed:false,color:"#9b8ed4"},
  ],
  savingsBalance:40000,
  savingsStartDate:nowYM(),
});

// baseCosts: {key: monthlyAmount} — single value per cost item
// yearOverrides: {year: {key: monthlyAmount}} — overrides for specific years
// endDates: {key: "YYYY-MM"}

function defaultBaseCosts(profile) {
  const city=profile.city||"";
  const tog=["Married","Living together"].includes(profile.relationship);
  const isAmst=["Amsterdam","Utrecht","Haarlem","Leiden"].includes(city);
  const deps=Number(profile.dependents)||0;
  const costs={};
  costs["housing__rent"]=isAmst?1600:1100;
  costs["housing__utilities"]=250;costs["housing__homeIns"]=30;costs["housing__internet"]=60;costs["housing__maint"]=80;
  costs["transport__fuel"]=120;costs["transport__carIns"]=100;costs["transport__ov"]=tog?80:120;
  costs["food__groceries"]=tog?500:350;costs["food__dining"]=isAmst?200:140;costs["food__delivery"]=80;costs["food__coffee"]=60;
  costs["health__healthIns"]=165;costs["health__gym"]=45;costs["health__medical"]=30;costs["health__pharma"]=20;
  if(deps>0){costs["family__childcare"]=deps*1200;costs["family__school"]=deps*60;costs["family__activities"]=deps*80;costs["family__kidsCloth"]=deps*80;}
  costs["personal__clothing__you"]=100;costs["personal__grooming__you"]=60;costs["personal__subs__you"]=40;costs["personal__gifts__you"]=50;costs["personal__hobbies__you"]=80;
  if(profile.hasPartner){costs["personal__clothing__partner"]=100;costs["personal__grooming__partner"]=60;costs["personal__subs__partner"]=40;costs["personal__gifts__partner"]=50;costs["personal__hobbies__partner"]=80;}
  costs["entertainment__holidays__you"]=250;costs["entertainment__goingOut__you"]=isAmst?150:100;costs["entertainment__culture__you"]=50;
  if(profile.hasPartner){costs["entertainment__holidays__partner"]=250;costs["entertainment__goingOut__partner"]=isAmst?150:100;costs["entertainment__culture__partner"]=50;}
  costs["financial__pension__you"]=0;
  if(profile.hasPartner) costs["financial__pension__partner"]=0;
  return costs;
}

// Get monthly value for a key in a given year, respecting end date
function getMonthlyVal(key, year, baseCosts, yearOverrides, endDates) {
  // Check if there's an override for this year
  const override = yearOverrides[String(year)]?.[key];
  const base = override !== undefined ? Number(override) : (Number(baseCosts[key]) || 0);
  return base;
}

function getAnnualCost(key, year, baseCosts, yearOverrides, endDates) {
  const monthly = getMonthlyVal(key, year, baseCosts, yearOverrides, endDates);
  // Check end date — count how many months are active
  const ed = endDates[key];
  if (!ed) return monthly * 12;
  let activeMonths = 0;
  for (let m = 1; m <= 12; m++) {
    const ym = mkym(year, m);
    if (ym <= ed) activeMonths++;
  }
  return monthly * activeMonths;
}

function getTotalAnnualCosts(year, baseCosts, yearOverrides, endDates, profile) {
  let total=0;
  for(const cat of visCats(profile)) {
    for(const item of cat.items) {
      if(cat.dual){
        total+=getAnnualCost(`${cat.id}__${item.id}__you`,year,baseCosts,yearOverrides,endDates);
        if(profile.hasPartner) total+=getAnnualCost(`${cat.id}__${item.id}__partner`,year,baseCosts,yearOverrides,endDates);
      } else {
        total+=getAnnualCost(`${cat.id}__${item.id}`,year,baseCosts,yearOverrides,endDates);
      }
    }
  }
  return total;
}

// ─── CSS ─────────────────────────────────────────────────────────────────────
const css=`
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Syne:wght@400;500;600;700&family=DM+Mono:wght@300;400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#080a0d;--surf:#0e1116;--surf2:#141820;--surf3:#1a2030;--bdr:#1c2130;--bdr2:#242d40;--gold:#c8a96e;--gl:#e4c98a;--gd:rgba(200,169,110,0.12);--gd2:rgba(200,169,110,0.06);--txt:#ede9e0;--dim:#6b7280;--mid:#9ca3af;--green:#52b788;--red:#e07070;--blue:#5b9bd5;--orange:#f0a070;--purple:#9b8ed4;--r:3px}
html{scroll-behavior:smooth}body{background:var(--bg);color:var(--txt);font-family:'Syne',sans-serif;-webkit-font-smoothing:antialiased}
.logo{font-family:'Cormorant Garamond',serif;font-size:22px;font-weight:600;color:var(--gold);letter-spacing:.04em}
.badge{font-family:'DM Mono',monospace;font-size:10px;color:var(--gold);border:1px solid var(--gd);padding:5px 14px;border-radius:20px;background:var(--gd2);letter-spacing:.1em;text-transform:uppercase}
.plbl{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin-bottom:16px;display:flex;align-items:center;gap:8px}
.plbl::before{content:'';width:3px;height:3px;background:var(--gold);border-radius:50%}
.login-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);background-image:radial-gradient(ellipse 70% 50% at 50% 0%,rgba(200,169,110,.06) 0%,transparent 70%)}
.login-card{width:100%;max-width:440px;padding:48px;background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r)}
.login-logo{font-family:'Cormorant Garamond',serif;font-size:38px;font-weight:300;color:var(--gold);text-align:center;margin-bottom:6px}
.login-sub{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.15em;text-transform:uppercase;color:var(--dim);text-align:center;margin-bottom:40px}
.plist{display:flex;flex-direction:column;gap:8px;margin-bottom:22px}
.pbtn{display:flex;align-items:center;gap:14px;background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:14px 18px;cursor:pointer;transition:all .15s;text-align:left;width:100%}
.pbtn:hover{border-color:var(--gold);background:var(--gd)}
.pav{width:36px;height:36px;border-radius:50%;background:var(--gd);border:1px solid rgba(200,169,110,.3);display:flex;align-items:center;justify-content:center;font-family:'Cormorant Garamond',serif;font-size:18px;color:var(--gold);flex-shrink:0}
.pname{font-size:15px;font-weight:600;color:var(--txt);margin-bottom:2px}
.pmeta{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim)}
.ldiv{display:flex;align-items:center;gap:12px;margin:20px 0;font-family:'DM Mono',monospace;font-size:10px;color:var(--dim);letter-spacing:.1em;text-transform:uppercase}
.ldiv::before,.ldiv::after{content:'';flex:1;height:1px;background:var(--bdr2)}
.li{width:100%;background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:12px 16px;color:var(--txt);font-family:'Syne',sans-serif;font-size:15px;outline:none;transition:border-color .2s}
.li:focus{border-color:var(--gold)}.li::placeholder{color:var(--dim)}
.lbtn{width:100%;padding:14px;background:var(--gold);border:none;border-radius:var(--r);color:#080a0d;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:all .15s;margin-top:12px}
.lbtn:hover{background:var(--gl)}.lbtn:disabled{opacity:.4;cursor:not-allowed}
.save-ind{display:flex;align-items:center;gap:6px;font-family:'DM Mono',monospace;font-size:10px;color:var(--green)}
.landing{min-height:100vh;display:flex;flex-direction:column;position:relative;overflow:hidden}
.lbg{position:absolute;inset:0;background:radial-gradient(ellipse 80% 60% at 50% -10%,rgba(200,169,110,.07) 0%,transparent 70%),radial-gradient(ellipse 40% 40% at 80% 80%,rgba(91,155,213,.04) 0%,transparent 60%),repeating-linear-gradient(0deg,transparent,transparent 79px,rgba(255,255,255,.015) 80px),repeating-linear-gradient(90deg,transparent,transparent 79px,rgba(255,255,255,.015) 80px);pointer-events:none}
.nav{display:flex;align-items:center;justify-content:space-between;padding:28px 60px;position:relative;z-index:10}
.hero{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:60px 40px;position:relative;z-index:10}
.hero-eye{font-family:'DM Mono',monospace;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold);margin-bottom:28px;display:flex;align-items:center;gap:12px}
.hero-eye::before,.hero-eye::after{content:'';display:block;width:40px;height:1px;background:var(--gold);opacity:.4}
.hero h1{font-family:'Cormorant Garamond',serif;font-size:clamp(52px,8vw,96px);font-weight:300;line-height:1.05;margin-bottom:24px;max-width:820px}
.hero h1 em{font-style:italic;color:var(--gold)}
.hero p{font-size:16px;color:var(--mid);max-width:520px;line-height:1.8;margin-bottom:52px}
.cta{display:inline-flex;align-items:center;gap:12px;background:var(--gold);color:#080a0d;border:none;padding:16px 40px;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;border-radius:var(--r);transition:all .2s;box-shadow:0 8px 32px rgba(200,169,110,.2)}
.cta:hover{background:var(--gl);transform:translateY(-1px)}
.hstats{display:flex;gap:60px;margin-top:72px;padding-top:48px;border-top:1px solid var(--bdr)}
.sv{font-family:'Cormorant Garamond',serif;font-size:36px;font-weight:600;color:var(--gold)}
.sl{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim);letter-spacing:.1em;text-transform:uppercase;margin-top:4px}
.onboard{min-height:100vh;display:flex;flex-direction:column;background:var(--bg);background-image:radial-gradient(ellipse 60% 40% at 50% 0%,rgba(200,169,110,.05) 0%,transparent 70%)}
.ob-hdr{padding:22px 60px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--bdr)}
.prog{display:flex;align-items:center;gap:8px}
.ps{display:flex;align-items:center;gap:7px;font-family:'DM Mono',monospace;font-size:10px;color:var(--dim)}
.ps.act{color:var(--gold)}.ps.done{color:var(--green)}
.pd{width:7px;height:7px;border-radius:50%;border:1px solid currentColor}
.ps.act .pd{background:var(--gold)}.ps.done .pd{background:var(--green);border-color:var(--green)}
.pl{width:24px;height:1px;background:var(--bdr2)}
.ob-body{flex:1;display:flex;align-items:center;justify-content:center;padding:44px 24px}
.ob-card{width:100%;max-width:680px}
.slbl{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--gold);margin-bottom:12px}
.sttl{font-family:'Cormorant Garamond',serif;font-size:clamp(28px,5vw,44px);font-weight:400;line-height:1.15;margin-bottom:8px}
.sttl em{font-style:italic;color:var(--gold)}
.ssub{font-size:14px;color:var(--dim);margin-bottom:34px;line-height:1.7}
.fg{display:grid;gap:16px}
.fr2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.f{display:flex;flex-direction:column;gap:7px}
.f label{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--dim)}
.f input,.f select{background:var(--surf);border:1px solid var(--bdr2);border-radius:var(--r);padding:11px 14px;color:var(--txt);font-family:'Syne',sans-serif;font-size:14px;outline:none;transition:border-color .2s;appearance:none;-webkit-appearance:none}
.f input::placeholder{color:var(--dim)}.f input:focus,.f select:focus{border-color:var(--gold);background:var(--surf2)}
.f select option{background:var(--surf2)}
.sw{position:relative}.sw::after{content:'▾';position:absolute;right:13px;top:50%;transform:translateY(-50%);color:var(--dim);pointer-events:none;font-size:11px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{padding:8px 16px;border:1px solid var(--bdr2);border-radius:40px;font-size:13px;font-weight:500;color:var(--mid);cursor:pointer;transition:all .15s;background:var(--surf)}
.chip:hover{border-color:var(--gold);color:var(--gold)}.chip.on{background:var(--gd);border-color:var(--gold);color:var(--gold)}
.navbtns{display:flex;gap:12px;margin-top:34px}
.bbtn{flex:0 0 auto;padding:12px 22px;background:transparent;border:1px solid var(--bdr2);border-radius:var(--r);color:var(--dim);font-family:'Syne',sans-serif;font-size:13px;font-weight:600;cursor:pointer;transition:all .15s}
.bbtn:hover{border-color:var(--mid);color:var(--txt)}
.nbtn{flex:1;padding:12px 22px;background:var(--gold);border:none;border-radius:var(--r);color:#080a0d;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:all .15s}
.nbtn:hover{background:var(--gl)}.nbtn:disabled{opacity:.4;cursor:not-allowed}
.tog-wrap{display:flex;align-items:center;gap:12px;margin-bottom:20px}
.tog{position:relative;width:44px;height:24px;cursor:pointer}
.tog input{opacity:0;width:0;height:0;position:absolute}
.tog-track{position:absolute;inset:0;background:var(--surf2);border:1px solid var(--bdr2);border-radius:12px;transition:all .2s}
.tog-thumb{position:absolute;top:3px;left:3px;width:16px;height:16px;background:var(--dim);border-radius:50%;transition:all .2s}
.tog input:checked~.tog-track{background:var(--gd);border-color:var(--gold)}.tog input:checked~.tog-thumb{background:var(--gold);left:23px}
.sal-box{background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:14px;margin-top:8px}
.sal-row{display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid var(--bdr)}
.sal-row:last-child{border-bottom:none}
.sal-lbl{font-family:'DM Mono',monospace;font-size:10px;text-transform:uppercase;color:var(--dim)}
.sal-val{font-family:'DM Mono',monospace;font-size:13px;color:var(--txt)}.sal-val.net{color:var(--green)}
.sal-range{font-family:'DM Mono',monospace;font-size:9px;color:var(--dim);margin-top:6px;padding-top:6px;border-top:1px solid var(--bdr)}
.dash{min-height:100vh;background:var(--bg)}
.dash-hdr{padding:16px 48px;border-bottom:1px solid var(--bdr);display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:rgba(8,10,13,.95);backdrop-filter:blur(12px);z-index:100}
.dash-acts{display:flex;align-items:center;gap:10px}
.out-btn{background:transparent;border:1px solid var(--bdr2);border-radius:var(--r);color:var(--dim);font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:5px 12px;cursor:pointer;transition:all .15s}
.out-btn:hover{border-color:var(--mid);color:var(--txt)}
.tabs{display:flex;border-bottom:1px solid var(--bdr);padding:0 48px;overflow-x:auto}
.tab{padding:12px 20px;font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--dim);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:all .2s;white-space:nowrap}
.tab:hover{color:var(--mid)}.tab.on{color:var(--gold);border-bottom-color:var(--gold)}
.db{max-width:1380px;margin:0 auto;padding:32px 48px}
.dttl{font-family:'Cormorant Garamond',serif;font-size:clamp(24px,4vw,42px);font-weight:400;line-height:1.2;margin-bottom:6px}
.dttl em{font-style:italic;color:var(--gold)}
.dsub{font-size:13px;color:var(--dim);margin-bottom:22px}
.krow{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}
.k3{grid-template-columns:repeat(3,1fr)}.k2{grid-template-columns:repeat(2,1fr)}
.kpi{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:18px;position:relative;overflow:hidden}
.kpi::after{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,var(--gold),transparent)}
.klbl{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);margin-bottom:8px}
.kval{font-family:'Cormorant Garamond',serif;font-size:26px;font-weight:600;line-height:1;margin-bottom:4px}
.ksub{font-size:11px;color:var(--dim)}
.gold{color:var(--gold)}.green{color:var(--green)}.red{color:var(--red)}.blue{color:var(--blue)}.orange{color:var(--orange)}
.cc{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:20px;margin-bottom:14px}
.cttl{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.empty-d{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:200px;color:var(--dim);font-family:'DM Mono',monospace;font-size:12px;text-align:center;border:1px dashed var(--bdr2);border-radius:var(--r);gap:10px}
.ei{font-size:28px;opacity:.2}
.isec{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:22px;margin-top:14px}
.dots{display:flex;gap:5px}.dots span{width:5px;height:5px;background:var(--gold);border-radius:50%;animation:blink 1.4s infinite ease-in-out}
.dots span:nth-child(2){animation-delay:.2s}.dots span:nth-child(3){animation-delay:.4s}
@keyframes blink{0%,80%,100%{opacity:.3;transform:scale(.8)}40%{opacity:1;transform:scale(1)}}
.lrow{display:flex;align-items:center;gap:13px;color:var(--dim);font-family:'DM Mono',monospace;font-size:12px}
.ig{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}
.ic{border-left:2px solid var(--gd);padding-left:14px}
.icttl{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold);margin-bottom:6px}
.icbdy{font-size:13px;line-height:1.75;color:var(--mid)}
.tt{background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:9px 12px;font-family:'DM Mono',monospace;font-size:11px}
.inote{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim);line-height:1.7;padding:9px 13px;background:var(--surf2);border-radius:var(--r);border:1px solid var(--bdr);margin-top:8px}
.ff{margin-bottom:12px}
.ff label{display:block;font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);margin-bottom:5px}
.ff input,.ff select{width:100%;background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:9px 12px;color:var(--txt);font-family:'DM Mono',monospace;font-size:13px;outline:none;transition:border-color .2s;appearance:none;-webkit-appearance:none}
.ff input:focus,.ff select:focus{border-color:var(--gold)}.ff select option{background:var(--surf2)}
.ff2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.pretag{font-family:'DM Mono',monospace;font-size:9px;background:var(--gd);color:var(--gold);border:1px solid rgba(200,169,110,.2);border-radius:2px;padding:2px 6px;margin-left:5px;text-transform:uppercase}
/* BUDGET */
.bud-cat{background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:16px;margin-bottom:10px}
.bud-cat-hdr{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.bud-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0}
.bud-label{flex:1;font-size:15px;font-weight:600}
.bud-pct-inp{width:70px;background:var(--surf);border:1px solid var(--bdr2);border-radius:var(--r);padding:7px 10px;color:var(--txt);font-family:'DM Mono',monospace;font-size:14px;text-align:center;outline:none;transition:border-color .2s}
.bud-pct-inp:focus{border-color:var(--gold)}
.bud-amt{font-family:'DM Mono',monospace;font-size:13px;color:var(--gold);min-width:110px;text-align:right}
.bud-slider{width:100%;accent-color:var(--gold)}
.alloc-bar{display:flex;height:26px;border-radius:var(--r);overflow:hidden;margin:16px 0}
.aseg{display:flex;align-items:center;justify-content:center;font-family:'DM Mono',monospace;font-size:9px;font-weight:500;transition:width .3s;letter-spacing:.04em;overflow:hidden}
.bud-total-row{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-radius:var(--r);font-family:'DM Mono',monospace;font-size:12px;margin-top:8px}
.add-row{background:transparent;border:1px dashed var(--bdr2);border-radius:var(--r);color:var(--dim);font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;padding:10px;width:100%;margin-top:8px;transition:all .2s}
.add-row:hover{border-color:var(--gold);color:var(--gold)}
.del-btn{background:none;border:none;color:var(--dim);cursor:pointer;font-size:14px;padding:2px 5px;border-radius:3px;transition:color .15s}
.del-btn:hover{color:var(--red)}
/* COSTS — single baseline */
.yr-tabs{display:flex;gap:8px;margin-bottom:18px;flex-wrap:wrap}
.yr-tab{padding:7px 18px;border:1px solid var(--bdr2);border-radius:40px;font-family:'DM Mono',monospace;font-size:11px;color:var(--mid);cursor:pointer;transition:all .15s;background:var(--surf)}
.yr-tab:hover{border-color:var(--gold);color:var(--gold)}.yr-tab.on{background:var(--gd);border-color:var(--gold);color:var(--gold)}
.cost-sec{margin-bottom:16px;background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);overflow:hidden}
.cost-sec-hdr{display:flex;align-items:center;gap:10px;padding:13px 16px;cursor:pointer;user-select:none;background:var(--surf2);border-bottom:1px solid var(--bdr)}
.cost-sec-hdr:hover{background:var(--surf3)}
.csh-icon{font-size:16px}.csh-lbl{flex:1;font-size:14px;font-weight:600}
.csh-tot{font-family:'DM Mono',monospace;font-size:12px;color:var(--gold);margin-right:8px}
.csh-arr{font-size:10px;color:var(--dim);transition:transform .2s}.csh-arr.open{transform:rotate(180deg)}
/* Single-input cost rows */
.cost-item-row{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid var(--bdr)}
.cost-item-row:last-child{border-bottom:none}
.ci-label{flex:1;font-size:13px;color:var(--mid);min-width:160px}
.ci-label.you{color:var(--orange);padding-left:14px;font-size:12px}
.ci-label.partner{color:var(--blue);padding-left:14px;font-size:12px}
.ci-input{width:110px;background:var(--surf2);border:1px solid var(--bdr2);border-radius:2px;padding:7px 10px;color:var(--txt);font-family:'DM Mono',monospace;font-size:12px;text-align:right;outline:none;transition:border-color .2s}
.ci-input:focus{border-color:var(--gold);background:var(--surf3)}
.ci-annual{font-family:'DM Mono',monospace;font-size:11px;color:var(--dim);min-width:90px;text-align:right}
.ci-per-mo{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim)}
.end-date-row{display:flex;align-items:center;gap:6px;padding:6px 16px;background:var(--surf3);border-bottom:1px solid var(--bdr)}
.ed-lbl{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim)}
.ed-inp{background:var(--surf2);border:1px solid var(--bdr2);border-radius:2px;padding:4px 8px;color:var(--gold);font-family:'DM Mono',monospace;font-size:11px;outline:none;transition:border-color .2s}
.ed-inp:focus{border-color:var(--gold)}
/* INCOME TAB */
.income-person{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:24px;margin-bottom:16px}
.inc-name{font-family:'Cormorant Garamond',serif;font-size:22px;font-weight:600;color:var(--txt);margin-bottom:16px}
.sched-tbl{width:100%;border-collapse:collapse;margin-top:12px}
.sched-tbl th{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:var(--dim);padding:6px 10px;text-align:left;border-bottom:1px solid var(--bdr)}
.sched-tbl td{padding:8px 10px;border-bottom:1px solid var(--bdr);font-size:13px;color:var(--mid);vertical-align:middle}
.sched-tbl tr:last-child td{border-bottom:none}
.si{width:100%;background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:7px 10px;color:var(--txt);font-family:'DM Mono',monospace;font-size:12px;outline:none;transition:border-color .2s}
.si:focus{border-color:var(--gold)}
.add-sched-row{display:grid;grid-template-columns:100px 130px 130px 1fr auto;gap:8px;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--bdr2)}
.sa-btn{background:var(--gd);border:1px solid rgba(200,169,110,.25);border-radius:var(--r);color:var(--gold);font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.08em;text-transform:uppercase;padding:8px 14px;cursor:pointer;white-space:nowrap;transition:all .15s}
.sa-btn:hover{background:var(--gold);color:#080a0d}
/* TAX BREAKDOWN */
.tax-card{background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:18px;margin-top:14px}
.tax-row{display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--bdr);font-family:'DM Mono',monospace;font-size:12px}
.tax-row:last-child{border-bottom:none}
.tax-row.total{border-top:2px solid var(--bdr2);margin-top:4px;padding-top:10px}
.tax-lbl{color:var(--dim);font-size:11px}.tax-val{color:var(--txt)}
.tax-val.neg{color:var(--red)}.tax-val.pos{color:var(--green)}.tax-val.bold{font-weight:600;font-size:13px}
.tax-bracket{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim);padding:2px 8px;background:var(--surf3);border-radius:10px;margin-left:6px}
/* SAVINGS */
.sav-lay{display:grid;grid-template-columns:1fr 300px;gap:16px;align-items:start}
.log-row{display:flex;align-items:center;gap:9px;padding:8px 0;border-bottom:1px solid var(--bdr)}
.log-date{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim);width:65px}
.log-type{font-family:'DM Mono',monospace;font-size:9px;padding:2px 7px;border-radius:10px;text-transform:uppercase;white-space:nowrap}
.lt-in{background:rgba(82,183,136,.15);color:var(--green)}.lt-out{background:rgba(224,112,112,.15);color:var(--red)}.lt-inv{background:rgba(91,155,213,.15);color:var(--blue)}
.log-lbl{flex:1;font-size:13px;color:var(--mid)}
.txn-form{background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:16px;margin-top:12px;display:grid;gap:10px}
.ttype-row{display:flex;gap:8px}
.ttype{flex:1;padding:7px;border:1px solid var(--bdr2);border-radius:var(--r);background:transparent;color:var(--dim);font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:all .15s}
.ttype.on{border-color:var(--gold);background:var(--gd);color:var(--gold)}
/* EXPORT */
.exp-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:20px}
.sheet-p{background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:16px}
.sheet-n{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold);margin-bottom:8px}
.sheet-d{font-size:13px;color:var(--mid);line-height:1.6}
.exp-btn{display:inline-flex;align-items:center;gap:10px;background:var(--gold);color:#080a0d;border:none;padding:14px 32px;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;border-radius:var(--r);transition:all .2s}
.exp-btn:hover{background:var(--gl);transform:translateY(-1px)}
.div{height:1px;background:var(--bdr);margin:16px 0}
@media(max-width:1100px){.krow{grid-template-columns:1fr 1fr}.sav-lay{grid-template-columns:1fr}.exp-grid{grid-template-columns:1fr}}
@media(max-width:820px){.nav,.ob-hdr,.dash-hdr,.tabs{padding-left:20px;padding-right:20px}.db{padding:20px}.fr2{grid-template-columns:1fr}.hstats{flex-direction:column;gap:22px}.krow{grid-template-columns:1fr 1fr}.ff2{grid-template-columns:1fr}.add-sched-row{grid-template-columns:1fr 1fr}}
`;

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────
const Tip=({active,payload,label})=>{
  if(!active||!payload?.length) return null;
  return <div className="tt"><div style={{color:"var(--dim)",marginBottom:6}}>{label}</div>{payload.map(p=><div key={p.name} style={{color:p.color,marginBottom:2}}>{p.name}: {fmt(p.value)}</div>)}</div>;
};
const Prog=({step})=>{
  const steps=["Personal","Partner","Income","Mindset"];
  return <div className="prog">{steps.map((s,i)=><div key={s} style={{display:"flex",alignItems:"center",gap:8}}><div className={`ps ${step===i+1?"act":step>i+1?"done":""}`}><div className="pd"/><span>{s}</span></div>{i<steps.length-1&&<div className="pl"/>}</div>)}</div>;
};
const SalaryDisplay=({gross,rangeMin,rangeMax,sector})=>{
  const net=grossToNet(Number(gross)||0);
  if(!gross) return null;
  return <div className="sal-box">
    <div className="sal-row"><span className="sal-lbl">Gross annual</span><span className="sal-val">{fmtFull(Number(gross))}</span></div>
    <div className="sal-row"><span className="sal-lbl">Net annual (est.)</span><span className="sal-val net">{fmtFull(net)}</span></div>
    <div className="sal-row"><span className="sal-lbl">Gross / month</span><span className="sal-val">{fmtFull(Math.round(Number(gross)/12))}</span></div>
    <div className="sal-row"><span className="sal-lbl">Net / month (est.)</span><span className="sal-val net">{fmtFull(Math.round(net/12))}</span></div>
    {rangeMin&&<div className="sal-range">Market range: {fmt(rangeMin)} – {fmt(rangeMax)}{sector?` · ${sector}`:""}</div>}
  </div>;
};

// Tax Breakdown Component
const TaxBreakdownCard=({gross, label})=>{
  const tb = taxBreakdown(Number(gross)||0);
  if(!gross || Number(gross)<=0) return null;
  return <div className="tax-card">
    <div style={{fontFamily:"DM Mono,monospace",fontSize:10,letterSpacing:".12em",textTransform:"uppercase",color:"var(--gold)",marginBottom:14,display:"flex",alignItems:"center",gap:8}}>
      <span style={{width:3,height:3,background:"var(--gold)",borderRadius:"50%",display:"inline-block"}}/>
      {label || "Tax breakdown"} — 2025 Dutch income tax
    </div>
    <div className="tax-row"><span className="tax-lbl">Gross income</span><span className="tax-val bold">{fmtFull(tb.gross)}</span></div>
    <div className="tax-row">
      <span className="tax-lbl">Box 1 tax — bracket 1 <span className="tax-bracket">36.97% on first €75,518</span></span>
      <span className="tax-val neg">−{fmtFull(tb.bracket1Tax)}</span>
    </div>
    {tb.bracket2Income > 0 && <div className="tax-row">
      <span className="tax-lbl">Box 1 tax — bracket 2 <span className="tax-bracket">49.50% above €75,518</span></span>
      <span className="tax-val neg">−{fmtFull(tb.bracket2Tax)}</span>
    </div>}
    <div className="tax-row"><span className="tax-lbl">Total income tax</span><span className="tax-val neg">−{fmtFull(tb.totalTax)}</span></div>
    <div className="tax-row"><span className="tax-lbl">Algemene heffingskorting (general credit)</span><span className="tax-val pos">+{fmtFull(tb.ahk)}</span></div>
    <div className="tax-row"><span className="tax-lbl">Arbeidskorting (employment credit)</span><span className="tax-val pos">+{fmtFull(tb.ak)}</span></div>
    <div className="tax-row total">
      <span className="tax-lbl" style={{color:"var(--txt)",fontWeight:600}}>Net annual income</span>
      <span className="tax-val pos bold">{fmtFull(tb.net)}</span>
    </div>
    <div style={{marginTop:10,display:"flex",justifyContent:"space-between",fontFamily:"DM Mono,monospace",fontSize:10,color:"var(--dim)"}}>
      <span>Effective tax rate: <strong style={{color:"var(--orange)"}}>{tb.effectiveRate}%</strong></span>
      <span>Net monthly: <strong style={{color:"var(--green)"}}>{fmtFull(Math.round(tb.net/12))}</strong></span>
    </div>
  </div>;
};

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user,setUser]=useState(null);
  const [loginName,setLoginName]=useState("");
  const [profiles,setProfiles]=useState([]);
  const [loginLoading,setLoginLoading]=useState(true);
  const [profileMeta,setProfileMeta]=useState({});
  const [saveStatus,setSaveStatus]=useState("");
  const saveTimer=useRef(null);

  const [screen,setScreen]=useState("landing");
  const [tab,setTab]=useState("overview");
  const [costYear,setCostYear]=useState("base");
  const [openSec,setOpenSec]=useState({housing:true});
  const [showAddTxn,setShowAddTxn]=useState(false);
  const [newTxn,setNewTxn]=useState({label:"",amount:"",type:"in",date:new Date().toISOString().slice(0,10)});

  const [profile,setProfile]=useState(initProfile());
  // v9: baseCosts is {key: monthlyAmount}, yearOverrides is {year: {key: monthlyAmount}}
  const [baseCosts,setBaseCosts]=useState({});
  const [yearOverrides,setYearOverrides]=useState({});
  const [endDates,setEndDates]=useState({});
  const [budget,setBudget]=useState(initBudget());
  const [salarySchedule,setSalarySchedule]=useState([]);
  const [partnerSalarySchedule,setPartnerSalarySchedule]=useState([]);
  const [otherIncome,setOtherIncome]=useState([]);
  const [newOI,setNewOI]=useState({label:"",category:"Rental",amount:"",frequency:"Monthly",person:"joint",startYear:String(nowYear()),endYear:""});
  const [savingsTxns,setSavingsTxns]=useState([]);
  const [forecast,setForecast]=useState(null);
  const [insights,setInsights]=useState(null);
  const [loadingAI,setLoadingAI]=useState(false);
  const [newSchedSelf,setNewSchedSelf]=useState({year:"",gross:"",label:""});
  const [newSchedPart,setNewSchedPart]=useState({year:"",gross:"",label:""});

  const setp=(k,v)=>setProfile(p=>({...p,[k]:v}));

  // ── Load profiles on mount ──────────────────────────────────────────────────
  useEffect(()=>{
    (async()=>{
      const res=await stor.list(STORAGE_PREFIX);
      const names=(res?.keys||[]).map(k=>k.replace(STORAGE_PREFIX,"")).filter(Boolean);
      setProfiles(names);
      const meta={};
      await Promise.all(names.map(async n=>{
        try{const d=await stor.get(`${STORAGE_PREFIX}${n}`);if(d?.value){const p=JSON.parse(d.value);meta[n]={savedAt:p.savedAt||null,firstName:p.profile?.firstName||null};}}catch{}
      }));
      setProfileMeta(meta);
      setLoginLoading(false);
    })();
  },[]);

  // ── Auto-save ───────────────────────────────────────────────────────────────
  const doSave=useCallback(async u=>{
    if(!u) return;
    setSaveStatus("saving");
    const savedAt=new Date().toISOString();
    await stor.set(`${STORAGE_PREFIX}${u}`,JSON.stringify({
      dataVersion:DATA_VERSION,profile,baseCosts,yearOverrides,endDates,budget,
      salarySchedule,partnerSalarySchedule,otherIncome,savingsTxns,screen,tab,costYear,savedAt
    }));
    setSaveStatus("saved");
    setProfileMeta(p=>({...p,[u]:{savedAt,firstName:profile.firstName||null}}));
    setTimeout(()=>setSaveStatus(""),2500);
  },[profile,baseCosts,yearOverrides,endDates,budget,salarySchedule,partnerSalarySchedule,otherIncome,savingsTxns,screen,tab,costYear]);

  useEffect(()=>{
    if(!user) return;
    clearTimeout(saveTimer.current);
    saveTimer.current=setTimeout(()=>doSave(user),1200);
    return()=>clearTimeout(saveTimer.current);
  },[profile,baseCosts,yearOverrides,endDates,budget,salarySchedule,partnerSalarySchedule,otherIncome,savingsTxns]);

  // ── Login / Load ────────────────────────────────────────────────────────────
  const handleLogin=async name=>{
    const key=name.trim().toLowerCase().replace(/\s+/g,"_");
    if(!key) return;
    let loaded=false;
    try{
      const saved=await stor.get(`${STORAGE_PREFIX}${key}`);
      if(saved?.value){
        const d=JSON.parse(saved.value);
        if(d.profile) setProfile(d.profile);
        if(d.baseCosts) setBaseCosts(d.baseCosts);
        if(d.yearOverrides) setYearOverrides(d.yearOverrides);
        if(d.endDates) setEndDates(d.endDates);
        if(d.budget) setBudget({...initBudget(),...d.budget});
        if(d.salarySchedule) setSalarySchedule(d.salarySchedule);
        if(d.partnerSalarySchedule) setPartnerSalarySchedule(d.partnerSalarySchedule);
        if(d.otherIncome) setOtherIncome(d.otherIncome);
        if(d.savingsTxns) setSavingsTxns(d.savingsTxns);
        if(d.tab) setTab(d.tab);
        if(d.costYear) setCostYear(d.costYear);
        setScreen("dashboard");
        loaded=true;
      }
    }catch(e){console.warn("Failed to load profile:",e);}
    if(!loaded) setScreen("landing");
    setUser(key);
    if(!profiles.includes(key)) setProfiles(p=>[...p,key]);
  };
  const handleLogout=()=>{doSave(user);setUser(null);setScreen("landing");setLoginName("");};
  const handleDeleteProfile=async(name,e)=>{
    e.stopPropagation();
    if(!window.confirm(`Delete profile "${name}"? This cannot be undone.`)) return;
    try{await window.storage.delete(`${STORAGE_PREFIX}${name}`);}catch{}
    setProfiles(p=>p.filter(n=>n!==name));
    setProfileMeta(p=>{const m={...p};delete m[name];return m;});
  };

  // ── SALARY ──────────────────────────────────────────────────────────────────
  const fillSalary=(job,yrs,city)=>{const s=lookupSalary(job,yrs,city);if(s)setProfile(p=>({...p,grossIncome:String(s.gross),netIncome:String(s.net),salarySource:s}));};
  const fillPartnerSalary=(job,yrs,city)=>{const s=lookupSalary(job,yrs,city);if(s)setProfile(p=>({...p,partnerGrossIncome:String(s.gross),partnerNetIncome:String(s.net),partnerSalarySource:s}));};
  const handleGross=v=>setProfile(p=>({...p,grossIncome:v,netIncome:String(grossToNet(Number(v)||0))}));
  const handlePartnerGross=v=>setProfile(p=>({...p,partnerGrossIncome:v,partnerNetIncome:String(grossToNet(Number(v)||0))}));

  // ── FINISH ONBOARDING ─────────────────────────────────────────────────────
  const finishOnboarding=()=>{
    setBaseCosts(defaultBaseCosts(profile));
    setYearOverrides({});
    setEndDates({});
    setScreen("dashboard");
    setTab("costs");
    setCostYear("base");
  };

  // ── DERIVED ──────────────────────────────────────────────────────────────────
  const netHH=useMemo(()=>{
    const salary=(Number(profile.netIncome)||0)+(profile.hasPartner?Number(profile.partnerNetIncome)||0:0);
    const other=otherIncome.reduce((s,oi)=>{
      const yr=nowYear();
      if(oi.startYear&&Number(oi.startYear)>yr) return s;
      if(oi.endYear&&Number(oi.endYear)<yr) return s;
      const monthly=oi.frequency==="Monthly"?Number(oi.amount)||0:oi.frequency==="Quarterly"?(Number(oi.amount)||0)/3:(Number(oi.amount)||0)/12;
      return s+monthly*12;
    },0);
    return salary+other;
  },[profile.netIncome,profile.partnerNetIncome,profile.hasPartner,otherIncome]);
  const grossHH=useMemo(()=>(Number(profile.grossIncome)||0)+(profile.hasPartner?Number(profile.partnerGrossIncome)||0:0),[profile.grossIncome,profile.partnerGrossIncome,profile.hasPartner]);
  const netMo=netHH/12;
  const cats=useMemo(()=>visCats(profile),[profile]);

  const budTotal=budget.categories.reduce((s,c)=>s+Number(c.pct),0);

  // ── COSTS HELPERS (v9: single baseline) ──────────────────────────────────────
  const getCostVal=(key,year)=>{
    if(year==="base") return Number(baseCosts[key])||0;
    const ov=yearOverrides[String(year)]?.[key];
    return ov!==undefined?Number(ov):Number(baseCosts[key])||0;
  };

  const setCostVal=(key,year,val)=>{
    if(year==="base"){
      setBaseCosts(p=>({...p,[key]:val===""?0:Number(val)||0}));
    } else {
      setYearOverrides(p=>({...p,[String(year)]:{...(p[String(year)]||{}),[key]:val===""?"":Number(val)||0}}));
    }
  };

  const annualForKey=(key,year)=>{
    const yr = year==="base" ? nowYear() : Number(year);
    return getAnnualCost(key, yr, baseCosts, yearOverrides, endDates);
  };

  const totalAnnualCosts=useMemo(()=>{
    const yr=costYear==="base"?nowYear():Number(costYear);
    return getTotalAnnualCosts(yr,baseCosts,yearOverrides,endDates,profile);
  },[costYear,baseCosts,yearOverrides,endDates,profile]);

  // ── SAVINGS ──────────────────────────────────────────────────────────────────
  const savBudget=useMemo(()=>{const c=budget.categories.find(c=>c.id==="savings");return netMo*(Number(c?.pct||35)/100);},[budget.categories,netMo]);
  const annualSavings = savBudget * 12;

  const getSavBal=useCallback(asOf=>{
    let bal=Number(budget.savingsBalance)||0;
    const start=budget.savingsStartDate||nowYM();
    let cur=start;
    while(cur<=asOf){
      const txD=savingsTxns.filter(t=>t.date.slice(0,7)===cur).reduce((s,t)=>t.type==="in"?s+Number(t.amount):s-Number(t.amount),0);
      bal+=savBudget+txD;
      cur=addMo(cur,1);
      if(cur>addMo(asOf,1)) break;
    }
    return bal;
  },[budget.savingsBalance,budget.savingsStartDate,savingsTxns,savBudget]);

  const savChartData=useMemo(()=>{
    const start=budget.savingsStartDate||nowYM();
    let bal=Number(budget.savingsBalance)||0;
    return Array.from({length:24},(_,i)=>{
      const ym=addMo(start,i);
      const txD=savingsTxns.filter(t=>t.date.slice(0,7)===ym).reduce((s,t)=>t.type==="in"?s+Number(t.amount):s-Number(t.amount),0);
      bal+=savBudget+txD;
      return{month:fmtMo(ym),balance:Math.round(bal)};
    });
  },[budget.savingsBalance,budget.savingsStartDate,savingsTxns,savBudget]);

  // ── INCOME SCHEDULE ──────────────────────────────────────────────────────────
  function getIncomeForYear(schedule, baseGross, yr) {
    const entries = schedule.filter(e=>Number(e.year)<=yr).sort((a,b)=>Number(b.year)-Number(a.year));
    if(!entries.length) return {gross:Number(baseGross)||0, net:grossToNet(Number(baseGross)||0)};
    return {gross:Number(entries[0].gross), net:grossToNet(Number(entries[0].gross))};
  }

  // ── FORECAST ─────────────────────────────────────────────────────────────────
  const handleGen=()=>{
    const savRate=Number(profile.savingsRate||10)/100;
    const startAge=Number(profile.age)||30, endAge=Number(profile.retireAge)||65;
    let cumE=0,cumS=0;
    const rows=[];
    for(let a=startAge;a<=endAge;a++){
      const yr=nowYear()+(a-startAge);
      const selfInc=getIncomeForYear(salarySchedule,profile.netIncome,yr);
      const partInc=profile.hasPartner?getIncomeForYear(partnerSalarySchedule,profile.partnerNetIncome,yr):{gross:0,net:0};
      const otherNet=otherIncome.reduce((s,oi)=>{
        if(oi.startYear&&Number(oi.startYear)>yr) return s;
        if(oi.endYear&&Number(oi.endYear)<yr) return s;
        const monthly=oi.frequency==="Monthly"?Number(oi.amount)||0:oi.frequency==="Quarterly"?(Number(oi.amount)||0)/3:(Number(oi.amount)||0)/12;
        return s+monthly*12;
      },0);
      const houseNet=selfInc.net+partInc.net+otherNet;
      const annCosts=getTotalAnnualCosts(yr,baseCosts,yearOverrides,endDates,profile);
      const saved=houseNet*savRate;
      cumE+=selfInc.net;cumS+=saved;
      rows.push({age:a,year:yr,income:Math.round(selfInc.net),partnerIncome:Math.round(partInc.net),houseIncome:Math.round(houseNet),expenses:Math.round(annCosts),savings:Math.round(saved),surplus:Math.round(houseNet-annCosts),cumEarnings:Math.round(cumE),cumSavings:Math.round(cumS)});
    }
    setForecast(rows);setInsights(null);fetchInsights(rows);
  };

  const fetchInsights=async rows=>{
    setLoadingAI(true);
    const last=rows[rows.length-1];
    const prompt=`Dutch financial advisor. 4 specific insights.\nProfile: ${profile.firstName}, ${profile.age}yo, ${profile.city}, ${profile.jobTitle} (${profile.yearsExp}yrs)\nPartner: ${profile.hasPartner?`${profile.partnerName} - ${profile.partnerJob}`:"none"}\nGoal: ${profile.goal}\nGross HH: €${Math.round(grossHH).toLocaleString()}/yr | Net HH: €${Math.round(netHH).toLocaleString()}/yr\nBase monthly costs: €${Math.round(totalAnnualCosts/12)}/mo\nScheduled salary increases: ${salarySchedule.map(e=>`${e.year}: €${e.gross}`).join(", ")||"none"}\nForecast: lifetime €${fmt(last.cumEarnings)}, savings at ${profile.retireAge}: €${fmt(last.cumSavings)}\nReturn ONLY JSON array 4: [{"title":"...","body":"..."}]`;
    try{
      const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json","x-api-key":profile.apiKey||"PLACEHOLDER","anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,messages:[{role:"user",content:prompt}]})});
      const d=await r.json();
      setInsights(JSON.parse((d?.content?.[0]?.text||"").replace(/```json|```/g,"").trim()));
    }catch{setInsights([{title:"API Key Required",body:"Add your API key in Overview to unlock insights."}]);}
    finally{setLoadingAI(false);}
  };

  const chartData=useMemo(()=>forecast?.map(r=>({...r}))||[],[forecast]);
  const last=forecast?.[forecast.length-1], first=forecast?.[0];

  // ── BUDGET HELPERS ────────────────────────────────────────────────────────────
  const BUDGET_COLORS=["#52b788","#f0a070","#9b8ed4","#5b9bd5","#70c8c8","#e07070","#c8a96e","#7b9edb","#e0b060"];
  const updateBudgetPct=(id,val)=>{setBudget(b=>({...b,categories:b.categories.map(c=>c.id===id?{...c,pct:Number(val)||0}:c)}));};
  const addBudgetCat=()=>{
    const id=uid();
    const colorIdx=budget.categories.length % BUDGET_COLORS.length;
    setBudget(b=>({...b,categories:[...b.categories,{id,label:"New category",pct:0,fixed:false,color:BUDGET_COLORS[colorIdx]}]}));
  };
  const removeBudgetCat=id=>{
    if(id==="savings") return; // cannot remove savings
    setBudget(b=>({...b,categories:b.categories.filter(c=>c.id!==id)}));
  };
  const renameBudgetCat=(id,label)=>{setBudget(b=>({...b,categories:b.categories.map(c=>c.id===id?{...c,label}:c)}));};

  // ── EXPORT ────────────────────────────────────────────────────────────────────
  const doExport=()=>{
    const wb=XLSX.utils.book_new();
    // Sheet 1: Costs
    const hdr=["Category","Item","Who","Monthly (€)","Annual (€)"];
    const rows=[hdr];
    for(const cat of cats){
      for(const item of cat.items){
        if(cat.dual){
          const yk=`${cat.id}__${item.id}__you`;
          rows.push([cat.label,item.label,profile.firstName||"You",getCostVal(yk,costYear),annualForKey(yk,costYear)]);
          if(profile.hasPartner){
            const pk=`${cat.id}__${item.id}__partner`;
            rows.push([cat.label,item.label,profile.partnerName||"Partner",getCostVal(pk,costYear),annualForKey(pk,costYear)]);
          }
        }else{
          const k=`${cat.id}__${item.id}`;
          rows.push([cat.label,item.label,"",getCostVal(k,costYear),annualForKey(k,costYear)]);
        }
      }
    }
    const ws1=XLSX.utils.aoa_to_sheet(rows);ws1["!cols"]=[{wch:18},{wch:24},{wch:12},{wch:12},{wch:12}];
    XLSX.utils.book_append_sheet(wb,ws1,"Costs");
    // Sheet 2: Income schedule
    const incRows=[["Year","Gross (You)","Net (You)",...(profile.hasPartner?[`Gross (${profile.partnerName||"Partner"})`,`Net (${profile.partnerName||"Partner"})`]:[]),"Notes"]];
    const allYears=[...new Set([...salarySchedule.map(e=>e.year),...partnerSalarySchedule.map(e=>e.year)])].sort();
    for(const y of allYears){const s=salarySchedule.find(e=>e.year===y),p=partnerSalarySchedule.find(e=>e.year===y);incRows.push([y,s?.gross||"",s?grossToNet(Number(s.gross)):"",...(profile.hasPartner?[p?.gross||"",p?grossToNet(Number(p.gross)):""]:[]),s?.label||p?.label||""]);}
    const ws2=XLSX.utils.aoa_to_sheet(incRows);ws2["!cols"]=Array(6).fill({wch:14});
    XLSX.utils.book_append_sheet(wb,ws2,"Income Schedule");
    if(forecast){const fc=[["Age","Year","Net Income","Partner Net","Household","Ann. Costs","Savings","Cum. Earned","Cum. Saved"]];forecast.forEach(r=>fc.push([r.age,r.year,r.income,r.partnerIncome,r.houseIncome,r.expenses,r.savings,r.cumEarnings,r.cumSavings]));const ws3=XLSX.utils.aoa_to_sheet(fc);ws3["!cols"]=Array(9).fill({wch:13});XLSX.utils.book_append_sheet(wb,ws3,"Lifetime Forecast");}
    XLSX.writeFile(wb,`Wealthline_${profile.firstName||"My"}_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  // ─── LOGIN SCREEN ─────────────────────────────────────────────────────────────
  if(!user) return(<><style>{css}</style>
    <div className="login-wrap"><div className="login-card">
      <div className="login-logo">Wealthline</div>
      <div className="login-sub">Financial Intelligence · NL Edition</div>
      {loginLoading?<div style={{textAlign:"center",fontFamily:"DM Mono,monospace",fontSize:12,color:"var(--dim)"}}>Loading...</div>:<>
        {profiles.length>0&&<><div style={{fontFamily:"DM Mono,monospace",fontSize:10,letterSpacing:".1em",textTransform:"uppercase",color:"var(--dim)",marginBottom:10}}>Your profiles</div>
          <div className="plist">{profiles.map(name=>{
            const meta=profileMeta[name]||{};
            const displayName=meta.firstName||(name.charAt(0).toUpperCase()+name.slice(1).replace(/_/g," "));
            const savedAt=meta.savedAt?new Date(meta.savedAt).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}):null;
            return <button key={name} className="pbtn" onClick={()=>handleLogin(name)}>
              <div className="pav">{displayName[0].toUpperCase()}</div>
              <div style={{flex:1}}>
                <div className="pname">{displayName}</div>
                <div className="pmeta">{savedAt?`Last saved: ${savedAt}`:"Click to continue →"}</div>
              </div>
              <button className="del-btn" onClick={e=>handleDeleteProfile(name,e)} title="Delete profile" style={{fontSize:16,padding:"4px 8px"}}>✕</button>
              <div style={{color:"var(--dim)",fontSize:16}}>→</div>
            </button>;
          })}</div>
          <div className="ldiv">or create new</div></>}
        <input className="li" placeholder="Your name" value={loginName} onChange={e=>setLoginName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&loginName.trim()&&handleLogin(loginName)}/>
        <button className="lbtn" onClick={()=>handleLogin(loginName)} disabled={!loginName.trim()}>{profiles.includes(loginName.trim().toLowerCase().replace(/\s+/g,"_"))?"Load my profile →":"Create profile →"}</button>
      </>}
    </div></div></>);

  // ─── LANDING ─────────────────────────────────────────────────────────────────
  if(screen==="landing") return(<><style>{css}</style>
    <div className="landing"><div className="lbg"/>
      <nav className="nav"><div><div className="logo">Wealthline</div></div>
        <div style={{display:"flex",alignItems:"center",gap:12}}><div className="badge">NL v9</div><button className="out-btn" onClick={handleLogout}>{user.replace(/_/g," ")}</button></div></nav>
      <div className="hero"><div className="hero-eye">Welcome, {user.charAt(0).toUpperCase()+user.slice(1).replace(/_/g," ")}</div>
        <h1>Track, plan, and<br/><em>grow your wealth</em></h1>
        <p>Income scheduling, dynamic cost planning, budget allocation with personal and family split, and lifetime forecast.</p>
        <button className="cta" onClick={()=>setScreen("step1")}>Set up my profile →</button>
        <div className="hstats"><div><div className="sv">Income</div><div className="sl">Schedule</div></div><div><div className="sv">Dynamic</div><div className="sl">Costs</div></div><div><div className="sv">XLSX</div><div className="sl">Export</div></div></div>
      </div></div></>);

  // ─── ONBOARDING ───────────────────────────────────────────────────────────────
  if(screen==="step1") return(<><style>{css}</style>
    <div className="onboard"><div className="ob-hdr"><div className="logo">Wealthline</div><Prog step={1}/></div>
      <div className="ob-body"><div className="ob-card">
        <div className="slbl">Step 1 of 4</div><h2 className="sttl">Let's start with<br/><em>who you are</em></h2>
        <p className="ssub">Calibrates cost defaults and benchmarks for your city and household.</p>
        <div className="fg">
          <div className="fr2"><div className="f"><label>First name</label><input placeholder="e.g. Sijmen" value={profile.firstName} onChange={e=>setp("firstName",e.target.value)}/></div><div className="f"><label>Age</label><input type="number" placeholder="32" value={profile.age} onChange={e=>setp("age",e.target.value)}/></div></div>
          <div className="f"><label>City</label><div className="sw"><select value={profile.city} onChange={e=>setp("city",e.target.value)}><option value="">Select city</option>{["Amsterdam","Rotterdam","Utrecht","Den Haag","Eindhoven","Haarlem","Leiden","Groningen","Tilburg","Breda","Arnhem","Nijmegen","Maastricht","Zwolle","Enschede","Almere","Other Netherlands","Outside Netherlands"].map(c=><option key={c}>{c}</option>)}</select></div></div>
          <div className="f"><label>Relationship status</label><div className="chips">{["Single","In a relationship","Living together","Married","Divorced"].map(v=><button key={v} className={`chip ${profile.relationship===v?"on":""}`} onClick={()=>setp("relationship",v)}>{v}</button>)}</div></div>
          <div className="f"><label>Dependents</label><div className="chips">{["0","1","2","3","4+"].map(v=><button key={v} className={`chip ${profile.dependents===v?"on":""}`} onClick={()=>setp("dependents",v)}>{v}</button>)}</div></div>
        </div>
        <div className="navbtns"><button className="nbtn" onClick={()=>setScreen("step2")} disabled={!profile.age||!profile.city}>Continue →</button></div>
      </div></div></div></>);

  if(screen==="step2") return(<><style>{css}</style>
    <div className="onboard"><div className="ob-hdr"><div className="logo">Wealthline</div><Prog step={2}/></div>
      <div className="ob-body"><div className="ob-card">
        <div className="slbl">Step 2 of 4</div><h2 className="sttl">Do you have a<br/><em>working partner</em>?</h2>
        <p className="ssub">All finances are consolidated into one household view. Personal expenses are tracked per person.</p>
        <div className="fg">
          <div className="tog-wrap"><label className="tog"><input type="checkbox" checked={profile.hasPartner} onChange={e=>setp("hasPartner",e.target.checked)}/><div className="tog-track"/><div className="tog-thumb"/></label><span style={{fontSize:15,fontWeight:500}}>{profile.hasPartner?"Yes, my partner works":"No / not applicable"}</span></div>
          {profile.hasPartner&&<>
            <div className="fr2"><div className="f"><label>Partner's name</label><input placeholder="e.g. Lisa" value={profile.partnerName} onChange={e=>setp("partnerName",e.target.value)}/></div><div className="f"><label>Partner's age</label><input type="number" placeholder="30" value={profile.partnerAge} onChange={e=>setp("partnerAge",e.target.value)}/></div></div>
            <div className="fr2"><div className="f"><label>Partner's job title</label><input placeholder="e.g. Nurse" value={profile.partnerJob} onChange={e=>{setp("partnerJob",e.target.value);fillPartnerSalary(e.target.value,profile.partnerYears,profile.city);}}/></div><div className="f"><label>Years of experience</label><input type="number" placeholder="5" value={profile.partnerYears} onChange={e=>{setp("partnerYears",e.target.value);fillPartnerSalary(profile.partnerJob,e.target.value,profile.city);}}/></div></div>
            <div className="f"><label>Employment type</label><div className="chips">{["Full-time (FTE)","Part-time","Freelance / ZZP","Business Owner"].map(v=><button key={v} className={`chip ${profile.partnerType===v?"on":""}`} onClick={()=>setp("partnerType",v)}>{v}</button>)}</div></div>
            {profile.partnerGrossIncome&&<div className="f"><label>{profile.partnerName||"Partner"}'s gross salary (€/yr) <span className="pretag">Market estimate</span></label><input type="number" value={profile.partnerGrossIncome} onChange={e=>handlePartnerGross(e.target.value)}/><SalaryDisplay gross={profile.partnerGrossIncome} rangeMin={profile.partnerSalarySource?.rangeMin} rangeMax={profile.partnerSalarySource?.rangeMax} sector={profile.partnerSalarySource?.sector}/></div>}
          </>}
        </div>
        <div className="navbtns"><button className="bbtn" onClick={()=>setScreen("step1")}>← Back</button><button className="nbtn" onClick={()=>setScreen("step3")}>Continue →</button></div>
      </div></div></div></>);

  if(screen==="step3") return(<><style>{css}</style>
    <div className="onboard"><div className="ob-hdr"><div className="logo">Wealthline</div><Prog step={3}/></div>
      <div className="ob-body"><div className="ob-card">
        <div className="slbl">Step 3 of 4</div><h2 className="sttl">Your <em>income</em><br/>& career</h2>
        <p className="ssub">Market salary estimate from job title and experience. Net auto-calculated from gross.</p>
        <div className="fg">
          <div className="f"><label>Employment type</label><div className="chips">{["Full-time (FTE)","Part-time","Freelance / ZZP","Business Owner","Student","Retired"].map(v=><button key={v} className={`chip ${profile.employmentType===v?"on":""}`} onClick={()=>setp("employmentType",v)}>{v}</button>)}</div></div>
          <div className="fr2"><div className="f"><label>Job Title</label><input placeholder="e.g. Software Engineer" value={profile.jobTitle} onChange={e=>{setp("jobTitle",e.target.value);fillSalary(e.target.value,profile.yearsExp,profile.city);}}/></div><div className="f"><label>Years of experience</label><input type="number" placeholder="7" value={profile.yearsExp} onChange={e=>{setp("yearsExp",e.target.value);fillSalary(profile.jobTitle,e.target.value,profile.city);}}/></div></div>
          <div className="f"><label>Industry</label><div className="sw"><select value={profile.industry} onChange={e=>setp("industry",e.target.value)}><option value="">Select sector</option>{["Technology","Finance & Banking","Healthcare","Education","Legal","Marketing & Media","Sales & BD","HR & People","Operations & Logistics","Engineering","Creative & Design","Government","Entrepreneurship","Other"].map(s=><option key={s}>{s}</option>)}</select></div></div>
          <div className="f"><label>Gross annual salary (€) <span className="pretag">Market estimate</span></label><input type="number" placeholder="60000" value={profile.grossIncome} onChange={e=>handleGross(e.target.value)}/><SalaryDisplay gross={profile.grossIncome} rangeMin={profile.salarySource?.rangeMin} rangeMax={profile.salarySource?.rangeMax} sector={profile.salarySource?.sector}/></div>
          <div className="f"><label>Net annual salary (€) <span className="pretag">Auto-calculated</span></label><input type="number" value={profile.netIncome} onChange={e=>setp("netIncome",e.target.value)}/></div>
        </div>
        <div className="navbtns"><button className="bbtn" onClick={()=>setScreen("step2")}>← Back</button><button className="nbtn" onClick={()=>setScreen("step4")} disabled={!profile.employmentType||!profile.jobTitle}>Continue →</button></div>
      </div></div></div></>);

  if(screen==="step4") return(<><style>{css}</style>
    <div className="onboard"><div className="ob-hdr"><div className="logo">Wealthline</div><Prog step={4}/></div>
      <div className="ob-body"><div className="ob-card">
        <div className="slbl">Step 4 of 4</div><h2 className="sttl">Your <em>financial</em><br/>mindset</h2>
        <p className="ssub">Shapes your benchmarks. You'll add salary increases and adjust costs in the dashboard.</p>
        <div className="fg">
          <div className="f"><label>Primary financial goal</label><div className="chips">{["Retire early","Build long-term wealth","Buy a home","Pay off debt","Financial security","Grow income","Support my family"].map(v=><button key={v} className={`chip ${profile.goal===v?"on":""}`} onClick={()=>setp("goal",v)}>{v}</button>)}</div></div>
          <div className="f"><label>Biggest concern</label><div className="chips">{["Not saving enough","Cost of living","Income stability","Mortgage/rent","Retirement gap","Debt","Inflation","None"].map(v=><button key={v} className={`chip ${profile.concern===v?"on":""}`} onClick={()=>setp("concern",v)}>{v}</button>)}</div></div>
          <div className="ff2" style={{marginTop:8}}><div className="ff"><label>Savings rate %</label><input type="number" value={profile.savingsRate||10} onChange={e=>setp("savingsRate",e.target.value)}/></div><div className="ff"><label>Retirement age</label><input type="number" value={profile.retireAge} onChange={e=>setp("retireAge",e.target.value)}/></div></div>
        </div>
        <div className="navbtns"><button className="bbtn" onClick={()=>setScreen("step3")}>← Back</button><button className="nbtn" onClick={finishOnboarding} disabled={!profile.goal}>Finish & go to dashboard →</button></div>
      </div></div></div></>);

  // ─── DASHBOARD ────────────────────────────────────────────────────────────────
  const costYears=["base",String(nowYear()-1),String(nowYear()),...Array.from({length:8},(_,i)=>String(nowYear()+1+i))];

  return(<><style>{css}</style>
    <div className="dash">
      <div className="dash-hdr">
        <div className="logo">Wealthline</div>
        <div className="dash-acts">
          <div style={{fontFamily:"DM Mono,monospace",fontSize:11,color:"var(--dim)"}}><strong style={{color:"var(--txt)"}}>{profile.firstName||user.replace(/_/g," ")}</strong>{profile.city?` · ${profile.city}`:""}{profile.hasPartner?` & ${profile.partnerName||"Partner"}`:""}</div>
          {saveStatus==="saved"&&<div className="save-ind">✓ Saved</div>}
          {saveStatus==="saving"&&<div style={{fontFamily:"DM Mono,monospace",fontSize:10,color:"var(--dim)"}}>Saving...</div>}
          <button className="out-btn" onClick={handleLogout}>Log out</button>
        </div>
      </div>
      <div className="tabs">
        {[["overview","Overview"],["income","Income"],["budget","Budget"],["costs","Costs"],["savings","Savings"],["forecast","Forecast"],["export","Export"]].map(([t,l])=>(
          <div key={t} className={`tab ${tab===t?"on":""}`} onClick={()=>setTab(t)}>{l}</div>
        ))}
      </div>
      <div className="db">

        {/* ── OVERVIEW ── */}
        {tab==="overview"&&<>
          <div className="dttl">{profile.firstName?`${profile.firstName}'s`:"Your"} <em>financial</em> overview</div>
          <div className="dsub">Gross vs net salary, household income, budget split, and lifetime projection.</div>
          <div className="cc">
            <div className="cttl">Salary — gross vs net</div>
            <div style={{display:"grid",gridTemplateColumns:profile.hasPartner?"1fr 1fr":"1fr",gap:16}}>
              <div>
                <div style={{fontFamily:"DM Mono,monospace",fontSize:10,letterSpacing:".1em",textTransform:"uppercase",color:"var(--gold)",marginBottom:8}}>{profile.firstName||"You"}</div>
                <div className="ff2"><div className="ff"><label>Gross / yr</label><input type="number" value={profile.grossIncome} onChange={e=>handleGross(e.target.value)}/></div><div className="ff"><label>Net / yr</label><input type="number" value={profile.netIncome} onChange={e=>setp("netIncome",e.target.value)}/></div></div>
                <SalaryDisplay gross={profile.grossIncome} rangeMin={profile.salarySource?.rangeMin} rangeMax={profile.salarySource?.rangeMax} sector={profile.salarySource?.sector}/>
              </div>
              {profile.hasPartner&&<div>
                <div style={{fontFamily:"DM Mono,monospace",fontSize:10,letterSpacing:".1em",textTransform:"uppercase",color:"var(--blue)",marginBottom:8}}>{profile.partnerName||"Partner"}</div>
                <div className="ff2"><div className="ff"><label>Gross / yr</label><input type="number" value={profile.partnerGrossIncome} onChange={e=>handlePartnerGross(e.target.value)}/></div><div className="ff"><label>Net / yr</label><input type="number" value={profile.partnerNetIncome} onChange={e=>setp("partnerNetIncome",e.target.value)}/></div></div>
                <SalaryDisplay gross={profile.partnerGrossIncome} rangeMin={profile.partnerSalarySource?.rangeMin} rangeMax={profile.partnerSalarySource?.rangeMax} sector={profile.partnerSalarySource?.sector}/>
              </div>}
            </div>
            {profile.hasPartner&&<div style={{marginTop:14,padding:"12px 16px",background:"var(--surf2)",borderRadius:"var(--r)",display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
              <span style={{fontFamily:"DM Mono,monospace",fontSize:10,letterSpacing:".1em",textTransform:"uppercase",color:"var(--gold)"}}>Combined household</span>
              <div style={{display:"flex",gap:24,fontFamily:"DM Mono,monospace",fontSize:12}}>
                <span>Gross: <strong style={{color:"var(--txt)"}}>{fmtFull(grossHH)}/yr</strong></span>
                <span>Net: <strong style={{color:"var(--green)"}}>{fmtFull(netHH)}/yr</strong></span>
              </div>
            </div>}
          </div>
          {otherIncome.length>0&&<div style={{background:"rgba(82,183,136,0.06)",border:"1px solid rgba(82,183,136,0.2)",borderRadius:"var(--r)",padding:"10px 16px",marginBottom:12,display:"flex",alignItems:"center",gap:16,flexWrap:"wrap",fontFamily:"DM Mono,monospace",fontSize:11}}>
            <span style={{color:"var(--green)",fontWeight:600}}>+ Other income active this year:</span>
            {otherIncome.filter(oi=>{const yr=nowYear();return(!oi.startYear||Number(oi.startYear)<=yr)&&(!oi.endYear||Number(oi.endYear)>=yr);}).map(oi=>{
              const mo=oi.frequency==="Monthly"?Number(oi.amount)||0:oi.frequency==="Quarterly"?(Number(oi.amount)||0)/3:(Number(oi.amount)||0)/12;
              return <span key={oi.id} style={{color:"var(--mid)"}}>{oi.label}: <strong style={{color:"var(--green)"}}>{fmtFull(mo*12)}/yr</strong></span>;
            })}
          </div>}
          <div className="krow">
            <div className="kpi"><div className="klbl">Net household / mo</div><div className="kval gold">{fmtFull(netMo)}</div><div className="ksub">Salary + other income</div></div>
            <div className="kpi"><div className="klbl">Annual costs ({costYear==="base"?"base":costYear})</div><div className="kval red">{fmt(totalAnnualCosts)}</div><div className="ksub">All categories</div></div>
            <div className="kpi"><div className="klbl">Savings target / mo</div><div className="kval green">{fmtFull(savBudget)}</div><div className="ksub">{budget.categories.find(c=>c.id==="savings")?.pct||35}% of income</div></div>
            {/* CHANGE #4: Show annual savings in brackets */}
            <div className="kpi"><div className="klbl">Savings balance</div><div className="kval blue">{fmtFull(getSavBal(nowYM()))}</div><div className="ksub" style={{color:"var(--green)"}}>(+{fmtFull(annualSavings)}/yr target)</div></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"300px 1fr",gap:18,alignItems:"start"}}>
            <div className="cc">
              <div className="cttl">Forecast inputs</div>
              <div className="ff2"><div className="ff"><label>Age</label><input type="number" value={profile.age} onChange={e=>setp("age",e.target.value)}/></div><div className="ff"><label>Retire at</label><input type="number" value={profile.retireAge} onChange={e=>setp("retireAge",e.target.value)}/></div></div>
              <div className="ff"><label>Savings rate %</label><input type="number" value={profile.savingsRate||10} onChange={e=>setp("savingsRate",e.target.value)}/></div>
              <div className="ff"><label>Anthropic API key</label><input type="password" placeholder="sk-ant-..." value={profile.apiKey} onChange={e=>setp("apiKey",e.target.value)}/><div className="inote">console.anthropic.com</div></div>
              <button style={{width:"100%",padding:"12px",background:"var(--gold)",border:"none",borderRadius:"var(--r)",color:"#080a0d",fontFamily:"Syne,sans-serif",fontSize:"12px",fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",cursor:"pointer",marginTop:14}} onClick={handleGen} disabled={!profile.netIncome}>Generate lifetime forecast →</button>
            </div>
            <div>
              {!forecast?<div className="empty-d"><div className="ei">◈</div><div>Fill inputs and click Generate</div></div>:<>
                <div className="krow"><div className="kpi"><div className="klbl">Lifetime net earnings</div><div className="kval gold">{fmt(last.cumEarnings)}</div><div className="ksub">Age {profile.age}–{profile.retireAge}</div></div><div className="kpi"><div className="klbl">Savings at retirement</div><div className="kval green">{fmt(last.cumSavings)}</div></div><div className="kpi"><div className="klbl">Annual surplus now</div><div className={`kval ${first.surplus>=0?"green":"red"}`}>€{Math.abs(first.surplus).toLocaleString()}</div></div>{profile.hasPartner&&<div className="kpi"><div className="klbl">Combined net/yr</div><div className="kval blue">{fmt(netHH)}</div></div>}</div>
                <div className="cc">
                  <div className="cttl">Cumulative earnings & savings</div>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#c8a96e" stopOpacity={0.22}/><stop offset="95%" stopColor="#c8a96e" stopOpacity={0}/></linearGradient>
                        <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#52b788" stopOpacity={0.22}/><stop offset="95%" stopColor="#52b788" stopOpacity={0}/></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1c2130"/>
                      <XAxis dataKey="age" stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}}/>
                      <YAxis stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}} tickFormatter={fmt}/>
                      <Tooltip content={<Tip/>}/>
                      <Legend wrapperStyle={{fontFamily:"DM Mono",fontSize:10}}/>
                      <Area type="monotone" dataKey="cumEarnings" name="Total Earned" stroke="#c8a96e" fill="url(#ga)" strokeWidth={1.5}/>
                      <Area type="monotone" dataKey="cumSavings" name="Total Saved" stroke="#52b788" fill="url(#gb)" strokeWidth={1.5}/>
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </>}
            </div>
          </div>
          {(loadingAI||insights)&&<div className="isec"><div className="plbl">AI Insights</div>{loadingAI?<div className="lrow"><div className="dots"><span/><span/><span/></div>Analysing...</div>:<div className="ig">{insights?.map((it,i)=><div key={i} className="ic"><div className="icttl">{it.title}</div><div className="icbdy">{it.body}</div></div>)}</div>}</div>}
        </>}

        {/* ── INCOME TAB ── */}
        {tab==="income"&&<>
          <div className="dttl">Income <em>schedule</em></div>
          <div className="dsub">Set current income and schedule future salary increases. Tax breakdown included.</div>
          {[
            {person:profile.firstName||"You",gross:profile.grossIncome,net:profile.netIncome,schedule:salarySchedule,setSchedule:setSalarySchedule,newSched:newSchedSelf,setNewSched:setNewSchedSelf,handleGrossFn:handleGross,src:profile.salarySource,isPartner:false},
            ...(profile.hasPartner?[{person:profile.partnerName||"Partner",gross:profile.partnerGrossIncome,net:profile.partnerNetIncome,schedule:partnerSalarySchedule,setSchedule:setPartnerSalarySchedule,newSched:newSchedPart,setNewSched:setNewSchedPart,handleGrossFn:handlePartnerGross,src:profile.partnerSalarySource,isPartner:true}]:[])
          ].map(p=>(
            <div key={p.person} className="income-person">
              <div className="inc-name">{p.person}</div>
              <div className="ff2" style={{marginBottom:16}}>
                <div className="ff"><label>Current gross / yr</label><input type="number" value={p.gross} onChange={e=>p.handleGrossFn(e.target.value)}/></div>
                <div className="ff"><label>Current net / yr (est.)</label><input type="number" value={p.net} onChange={e=>setp(p.isPartner?"partnerNetIncome":"netIncome",e.target.value)}/></div>
              </div>
              <SalaryDisplay gross={p.gross} rangeMin={p.src?.rangeMin} rangeMax={p.src?.rangeMax} sector={p.src?.sector}/>

              {/* CHANGE #3: Tax breakdown */}
              <TaxBreakdownCard gross={p.gross} label={`${p.person}'s tax calculation`}/>

              <div style={{marginTop:20}}>
                <div style={{fontFamily:"DM Mono,monospace",fontSize:10,letterSpacing:".12em",textTransform:"uppercase",color:"var(--gold)",marginBottom:10}}>Salary increase schedule</div>
                {p.schedule.length===0&&<div style={{fontFamily:"DM Mono,monospace",fontSize:12,color:"var(--dim)",marginBottom:12}}>No increases scheduled. Add below to model future promotions or pay rises.</div>}
                {p.schedule.length>0&&<table className="sched-tbl"><thead><tr><th>Year</th><th>New gross / yr</th><th>Net / yr (est.)</th><th>Label</th><th></th></tr></thead>
                  <tbody>{[...p.schedule].sort((a,b)=>Number(a.year)-Number(b.year)).map(e=><tr key={e.id}><td style={{fontFamily:"DM Mono,monospace",color:"var(--gold)"}}>{e.year}</td><td>{fmtFull(Number(e.gross))}</td><td style={{color:"var(--green)"}}>{fmtFull(grossToNet(Number(e.gross)))}</td><td style={{color:"var(--dim)"}}>{e.label}</td><td><button className="del-btn" onClick={()=>p.setSchedule(s=>s.filter(x=>x.id!==e.id))}>✕</button></td></tr>)}</tbody>
                </table>}
                <div className="add-sched-row">
                  <input className="si" type="number" placeholder="Year" value={p.newSched.year} onChange={e=>p.setNewSched(s=>({...s,year:e.target.value}))}/>
                  <input className="si" type="number" placeholder="New gross €" value={p.newSched.gross} onChange={e=>p.setNewSched(s=>({...s,gross:e.target.value}))}/>
                  <div style={{fontFamily:"DM Mono,monospace",fontSize:11,color:"var(--green)",alignSelf:"center"}}>{p.newSched.gross?`Net: ${fmtFull(grossToNet(Number(p.newSched.gross)))}`:"Net auto-calc"}</div>
                  <input className="si" placeholder="Label (e.g. Promotion)" value={p.newSched.label} onChange={e=>p.setNewSched(s=>({...s,label:e.target.value}))}/>
                  <button className="sa-btn" onClick={()=>{if(p.newSched.year&&p.newSched.gross){p.setSchedule(s=>[...s.filter(x=>x.year!==p.newSched.year),{id:uid(),year:p.newSched.year,gross:p.newSched.gross,label:p.newSched.label}]);p.setNewSched({year:"",gross:"",label:""});}}}>+ Add</button>
                </div>
              </div>
              {p.schedule.length>0&&<>
                <div className="div"/>
                <ResponsiveContainer width="100%" height={140}>
                  <LineChart data={Array.from({length:Math.min(Number(profile.retireAge||65)-Number(profile.age||30)+1,30)},(_,i)=>{const yr=nowYear()+i;const inc=getIncomeForYear(p.schedule,p.gross,yr);return{year:yr,gross:inc.gross,net:inc.net};})}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1c2130"/>
                    <XAxis dataKey="year" stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}}/>
                    <YAxis stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}} tickFormatter={fmt}/>
                    <Tooltip formatter={v=>[fmtFull(v)]}/>
                    <Legend wrapperStyle={{fontFamily:"DM Mono",fontSize:10}}/>
                    <Line type="stepAfter" dataKey="gross" name="Gross" stroke="#c8a96e" strokeWidth={1.5} dot={false}/>
                    <Line type="stepAfter" dataKey="net" name="Net (est.)" stroke="#52b788" strokeWidth={1.5} dot={false}/>
                  </LineChart>
                </ResponsiveContainer>
              </>}
            </div>
          ))}
          <div className="inote" style={{marginBottom:20}}>Salary changes are applied from January of the specified year. Re-generate the forecast in Overview after adding entries.</div>

          {/* OTHER INCOME */}
          <div className="cc">
            <div className="cttl">Other income sources
              <span style={{fontFamily:"DM Mono,monospace",fontSize:10,color:"var(--dim)"}}>Rental, dividends, freelance, benefits, etc.</span>
            </div>
            {otherIncome.length===0&&<div style={{fontFamily:"DM Mono,monospace",fontSize:12,color:"var(--dim)",padding:"12px 0"}}>No other income added yet.</div>}
            {otherIncome.length>0&&<>
              <table className="sched-tbl" style={{marginBottom:12}}>
                <thead><tr><th>Label</th><th>Category</th><th>Amount</th><th>Frequency</th><th>Person</th><th>From</th><th>Until</th><th>Annual</th><th></th></tr></thead>
                <tbody>
                  {otherIncome.map(oi=>{
                    const mo=oi.frequency==="Monthly"?Number(oi.amount)||0:oi.frequency==="Quarterly"?(Number(oi.amount)||0)/3:(Number(oi.amount)||0)/12;
                    return <tr key={oi.id}>
                      <td style={{color:"var(--txt)",fontWeight:500}}>{oi.label}</td>
                      <td><span style={{fontFamily:"DM Mono,monospace",fontSize:10,padding:"2px 8px",borderRadius:10,background:"var(--gd)",color:"var(--gold)"}}>{oi.category}</span></td>
                      <td style={{fontFamily:"DM Mono,monospace",color:"var(--green)"}}>{fmtFull(Number(oi.amount)||0)}</td>
                      <td style={{fontFamily:"DM Mono,monospace",fontSize:11,color:"var(--dim)"}}>{oi.frequency}</td>
                      <td style={{fontFamily:"DM Mono,monospace",fontSize:11,color:"var(--dim)"}}>{oi.person==="joint"?"Joint":oi.person==="self"?(profile.firstName||"You"):(profile.partnerName||"Partner")}</td>
                      <td style={{fontFamily:"DM Mono,monospace",fontSize:11,color:"var(--dim)"}}>{oi.startYear||"Now"}</td>
                      <td style={{fontFamily:"DM Mono,monospace",fontSize:11,color:"var(--dim)"}}>{oi.endYear||"Ongoing"}</td>
                      <td style={{fontFamily:"DM Mono,monospace",color:"var(--green)"}}>{fmtFull(mo*12)}/yr</td>
                      <td><button className="del-btn" onClick={()=>setOtherIncome(p=>p.filter(x=>x.id!==oi.id))}>✕</button></td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </>}
            <div style={{background:"var(--surf2)",border:"1px solid var(--bdr2)",borderRadius:"var(--r)",padding:16}}>
              <div style={{fontFamily:"DM Mono,monospace",fontSize:10,letterSpacing:".1em",textTransform:"uppercase",color:"var(--gold)",marginBottom:12}}>Add income source</div>
              <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:10,marginBottom:10}}>
                <div><label style={{display:"block",fontFamily:"DM Mono,monospace",fontSize:10,textTransform:"uppercase",color:"var(--dim)",marginBottom:5}}>Label</label><input style={{width:"100%",background:"var(--surf)",border:"1px solid var(--bdr2)",borderRadius:"var(--r)",padding:"9px 12px",color:"var(--txt)",fontFamily:"DM Mono,monospace",fontSize:13,outline:"none"}} type="text" placeholder="e.g. Rental income" value={newOI.label} onChange={e=>setNewOI(p=>({...p,label:e.target.value}))}/></div>
                <div><label style={{display:"block",fontFamily:"DM Mono,monospace",fontSize:10,textTransform:"uppercase",color:"var(--dim)",marginBottom:5}}>Category</label>
                  <select style={{width:"100%",background:"var(--surf)",border:"1px solid var(--bdr2)",borderRadius:"var(--r)",padding:"9px 12px",color:"var(--txt)",fontFamily:"DM Mono,monospace",fontSize:12,outline:"none",appearance:"none"}} value={newOI.category} onChange={e=>setNewOI(p=>({...p,category:e.target.value}))}>
                    {["Rental","Dividend","Freelance / Side income","Investment return","Benefit / Subsidy","Pension","Gift / Inheritance","Other"].map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
                <div><label style={{display:"block",fontFamily:"DM Mono,monospace",fontSize:10,textTransform:"uppercase",color:"var(--dim)",marginBottom:5}}>Frequency</label>
                  <select style={{width:"100%",background:"var(--surf)",border:"1px solid var(--bdr2)",borderRadius:"var(--r)",padding:"9px 12px",color:"var(--txt)",fontFamily:"DM Mono,monospace",fontSize:12,outline:"none",appearance:"none"}} value={newOI.frequency} onChange={e=>setNewOI(p=>({...p,frequency:e.target.value}))}>
                    {["Monthly","Quarterly","Annually"].map(f=><option key={f}>{f}</option>)}
                  </select>
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:profile.hasPartner?"1fr 1fr 1fr 1fr auto":"1fr 1fr 1fr auto",gap:10,alignItems:"end"}}>
                <div><label style={{display:"block",fontFamily:"DM Mono,monospace",fontSize:10,textTransform:"uppercase",color:"var(--dim)",marginBottom:5}}>Amount (€)</label><input style={{width:"100%",background:"var(--surf)",border:"1px solid var(--bdr2)",borderRadius:"var(--r)",padding:"9px 12px",color:"var(--txt)",fontFamily:"DM Mono,monospace",fontSize:13,outline:"none"}} type="number" placeholder="0" value={newOI.amount} onChange={e=>setNewOI(p=>({...p,amount:e.target.value}))}/></div>
                {profile.hasPartner&&<div><label style={{display:"block",fontFamily:"DM Mono,monospace",fontSize:10,textTransform:"uppercase",color:"var(--dim)",marginBottom:5}}>Attributed to</label>
                  <select style={{width:"100%",background:"var(--surf)",border:"1px solid var(--bdr2)",borderRadius:"var(--r)",padding:"9px 12px",color:"var(--txt)",fontFamily:"DM Mono,monospace",fontSize:12,outline:"none",appearance:"none"}} value={newOI.person} onChange={e=>setNewOI(p=>({...p,person:e.target.value}))}>
                    <option value="joint">Joint household</option>
                    <option value="self">{profile.firstName||"You"}</option>
                    <option value="partner">{profile.partnerName||"Partner"}</option>
                  </select>
                </div>}
                <div><label style={{display:"block",fontFamily:"DM Mono,monospace",fontSize:10,textTransform:"uppercase",color:"var(--dim)",marginBottom:5}}>Start year</label><input style={{width:"100%",background:"var(--surf)",border:"1px solid var(--bdr2)",borderRadius:"var(--r)",padding:"9px 12px",color:"var(--txt)",fontFamily:"DM Mono,monospace",fontSize:13,outline:"none"}} type="number" placeholder={String(nowYear())} value={newOI.startYear} onChange={e=>setNewOI(p=>({...p,startYear:e.target.value}))}/></div>
                <div><label style={{display:"block",fontFamily:"DM Mono,monospace",fontSize:10,textTransform:"uppercase",color:"var(--dim)",marginBottom:5}}>End year (blank = ongoing)</label><input style={{width:"100%",background:"var(--surf)",border:"1px solid var(--bdr2)",borderRadius:"var(--r)",padding:"9px 12px",color:"var(--txt)",fontFamily:"DM Mono,monospace",fontSize:13,outline:"none"}} type="number" placeholder="Ongoing" value={newOI.endYear} onChange={e=>setNewOI(p=>({...p,endYear:e.target.value}))}/></div>
                <button style={{padding:"11px 18px",background:"var(--gold)",border:"none",borderRadius:"var(--r)",color:"#080a0d",fontFamily:"DM Mono,monospace",fontSize:11,letterSpacing:".08em",textTransform:"uppercase",cursor:"pointer",fontWeight:700,whiteSpace:"nowrap"}} onClick={()=>{if(!newOI.label||!newOI.amount)return;setOtherIncome(p=>[...p,{...newOI,id:uid()}]);setNewOI({label:"",category:"Rental",amount:"",frequency:"Monthly",person:"joint",startYear:String(nowYear()),endYear:""});}}>+ Add</button>
              </div>
            </div>
          </div>
        </>}

        {/* ── BUDGET TAB ── CHANGE #2: Removed buffer, add/remove splits */}
        {tab==="budget"&&<>
          <div className="dttl">Budget <em>allocation</em></div>
          <div className="dsub">Split your net monthly income across categories. All must sum to 100%.</div>
          <div className="cc">
            <div className="cttl">
              Income split
              <div style={{fontFamily:"DM Mono,monospace",fontSize:11,color:Math.abs(budTotal-100)<0.5?"var(--green)":"var(--red)"}}>
                {budTotal.toFixed(1)}% / 100% {Math.abs(budTotal-100)<0.5?"✓":"⚠ must equal 100%"}
              </div>
            </div>
            {budget.categories.map(cat=>{
              const total=netMo*(Number(cat.pct)/100);
              return <div key={cat.id} className="bud-cat">
                <div className="bud-cat-hdr">
                  <div className="bud-dot" style={{background:cat.color}}/>
                  {cat.id==="savings"
                    ? <div className="bud-label">{cat.label}</div>
                    : <input style={{flex:1,background:"transparent",border:"none",color:"var(--txt)",fontFamily:"Syne,sans-serif",fontSize:15,fontWeight:600,outline:"none"}} value={cat.label} onChange={e=>renameBudgetCat(cat.id,e.target.value)}/>
                  }
                  <input className="bud-pct-inp" type="number" value={cat.pct} min="0" max="100" step="0.5" onChange={e=>updateBudgetPct(cat.id,e.target.value)}/>
                  <span style={{fontFamily:"DM Mono,monospace",fontSize:12,color:"var(--dim)"}}>%</span>
                  <div className="bud-amt">{fmtFull(total)}/mo</div>
                  {cat.id!=="savings"&&<button className="del-btn" onClick={()=>removeBudgetCat(cat.id)} title="Remove category">✕</button>}
                </div>
                <input type="range" className="bud-slider" min="0" max="60" step="0.5" value={cat.pct} onChange={e=>updateBudgetPct(cat.id,e.target.value)}/>
                <div style={{display:"flex",justifyContent:"space-between",fontFamily:"DM Mono,monospace",fontSize:11,color:"var(--dim)",marginTop:4}}>
                  <span>Annual: <strong style={{color:"var(--gold)"}}>{fmtFull(total*12)}</strong></span>
                </div>
              </div>;
            })}
            <button className="add-row" onClick={addBudgetCat}>+ Add income split category</button>
            <div className="alloc-bar" style={{marginTop:16}}>
              {budget.categories.map(cat=>(
                <div key={cat.id} className="aseg" style={{width:`${Number(cat.pct)}%`,background:cat.color,color:Number(cat.pct)>8?"#fff":"transparent",fontSize:9,minWidth:Number(cat.pct)>3?0:0}}>{Number(cat.pct)>8?cat.label.split(" ")[0]:""}</div>
              ))}
              {budTotal<100&&<div className="aseg" style={{width:`${100-budTotal}%`,background:"var(--bdr2)",color:"var(--dim)",fontSize:9}}>{100-budTotal>5?`${(100-budTotal).toFixed(1)}%`:""}</div>}
            </div>
            <div className="bud-total-row" style={{background:Math.abs(budTotal-100)<0.5?"rgba(82,183,136,0.08)":"rgba(224,112,112,0.08)",border:`1px solid ${Math.abs(budTotal-100)<0.5?"rgba(82,183,136,0.2)":"rgba(224,112,112,0.2)"}`}}>
              <span style={{color:"var(--mid)"}}>Total allocation</span>
              <span style={{color:Math.abs(budTotal-100)<0.5?"var(--green)":"var(--red)"}}>{budTotal.toFixed(1)}%</span>
            </div>
          </div>
          <div className="cc">
            <div className="cttl">Savings account starting point</div>
            <div className="ff2"><div className="ff"><label>Current balance (€)</label><input type="number" value={budget.savingsBalance} onChange={e=>setBudget(b=>({...b,savingsBalance:e.target.value}))}/></div><div className="ff"><label>Balance as of (month)</label><input type="month" value={budget.savingsStartDate} onChange={e=>setBudget(b=>({...b,savingsStartDate:e.target.value}))}/></div></div>
          </div>
        </>}

        {/* ── COSTS TAB ── CHANGE #1: Single baseline input */}
        {tab==="costs"&&<>
          <div className="dttl">Cost <em>plan</em></div>
          <div className="dsub">Enter a single monthly amount per cost item. Base is the default all future years inherit. Override specific years for the forecast.</div>
          <div className="yr-tabs">
            {costYears.map(y=><button key={y} className={`yr-tab ${costYear===y?"on":""}`} onClick={()=>setCostYear(y)}>
              {y==="base"?"📋 Base / Default":y+(Number(y)===nowYear()?" (now)":Number(y)<nowYear()?" (past)":"")}
            </button>)}
          </div>
          <div style={{fontFamily:"DM Mono,monospace",fontSize:11,color:"var(--dim)",marginBottom:14,padding:"10px 14px",background:"var(--surf2)",borderRadius:"var(--r)",border:"1px solid var(--bdr)"}}>
            {costYear==="base"
              ? <span>📋 <strong style={{color:"var(--gold)"}}>Base / Default</strong> — Your standard monthly costs. All future years inherit these unless overridden.</span>
              : <span>Editing: <strong style={{color:"var(--gold)"}}>{costYear}</strong> — Blank fields inherit from Base. Only enter what changes this year.{Number(costYear)>nowYear()&&<span style={{marginLeft:12,color:"var(--orange)"}}>⚡ Future year</span>}</span>
            }
          </div>
          {cats.map(cat=>{
            const open=!!openSec[cat.id];
            const catAnnual=cat.items.reduce((s,item)=>{
              if(cat.dual){return s+annualForKey(`${cat.id}__${item.id}__you`,costYear)+(profile.hasPartner?annualForKey(`${cat.id}__${item.id}__partner`,costYear):0);}
              return s+annualForKey(`${cat.id}__${item.id}`,costYear);
            },0);
            return <div key={cat.id} className="cost-sec">
              <div className="cost-sec-hdr" onClick={()=>setOpenSec(p=>({...p,[cat.id]:!p[cat.id]}))}>
                <div className="csh-icon">{cat.icon}</div>
                <div className="csh-lbl">{cat.label}</div>
                <div className="csh-tot">{fmtFull(catAnnual)}/yr</div>
                <div className={`csh-arr ${open?"open":""}`}>▾</div>
              </div>
              {open&&<div>
                {/* Column headers */}
                <div style={{display:"flex",alignItems:"center",gap:12,padding:"6px 16px",background:"var(--surf3)",borderBottom:"1px solid var(--bdr)",fontFamily:"DM Mono,monospace",fontSize:9,letterSpacing:".1em",textTransform:"uppercase",color:"var(--dim)"}}>
                  <div style={{flex:1,minWidth:160}}>Item</div>
                  <div style={{width:110,textAlign:"right"}}>€ / month</div>
                  <div style={{minWidth:90,textAlign:"right"}}>Annual</div>
                </div>
                {cat.items.map(item=>{
                  if(cat.dual){
                    const yk=`${cat.id}__${item.id}__you`, pk=`${cat.id}__${item.id}__partner`;
                    const yVal=getCostVal(yk,costYear), pVal=profile.hasPartner?getCostVal(pk,costYear):0;
                    const yAnn=annualForKey(yk,costYear), pAnn=profile.hasPartner?annualForKey(pk,costYear):0;
                    const yOverride=costYear!=="base"?yearOverrides[String(costYear)]?.[yk]:undefined;
                    const pOverride=costYear!=="base"?yearOverrides[String(costYear)]?.[pk]:undefined;
                    return <div key={item.id}>
                      {item.hasEndDate&&<div className="end-date-row"><span className="ed-lbl">{item.label} — paid off:</span><input className="ed-inp" type="month" value={endDates[yk]||""} onChange={e=>setEndDates(p=>({...p,[yk]:e.target.value||undefined,[pk]:e.target.value||undefined}))}/></div>}
                      <div className="cost-item-row">
                        <div className="ci-label you">{profile.firstName||"You"} — {item.label}</div>
                        <input className="ci-input" type="number"
                          placeholder={costYear==="base"?"0":String(Number(baseCosts[yk])||0)}
                          value={costYear==="base"?(baseCosts[yk]||""):(yOverride!==undefined&&yOverride!==""?yOverride:"")}
                          onChange={e=>setCostVal(yk,costYear,e.target.value)}/>
                        <div className="ci-annual">{fmtFull(yAnn)}/yr</div>
                      </div>
                      {profile.hasPartner&&<div className="cost-item-row">
                        <div className="ci-label partner">{profile.partnerName||"Partner"} — {item.label}</div>
                        <input className="ci-input" type="number"
                          placeholder={costYear==="base"?"0":String(Number(baseCosts[pk])||0)}
                          value={costYear==="base"?(baseCosts[pk]||""):(pOverride!==undefined&&pOverride!==""?pOverride:"")}
                          onChange={e=>setCostVal(pk,costYear,e.target.value)}/>
                        <div className="ci-annual">{fmtFull(pAnn)}/yr</div>
                      </div>}
                    </div>;
                  } else {
                    const k=`${cat.id}__${item.id}`;
                    const ann=annualForKey(k,costYear);
                    const override=costYear!=="base"?yearOverrides[String(costYear)]?.[k]:undefined;
                    return <div key={item.id}>
                      {item.hasEndDate&&<div className="end-date-row"><span className="ed-lbl">{item.label} — paid off:</span><input className="ed-inp" type="month" value={endDates[k]||""} onChange={e=>setEndDates(p=>({...p,[k]:e.target.value||undefined}))}/></div>}
                      <div className="cost-item-row">
                        <div className="ci-label">{item.label}</div>
                        <input className="ci-input" type="number"
                          placeholder={costYear==="base"?"0":String(Number(baseCosts[k])||0)}
                          value={costYear==="base"?(baseCosts[k]||""):(override!==undefined&&override!==""?override:"")}
                          onChange={e=>setCostVal(k,costYear,e.target.value)}/>
                        <div className="ci-annual">{fmtFull(ann)}/yr</div>
                      </div>
                    </div>;
                  }
                })}
              </div>}
            </div>;
          })}
          <div style={{marginTop:12,padding:"10px 16px",background:"var(--surf2)",borderRadius:"var(--r)",display:"flex",justifyContent:"space-between",fontFamily:"DM Mono,monospace",fontSize:12,border:"1px solid var(--bdr)"}}>
            <span style={{color:"var(--dim)"}}>Total annual costs ({costYear})</span>
            <span style={{color:"var(--gold)"}}>{fmtFull(totalAnnualCosts)}/yr · {fmtFull(totalAnnualCosts/12)}/mo avg</span>
          </div>
        </>}

        {/* ── SAVINGS TAB ── */}
        {tab==="savings"&&<>
          <div className="dttl">Savings <em>waterfall</em></div>
          <div className="dsub">24-month projection and transaction log.</div>
          <div className="krow k3">
            <div className="kpi"><div className="klbl">Opening balance</div><div className="kval gold">{fmtFull(Number(budget.savingsBalance)||0)}</div><div className="ksub">As of {fmtMo(budget.savingsStartDate)}</div></div>
            <div className="kpi"><div className="klbl">Current balance (est.)</div><div className="kval green">{fmtFull(getSavBal(nowYM()))}</div><div className="ksub">{fmtMo(nowYM())}</div></div>
            <div className="kpi"><div className="klbl">Monthly savings target</div><div className="kval blue">{fmtFull(savBudget)}</div><div className="ksub">{budget.categories.find(c=>c.id==="savings")?.pct||35}% of net income</div></div>
          </div>
          <div className="cc"><div className="cttl">24-month projection</div>
            <ResponsiveContainer width="100%" height={200}><AreaChart data={savChartData}><defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#52b788" stopOpacity={0.25}/><stop offset="95%" stopColor="#52b788" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#1c2130"/><XAxis dataKey="month" stroke="#6b7280" tick={{fontSize:9,fontFamily:"DM Mono"}} interval={2}/><YAxis stroke="#6b7280" tick={{fontSize:9,fontFamily:"DM Mono"}} tickFormatter={fmt}/><Tooltip formatter={v=>[fmtFull(v)]}/><Area type="monotone" dataKey="balance" name="Balance" stroke="#52b788" fill="url(#gs)" strokeWidth={2}/></AreaChart></ResponsiveContainer>
          </div>
          <div className="sav-lay">
            <div className="cc"><div className="cttl">Transaction log</div>
              {savingsTxns.length===0&&<div style={{fontFamily:"DM Mono,monospace",fontSize:12,color:"var(--dim)",padding:"16px 0"}}>No transactions logged.</div>}
              {[...savingsTxns].sort((a,b)=>b.date.localeCompare(a.date)).map(t=><div key={t.id} className="log-row"><div className="log-date">{t.date.slice(0,7)}</div><div className={`log-type ${t.type==="in"?"lt-in":t.type==="out"?"lt-out":"lt-inv"}`}>{t.type==="in"?"In":t.type==="out"?"Out":"Invest"}</div><div className="log-lbl">{t.label}</div><div style={{fontFamily:"DM Mono,monospace",fontSize:12,color:t.type==="in"?"var(--green)":"var(--red)"}}>{t.type==="in"?"+":"-"}{fmtFull(t.amount)}</div><button className="del-btn" onClick={()=>setSavingsTxns(p=>p.filter(x=>x.id!==t.id))}>✕</button></div>)}
              {showAddTxn&&<div className="txn-form"><div className="ttype-row">{[["in","+ Inflow"],["out","− Withdrawal"],["investment","→ Investment"]].map(([tp,l])=><button key={tp} className={`ttype ${newTxn.type===tp?"on":""}`} onClick={()=>setNewTxn(p=>({...p,type:tp}))}>{l}</button>)}</div><div className="ff2"><div className="ff"><label>Date</label><input type="date" value={newTxn.date} onChange={e=>setNewTxn(p=>({...p,date:e.target.value}))}/></div><div className="ff"><label>Amount (€)</label><input type="number" placeholder="0" value={newTxn.amount} onChange={e=>setNewTxn(p=>({...p,amount:e.target.value}))}/></div></div><div className="ff"><label>Description</label><input placeholder="e.g. Holiday, Bonus" value={newTxn.label} onChange={e=>setNewTxn(p=>({...p,label:e.target.value}))}/></div><div style={{display:"flex",gap:10}}><button style={{flex:1,padding:"12px",background:"var(--gold)",border:"none",borderRadius:"var(--r)",color:"#080a0d",fontFamily:"Syne,sans-serif",fontSize:13,fontWeight:700,cursor:"pointer"}} onClick={()=>{if(newTxn.amount&&newTxn.label){setSavingsTxns(p=>[...p,{...newTxn,id:uid(),amount:Math.abs(Number(newTxn.amount))}]);setNewTxn({label:"",amount:"",type:"in",date:new Date().toISOString().slice(0,10)});setShowAddTxn(false);}}}>Save</button><button style={{padding:"12px 18px",background:"transparent",border:"1px solid var(--bdr2)",borderRadius:"var(--r)",color:"var(--dim)",cursor:"pointer"}} onClick={()=>setShowAddTxn(false)}>Cancel</button></div></div>}
              {!showAddTxn&&<button className="add-row" style={{marginTop:10}} onClick={()=>setShowAddTxn(true)}>+ Log a transaction</button>}
            </div>
            <div><div className="cc"><div className="cttl">Year-to-date {nowYear()}</div>
              {(()=>{
                const txnIn=savingsTxns.filter(t=>t.date.startsWith(String(nowYear()))&&t.type==="in").reduce((s,t)=>s+Number(t.amount),0);
                const txnOut=savingsTxns.filter(t=>t.date.startsWith(String(nowYear()))&&t.type!=="in").reduce((s,t)=>s+Number(t.amount),0);
                const budgeted=savBudget*12;
                return [["Budgeted savings",budgeted,"gold"],["Additional inflows",txnIn,"green"],["Withdrawals",txnOut,"red"],["Net change",budgeted+txnIn-txnOut,budgeted+txnIn>=txnOut?"green":"red"]].map(([l,v,c])=><div key={l} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid var(--bdr)",fontSize:13}}><span style={{color:"var(--mid)"}}>{l}</span><span style={{fontFamily:"DM Mono,monospace",color:`var(--${c})`}}>{v>=0?"+":""}{fmtFull(v)}</span></div>);
              })()}
            </div></div>
          </div>
        </>}

        {/* ── FORECAST TAB ── */}
        {tab==="forecast"&&<>
          <div className="dttl">Lifetime <em>forecast</em></div>
          <div className="dsub">Uses your income schedule and yearly cost plans.</div>
          {!forecast?<div className="empty-d"><div className="ei">◈</div><div>Go to Overview and click Generate first.</div></div>:<>
            <div className="krow"><div className="kpi"><div className="klbl">Peak net income</div><div className="kval gold">{fmt(Math.max(...forecast.map(r=>r.income)))}</div><div className="ksub">Career high (net)</div></div><div className="kpi"><div className="klbl">Lifetime net earned</div><div className="kval">{fmt(last.cumEarnings)}</div></div><div className="kpi"><div className="klbl">Savings at retirement</div><div className="kval green">{fmt(last.cumSavings)}</div><div className="ksub">At {profile.savingsRate}%</div></div>{profile.hasPartner&&<div className="kpi"><div className="klbl">Combined net/yr (now)</div><div className="kval blue">{fmt(netHH)}</div></div>}</div>
            <div className="cc"><div className="cttl">Income & costs trajectory</div>
              <ResponsiveContainer width="100%" height={240}><AreaChart data={chartData}>
                <defs>
                  <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#c8a96e" stopOpacity={0.22}/><stop offset="95%" stopColor="#c8a96e" stopOpacity={0}/></linearGradient>
                  {profile.hasPartner&&<linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#5b9bd5" stopOpacity={0.18}/><stop offset="95%" stopColor="#5b9bd5" stopOpacity={0}/></linearGradient>}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1c2130"/>
                <XAxis dataKey="age" stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}}/>
                <YAxis stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}} tickFormatter={fmt}/>
                <Tooltip content={<Tip/>}/>
                <Legend wrapperStyle={{fontFamily:"DM Mono",fontSize:10}}/>
                <Area type="stepAfter" dataKey="income" name={`${profile.firstName||"Your"} net income`} stroke="#c8a96e" fill="url(#gi)" strokeWidth={2}/>
                {profile.hasPartner&&<Area type="stepAfter" dataKey="partnerIncome" name={profile.partnerName||"Partner"} stroke="#5b9bd5" fill="url(#gp)" strokeWidth={1.5}/>}
                <Area type="monotone" dataKey="expenses" name="Annual costs" stroke="#e07070" fill="none" strokeWidth={1.5} strokeDasharray="4 2"/>
              </AreaChart></ResponsiveContainer>
              <div className="inote" style={{marginTop:10}}>Income follows your salary schedule. Costs follow yearly cost plans. Add entries in Income and Costs tabs to update.</div>
            </div>
            <div className="cc"><div className="cttl">Cumulative savings projection</div>
              <ResponsiveContainer width="100%" height={160}><AreaChart data={chartData}>
                <defs><linearGradient id="gs2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#52b788" stopOpacity={0.25}/><stop offset="95%" stopColor="#52b788" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1c2130"/>
                <XAxis dataKey="age" stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}}/>
                <YAxis stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}} tickFormatter={fmt}/>
                <Tooltip content={<Tip/>}/>
                <Area type="monotone" dataKey="cumSavings" name="Cumulative savings" stroke="#52b788" fill="url(#gs2)" strokeWidth={2}/>
              </AreaChart></ResponsiveContainer>
            </div>
          </>}
        </>}

        {/* ── EXPORT TAB ── */}
        {tab==="export"&&<>
          <div className="dttl">Export to <em>Excel</em></div>
          <div className="dsub">Download your complete financial model as .xlsx.</div>
          <div className="exp-grid">
            {[["Costs","Monthly amounts and annual totals for all cost categories. Year: "+costYear],["Income Schedule","Salary schedule with gross/net per year."],forecast&&["Lifetime Forecast","Year-by-year projection using income schedule and cost plans."]].filter(Boolean).map(([n,d])=><div key={n} className="sheet-p"><div className="sheet-n">📋 {n}</div><div className="sheet-d">{d}</div></div>)}
          </div>
          <button className="exp-btn" onClick={doExport}>⬇ Download {profile.firstName||"My"}_Wealthline.xlsx</button>
        </>}

      </div>
    </div></>);
}
