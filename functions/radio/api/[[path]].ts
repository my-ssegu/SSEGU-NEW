const MIRRORS = ["https://de1.api.radio-browser.info", "https://fi1.api.radio-browser.info", "https://at1.api.radio-browser.info"];
const DEFAULTS = [["UG","Uganda",140],["KE","Kenya",50],["TZ","Tanzania",35],["RW","Rwanda",20],["NG","Nigeria",80],["ZA","South Africa",120],["GB","United Kingdom",1800],["US","United States",5000],["JM","Jamaica",30]];
const EAST = new Set(["UG","KE","TZ","RW","BI","SS","ET","SO","ER","DJ"]);
const AFRICA = new Set(["UG","KE","TZ","RW","BI","SS","ET","SO","ER","DJ","NG","ZA","GH","EG","MA","DZ","TN","SN","CI","CM","ZM","ZW","MW","MZ","BW","NA","AO","CD","CG","SD","MU","MG","SL","LR","GM","TG","BJ","BF","ML"]);
const EUROPE = new Set(["GB","FR","DE","IT","ES","PT","NL","BE","CH","AT","SE","NO","DK","FI","PL","GR","IE","RO","RU","UA","CZ","HU","BG","HR","RS","SK","SI","TR"]);
const AMERICAS = new Set(["US","CA","MX","BR","AR","CO","CL","PE","JM","BS","BB","TT","DO","CU","PR","CR","PA","EC","VE","UY"]);
const ASIA = new Set(["IN","CN","JP","KR","ID","PH","TH","VN","MY","SG","PK","BD","LK","AU","NZ","AE","SA","IL","QA"]);
function region(code) { code=code.toUpperCase(); return EAST.has(code)?"East Africa":AFRICA.has(code)?"Africa":EUROPE.has(code)?"Europe":AMERICAS.has(code)?"Americas":ASIA.has(code)?"Asia & Pacific":"International"; }
function countryName(name,code) { const m={"The United States Of America":"United States","The United Kingdom Of Great Britain And Northern Ireland":"United Kingdom","The Russian Federation":"Russia","The Netherlands":"Netherlands","The Philippines":"Philippines","The United Arab Emirates":"United Arab Emirates","United Republic Of Tanzania":"Tanzania","The Democratic Republic Of The Congo":"DR Congo","The Republic Of Korea":"South Korea","Islamic Republic Of Iran":"Iran","Bolivarian Republic Of Venezuela":"Venezuela"}; return m[name]||String(name||code).replace(/^The\s+/i,"").trim()||code; }
async function radio(path) { let last; for (const base of MIRRORS) { try { const res=await fetch(base+path,{headers:{"User-Agent":"SseguRadioDirectory/1.0","Accept":"application/json"}}); if(res.ok)return await res.json(); last=new Error("Radio directory HTTP "+res.status); } catch(e) { last=e; } } throw last||new Error("Radio directory unavailable"); }
function station(raw) {
  const streamUrl=(raw.url_resolved||raw.url||"").trim(); if(!/^https?:\/\//i.test(streamUrl)||!raw.stationuuid)return null;
  const rawName=(raw.name||"").trim().replace(/\s+/g," "); if(!rawName)return null;
  const code=(raw.countrycode||"XX").toUpperCase(), name=countryName(raw.country||"International",code);
  const displayName=rawName.replace(/\s*\((MP3|AAC|AAC\+|OGG)\)\s*/gi," ").replace(/\s*-\s*(MP3|AAC)\s*$/i,"").trim();
  const freq=rawName.match(/\b(8[7-9]|9\d|10[0-8])(?:\.\d)?\b/), hasFm=/\bFM\b/i.test(rawName)||/^\d{2,3}(?:\.\d)?\s/.test(rawName);
  const cities=["Kampala","Mbarara","Gulu","Jinja","Arua","Soroti","Fort Portal","Lira","Mbale","Hoima","Entebbe","Masaka","Kabale","Nairobi","Mombasa","Kisumu","Eldoret","Dar es Salaam","Arusha","Mwanza","Dodoma","Zanzibar","Kigali","Lagos","Abuja","Johannesburg","Cape Town","Accra","London","Manchester","New York","Los Angeles","Kingston","Paris","Berlin"];
  const city=cities.find(c=>rawName.toLowerCase().includes(c.toLowerCase()))||null;
  const tags=(raw.tags||"").split(",").map(t=>t.trim()).filter(t=>t.length>1&&t.length<28&&!["ug","uganda","africa"].includes(t.toLowerCase())).slice(0,4).map(t=>t[0].toUpperCase()+t.slice(1)); if(!tags.length)tags.push("Live Radio");
  const language=(raw.language||"").split(",").map(x=>x.trim()).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()+x.slice(1)).join(", ")||(code==="UG"?"English, Luganda":"Broadcast");
  const slugBase=displayName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,48);
  return {id:raw.stationuuid,slug:slugBase+"-"+raw.stationuuid.slice(0,6),name:rawName,displayName,frequency:freq&&hasFm?freq[0]+" FM":null,city,country:name,countryCode:code,region:region(code),language,tags,codec:raw.codec&&raw.codec!=="UNKNOWN"?raw.codec:"MP3",bitrate:Number(raw.bitrate)>0?Number(raw.bitrate):128,hls:Number(raw.hls)===1||streamUrl.toLowerCase().includes(".m3u8"),streamUrl,votes:Number(raw.votes)||0,favicon:raw.favicon?.startsWith("https://")?raw.favicon:null,homepage:/^https?:\/\//i.test(raw.homepage||"")?raw.homepage:null};
}
function dedupe(items) { const urls=new Set(), names=new Set(); return items.filter(s=>{if(!s)return false;const u=s.streamUrl.replace(/\/+$/,"").toLowerCase(),n=s.displayName.toLowerCase().replace(/\b(kampala|uganda|fm|radio|online)\b/g,"").replace(/[^a-z0-9]/g,""),key=s.countryCode+":"+n;if(urls.has(u)||(n.length>=4&&names.has(key)))return false;urls.add(u);if(n.length>=4)names.add(key);return true;}); }
async function countries() { try { const raw=await radio("/json/countries?order=stationcount&reverse=true"), map=new Map(); for(const x of raw){const code=(x.iso_3166_1||"").toUpperCase(),count=Number(x.stationcount)||0;if(code.length!==2||!count)continue;map.set(code,{code,name:countryName(x.name,code),stationCount:count,region:region(code)});} for(const [code,name,count] of DEFAULTS)if(!map.has(code))map.set(code,{code,name,stationCount:count,region:region(code)});return [...map.values()].sort((a,b)=>b.stationCount-a.stationCount); } catch { return DEFAULTS.map(([code,name,stationCount])=>({code,name,stationCount,region:region(code)})); } }
async function countryStations(code) { const raw=await radio("/json/stations/bycountrycodeexact/"+encodeURIComponent(code)+"?limit=250&hidebroken=true&order=votes&reverse=true"); return dedupe(raw.map(station).filter(Boolean)); }
async function featured() { const codes=["UG","KE","TZ","RW","NG","ZA","GB","US","JM"],results=await Promise.allSettled(codes.map(countryStations)); return results.flatMap((r,i)=>r.status==="fulfilled"?r.value.slice(0,i===0?80:12):[]); }
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=60"}});
export const onRequest = async ({request}:{request:Request}) => {
  const url=new URL(request.url), parts=url.pathname.split("/").filter(Boolean).slice(2);
  try {
    if(url.pathname==="/radio/api/health")return json({ok:true});
    if(url.pathname==="/radio/api/countries")return json({countries:await countries()});
    if(url.pathname==="/radio/api/stations"){
      const code=(url.searchParams.get("country")||"").trim().toUpperCase(),q=(url.searchParams.get("q")||"").trim().toLowerCase(),tag=(url.searchParams.get("tag")||"").trim().toLowerCase();
      let list=code&&code!=="ALL"?await countryStations(code):await featured();
      if(q){if(!code||code==="ALL"){try{const raw=await radio("/json/stations/search?name="+encodeURIComponent(q)+"&limit=60&hidebroken=true&order=votes&reverse=true");list=dedupe([...list,...raw.map(station).filter(Boolean)]);}catch{}}list=list.filter(s=>s.displayName.toLowerCase().includes(q)||s.country.toLowerCase().includes(q)||(s.city||"").toLowerCase().includes(q)||(s.frequency||"").toLowerCase().includes(q)||s.tags.some(t=>t.toLowerCase().includes(q)));}
      if(tag&&tag!=="all")list=list.filter(s=>s.tags.some(t=>t.toLowerCase().includes(tag)));
      return json({stations:list});
    }
    if(parts[0]==="stations"&&parts[1]){
      const key=decodeURIComponent(parts[1]),hint=(url.searchParams.get("country")||"").toUpperCase();let list=hint?await countryStations(hint):await featured();let found=list.find(s=>s.id===key||s.slug===key);
      if(!found&&/^[0-9a-f-]{32,}$/i.test(key)){const raw=await radio("/json/stations/byuuid/"+encodeURIComponent(key));found=station(raw?.[0]);}
      if(!found){try{const raw=await radio("/json/stations/search?name="+encodeURIComponent(key)+"&limit=60&hidebroken=true");found=raw.map(station).find(s=>s&&s.slug===key);}catch{}}
      if(!found)return json({error:"Station not found."},404);
      const related=(await countryStations(found.countryCode).catch(()=>[])).filter(s=>s.id!==found.id).slice(0,8);return json({station:found,related});
    }
    if(url.pathname==="/radio/api/stream"){
      let target=url.searchParams.get("url");if(!target)return json({error:"Missing stream URL."},400);
      for(let i=0;i<5;i++){let parsed;try{parsed=new URL(target);}catch{return json({error:"Invalid stream URL."},400);}
        const host=parsed.hostname.toLowerCase();if(!["http:","https:"].includes(parsed.protocol)||host==="localhost"||host.endsWith(".local")||host==="0.0.0.0"||host==="127.0.0.1"||host==="::1"||/^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2[0-9]|3[01])\./.test(host))return json({error:"Disallowed stream URL."},400);
        const upstream=await fetch(parsed.toString(),{redirect:"manual",headers:{"User-Agent":"SseguAudioPlayer/1.0","Accept":"*/*","Icy-MetaData":"0"}});
        if(upstream.status>=300&&upstream.status<400&&upstream.headers.get("location")){target=new URL(upstream.headers.get("location")!,parsed).toString();continue;}
        if(!upstream.ok)return json({error:"Stream unavailable."},502);
        const headers=new Headers({"Content-Type":upstream.headers.get("content-type")||"audio/mpeg","Cache-Control":"no-store","Accept-Ranges":"none"});return new Response(upstream.body,{status:200,headers});
      }
      return json({error:"Too many stream redirects."},502);
    }
    return json({error:"Not found."},404);
  } catch { return json({error:"Unable to load radio data right now."},502); }
};
