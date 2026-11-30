import {useState} from "react";
import type {ChangeEvent} from "react";
import {RPState,Profile,portraitKey,parseLorebook} from "./MemoryEngine";
import "./hud.css";
export function readLocal<T>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch{return fallback}}
function store(key:string,value:unknown){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
const TABS=["Estado","Inventario","NPCs","Cronología","Memoria","Ajustes"] as const;
const KIND={E:"Evento",R:"Relación",K:"Conocimiento",I:"Inventario",P:"Pendiente"};
function download(data:unknown){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="overlord-memoria.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function HUD({state:s,profiles,onProfiles}:{state:RPState;profiles:Profile[];onProfiles:(p:Profile[])=>void}){
 const [tab,setTab]=useState<typeof TABS[number]>("Estado");
 const [portraits,setPortraits]=useState<Record<string,string>>(()=>readLocal("overlord-portraits-v1",{}));
 const [name,setName]=useState("");
 const [note,setNote]=useState("");
 const [count,setCount]=useState(profiles.length);
 const [search,setSearch]=useState("");
 const [collapsed,setCollapsed]=useState(false);
 const [failed,setFailed]=useState("");
 const key=portraitKey(s.speaker);
 const src=key?(portraits[key]||"./portraits/"+key+".png"):"";
 async function loadPortrait(e:ChangeEvent<HTMLInputElement>){
  const f=e.target.files?.[0];if(!f)return;
  const k=portraitKey(name.trim()||f.name.replace(/\.png$/i,""));
  if(!k||f.type!=="image/png"||f.size>2_000_000){setNote("Selecciona un PNG de hasta 2 MB.");return}
  const reader=new FileReader();reader.onload=()=>{const next={...portraits,[k]:String(reader.result)};setPortraits(next);setFailed("");setNote(store("overlord-portraits-v1",next)?"Retrato guardado: "+k:"Retrato cargado para esta sesión; almacenamiento local no disponible o lleno.")};reader.readAsDataURL(f);e.target.value="";
 }
 async function loadBook(e:ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0];if(!f)return;try{const p=parseLorebook(await f.text());if(!p.length)throw Error("No se encontraron fichas [Character:]");onProfiles(p);setCount(p.length);setNote(store("overlord-profiles-v1",p)?"Fichas guardadas: "+p.length:"Fichas cargadas para esta sesión; almacenamiento local no disponible.")}catch(err){setNote(String(err))}e.target.value=""}
 const selected=s.facts.filter(f=>tab==="Inventario"?f.kind==="I":tab==="NPCs"?f.kind==="R"||f.kind==="K":tab==="Cronología"?f.kind==="E":true).filter(f=>!search||[f.who,f.text,f.id].join(" ").toLowerCase().includes(search.toLowerCase()));
 return <section className="ol-hud" aria-label="Overlord RP Engine">
 <header className="ol-header"><span className="ol-sigil">♜</span><div><small>GREAT TOMB OF NAZARICK</small><h1>OVERLORD</h1><small>RP ENGINE · ARCHIVO DE CRÓNICAS</small></div><button className="ol-toggle" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?"Expandir":"Minimizar"}>{collapsed?"+":"−"}</button></header>
 {!collapsed&&<><div className="ol-profile"><div><small>AVENTURERO</small><h2>Konrad</h2><p>Lord Íncubo · Nivel 100</p><p>Defensor / Hellknight</p></div><div className="ol-rank"><small>RANGO</small><strong>{s.rank}</strong></div></div>
 <div className="ol-scene"><div><small>LOCALIZACIÓN</small><b>{s.location}</b></div><div><small>TIEMPO</small><b>{s.time}</b></div></div>
 <div className="ol-dialogue">{s.speaker?<><div className="ol-portrait">{failed===src?<span>♟</span>:<img src={src} alt={s.speaker} onError={()=>setFailed(src)}/>}</div><div><small>INTERLOCUTOR</small><h2>{s.speaker}</h2>{failed===src&&<small>PNG no asignado · Ajustes</small>}</div></>:<small>Sin interlocutor activo</small>}</div>
 <nav aria-label="Paneles">{TABS.map(t=><button key={t} className={tab===t?"on":""} onClick={()=>{setTab(t);setSearch("")}}>{t}</button>)}</nav>
 <div className="ol-body">
 {tab==="Estado"?<><div className="ol-stat"><span>Caja de bromas</span><b>{s.box}</b></div><div className="ol-stat"><span>NPCs presentes</span><b>{s.present.join(", ")||"Sin confirmar"}</b></div><div className="ol-stat"><span>Turnos registrados</span><b>{s.turn}</b></div><div className="ol-stat"><span>Recuerdos</span><b>{s.facts.length}</b></div></>:tab==="Ajustes"?<>
 <h3>Retratos PNG</h3><p>Escribe el nombre o usa el nombre del archivo (ainz.png, albedo.png...). Se asigna automáticamente al interlocutor.</p><input value={name} onChange={e=>setName(e.target.value)} placeholder="Nombre opcional"/><label className="ol-upload">Cargar PNG<input type="file" accept="image/png,.png" onChange={loadPortrait}/></label>
 <h3>Lorebook estático</h3><p>Importa el JSON optimizado para recuperar fichas por NPC. Mantén también el Lorebook activo en Chub. Fichas importadas: {count}.</p><label className="ol-upload">Importar JSON<input type="file" accept=".json,application/json" onChange={loadBook}/></label>
 <button onClick={()=>download(s)}>Exportar memoria JSON</button><p role="status">{note}</p>
 </>:<>{tab==="Inventario"&&<div className="ol-stat"><span>Caja de bromas</span><b>{s.box}</b></div>}<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Filtrar registros..."/>{selected.length?selected.map(f=><article key={f.id} className="ol-record"><small>{KIND[f.kind]} · Turno {f.turn}{f.status==="resolved"?" · Resuelto":""}</small>{f.who&&<b>{f.who}</b>}<p>{f.text}</p></article>):<p className="ol-muted">Sin registros relevantes.</p>}</>}
 </div><footer><span className={s.warning?"ol-warn":"ol-ok"}>● {s.warning||"Memoria activa · "+s.facts.length+" hechos"}</span></footer></>}
 </section>
}
