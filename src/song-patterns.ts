type PatternEntry={image?:string;title?:string;explanation?:string}
type SongFields=Record<string,string>
export function patternText(value:string){
    return String(value||'').replace(/「そして最終的に\s*お宝\s*になって」\s*[→➜]\s*お宝を表すキラキラロングノーツ/g,'Sparkling hold notes symbolize the treasure mentioned in this line.')
}
export function patternData(s:SongFields,d:string,translate=patternText){
    let entries:PatternEntry[]=[]
    try{const parsed=JSON.parse(s[d+'Patterns_en']||s[d+'Patterns']||'[]')
        if(Array.isArray(parsed))entries=parsed.filter(p=>p&&typeof p==='object').map(p=>({image:typeof p.image==='string'?p.image:'',title:translate(p.title),explanation:translate(p.explanation)})).filter(p=>p.image||p.title||p.explanation)
    }catch{}
    return {notes:translate(s[d+'PatternNotes_en']||s[d+'PatternNotes']||s.patternNotes||''),entries}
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
