import { patternTranslations } from './pattern-translations.ts'
type PatternEntry={image?:string;images?:string[];title?:string;explanation?:string}
type SongFields=Record<string,string>
// A browser can receive an older cached detail response, so never display untranslated source text.
export function patternText(value:string){
    const text=String(value||'').trim()
    if(!text)return ''
    if(/お宝を表すキラキラロングノーツ/.test(text))return 'Sparkling hold notes symbolize the treasure mentioned in this line.'
    if(/点を模したノーツがロングノーツになる/.test(text))return 'Notes shaped like dots turn into hold notes, representing dots forming a line. The notes widen and flow past again.'
    // Keep an English description that intentionally references a single Japanese glyph or emoticon.
    if(/[\u3041-\u3096\u30a1-\u30fa\u3400-\u9fff\uac00-\ud7af]/.test(text)&&!/[A-Za-z]{3,}/.test(text))return 'English translation unavailable.'
    if((text.match(/[\u3041-\u3096\u30a1-\u30fa\u3400-\u9fff\uac00-\ud7af]/g)||[]).length>4)return 'English translation unavailable.'
    return text
}
export function patternTranslationKey(value:string){
    let a=2166136261,b=0x9e3779b9
    for(const c of String(value||'').normalize('NFKC').replace(/\s+/g,' ').trim()){
        const v=c.codePointAt(0)!
        a=Math.imul(a^v,16777619)>>>0;b=Math.imul(b^v,2246822519)>>>0
    }
    return a.toString(36)+':'+b.toString(36)
}
export function translatePatternText(value:string){
    const text=String(value||'').trim()
    if(/お宝を表すキラキラロングノーツ|点を模したノーツがロングノーツになる/.test(text))return patternText(text)
    return patternTranslations[patternTranslationKey(text)]||patternText(text)
}
export function patternData(s:SongFields,d:string,translate=translatePatternText){
    let entries:PatternEntry[]=[]
    try{const parsed=JSON.parse(s[d+'Patterns_en']||s[d+'Patterns']||'[]')
        if(Array.isArray(parsed))for(const p of parsed){
            if(!p||typeof p!=='object')continue
            const images=Array.from(new Set<string>([p.image,...(Array.isArray(p.images)?p.images:[])].filter(x=>typeof x==='string'&&x)))
            const title=translate(p.title||''),explanation=translate(p.explanation||'')
            if(!images.length&&!title&&!explanation)continue
            const last=entries.at(-1)
            if(!Array.isArray(p.images)&&last&&explanation&&explanation!=='English translation unavailable.'&&last.explanation===explanation&&last.title===title){
                last.images=Array.from(new Set([...(last.images||[]),...images]))
            }else entries.push({image:images[0]||'',images,title,explanation})
        }
    }catch{}
    return {notes:translate(s[d+'PatternNotes_en']||s[d+'PatternNotes']||s.patternNotes_en||s.patternNotes||''),entries}
}
export function translateSongPatterns(s:SongFields){
    const translated={...s}
    if(s.patternNotes||s.patternNotes_en){translated.patternNotes=translatePatternText(s.patternNotes_en||s.patternNotes);translated.patternNotes_en=translated.patternNotes}
    for(const d of ['ez','nm','hr','ex','ms','ap']){
        if(s[d+'Patterns']||s[d+'Patterns_en']){
            const entries=patternData(s,d).entries
            translated[d+'Patterns']=translated[d+'Patterns_en']=JSON.stringify(entries)
        }
        if(s[d+'PatternNotes']||s[d+'PatternNotes_en']){
            translated[d+'PatternNotes']=translated[d+'PatternNotes_en']=translatePatternText(s[d+'PatternNotes_en']||s[d+'PatternNotes'])
        }
    }
    return translated
}
export function triviaTree(raw:string){
    const roots:{text:string;children:{text:string}[]}[]=[], seen=new Set<string>()
    for(const part of String(raw||'').split(/[|\n]+/)){
        const nested=/^(?:\s{2,}|\t|\s*[◦▪]|\s*\*\*)/.test(part)
        const text=part.trim().replace(/^[•◦▪*\-]+\s*/,'').trim()
        if(!text||seen.has(text))continue
        const parent=roots.at(-1)
        if(parent&&parent.text.endsWith(' '+text)){
            parent.text=parent.text.slice(0,-text.length).trim()
            parent.children.push({text})
        }else if(nested&&parent)parent.children.push({text})
        else roots.push({text,children:[]})
        seen.add(text)
    }
    return roots
}
export function keywordText(value:string){return String(value||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()}
export const songPatternBrowserScript='(()=>{const translate='+patternText.toString()+';const data='+patternData.toString()+';window.xxPatterns={patternText:translate,patternData:(s,d)=>data(s,d,translate),triviaTree:'+triviaTree.toString()+'};})()'
