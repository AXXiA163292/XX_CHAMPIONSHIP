import type {PhotoJudgements,PhotoSource} from "./photo-score-matching.ts";
// OCR adapters should pass individual result panels, not an entire multiplayer screen.
export function parsePhotoJudgements(raw: string): PhotoJudgements | null {
  const text=raw.normalize("NFKC");
  const read=(label:string)=> {
    const m=text.match(new RegExp("(?:^|\\n)\\s*(?:"+label+")\\s*[:：]?\\s*([0-9]+)\\b","im"));
    return m ? Number(m[1]) : null;
  };
  const perfect=read("PERFECT"),great=read("GREAT"),good=read("GOOD"),bad=read("BAD"),miss=read("MISS"),combo=read("COMBO");
  if(perfect===null||great===null||good===null||miss===null||combo===null)return null;
  if(bad===null&&!/Sonolus|Project Sekai: Colorful Stage!/i.test(text))return null;
  return {perfect,great,good,bad:bad??0,miss,combo};
}
export function inferPhotoSource(text:string): PhotoSource | null {
  if(/challenge\\s*(?:point|pts|show)/i.test(text))return "Challenge Show";
  if(/\\b(?:WIN|LOSE)\\b/i.test(text)&&/\\b(?:RIVAL|PERFECT)\\b/i.test(text))return "Ranked Match";
  if(/Sonolus|#sekai-best-/i.test(text))return "Sonolus";
  if(/Disconnected|Co-op/i.test(text))return "Co-op";
  if(/(?:NEW RECORD|HIGH SCORE)/i.test(text))return "Project SEKAI";
  return null;
}
// Difference hash for a resampled 9x8 luminance crop, independent of resolution.
export function jacketHash(pixels: readonly number[]): string {
  if(pixels.length!==72||pixels.some(p=>!Number.isFinite(p)))throw new Error("Expected 9x8 luminance samples");
  let hash="";
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)hash+=pixels[y*9+x]>pixels[y*9+x+1]?"1":"0";
  return hash;
}
export function jacketDistance(a:string,b:string):number {
  if(!/^[01]{64}$/.test(a)||!/^[01]{64}$/.test(b))return Infinity;
  return [...a].reduce((n,v,i)=>n+Number(v!==b[i]),0);
}
export function jacketCandidates(hash:string,catalogue:readonly {songId:string;hash:string}[],maxDistance=8):string[]{
  return [...new Set(catalogue.map(c=>({...c,distance:jacketDistance(hash,c.hash)})).filter(c=>c.distance<=maxDistance).sort((a,b)=>a.distance-b.distance).map(c=>c.songId))];
}
