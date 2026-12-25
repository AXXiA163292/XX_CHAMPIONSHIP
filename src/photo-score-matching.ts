// Pure matching layer for photo imports. OCR and jacket recognition supply evidence.
export type PhotoSource = "Project SEKAI" | "Challenge Show" | "Co-op" | "Ranked Match" | "Sonolus" | "Sonolus Ranked Match";
export interface PhotoChart { id: string; songId: string; title: string; aliases?: string[]; difficulty: string; notes: number }
export interface PhotoJudgements { perfect: number; great: number; good: number; bad: number; miss: number; combo: number }
export interface PhotoEvidence { chartId?: string; title?: string; difficulty?: string; notes: number; jacketSongIds?: string[]; coop?: {difficulty: string; notes: number}[] }
const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export function validatePhotoJudgements(j: PhotoJudgements, notes: number): boolean {
  return Number.isSafeInteger(notes) && notes > 0 && Object.values(j).every(n => Number.isSafeInteger(n) && n >= 0) &&
    j.perfect+j.great+j.good+j.bad+j.miss === notes && j.combo <= j.perfect+j.great && j.combo*(j.good+j.bad+j.miss+1)>=j.perfect+j.great;
}
export function matchPhotoChart(e: PhotoEvidence, catalogue: readonly PhotoChart[]) {
  const compatible = catalogue.filter(c => c.notes === e.notes && (!e.difficulty || norm(c.difficulty) === norm(e.difficulty)));
  const coop = compatible.filter(c => (e.coop ?? []).every(p => catalogue.some(other => other.songId === c.songId && norm(other.difficulty) === norm(p.difficulty) && other.notes === p.notes)));
  const title = e.title ? norm(e.title) : "";
  const hasIdentity = Boolean(e.chartId || title || e.jacketSongIds?.length);
  const candidates = coop.filter(c => (!e.chartId || c.id === e.chartId) &&
    (!title || [c.title, ...(c.aliases ?? [])].some(t => norm(t) === title)) &&
    (!e.jacketSongIds?.length || e.jacketSongIds.includes(c.songId)));
  // Never auto-import based on note count or co-op counts alone.
  // Jacket candidates require confirmation even if only one remains.
  const strongIdentity = Boolean(e.chartId || title);
  const automatic = strongIdentity && candidates.length === 1 ? candidates[0] : null;
  const suggested = !candidates.length && title ? coop.map(chart=>({chart,similarity:Math.max(...[chart.title,...(chart.aliases??[])].map(t=>photoTitleSimilarity(title,t)))})).filter(x=>x.similarity>=.6).sort((a,b)=>b.similarity-a.similarity).map(x=>x.chart) : [];
  return { automatic, candidates: candidates.length ? candidates : suggested.length ? suggested : coop, requiresConfirmation: !automatic, conflictingEvidence: hasIdentity && candidates.length === 0 };
}
export function photoCaptureDate(metadataDate?: string, visibleDate?: string): string | null {
  for (const date of [metadataDate, visibleDate]) {
    if (date && Number.isFinite(Date.parse(date))) return date;
  }
  return null;
}

/** SEKAI Apps Script near_ strategy, applied to normalized multilingual titles. */
export function photoTitleSimilarity(left:string,right:string):number {
  const a=norm(left),b=norm(right)
  if(!a||!b)return 0
  if(a===b)return 1
  if(Math.min(a.length,b.length)>4&&(a.startsWith(b)||b.startsWith(a)))return .9
  const pairs=(s:string)=>{const m=new Map<string,number>();for(let i=0;i<s.length-1;i++){const k=s.slice(i,i+2);m.set(k,(m.get(k)||0)+1)}return m}
  const A=pairs(a),B=pairs(b)
  let n=0
  for(const [k,v] of A)n+=Math.min(v,B.get(k)||0)
  return 2*n/Math.max(1,a.length+b.length-2)
}
