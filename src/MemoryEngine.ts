export const RANKS = ["N/A","Cobre","Hierro","Plata","Oro","Platino","Mithril","Oricalco","Adamantita"] as const;
export type Rank = typeof RANKS[number];
export type Kind = "E"|"R"|"K"|"I"|"P";
export type Fact = {id:string; kind:Kind; who:string; text:string; turn:number; status:"active"|"resolved"};
export type RPState = {version:1; turn:number; location:string; time:string; speaker:string; present:string[]; rank:Rank; box:string; facts:Fact[]; lastMessage:string; warning:string};
export function initial():RPState {return {version:1,turn:0,location:"Sin confirmar",time:"Sin confirmar",speaker:"",present:[],rank:"N/A",box:"Disponible",facts:[],lastMessage:"",warning:""}}
export function restore(s:RPState|null|undefined):RPState {return s?.version===1 && Array.isArray(s.facts) ? JSON.parse(JSON.stringify(s)) : initial()}
const clean=(v:unknown,n=220)=>typeof v==="string"?v.replace(/[\r\n\t]+/g," ").trim().slice(0,n):"";
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export const aliases:Record<string,string[]>={ainz:["Ainz","Ainz Ooal Gown","Momonga","Momon"],albedo:["Albedo"],shalltear:["Shalltear","Shalltear Bloodfallen"],demiurge:["Demiurge"],cocytus:["Cocytus"],aura:["Aura Bella Fiora","Aura"],mare:["Mare Bello Fiore","Mare"],sebas:["Sebas Tian","Sebas"],narberal:["Narberal Gamma","Narberal","Nabe"],solution:["Solution Epsilon","Solution"],yuri:["Yuri Alpha","Yuri"],lupusregina:["Lupusregina Beta","Lupusregina","Lupus"],entoma:["Entoma Vasilissa Zeta","Entoma"],cz:["CZ2128 Delta","Shizu","CZ"],pandora:["Pandora's Actor","Pandora"],gazef:["Gazef Stronoff","Gazef"],clementine:["Clementine"],khajiit:["Khajiit Dale Badantel","Khajiit"],nfirea:["Nfirea Bareare","Nfirea"],enri:["Enri Emmot","Enri"],jircniv:["Jircniv"],renner:["Renner"],climb:["Climb"],brain:["Brain Unglaus","Brain"],evileye:["Evileye"],lakyus:["Lakyus"]};
function match(hay:string,needle:string){return (" "+norm(hay).replace(/[^a-z0-9]+/g," ")+" ").includes(" "+norm(needle).replace(/[^a-z0-9]+/g," ").trim()+" ")}
export function portraitKey(name:string){return Object.keys(aliases).find(k=>aliases[k].some(a=>norm(a)===norm(name)))||norm(name).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
export type Profile={name:string; keys:string[]; content:string};
export function parseLorebook(raw:string):Profile[]{
 const j=JSON.parse(raw); const entries=j.entries;
 if(!entries || typeof entries!=="object") throw new Error("JSON de Lorebook inválido");
 return Object.values(entries).flatMap((e:any)=>{
  if(!e||e.disable||e.enabled===false||typeof e.content!=="string"||!/^\s*\[Character:/i.test(e.content))return [];
  const keys=(Array.isArray(e.keys)?e.keys:Array.isArray(e.key)?e.key:[]).filter((x:unknown)=>typeof x==="string"&&x.length>1);
  return [{name:clean(e.name||e.comment,80),keys,content:e.content.slice(0,5500)}];
 });
}
export function profilesFor(profiles:Profile[],query:string,limit=6200){
 let budget=limit;const out:string[]=[];
 for(const p of profiles.filter(p=>p.keys.some(k=>match(query,k)))){
  if(p.content.length>budget)continue;out.push(p.content);budget-=p.content.length;
 }
 return out.join("\n");
}
export function context(s:RPState,user:string,budget=2500){
 const q=[user,s.location,s.speaker,...s.present].join(" ");
 const qKeys=new Set(Object.keys(aliases).filter(k=>aliases[k].some(a=>match(q,a))));
 const ranked=s.facts.map(f=>({f,score:(f.kind==="P"&&f.status==="active"?4:0)+(f.kind==="I"?3:0)+(f.who&& (match(q,f.who)||qKeys.has(portraitKey(f.who)))?12:0)+(f.turn>=s.turn-3?3:0)})).sort((a,b)=>b.score-a.score||b.f.turn-a.f.turn);
 let out="";for(const {f,score} of ranked){if(score===0)continue;const line=f.kind+"|"+f.id+"|"+f.who+"|"+f.text+"|"+f.status+"\n";if(out.length+line.length<=budget)out+=line}
 return out;
}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
export function apply(s:RPState,raw:string,identity:string):{state:RPState;narration:string|null}{
 if(identity&&s.lastMessage===identity)return {state:s,narration:null};
 const m=raw.match(/\[MEM_UPDATE\]\s*([\s\S]*?)\s*\[\/MEM_UPDATE\]\s*$/);
 const next=restore(s);
 if(!m){next.warning="Sin bloque de memoria; no se guardaron cambios.";return {state:next,narration:null}}
 const narrative=raw.slice(0,m.index).trim(); 
 if(!narrative){next.warning="Respuesta sin narración; actualización rechazada.";return {state:next,narration:null}}
 try{
  if(m[1].length>12000)throw Error("bloque demasiado grande");
  const p:unknown=JSON.parse(m[1]);if(!object(p))throw Error("formato");
  if(p.facts!==undefined&&!Array.isArray(p.facts))throw Error("facts");
  const delta=(p.facts||[]) as unknown[];if(delta.length>20)throw Error("demasiados cambios");
  next.turn++;next.lastMessage=identity;next.warning="";
  for(const k of ["location","time","box"] as const){const v=clean(p[k]);if(v)next[k]=v}
  if(p.speaker===null)next.speaker="";else if(typeof p.speaker==="string")next.speaker=clean(p.speaker,80);
  if(Array.isArray(p.present))next.present=Array.from(new Set(p.present.map(x=>clean(x,80)).filter(Boolean))).slice(0,12);
  if(RANKS.includes(p.rank as Rank))next.rank=p.rank as Rank;
  for(const f of delta){
   if(!object(f)||!["E","R","K","I","P"].includes(String(f.kind)))throw Error("tipo de hecho");
   const id=clean(f.id,80);const who=clean(f.who,80);const txt=clean(f.text);
   if(!/^[a-zA-Z0-9_-]+$/.test(id)||!txt)throw Error("hecho inválido");
   const kind=f.kind as Kind;const old=next.facts.find(x=>x.id===id);
   if(old&&(old.kind!==kind||old.who!==who))throw Error("identidad de hecho alterada");
   if(old&&kind==="E"&&old.text!==txt)throw Error("evento histórico inmutable");
   const row:Fact={id,kind,who,text:txt,turn:next.turn,status:f.status==="resolved"?"resolved":"active"};
   if(old)next.facts=next.facts.map(x=>x.id===id?row:x);
   else if(!next.facts.some(x=>x.kind===kind&&x.who===who&&norm(x.text)===norm(txt)))next.facts.push(row);
  }
  return {state:next,narration:narrative};
 }catch{const prior=restore(s);prior.warning="Actualización inválida: memoria anterior conservada.";return {state:prior,narration:narrative}}
}
export const PROTOCOL=`[STAGE: reglas privadas, nunca diálogo de NPC]
Respeta el lorebook activo, la cronología y la autonomía del jugador. Antes de interpretar un NPC revisa su personalidad, voz, motivos, relaciones y conocimientos. Si falta información no inventes hechos decisivos. Cada NPC sabe solo lo que aprendió. Ainz jamás modificó a Albedo: lealtad y respeto sin amor romántico ni celos por Ainz. No atribuyas acciones ni pensamientos al jugador. No avances eventos futuros por obligación.
Al final de CADA respuesta añade exactamente [MEM_UPDATE] seguido de un objeto JSON válido y [/MEM_UPDATE]. Solo cambios confirmados en este turno; {} si nada cambia. Campos opcionales: location,time,speaker (nombre del NPC que realmente habla, o null si ninguno),present (lista completa de NPCs presentes),rank (solo tras ascenso explícito: N/A,Cobre,Hierro,Plata,Oro,Platino,Mithril,Oricalco,Adamantita),box (estado real de caja de bromas),facts (lista de {id,kind,who,text,status}). kind E=evento permanente, R=relación, K=conocimiento individual, I=inventario, P=pendiente. who=NPC/objeto afectado o vacío. id estable ASCII: reutiliza id de la memoria para cambios, nuevo id para evento nuevo. status active/resolved. Texto mínimo (máx 220 caracteres), con causa y consecuencia. No registres trivialidades, rumores como hechos, ni intenciones como acciones realizadas. E es histórico e inmutable. No cambies la ficha ni el canon. No inventes rangos ni objetos. No generes el registro completo. No uses Markdown alrededor del JSON.
Ejemplo de formato sin cambios: [MEM_UPDATE]{}[/MEM_UPDATE]`;
