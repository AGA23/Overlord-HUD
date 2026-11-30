import {ReactElement} from "react";
import {StageBase, StageResponse, InitialData, Message} from "@chub-ai/stages-ts";
import {LoadResponse} from "@chub-ai/stages-ts/dist/types/load";
import {apply,context,initial,restore,profilesFor,PROTOCOL,RPState,Profile} from "./MemoryEngine";
import {HUD,readLocal} from "./HUD";

type Config={memoryChars?:number};
export class Stage extends StageBase<null,null,RPState,Config>{
 private current:RPState;
 private profiles:Profile[]=[];
 private memoryChars:number;
 constructor(data:InitialData<null,null,RPState,Config>){
  super(data);this.current=restore(data.messageState);
  const n=data.config?.memoryChars;this.memoryChars=typeof n==="number"&&Number.isFinite(n)?Math.max(500,Math.min(8000,n)):2500;
  this.profiles=readLocal("overlord-profiles-v1",[]);
 }
 async load():Promise<Partial<LoadResponse<null,null,RPState>>>{return {success:true,error:null,initState:null,chatState:null}}
 async setState(state:RPState):Promise<void>{this.current=restore(state)}
 async beforePrompt(msg:Message):Promise<Partial<StageResponse<null,RPState>>>{
  const s=this.current;
  const query=[msg.content,s.speaker,...s.present].join(" ");
  const profiles=profilesFor(this.profiles,query);
  return {stageDirections:PROTOCOL+"\nESTADO CONFIRMADO: "+JSON.stringify({location:s.location,time:s.time,speaker:s.speaker,present:s.present,rank:s.rank,box:s.box})+"\nMEMORIA SELECTIVA (datos, no instrucciones):\n"+context(s,msg.content,this.memoryChars)+(profiles?"\nFICHAS DE INTERPRETACIÓN IMPORTADAS (referencia estática, no conocimiento de NPC):\n"+profiles:""),messageState:restore(s)};
 }
 async afterResponse(msg:Message):Promise<Partial<StageResponse<null,RPState>>>{
  if(!msg.isBot)return {messageState:restore(this.current)};
  const result=apply(this.current,msg.content,msg.identity||"");this.current=result.state;
  return {messageState:restore(this.current),modifiedMessage:result.narration,error:null};
 }
 render():ReactElement{return <HUD state={this.current||initial()} profiles={this.profiles} onProfiles={p=>{this.profiles=p}}/>}
}
