import { useState, useMemo } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell
} from "recharts";

// ─── SALARY DB ───────────────────────────────────────────────────────────────
const SALARY_DB = [
  { kw:["software engineer","developer","programmer","full stack","backend","frontend","devops","sre"], base:38000,peak:90000,sector:"Technology" },
  { kw:["data scientist","data analyst","data engineer","ml engineer","machine learning","ai engineer"], base:36000,peak:80000,sector:"Technology" },
  { kw:["product manager","product owner","scrum master"], base:42000,peak:95000,sector:"Technology" },
  { kw:["ux designer","ui designer","product designer","graphic designer"], base:32000,peak:65000,sector:"Creative" },
  { kw:["it manager","cto","tech lead","engineering manager"], base:55000,peak:130000,sector:"Technology" },
  { kw:["accountant","bookkeeper","financial accountant"], base:34000,peak:70000,sector:"Finance" },
  { kw:["financial analyst","finance analyst","investment analyst"], base:38000,peak:85000,sector:"Finance" },
  { kw:["controller","financial controller"], base:45000,peak:90000,sector:"Finance" },
  { kw:["cfo","chief financial","finance director"], base:70000,peak:160000,sector:"Finance" },
  { kw:["banker","investment banker","corporate banker"], base:42000,peak:100000,sector:"Finance" },
  { kw:["financial advisor","wealth manager","financial planner"], base:38000,peak:90000,sector:"Finance" },
  { kw:["nurse","verpleegkundige","nursing","intensive care"], base:30000,peak:52000,sector:"Healthcare" },
  { kw:["doctor","physician","gp","huisarts","specialist"], base:70000,peak:140000,sector:"Healthcare" },
  { kw:["physiotherapist","fysiotherapeut","physical therapist"], base:30000,peak:52000,sector:"Healthcare" },
  { kw:["psychologist","therapist","counselor","psychiatrist"], base:36000,peak:75000,sector:"Healthcare" },
  { kw:["dentist","tandarts","orthodontist"], base:55000,peak:110000,sector:"Healthcare" },
  { kw:["teacher","leraar","docent","primary school","secondary school"], base:28000,peak:58000,sector:"Education" },
  { kw:["professor","lecturer","academic","researcher"], base:42000,peak:90000,sector:"Education" },
  { kw:["lawyer","advocaat","attorney","legal counsel"], base:45000,peak:120000,sector:"Legal" },
  { kw:["compliance officer","compliance manager","regulatory"], base:42000,peak:85000,sector:"Legal" },
  { kw:["marketing manager","head of marketing","cmo"], base:38000,peak:90000,sector:"Marketing" },
  { kw:["content","copywriter","journalist","editor"], base:28000,peak:58000,sector:"Marketing" },
  { kw:["social media","digital marketer","seo","growth"], base:30000,peak:65000,sector:"Marketing" },
  { kw:["sales manager","head of sales","vp sales"], base:42000,peak:100000,sector:"Sales" },
  { kw:["account manager","account executive","business development"], base:32000,peak:75000,sector:"Sales" },
  { kw:["hr manager","human resources","head of hr","people"], base:38000,peak:80000,sector:"HR" },
  { kw:["recruiter","talent acquisition"], base:32000,peak:65000,sector:"HR" },
  { kw:["project manager","programme manager","pmo"], base:40000,peak:80000,sector:"Operations" },
  { kw:["operations manager","coo","operations director"], base:48000,peak:100000,sector:"Operations" },
  { kw:["supply chain","logistics","procurement"], base:34000,peak:68000,sector:"Operations" },
  { kw:["ceo","chief executive","managing director","general manager"], base:70000,peak:200000,sector:"Executive" },
  { kw:["civil engineer","mechanical engineer","electrical engineer","structural"], base:36000,peak:75000,sector:"Engineering" },
  { kw:["architect","urban planner"], base:34000,peak:72000,sector:"Engineering" },
  { kw:["chemical engineer","process engineer","r&d"], base:38000,peak:78000,sector:"Engineering" },
  { kw:["entrepreneur","founder","startup","self-employed","freelance","zzp","consultant"], base:35000,peak:120000,sector:"Entrepreneurship" },
];

const CITY_MULT = { Amsterdam:1.13,Utrecht:1.09,"Den Haag":1.07,"The Hague":1.07,Rotterdam:1.05,Eindhoven:1.04,Haarlem:1.08,Leiden:1.06,Groningen:0.96,Tilburg:0.97,Breda:0.97,Arnhem:0.97,Nijmegen:0.97,Maastricht:0.98,Zwolle:0.97,Enschede:0.95,Almere:1.02 };

function lookupSalary(jobTitle, yearsExp, city) {
  if (!jobTitle) return null;
  const lower = jobTitle.toLowerCase();
  let match = null, best = 0;
  for (const e of SALARY_DB) {
    for (const k of e.kw) {
      if (lower.includes(k) || k.includes(lower)) {
        if (k.length > best) { best = k.length; match = e; }
      }
    }
  }
  if (!match) return null;
  const years = Math.max(0, Number(yearsExp) || 0);
  const t = Math.min(1, years / 25);
  const curve = Math.pow(t, 0.55);
  const raw = match.base + (match.peak - match.base) * curve;
  const mult = CITY_MULT[city] || 1.0;
  return { salary: Math.round(raw * mult / 1000) * 1000, sector: match.sector, base: match.base, peak: match.peak };
}

// ─── REALISTIC WAGE GROWTH ───────────────────────────────────────────────────
const SECTOR_REAL = {
  Technology:     [0.07,0.07,0.06,0.05,0.04,0.03,0.02,0.015,0.01,0.005,0.002,0,0,0,0],
  Finance:        [0.06,0.06,0.05,0.04,0.035,0.025,0.02,0.01,0.005,0,0,0,0,0,0],
  Healthcare:     [0.04,0.04,0.035,0.03,0.025,0.02,0.015,0.01,0.005,0,0,0,0,0,0],
  Legal:          [0.05,0.05,0.045,0.04,0.03,0.025,0.015,0.01,0.005,0,0,0,0,0,0],
  Marketing:      [0.05,0.05,0.04,0.035,0.025,0.02,0.015,0.01,0,0,0,0,0,0,0],
  Sales:          [0.06,0.06,0.05,0.04,0.03,0.025,0.015,0.01,0,0,0,0,0,0,0],
  Education:      [0.03,0.03,0.025,0.02,0.015,0.015,0.01,0.01,0,0,0,0,0,0,0],
  Engineering:    [0.05,0.05,0.04,0.035,0.03,0.02,0.015,0.01,0,0,0,0,0,0,0],
  Operations:     [0.05,0.05,0.04,0.03,0.025,0.02,0.01,0.01,0,0,0,0,0,0,0],
  Executive:      [0.06,0.06,0.055,0.05,0.04,0.03,0.02,0.01,0.005,0,0,0,0,0,0],
  Entrepreneurship:[0.08,0.07,0.06,0.05,0.04,0.03,0.02,0.01,0.005,0,0,0,0,0,0],
  Creative:       [0.04,0.04,0.035,0.03,0.02,0.015,0.01,0.005,0,0,0,0,0,0,0],
  default:        [0.05,0.05,0.04,0.03,0.025,0.02,0.015,0.01,0.005,0,0,0,0,0,0],
};

function getRealGrowth(totalYearsExp, sector) {
  const t = SECTOR_REAL[sector] || SECTOR_REAL.default;
  return t[Math.min(Math.floor(totalYearsExp / 2), t.length - 1)];
}

function buildForecast({ income, partnerIncome, age, retireAge, yearsExp, sector, savingsRate, inflation, expenses }) {
  const inflRate = Number(inflation) / 100 || 0.025;
  const savRate = Number(savingsRate) / 100 || 0.1;
  const startAge = Number(age) || 30;
  const endAge = Number(retireAge) || 65;
  const startExp = Number(yearsExp) || 0;
  const annExp = Number(expenses) || 0;
  let self = Number(income) || 0;
  let part = Number(partnerIncome) || 0;
  let cumE = 0, cumS = 0;
  const rows = [];
  for (let a = startAge; a <= endAge; a++) {
    const totalExp = startExp + (a - startAge);
    const realG = getRealGrowth(totalExp, sector);
    const nomG = realG + inflRate;
    const house = self + part;
    const saved = house * savRate;
    const surplus = house - annExp;
    cumE += self; cumS += saved;
    rows.push({ age:a, income:Math.round(self), partnerIncome:Math.round(part), houseIncome:Math.round(house), expenses:Math.round(annExp), savings:Math.round(saved), surplus:Math.round(surplus), cumEarnings:Math.round(cumE), cumSavings:Math.round(cumS), realGrowthPct:(realG*100).toFixed(1) });
    self *= (1 + nomG);
    part *= (1 + inflRate);
  }
  return rows;
}

function toReal(val, yearsFromNow, inflation) {
  return val / Math.pow(1 + (inflation / 100 || 0.025), yearsFromNow);
}

// ─── EXPENSE BUCKETS ─────────────────────────────────────────────────────────
const BUCKETS = [
  { id:"housing",label:"Housing",icon:"🏠",color:"#c8a96e",items:[{id:"rent",l:"Rent / Mortgage"},{id:"utilities",l:"Gas, water, electricity"},{id:"homeIns",l:"Home insurance"},{id:"internet",l:"Internet & phone"},{id:"maint",l:"Maintenance & repairs"}] },
  { id:"transport",label:"Transport",icon:"🚗",color:"#5b9bd5",items:[{id:"carLease",l:"Car lease / loan"},{id:"fuel",l:"Fuel / charging"},{id:"carIns",l:"Car insurance & tax"},{id:"ov",l:"Public transport (OV)"},{id:"parking",l:"Parking & tolls"}] },
  { id:"food",label:"Food & Groceries",icon:"🛒",color:"#52b788",items:[{id:"groceries",l:"Supermarket"},{id:"dining",l:"Dining out & drinks"},{id:"delivery",l:"Food delivery"},{id:"coffee",l:"Coffee & snacks"}] },
  { id:"health",label:"Health & Wellness",icon:"💊",color:"#e07070",items:[{id:"healthIns",l:"Zorgverzekering"},{id:"gym",l:"Gym & sport"},{id:"medical",l:"Medical / dental"},{id:"pharma",l:"Pharmacy & supplements"}] },
  { id:"family",label:"Family & Kids",icon:"👨‍👩‍👧",color:"#9b8ed4",show:(p)=>Number(p.dependents)>0||p.dependents==="4+",items:[{id:"childcare",l:"Childcare / daycare"},{id:"school",l:"School fees & supplies"},{id:"activities",l:"Kids activities"},{id:"kidsClothes",l:"Children's clothing"}] },
  { id:"personal",label:"Personal",icon:"👗",color:"#f0a070",items:[{id:"clothing",l:"Clothing & accessories"},{id:"grooming",l:"Hair & grooming"},{id:"subs",l:"Subscriptions"},{id:"gifts",l:"Gifts & occasions"}] },
  { id:"entertainment",label:"Entertainment",icon:"✈️",color:"#70c8c8",items:[{id:"holidays",l:"Holidays & travel"},{id:"goingOut",l:"Going out & events"},{id:"hobbies",l:"Hobbies & sport"},{id:"culture",l:"Culture & experiences"}] },
  { id:"financial",label:"Financial",icon:"📊",color:"#b8d458",items:[{id:"studentLoan",l:"Student loan"},{id:"debt",l:"Other debt"},{id:"pension",l:"Extra pension (PGB)"},{id:"invest",l:"Investments"}] },
];

const BENCHMARKS = {
  "Retire early":        {housing:0.25,transport:0.08,food:0.10,health:0.05,family:0.06,personal:0.04,entertainment:0.05,financial:0.20},
  "Build long-term wealth":{housing:0.28,transport:0.10,food:0.12,health:0.06,family:0.07,personal:0.05,entertainment:0.07,financial:0.18},
  "Buy a home":          {housing:0.30,transport:0.10,food:0.12,health:0.06,family:0.07,personal:0.05,entertainment:0.06,financial:0.15},
  "Pay off debt":        {housing:0.30,transport:0.10,food:0.12,health:0.06,family:0.07,personal:0.04,entertainment:0.05,financial:0.22},
  "Financial security":  {housing:0.32,transport:0.11,food:0.13,health:0.07,family:0.08,personal:0.05,entertainment:0.08,financial:0.15},
  "Grow income":         {housing:0.30,transport:0.10,food:0.12,health:0.05,family:0.07,personal:0.05,entertainment:0.08,financial:0.16},
  "Support my family":   {housing:0.30,transport:0.10,food:0.13,health:0.07,family:0.12,personal:0.04,entertainment:0.06,financial:0.14},
  default:               {housing:0.30,transport:0.10,food:0.12,health:0.06,family:0.08,personal:0.05,entertainment:0.08,financial:0.15},
};

const fmt = (n) => n>=1e6?`€${(n/1e6).toFixed(1)}M`:n>=1000?`€${(n/1000).toFixed(0)}K`:`€${Math.round(n).toLocaleString()}`;
const fmtFull = (n) => `€${Math.round(n).toLocaleString()}`;

// ─── CSS ─────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Syne:wght@400;500;600;700&family=DM+Mono:wght@300;400;500&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  :root{--bg:#080a0d;--surf:#0e1116;--surf2:#141820;--surf3:#1a2030;--bdr:#1c2130;--bdr2:#242d40;--gold:#c8a96e;--gold-l:#e4c98a;--gold-d:rgba(200,169,110,0.12);--gold-d2:rgba(200,169,110,0.06);--txt:#ede9e0;--dim:#6b7280;--mid:#9ca3af;--green:#52b788;--red:#e07070;--blue:#5b9bd5;--orange:#f0a070;--r:3px}
  html{scroll-behavior:smooth}
  body{background:var(--bg);color:var(--txt);font-family:'Syne',sans-serif;-webkit-font-smoothing:antialiased}
  .logo{font-family:'Cormorant Garamond',serif;font-size:22px;font-weight:600;color:var(--gold);letter-spacing:.04em}
  .logo-sub{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim);letter-spacing:.15em;text-transform:uppercase;margin-top:2px}
  .badge{font-family:'DM Mono',monospace;font-size:10px;color:var(--gold);border:1px solid var(--gold-d);padding:5px 14px;border-radius:20px;background:var(--gold-d2);letter-spacing:.1em;text-transform:uppercase}
  .panel{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:28px}
  .plabel{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin-bottom:20px;display:flex;align-items:center;gap:8px}
  .plabel::before{content:'';width:3px;height:3px;background:var(--gold);border-radius:50%}

  /* LANDING */
  .landing{min-height:100vh;display:flex;flex-direction:column;position:relative;overflow:hidden}
  .lbg{position:absolute;inset:0;background:radial-gradient(ellipse 80% 60% at 50% -10%,rgba(200,169,110,.07) 0%,transparent 70%),radial-gradient(ellipse 40% 40% at 80% 80%,rgba(91,155,213,.04) 0%,transparent 60%),repeating-linear-gradient(0deg,transparent,transparent 79px,rgba(255,255,255,.015) 80px),repeating-linear-gradient(90deg,transparent,transparent 79px,rgba(255,255,255,.015) 80px);pointer-events:none}
  .nav{display:flex;align-items:center;justify-content:space-between;padding:28px 60px;position:relative;z-index:10}
  .hero{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:60px 40px;position:relative;z-index:10}
  .hero-eye{font-family:'DM Mono',monospace;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold);margin-bottom:28px;display:flex;align-items:center;gap:12px}
  .hero-eye::before,.hero-eye::after{content:'';display:block;width:40px;height:1px;background:var(--gold);opacity:.4}
  .hero h1{font-family:'Cormorant Garamond',serif;font-size:clamp(52px,8vw,96px);font-weight:300;line-height:1.05;margin-bottom:24px;max-width:820px}
  .hero h1 em{font-style:italic;color:var(--gold)}
  .hero p{font-size:16px;font-weight:400;color:var(--mid);max-width:520px;line-height:1.8;margin-bottom:52px}
  .cta{display:inline-flex;align-items:center;gap:12px;background:var(--gold);color:#080a0d;border:none;padding:16px 40px;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;border-radius:var(--r);transition:all .2s;box-shadow:0 8px 32px rgba(200,169,110,.2)}
  .cta:hover{background:var(--gold-l);transform:translateY(-1px)}
  .hstats{display:flex;gap:60px;margin-top:72px;padding-top:48px;border-top:1px solid var(--bdr)}
  .sv{font-family:'Cormorant Garamond',serif;font-size:36px;font-weight:600;color:var(--gold)}
  .sl{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim);letter-spacing:.1em;text-transform:uppercase;margin-top:4px}

  /* ONBOARD */
  .onboard{min-height:100vh;display:flex;flex-direction:column;background:var(--bg);background-image:radial-gradient(ellipse 60% 40% at 50% 0%,rgba(200,169,110,.05) 0%,transparent 70%)}
  .ob-hdr{padding:24px 60px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--bdr)}
  .prog{display:flex;align-items:center;gap:8px}
  .ps{display:flex;align-items:center;gap:7px;font-family:'DM Mono',monospace;font-size:10px;color:var(--dim)}
  .ps.act{color:var(--gold)}.ps.done{color:var(--green)}
  .pd{width:7px;height:7px;border-radius:50%;border:1px solid currentColor}
  .ps.act .pd{background:var(--gold)}.ps.done .pd{background:var(--green);border-color:var(--green)}
  .pl{width:24px;height:1px;background:var(--bdr2)}
  .ob-body{flex:1;display:flex;align-items:center;justify-content:center;padding:48px 24px}
  .ob-card{width:100%;max-width:660px}
  .slbl{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--gold);margin-bottom:14px}
  .sttl{font-family:'Cormorant Garamond',serif;font-size:clamp(28px,5vw,44px);font-weight:400;line-height:1.15;color:var(--txt);margin-bottom:8px}
  .sttl em{font-style:italic;color:var(--gold)}
  .ssub{font-size:14px;color:var(--dim);margin-bottom:36px;line-height:1.7}
  .fg{display:grid;gap:18px}
  .fr2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .f{display:flex;flex-direction:column;gap:7px}
  .f label{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--dim)}
  .f input,.f select{background:var(--surf);border:1px solid var(--bdr2);border-radius:var(--r);padding:12px 15px;color:var(--txt);font-family:'Syne',sans-serif;font-size:14px;outline:none;transition:border-color .2s;appearance:none;-webkit-appearance:none}
  .f input::placeholder{color:var(--dim)}
  .f input:focus,.f select:focus{border-color:var(--gold);background:var(--surf2)}
  .f select option{background:var(--surf2)}
  .sw{position:relative}.sw::after{content:'▾';position:absolute;right:14px;top:50%;transform:translateY(-50%);color:var(--dim);pointer-events:none;font-size:11px}
  .chips{display:flex;flex-wrap:wrap;gap:9px}
  .chip{padding:9px 18px;border:1px solid var(--bdr2);border-radius:40px;font-size:13px;font-weight:500;color:var(--mid);cursor:pointer;transition:all .15s;background:var(--surf)}
  .chip:hover{border-color:var(--gold);color:var(--gold)}
  .chip.on{background:var(--gold-d);border-color:var(--gold);color:var(--gold)}
  .cfrow{display:flex;gap:10px}
  .cfb{flex:1;padding:12px 6px;border:1px solid var(--bdr2);border-radius:var(--r);background:var(--surf);color:var(--mid);cursor:pointer;transition:all .15s;text-align:center;font-size:18px}
  .cfb span{display:block;font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);margin-top:4px}
  .cfb:hover{border-color:var(--gold-l)}.cfb.on{border-color:var(--gold);background:var(--gold-d)}
  .navbtns{display:flex;gap:12px;margin-top:36px}
  .bbtn{flex:0 0 auto;padding:12px 22px;background:transparent;border:1px solid var(--bdr2);border-radius:var(--r);color:var(--dim);font-family:'Syne',sans-serif;font-size:13px;font-weight:600;cursor:pointer;transition:all .15s}
  .bbtn:hover{border-color:var(--mid);color:var(--txt)}
  .nbtn{flex:1;padding:12px 22px;background:var(--gold);border:none;border-radius:var(--r);color:#080a0d;font-family:'Syne',sans-serif;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:all .15s}
  .nbtn:hover{background:var(--gold-l)}.nbtn:disabled{opacity:.4;cursor:not-allowed}
  .tog-wrap{display:flex;align-items:center;gap:12px;margin-bottom:22px}
  .tog-lbl{font-size:15px;font-weight:500;color:var(--txt)}
  .tog{position:relative;width:44px;height:24px;cursor:pointer}
  .tog input{opacity:0;width:0;height:0;position:absolute}
  .tog-track{position:absolute;inset:0;background:var(--surf2);border:1px solid var(--bdr2);border-radius:12px;transition:all .2s}
  .tog-thumb{position:absolute;top:3px;left:3px;width:16px;height:16px;background:var(--dim);border-radius:50%;transition:all .2s}
  .tog input:checked~.tog-track{background:var(--gold-d);border-color:var(--gold)}
  .tog input:checked~.tog-thumb{background:var(--gold);left:23px}

  /* EXPENSES PAGE */
  .exppage{min-height:100vh;background:var(--bg)}
  .exp-hdr{padding:20px 60px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--bdr);position:sticky;top:0;background:rgba(8,10,13,.94);backdrop-filter:blur(12px);z-index:100}
  .exp-body{max-width:1100px;margin:0 auto;padding:44px}
  .exp-ttl{font-family:'Cormorant Garamond',serif;font-size:clamp(26px,4vw,42px);font-weight:400;line-height:1.2;margin-bottom:8px}
  .exp-ttl em{font-style:italic;color:var(--gold)}
  .exp-sub{font-size:14px;color:var(--dim);margin-bottom:36px;line-height:1.7}
  .exp-layout{display:grid;grid-template-columns:1fr 320px;gap:22px;align-items:start}
  .buckets{display:flex;flex-direction:column;gap:10px}
  .bkt{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);overflow:hidden}
  .bkt-hdr{display:flex;align-items:center;gap:11px;padding:15px 18px;cursor:pointer;transition:background .15s;user-select:none}
  .bkt-hdr:hover{background:var(--surf2)}
  .bkt-icon{font-size:17px}
  .bkt-name{flex:1;font-size:14px;font-weight:600}
  .bkt-tot{font-family:'DM Mono',monospace;font-size:12px;color:var(--txt);margin-right:10px}
  .bkt-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0}
  .bkt-arr{font-size:10px;color:var(--dim);transition:transform .2s}
  .bkt-arr.open{transform:rotate(180deg)}
  .bkt-mini{padding:0 18px 10px;margin-top:-2px}
  .mini-bar-wrap{height:3px;background:var(--bdr2);border-radius:2px;overflow:hidden}
  .mini-bar{height:100%;border-radius:2px;transition:width .4s}
  .mini-meta{display:flex;justify-content:space-between;margin-top:4px;font-family:'DM Mono',monospace;font-size:9px;color:var(--dim)}
  .bkt-items{border-top:1px solid var(--bdr);padding:4px 0}
  .bkt-item{display:flex;align-items:center;padding:9px 18px;gap:11px}
  .bi-lbl{flex:1;font-size:13px;color:var(--mid)}
  .bi-inp{width:110px;background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:7px 11px;color:var(--txt);font-family:'DM Mono',monospace;font-size:12px;text-align:right;outline:none;transition:border-color .2s}
  .bi-inp:focus{border-color:var(--gold)}
  .bi-unit{font-family:'DM Mono',monospace;font-size:9px;color:var(--dim);width:20px}

  /* Sidebar */
  .exp-sb{display:flex;flex-direction:column;gap:14px;position:sticky;top:82px}
  .tot-card{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:22px;position:relative;overflow:hidden}
  .tot-card::after{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,var(--gold),transparent)}
  .tot-big{font-family:'Cormorant Garamond',serif;font-size:40px;font-weight:600;line-height:1;color:var(--txt);margin:10px 0 5px}
  .tot-pct{font-family:'DM Mono',monospace;font-size:11px;color:var(--dim)}
  .sur-row{display:flex;justify-content:space-between;margin-top:14px;padding-top:14px;border-top:1px solid var(--bdr);font-size:12px}
  .bkdn{display:flex;flex-direction:column;gap:5px;margin-top:14px}
  .bkdn-item{display:flex;align-items:center;gap:7px;font-size:11px}
  .bkdn-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0}
  .bkdn-name{flex:1;color:var(--mid)}
  .bkdn-amt{font-family:'DM Mono',monospace;font-size:10px;color:var(--txt)}
  .bench-card{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:18px}
  .bench-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:9px;font-size:12px}
  .bench-n{color:var(--mid)}
  .bench-st{font-family:'DM Mono',monospace;font-size:9px;padding:2px 7px;border-radius:10px}
  .b-ok{background:rgba(82,183,136,.15);color:var(--green)}
  .b-warn{background:rgba(240,160,112,.15);color:var(--orange)}
  .b-over{background:rgba(224,112,112,.15);color:var(--red)}
  .exp-cta{width:100%;padding:13px;background:var(--gold);border:none;border-radius:var(--r);color:#080a0d;font-family:'Syne',sans-serif;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:all .15s}
  .exp-cta:hover{background:var(--gold-l)}

  /* DASHBOARD */
  .dash{min-height:100vh;background:var(--bg)}
  .dash-hdr{padding:19px 48px;border-bottom:1px solid var(--bdr);display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;background:rgba(8,10,13,.94);backdrop-filter:blur(12px);z-index:100}
  .dash-usr{font-family:'DM Mono',monospace;font-size:11px;color:var(--dim)}
  .dash-usr strong{color:var(--txt)}
  .tabs{display:flex;gap:0;border-bottom:1px solid var(--bdr);padding:0 48px}
  .tab{padding:13px 22px;font-family:'DM Mono',monospace;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--dim);cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;transition:all .2s}
  .tab:hover{color:var(--mid)}.tab.on{color:var(--gold);border-bottom-color:var(--gold)}
  .dash-body{max-width:1360px;margin:0 auto;padding:38px 48px}
  .dttl{font-family:'Cormorant Garamond',serif;font-size:clamp(24px,4vw,42px);font-weight:400;line-height:1.2;margin-bottom:6px}
  .dttl em{font-style:italic;color:var(--gold)}
  .dsub{font-size:13px;color:var(--dim);margin-bottom:32px}
  .krow{display:grid;grid-template-columns:repeat(4,1fr);gap:13px;margin-bottom:18px}
  .kpi{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:19px;position:relative;overflow:hidden}
  .kpi::after{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,var(--gold),transparent)}
  .klbl{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);margin-bottom:8px}
  .kval{font-family:'Cormorant Garamond',serif;font-size:26px;font-weight:600;line-height:1;margin-bottom:4px}
  .ksub{font-size:11px;color:var(--dim)}
  .gold{color:var(--gold)}.green{color:var(--green)}.red{color:var(--red)}.blue{color:var(--blue)}
  .ccol{display:flex;flex-direction:column;gap:16px}
  .cc{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:20px}
  .cttl{font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);margin-bottom:16px;display:flex;align-items:center;justify-content:space-between}
  .tpill{display:flex;background:var(--surf2);border:1px solid var(--bdr2);border-radius:20px;overflow:hidden}
  .tpb{padding:5px 13px;font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);cursor:pointer;border:none;background:transparent;transition:all .15s}
  .tpb.on{background:var(--gold-d);color:var(--gold)}
  .glgnd{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px}
  .gli{display:flex;align-items:center;gap:6px;font-family:'DM Mono',monospace;font-size:10px;color:var(--dim)}
  .gld{width:7px;height:7px;border-radius:50%}
  .exp-analytics{display:grid;grid-template-columns:1fr 1fr;gap:16px}
  .bt-tbl{display:flex;flex-direction:column;gap:7px;margin-top:6px}
  .bt-row{display:flex;align-items:center;gap:9px;font-size:12px}
  .bt-ico{width:20px;text-align:center}
  .bt-name{width:100px;color:var(--mid);font-size:11px}
  .bt-bw{flex:1;height:5px;background:var(--bdr2);border-radius:3px;overflow:hidden}
  .bt-ba{height:100%;border-radius:3px;transition:width .5s}
  .bt-pct{font-family:'DM Mono',monospace;font-size:9px;width:34px;text-align:right}
  .bt-st{width:12px;text-align:center;font-size:10px}
  .inote{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim);line-height:1.7;margin-top:10px;padding:10px 14px;background:var(--surf2);border-radius:var(--r);border:1px solid var(--bdr)}
  .ikey{font-family:'DM Mono',monospace;font-size:10px;color:var(--dim);line-height:1.7;margin-top:8px;padding:9px 13px;background:var(--surf2);border-radius:var(--r);border:1px solid var(--bdr)}
  .ff{margin-bottom:13px}
  .ff label{display:block;font-family:'DM Mono',monospace;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);margin-bottom:6px}
  .ff input{width:100%;background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:10px 13px;color:var(--txt);font-family:'DM Mono',monospace;font-size:13px;outline:none;transition:border-color .2s}
  .ff input:focus{border-color:var(--gold)}
  .ff2{display:grid;grid-template-columns:1fr 1fr;gap:11px}
  .pretag{font-family:'DM Mono',monospace;font-size:9px;background:var(--gold-d);color:var(--gold);border:1px solid rgba(200,169,110,.2);border-radius:2px;padding:2px 6px;margin-left:5px;text-transform:uppercase;letter-spacing:.05em}
  .ppnote{background:var(--gold-d);border:1px solid rgba(200,169,110,.2);border-radius:var(--r);padding:12px 16px;margin-bottom:18px;font-size:13px;color:var(--mid);line-height:1.6}
  .ppnote strong{color:var(--gold)}
  .gbtn{width:100%;padding:13px;background:var(--gold);border:none;border-radius:var(--r);color:#080a0d;font-family:'Syne',sans-serif;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;transition:all .15s;margin-top:16px}
  .gbtn:hover{background:var(--gold-l)}.gbtn:disabled{opacity:.4;cursor:not-allowed}
  .empty-d{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:260px;color:var(--dim);font-family:'DM Mono',monospace;font-size:12px;text-align:center;border:1px dashed var(--bdr2);border-radius:var(--r);gap:11px}
  .ei{font-size:30px;opacity:.2}
  .isec{background:var(--surf);border:1px solid var(--bdr);border-radius:var(--r);padding:24px;margin-top:16px}
  .dots{display:flex;gap:5px}.dots span{width:5px;height:5px;background:var(--gold);border-radius:50%;animation:blink 1.4s infinite ease-in-out}
  .dots span:nth-child(2){animation-delay:.2s}.dots span:nth-child(3){animation-delay:.4s}
  @keyframes blink{0%,80%,100%{opacity:.3;transform:scale(.8)}40%{opacity:1;transform:scale(1)}}
  .lrow{display:flex;align-items:center;gap:13px;color:var(--dim);font-family:'DM Mono',monospace;font-size:12px}
  .ig{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}
  .ic{border-left:2px solid var(--gold-d);padding-left:15px}
  .icttl{font-family:'DM Mono',monospace;font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold);margin-bottom:6px}
  .icbdy{font-size:14px;line-height:1.75;color:var(--mid)}
  .tt{background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:9px 13px;font-family:'DM Mono',monospace;font-size:11px}
  .inflinp{width:55px;background:var(--surf2);border:1px solid var(--bdr2);border-radius:var(--r);padding:4px 7px;color:var(--txt);font-family:'DM Mono',monospace;font-size:11px;outline:none;text-align:center;transition:border-color .2s}
  .inflinp:focus{border-color:var(--gold)}
  @media(max-width:1060px){.exp-layout{grid-template-columns:1fr}.exp-sb{position:static}.krow{grid-template-columns:1fr 1fr}.exp-analytics{grid-template-columns:1fr}}
  @media(max-width:820px){.nav,.ob-hdr,.exp-hdr,.dash-hdr,.tabs{padding-left:20px;padding-right:20px}.exp-body,.dash-body{padding:20px}.fr2{grid-template-columns:1fr}.hstats{flex-direction:column;gap:22px}.krow{grid-template-columns:1fr 1fr}}
`;

const Tip = ({active,payload,label}) => {
  if (!active||!payload?.length) return null;
  return <div className="tt"><div style={{color:"var(--dim)",marginBottom:6}}>Age {label}</div>{payload.map(p=><div key={p.name} style={{color:p.color,marginBottom:2}}>{p.name}: {fmt(p.value)}</div>)}</div>;
};

const Prog = ({step}) => {
  const steps=["Personal","Partner","Career","Mindset"];
  return <div className="prog">{steps.map((s,i)=><div key={s} style={{display:"flex",alignItems:"center",gap:8}}><div className={`ps ${step===i+1?"act":step>i+1?"done":""}`}><div className="pd"/><span>{s}</span></div>{i<steps.length-1&&<div className="pl"/>}</div>)}</div>;
};

export default function App() {
  const [screen,setScreen]=useState("landing");
  const [tab,setTab]=useState("overview");
  const [realMode,setRealMode]=useState(false);
  const [inflation,setInflation]=useState("2.5");
  const [openBuckets,setOpenBuckets]=useState({housing:true});
  const [profile,setProfile]=useState({
    firstName:"",age:"",city:"",relationship:"",dependents:"0",
    hasPartner:false,partnerName:"",partnerAge:"",partnerJob:"",partnerYears:"",partnerType:"",
    jobTitle:"",yearsExp:"",employmentType:"",industry:"",incomeStability:"",
    goal:"",concern:"",confidence:"",
    income:"",partnerIncome:"",retireAge:"65",savingsRate:"10",apiKey:"",
    salarySource:null,partnerSalarySource:null,
  });
  const [expItems,setExpItems]=useState({});
  const [forecast,setForecast]=useState(null);
  const [insights,setInsights]=useState(null);
  const [loadingAI,setLoadingAI]=useState(false);

  const set=(k,v)=>setProfile(p=>({...p,[k]:v}));
  const setExp=(id,val)=>setExpItems(p=>({...p,[id]:val}));

  const applyPrepop=()=>{
    const s=lookupSalary(profile.jobTitle,profile.yearsExp,profile.city);
    const ps=profile.hasPartner?lookupSalary(profile.partnerJob,profile.partnerYears,profile.city):null;
    const retire=String(Math.max(60,67-Math.floor(Number(profile.yearsExp||0)/6)));
    set("income",s?String(s.salary):"");
    set("partnerIncome",ps?String(ps.salary):"");
    set("retireAge",retire);
    set("salarySource",s);
    set("partnerSalarySource",ps);
    const isAms=["Amsterdam","Utrecht","Haarlem","Leiden"].includes(profile.city);
    const deps=Number(profile.dependents)||0;
    const tog=["Married","Living together"].includes(profile.relationship);
    const defs={
      "housing_rent":isAms?1600:1100,"housing_utilities":250,"housing_homeIns":30,"housing_internet":60,"housing_maint":80,
      "transport_fuel":120,"transport_carIns":100,"transport_ov":tog?80:120,
      "food_groceries":tog?500:350,"food_dining":isAms?200:140,"food_delivery":80,"food_coffee":60,
      "health_healthIns":165,"health_gym":45,"health_medical":30,
      "personal_clothing":100,"personal_grooming":60,"personal_subs":40,"personal_gifts":60,
      "entertainment_holidays":250,"entertainment_goingOut":isAms?150:100,"entertainment_hobbies":80,
    };
    if(deps>0){defs["family_childcare"]=deps*1200;defs["family_school"]=deps*60;defs["family_activities"]=deps*80;defs["family_kidsClothes"]=deps*80;}
    setExpItems(defs);
    setScreen("expenses");
  };

  const bucketTotals=useMemo(()=>{
    const t={};
    for(const b of BUCKETS) t[b.id]=b.items.reduce((s,item)=>s+(Number(expItems[`${b.id}_${item.id}`])||0)*12,0);
    return t;
  },[expItems]);

  const totalExp=useMemo(()=>Object.values(bucketTotals).reduce((a,b)=>a+b,0),[bucketTotals]);
  const houseInc=(Number(profile.income)||0)+(profile.hasPartner?Number(profile.partnerIncome)||0:0);
  const benchmarks=BENCHMARKS[profile.goal]||BENCHMARKS.default;
  const getStatus=(bid)=>{const a=(bucketTotals[bid]||0)/houseInc,b=benchmarks[bid]||0.1;return a<=b?"ok":a<=b*1.2?"warn":"over";};

  const handleGen=()=>{
    const rows=buildForecast({income:profile.income,partnerIncome:profile.hasPartner?profile.partnerIncome:0,age:profile.age,retireAge:profile.retireAge,yearsExp:profile.yearsExp,sector:profile.salarySource?.sector,savingsRate:profile.savingsRate,inflation,expenses:String(totalExp||0)});
    setForecast(rows);setInsights(null);fetchInsights(rows);
  };

  const fetchInsights=async(rows)=>{
    setLoadingAI(true);
    const last=rows[rows.length-1],first=rows[0];
    const ba=BUCKETS.map(b=>{const a=bucketTotals[b.id]||0,bv=(benchmarks[b.id]||0.1)*houseInc;return `${b.label}: €${Math.round(a/12)}/mo actual vs €${Math.round(bv/12)}/mo target (${a>bv?"OVER":"ok"})`;}).join(", ");
    const prompt=`Dutch financial advisor. 4 specific insights.\nProfile: ${profile.firstName}, ${profile.age}yo, ${profile.city}, ${profile.jobTitle} (${profile.yearsExp}yrs), ${profile.employmentType}\nPartner: ${profile.hasPartner?`${profile.partnerName} - ${profile.partnerJob}`:"none"}\nGoal: ${profile.goal} | Concern: ${profile.concern}\nHousehold income: €${Math.round(houseInc).toLocaleString()}/yr | Expenses: €${Math.round(totalExp).toLocaleString()}/yr | Surplus: €${Math.round((houseInc-totalExp)/12).toLocaleString()}/mo\nBuckets: ${ba}\nLifetime: ${fmt(last.cumEarnings)} | Savings at ${profile.retireAge}: ${fmt(last.cumSavings)}\nUse NL context: Box 1/3 tax, AOW, CAO, toeslagen, zorgverzekering, mortgage.\nReturn ONLY JSON array 4 objects: [{"title":"...","body":"..."}] 2-3 sentences each.`;
    try{
      const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json","x-api-key":profile.apiKey||"PLACEHOLDER","anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,messages:[{role:"user",content:prompt}]})});
      const d=await r.json();
      setInsights(JSON.parse((d?.content?.[0]?.text||"").replace(/```json|```/g,"").trim()));
    }catch{setInsights([{title:"API Key Required",body:"Add your Anthropic API key to unlock personalised AI insights with Dutch tax context."}]);}
    finally{setLoadingAI(false);}
  };

  const chartData=useMemo(()=>{
    if(!forecast)return[];
    return forecast.map((r,i)=>({...r,
      cumE_d:realMode?Math.round(toReal(r.cumEarnings,i,Number(inflation))):r.cumEarnings,
      cumS_d:realMode?Math.round(toReal(r.cumSavings,i,Number(inflation))):r.cumSavings,
      inc_d:realMode?Math.round(toReal(r.houseIncome,i,Number(inflation))):r.houseIncome,
      exp_d:realMode?Math.round(toReal(r.expenses,i,Number(inflation))):r.expenses,
    }));
  },[forecast,realMode,inflation]);

  const last=forecast?.[forecast.length-1];
  const first=forecast?.[0];
  const vb=BUCKETS.filter(b=>!b.show||b.show(profile));

  if(screen==="landing") return (
    <><style>{css}</style>
    <div className="landing">
      <div className="lbg"/>
      <nav className="nav">
        <div><div className="logo">Wealthline</div><div className="logo-sub">Financial Intelligence</div></div>
        <div className="badge">NL Edition v2</div>
      </nav>
      <div className="hero">
        <div className="hero-eye">Your lifetime. Quantified.</div>
        <h1>Know exactly where<br/>your <em>money is going</em></h1>
        <p>Lifetime earnings forecast, bucket-level expense analysis, inflation-adjusted projections and personalised AI insights — calibrated to Dutch CAO benchmarks.</p>
        <button className="cta" onClick={()=>setScreen("step1")}>Start your profile →</button>
        <div className="hstats">
          <div><div className="sv">CAO</div><div className="sl">Salary data</div></div>
          <div><div className="sv">8</div><div className="sl">Expense buckets</div></div>
          <div><div className="sv">AI</div><div className="sl">Personalised insights</div></div>
        </div>
      </div>
    </div></>
  );

  if(screen==="step1") return (
    <><style>{css}</style>
    <div className="onboard">
      <div className="ob-hdr"><div className="logo">Wealthline</div><Prog step={1}/></div>
      <div className="ob-body"><div className="ob-card">
        <div className="slbl">Step 1 of 4</div>
        <h2 className="sttl">Let's start with<br/><em>who you are</em></h2>
        <p className="ssub">Calibrates cost-of-living benchmarks and household expense estimates.</p>
        <div className="fg">
          <div className="fr2">
            <div className="f"><label>First name</label><input placeholder="e.g. Sijmen" value={profile.firstName} onChange={e=>set("firstName",e.target.value)}/></div>
            <div className="f"><label>Age</label><input type="number" placeholder="32" value={profile.age} onChange={e=>set("age",e.target.value)}/></div>
          </div>
          <div className="f"><label>City / Region</label>
            <div className="sw"><select value={profile.city} onChange={e=>set("city",e.target.value)}>
              <option value="">Select city</option>
              {["Amsterdam","Rotterdam","Utrecht","Den Haag","Eindhoven","Haarlem","Leiden","Groningen","Tilburg","Breda","Arnhem","Nijmegen","Maastricht","Zwolle","Enschede","Almere","Other Netherlands","Outside Netherlands"].map(c=><option key={c}>{c}</option>)}
            </select></div>
          </div>
          <div className="f"><label>Relationship status</label>
            <div className="chips">{["Single","In a relationship","Living together","Married","Divorced"].map(v=><button key={v} className={`chip ${profile.relationship===v?"on":""}`} onClick={()=>set("relationship",v)}>{v}</button>)}</div>
          </div>
          <div className="f"><label>Dependents</label>
            <div className="chips">{["0","1","2","3","4+"].map(v=><button key={v} className={`chip ${profile.dependents===v?"on":""}`} onClick={()=>set("dependents",v)}>{v}</button>)}</div>
          </div>
        </div>
        <div className="navbtns"><button className="nbtn" onClick={()=>setScreen("step2")} disabled={!profile.age||!profile.city}>Continue →</button></div>
      </div></div>
    </div></>
  );

  if(screen==="step2") return (
    <><style>{css}</style>
    <div className="onboard">
      <div className="ob-hdr"><div className="logo">Wealthline</div><Prog step={2}/></div>
      <div className="ob-body"><div className="ob-card">
        <div className="slbl">Step 2 of 4</div>
        <h2 className="sttl">Do you have a<br/><em>working partner</em>?</h2>
        <p className="ssub">We'll combine household incomes and split expenses based on your situation.</p>
        <div className="fg">
          <div className="tog-wrap">
            <label className="tog"><input type="checkbox" checked={profile.hasPartner} onChange={e=>set("hasPartner",e.target.checked)}/><div className="tog-track"/><div className="tog-thumb"/></label>
            <span className="tog-lbl">{profile.hasPartner?"Yes, my partner works":"No / not applicable"}</span>
          </div>
          {profile.hasPartner&&<>
            <div className="fr2">
              <div className="f"><label>Partner's name</label><input placeholder="e.g. Lisa" value={profile.partnerName} onChange={e=>set("partnerName",e.target.value)}/></div>
              <div className="f"><label>Partner's age</label><input type="number" placeholder="30" value={profile.partnerAge} onChange={e=>set("partnerAge",e.target.value)}/></div>
            </div>
            <div className="fr2">
              <div className="f"><label>Partner's job title</label><input placeholder="e.g. Nurse" value={profile.partnerJob} onChange={e=>set("partnerJob",e.target.value)}/></div>
              <div className="f"><label>Years of experience</label><input type="number" placeholder="5" value={profile.partnerYears} onChange={e=>set("partnerYears",e.target.value)}/></div>
            </div>
            <div className="f"><label>Partner's employment type</label>
              <div className="chips">{["Full-time (FTE)","Part-time","Freelance / ZZP","Business Owner"].map(v=><button key={v} className={`chip ${profile.partnerType===v?"on":""}`} onClick={()=>set("partnerType",v)}>{v}</button>)}</div>
            </div>
          </>}
        </div>
        <div className="navbtns">
          <button className="bbtn" onClick={()=>setScreen("step1")}>← Back</button>
          <button className="nbtn" onClick={()=>setScreen("step3")}>Continue →</button>
        </div>
      </div></div>
    </div></>
  );

  if(screen==="step3") return (
    <><style>{css}</style>
    <div className="onboard">
      <div className="ob-hdr"><div className="logo">Wealthline</div><Prog step={3}/></div>
      <div className="ob-body"><div className="ob-card">
        <div className="slbl">Step 3 of 4</div>
        <h2 className="sttl">Your <em>career</em><br/>& income</h2>
        <p className="ssub">Job title and experience pre-fill salary estimates from Dutch CAO data and market benchmarks.</p>
        <div className="fg">
          <div className="f"><label>Employment type</label>
            <div className="chips">{["Full-time (FTE)","Part-time","Freelance / ZZP","Business Owner","Student","Retired"].map(v=><button key={v} className={`chip ${profile.employmentType===v?"on":""}`} onClick={()=>set("employmentType",v)}>{v}</button>)}</div>
          </div>
          <div className="fr2">
            <div className="f"><label>Job Title</label><input placeholder="e.g. Software Engineer" value={profile.jobTitle} onChange={e=>set("jobTitle",e.target.value)}/></div>
            <div className="f"><label>Years of experience</label><input type="number" placeholder="7" value={profile.yearsExp} onChange={e=>set("yearsExp",e.target.value)}/></div>
          </div>
          <div className="f"><label>Industry</label>
            <div className="sw"><select value={profile.industry} onChange={e=>set("industry",e.target.value)}>
              <option value="">Select sector</option>
              {["Technology","Finance & Banking","Healthcare","Education","Legal","Marketing & Media","Sales & BD","HR & People","Operations & Logistics","Engineering & Construction","Creative & Design","Retail & Hospitality","Government","Entrepreneurship","Other"].map(s=><option key={s}>{s}</option>)}
            </select></div>
          </div>
          <div className="f"><label>Income stability</label>
            <div className="cfrow">{[{e:"📊",l:"Stable"},{e:"📈",l:"Growing"},{e:"🔄",l:"Variable"},{e:"⚡",l:"Volatile"}].map(({e,l})=><button key={l} className={`cfb ${profile.incomeStability===l?"on":""}`} onClick={()=>set("incomeStability",l)}>{e}<span>{l}</span></button>)}</div>
          </div>
        </div>
        <div className="navbtns">
          <button className="bbtn" onClick={()=>setScreen("step2")}>← Back</button>
          <button className="nbtn" onClick={()=>setScreen("step4")} disabled={!profile.employmentType||!profile.jobTitle}>Continue →</button>
        </div>
      </div></div>
    </div></>
  );

  if(screen==="step4") return (
    <><style>{css}</style>
    <div className="onboard">
      <div className="ob-hdr"><div className="logo">Wealthline</div><Prog step={4}/></div>
      <div className="ob-body"><div className="ob-card">
        <div className="slbl">Step 4 of 4</div>
        <h2 className="sttl">Your <em>financial</em><br/>mindset</h2>
        <p className="ssub">Shapes your spending benchmarks and personalises your AI insights.</p>
        <div className="fg">
          <div className="f"><label>Primary financial goal</label>
            <div className="chips">{["Retire early","Build long-term wealth","Buy a home","Pay off debt","Financial security","Grow income","Support my family"].map(v=><button key={v} className={`chip ${profile.goal===v?"on":""}`} onClick={()=>set("goal",v)}>{v}</button>)}</div>
          </div>
          <div className="f"><label>Biggest concern</label>
            <div className="chips">{["Not saving enough","Cost of living","Income stability","Mortgage/rent","Retirement gap","Debt","Inflation","None"].map(v=><button key={v} className={`chip ${profile.concern===v?"on":""}`} onClick={()=>set("concern",v)}>{v}</button>)}</div>
          </div>
          <div className="f"><label>Financial confidence</label>
            <div className="cfrow">{[{e:"😰",l:"Worried"},{e:"😐",l:"Unsure"},{e:"🙂",l:"OK"},{e:"💪",l:"Confident"}].map(({e,l})=><button key={l} className={`cfb ${profile.confidence===l?"on":""}`} onClick={()=>set("confidence",l)}>{e}<span>{l}</span></button>)}</div>
          </div>
        </div>
        <div className="navbtns">
          <button className="bbtn" onClick={()=>setScreen("step3")}>← Back</button>
          <button className="nbtn" onClick={applyPrepop} disabled={!profile.goal}>See my expenses →</button>
        </div>
      </div></div>
    </div></>
  );

  if(screen==="expenses") {
    const surplus=houseInc-totalExp;
    return (
      <><style>{css}</style>
      <div className="exppage">
        <div className="exp-hdr">
          <div className="logo">Wealthline</div>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            <div style={{fontFamily:"DM Mono,monospace",fontSize:11,color:"var(--dim)"}}>Household income: <strong style={{color:"var(--txt)"}}>{fmtFull(houseInc)}/yr</strong></div>
            <button className="bbtn" onClick={()=>setScreen("step4")}>← Back</button>
          </div>
        </div>
        <div className="exp-body">
          <div className="exp-ttl">Your <em>expense</em> breakdown</div>
          <p className="exp-sub">Pre-filled from your city and household profile. Adjust monthly amounts — all figures auto-calculate to annual.</p>
          <div className="exp-layout">
            <div className="buckets">
              {vb.map(b=>{
                const open=!!openBuckets[b.id];
                const ann=bucketTotals[b.id];
                const pct=houseInc>0?ann/houseInc:0;
                const bench=benchmarks[b.id]||0.1;
                const st=getStatus(b.id);
                const sc=st==="ok"?"var(--green)":st==="warn"?"var(--orange)":"var(--red)";
                return (
                  <div className="bkt" key={b.id}>
                    <div className="bkt-hdr" onClick={()=>setOpenBuckets(p=>({...p,[b.id]:!p[b.id]}))}>
                      <div className="bkt-icon">{b.icon}</div>
                      <div className="bkt-name">{b.label}</div>
                      <div className="bkt-tot">{fmtFull(ann)}/yr</div>
                      <div className="bkt-dot" style={{background:sc}}/>
                      <div className={`bkt-arr ${open?"open":""}`}>▾</div>
                    </div>
                    {houseInc>0&&<div className="bkt-mini">
                      <div className="mini-bar-wrap"><div className="mini-bar" style={{width:`${Math.min(100,pct/bench*100)}%`,background:sc}}/></div>
                      <div className="mini-meta">
                        <span>{(pct*100).toFixed(1)}% of income · target {(bench*100).toFixed(0)}%</span>
                        <span style={{color:sc}}>{st==="ok"?"✓ On track":st==="warn"?"△ Slightly over":"▲ Over budget"}</span>
                      </div>
                    </div>}
                    {open&&<div className="bkt-items">
                      {b.items.map(item=>(
                        <div className="bkt-item" key={item.id}>
                          <div className="bi-lbl">{item.l}</div>
                          <input className="bi-inp" type="number" placeholder="0" value={expItems[`${b.id}_${item.id}`]||""} onChange={e=>setExp(`${b.id}_${item.id}`,e.target.value)}/>
                          <div className="bi-unit">/mo</div>
                        </div>
                      ))}
                    </div>}
                  </div>
                );
              })}
            </div>
            <div className="exp-sb">
              <div className="tot-card">
                <div style={{fontFamily:"DM Mono,monospace",fontSize:10,letterSpacing:".14em",textTransform:"uppercase",color:"var(--gold)"}}>Total annual expenses</div>
                <div className="tot-big">{fmtFull(totalExp)}</div>
                <div className="tot-pct" style={{color:houseInc>0&&totalExp/houseInc>0.8?"var(--red)":"var(--dim)"}}>
                  {houseInc>0?`${(totalExp/houseInc*100).toFixed(1)}% of household income`:"—"}
                </div>
                <div className="sur-row">
                  <span style={{color:"var(--dim)"}}>Monthly surplus</span>
                  <span style={{fontFamily:"DM Mono,monospace",fontSize:13,color:surplus>=0?"var(--green)":"var(--red)"}}>
                    {surplus>=0?"+":""}{fmtFull(surplus/12)}/mo
                  </span>
                </div>
                <div className="bkdn">
                  {vb.map(b=>bucketTotals[b.id]>0&&<div key={b.id} className="bkdn-item">
                    <div className="bkdn-dot" style={{background:b.color}}/><div className="bkdn-name">{b.label}</div><div className="bkdn-amt">{fmtFull(bucketTotals[b.id]/12)}/mo</div>
                  </div>)}
                </div>
              </div>
              <div className="bench-card">
                <div style={{fontFamily:"DM Mono,monospace",fontSize:10,letterSpacing:".14em",textTransform:"uppercase",color:"var(--gold)",marginBottom:14}}>Budget vs {profile.goal||"goal"}</div>
                {vb.map(b=>{const st=getStatus(b.id);return(
                  <div key={b.id} className="bench-row">
                    <span className="bench-n">{b.icon} {b.label}</span>
                    <span className={`bench-st ${st==="ok"?"b-ok":st==="warn"?"b-warn":"b-over"}`}>{st==="ok"?"✓ OK":st==="warn"?"△ Over":"▲ Over"}</span>
                  </div>
                );})}
              </div>
              <button className="exp-cta" onClick={()=>setScreen("dashboard")}>View financial overview →</button>
            </div>
          </div>
        </div>
      </div></>
    );
  }

  // DASHBOARD
  return (
    <><style>{css}</style>
    <div className="dash">
      <div className="dash-hdr">
        <div className="logo">Wealthline</div>
        <div className="dash-usr"><strong>{profile.firstName||"Your"}</strong> · {profile.jobTitle||"—"} · {profile.city||"—"}{profile.hasPartner?` · +${profile.partnerName||"Partner"}`:""}</div>
      </div>
      <div className="tabs">
        {["overview","expenses","forecast"].map(t=><div key={t} className={`tab ${tab===t?"on":""}`} onClick={()=>setTab(t)}>{t.charAt(0).toUpperCase()+t.slice(1)}</div>)}
      </div>
      <div className="dash-body">

        {tab==="overview"&&<>
          <div className="dttl">{profile.firstName?`${profile.firstName}'s`:"Your"} <em>lifetime</em> picture</div>
          <div className="dsub">Adjust inputs and generate your personalised forecast with realistic wage growth.</div>
          <div style={{display:"grid",gridTemplateColumns:"300px 1fr",gap:22,alignItems:"start"}}>
            <div className="panel">
              <div className="plabel">Inputs</div>
              {profile.salarySource&&<div className="ppnote">Income pre-filled from <strong>Dutch {profile.salarySource.sector} CAO</strong> for {profile.jobTitle} with {profile.yearsExp}yrs in {profile.city}. Range: {fmt(profile.salarySource.base)}–{fmt(profile.salarySource.peak)}.</div>}
              <div className="ff2">
                <div className="ff"><label>Your age</label><input type="number" value={profile.age} onChange={e=>set("age",e.target.value)}/></div>
                <div className="ff"><label>Retire at</label><input type="number" value={profile.retireAge} onChange={e=>set("retireAge",e.target.value)}/></div>
              </div>
              <div className="ff"><label>Your income (€/yr) <span className="pretag">CAO</span></label><input type="number" value={profile.income} onChange={e=>set("income",e.target.value)}/></div>
              {profile.hasPartner&&<div className="ff"><label>{profile.partnerName||"Partner"}'s income {profile.partnerSalarySource&&<span className="pretag">CAO</span>}</label><input type="number" value={profile.partnerIncome} onChange={e=>set("partnerIncome",e.target.value)}/></div>}
              <div className="ff"><label>Annual expenses <span className="pretag">buckets</span></label><input type="number" value={totalExp} readOnly style={{opacity:.7}}/></div>
              <div className="ff2">
                <div className="ff"><label>Savings rate %</label><input type="number" value={profile.savingsRate} onChange={e=>set("savingsRate",e.target.value)}/></div>
                <div className="ff"><label>Inflation %</label><input type="number" value={inflation} onChange={e=>setInflation(e.target.value)}/></div>
              </div>
              <div className="ff"><label>Anthropic API key</label><input type="password" placeholder="sk-ant-..." value={profile.apiKey} onChange={e=>set("apiKey",e.target.value)}/><div className="ikey">console.anthropic.com — insights use Dutch CAO + tax context.</div></div>
              <button className="gbtn" onClick={handleGen} disabled={!profile.income}>Generate forecast →</button>
            </div>
            <div className="ccol">
              {!forecast?<div className="empty-d"><div className="ei">◈</div><div>Fill inputs and click Generate</div></div>:<>
                <div className="krow">
                  <div className="kpi"><div className="klbl">Lifetime earnings</div><div className="kval gold">{fmt(last.cumEarnings)}</div><div className="ksub">Age {profile.age}–{profile.retireAge}</div></div>
                  <div className="kpi"><div className="klbl">Projected savings</div><div className="kval green">{fmt(last.cumSavings)}</div><div className="ksub">At {profile.savingsRate}% rate</div></div>
                  <div className="kpi"><div className="klbl">Monthly surplus</div><div className={`kval ${first.surplus/12>=0?"green":"red"}`}>€{Math.abs(Math.round(first.surplus/12)).toLocaleString()}</div><div className="ksub">{first.surplus>=0?"After expenses":"Deficit"}</div></div>
                  {profile.hasPartner&&<div className="kpi"><div className="klbl">Household income</div><div className="kval blue">{fmt(houseInc)}</div><div className="ksub">Combined annual</div></div>}
                </div>
                <div className="cc">
                  <div className="cttl">Cumulative Earnings & Savings</div>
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
                      <Area type="monotone" dataKey="cumE_d" name="Total Earned" stroke="#c8a96e" fill="url(#ga)" strokeWidth={1.5}/>
                      <Area type="monotone" dataKey="cumS_d" name="Total Saved" stroke="#52b788" fill="url(#gb)" strokeWidth={1.5}/>
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </>}
            </div>
          </div>
          {(loadingAI||insights)&&<div className="isec">
            <div className="plabel">AI Insights — Dutch financial context</div>
            {loadingAI?<div className="lrow"><div className="dots"><span/><span/><span/></div>Analysing with Dutch CAO + tax context...</div>
            :<div className="ig">{insights?.map((it,i)=><div key={i} className="ic"><div className="icttl">{it.title}</div><div className="icbdy">{it.body}</div></div>)}</div>}
          </div>}
        </>}

        {tab==="expenses"&&<>
          <div className="dttl">Expense <em>deep-dive</em></div>
          <div className="dsub">How your spending compares to benchmarks for: <strong style={{color:"var(--gold)"}}>{profile.goal||"your goal"}</strong></div>
          <div className="krow" style={{gridTemplateColumns:"repeat(3,1fr)"}}>
            <div className="kpi"><div className="klbl">Total annual</div><div className="kval gold">{fmtFull(totalExp)}</div><div className="ksub">All buckets</div></div>
            <div className="kpi"><div className="klbl">Monthly avg</div><div className="kval">{fmtFull(totalExp/12)}</div><div className="ksub">Per month</div></div>
            <div className="kpi"><div className="klbl">% of income</div><div className={`kval ${houseInc>0&&totalExp/houseInc>0.8?"red":"green"}`}>{houseInc>0?`${(totalExp/houseInc*100).toFixed(1)}%`:"—"}</div><div className="ksub">Of household income</div></div>
          </div>
          <div className="exp-analytics">
            <div className="cc">
              <div className="cttl">Actual vs Benchmark (annual)</div>
              <ResponsiveContainer width="100%" height={290}>
                <BarChart data={vb.map(b=>({name:b.label.split(" ")[0],Actual:Math.round(bucketTotals[b.id]),Benchmark:Math.round((benchmarks[b.id]||0.1)*houseInc),fill:b.color}))} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1c2130" horizontal={false}/>
                  <XAxis type="number" stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}} tickFormatter={fmt}/>
                  <YAxis type="category" dataKey="name" stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}} width={75}/>
                  <Tooltip formatter={v=>[fmtFull(v)]}/>
                  <Legend wrapperStyle={{fontFamily:"DM Mono",fontSize:10}}/>
                  <Bar dataKey="Actual" radius={[0,2,2,0]} barSize={8}>{vb.map((b,i)=><Cell key={i} fill={b.color}/>)}</Bar>
                  <Bar dataKey="Benchmark" fill="rgba(255,255,255,0.08)" radius={[0,2,2,0]} barSize={8}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="cc">
              <div className="cttl">Budget status by bucket</div>
              <div className="bt-tbl">
                {vb.map(b=>{
                  const actual=bucketTotals[b.id]||0,bench=(benchmarks[b.id]||0.1)*houseInc;
                  const pct=bench>0?actual/bench:0,st=getStatus(b.id);
                  const sc=st==="ok"?"var(--green)":st==="warn"?"var(--orange)":"var(--red)";
                  return <div key={b.id} className="bt-row">
                    <div className="bt-ico">{b.icon}</div>
                    <div className="bt-name">{b.label.split(" ")[0]}</div>
                    <div className="bt-bw"><div className="bt-ba" style={{width:`${Math.min(100,pct*100)}%`,background:b.color}}/></div>
                    <div className="bt-pct" style={{color:b.color}}>{(pct*100).toFixed(0)}%</div>
                    <div className="bt-st" style={{color:sc}}>{st==="ok"?"✓":st==="warn"?"△":"▲"}</div>
                  </div>;
                })}
              </div>
              <div className="inote" style={{marginTop:16}}>Bar = actual as % of target. ✓ on track · △ &lt;20% over · ▲ &gt;20% over target for <em>{profile.goal||"your goal"}</em>.</div>
            </div>
          </div>
          {forecast&&<div className="cc" style={{marginTop:16}}>
            <div className="cttl">Cost of living impact over time
              <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontFamily:"DM Mono,monospace",fontSize:10,color:"var(--dim)"}}>Inflation:</span><input className="inflinp" type="number" step="0.1" value={inflation} onChange={e=>setInflation(e.target.value)}/><span style={{fontFamily:"DM Mono,monospace",fontSize:10,color:"var(--dim)"}}>%</span></div>
            </div>
            <ResponsiveContainer width="100%" height={190}>
              <AreaChart data={forecast.map((r,i)=>({age:r.age,"Nominal cost":r.expenses,"Real (today's €)":Math.round(toReal(r.expenses,i,Number(inflation)))}))}>
                <defs><linearGradient id="ge" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#e07070" stopOpacity={0.2}/><stop offset="95%" stopColor="#e07070" stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1c2130"/>
                <XAxis dataKey="age" stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}}/>
                <YAxis stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}} tickFormatter={fmt}/>
                <Tooltip formatter={v=>[fmtFull(v)]}/>
                <Legend wrapperStyle={{fontFamily:"DM Mono",fontSize:10}}/>
                <Area type="monotone" dataKey="Nominal cost" stroke="#e07070" fill="url(#ge)" strokeWidth={1.5}/>
                <Area type="monotone" dataKey="Real (today's €)" stroke="#5b9bd5" fill="none" strokeWidth={1.5} strokeDasharray="4 2"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>}
          <div style={{marginTop:14,textAlign:"center"}}><button className="bbtn" onClick={()=>setScreen("expenses")}>← Edit expense buckets</button></div>
        </>}

        {tab==="forecast"&&<>
          <div className="dttl">Earnings <em>forecast</em></div>
          <div className="dsub">Realistic wage model — early career boost → mid-career plateau → inflation-only in later years.</div>
          {!forecast?<div className="empty-d"><div className="ei">◈</div><div>Go to Overview and click Generate first.</div></div>:<>
            <div className="krow">
              <div className="kpi"><div className="klbl">Peak income</div><div className="kval gold">{fmt(Math.max(...forecast.map(r=>r.income)))}</div><div className="ksub">Estimated career peak</div></div>
              <div className="kpi"><div className="klbl">Lifetime earnings</div><div className="kval">{fmt(last.cumEarnings)}</div><div className="ksub">{realMode?"Real":"Nominal"}</div></div>
              <div className="kpi"><div className="klbl">Current real growth</div><div className="kval green">{forecast[0]?.realGrowthPct}%</div><div className="ksub">Above inflation now</div></div>
              <div className="kpi"><div className="klbl">Late career plateau</div><div className="kval blue">≈{inflation}%</div><div className="ksub">Inflation-only</div></div>
            </div>
            <div className="cc">
              <div className="cttl">Annual income trajectory
                <div className="tpill"><button className={`tpb ${!realMode?"on":""}`} onClick={()=>setRealMode(false)}>Nominal</button><button className={`tpb ${realMode?"on":""}`} onClick={()=>setRealMode(true)}>Real ({inflation}%)</button></div>
              </div>
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#c8a96e" stopOpacity={0.22}/><stop offset="95%" stopColor="#c8a96e" stopOpacity={0}/></linearGradient>
                    {profile.hasPartner&&<linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#5b9bd5" stopOpacity={0.18}/><stop offset="95%" stopColor="#5b9bd5" stopOpacity={0}/></linearGradient>}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1c2130"/>
                  <XAxis dataKey="age" stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}}/>
                  <YAxis stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}} tickFormatter={fmt}/>
                  <Tooltip content={<Tip/>}/>
                  <Legend wrapperStyle={{fontFamily:"DM Mono",fontSize:10}}/>
                  <Area type="monotone" dataKey="inc_d" name="Your income" stroke="#c8a96e" fill="url(#gi)" strokeWidth={2}/>
                  {profile.hasPartner&&<Area type="monotone" dataKey="partnerIncome" name={`${profile.partnerName||"Partner"}`} stroke="#5b9bd5" fill="url(#gp)" strokeWidth={1.5}/>}
                  <Area type="monotone" dataKey="exp_d" name="Expenses" stroke="#e07070" fill="none" strokeWidth={1.5} strokeDasharray="4 2"/>
                </AreaChart>
              </ResponsiveContainer>
              <div className="glgnd">
                <div className="gli"><div className="gld" style={{background:"var(--green)"}}/> Early career: real growth ({profile.salarySource?.sector||"sector"}-based)</div>
                <div className="gli"><div className="gld" style={{background:"var(--orange)"}}/> Mid career: declining promotion probability</div>
                <div className="gli"><div className="gld" style={{background:"var(--dim)"}}/> Late career: inflation-only ({inflation}%)</div>
              </div>
            </div>
            <div className="cc">
              <div className="cttl">Real wage growth rate by age</div>
              <ResponsiveContainer width="100%" height={170}>
                <BarChart data={forecast.filter((_,i)=>i%2===0)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1c2130"/>
                  <XAxis dataKey="age" stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}}/>
                  <YAxis stroke="#6b7280" tick={{fontSize:10,fontFamily:"DM Mono"}} tickFormatter={v=>`${v}%`}/>
                  <Tooltip formatter={v=>[`${v}% real growth`]}/>
                  <Bar dataKey="realGrowthPct" name="Real growth %" radius={[2,2,0,0]}>
                    {forecast.filter((_,i)=>i%2===0).map((r,i)=><Cell key={i} fill={Number(r.realGrowthPct)>2?"var(--green)":Number(r.realGrowthPct)>0?"var(--orange)":"var(--dim)"}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="inote">Real growth (above inflation) declines as you advance. Promotions rare after ~{Number(profile.yearsExp||0)+8} yrs total exp. Late career converges to inflation ({inflation}%) only.</div>
            </div>
          </>}
        </>}
      </div>
    </div></>
  );
}