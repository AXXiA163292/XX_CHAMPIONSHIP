// Integer tenths keep exactly 1.0 changes eligible without floating-point errors.
// The regression test checks these offsets against the live rating formulas.
export const tierSuggestionOffsets:Record<string,Record<string,number>>={
    hololive:{'lowest-':-15,'last place':-8,lower:-4,appropriate:0,high:4,top:8,'top+':15,unclear:2},
    master:{'lowest-':-15,'last place':-8,lower:-4,appropriate:0,high:4,top:8,'top+':15,unclear:2},
    other:{'lowest-':-10,'last place':-4,lower:-1,appropriate:2,high:5,top:8,'top+':15,unclear:4},
}
export function individualTierSuggestionAllowed(individual:boolean,hololive:boolean,difficulty:string,current:string,proposed:string){
    if(!individual||current===proposed)return true // selecting the current tier retracts a suggestion
    const offsets=tierSuggestionOffsets[hololive?'hololive':difficulty==='ms'||difficulty==='ap'?'master':'other']!
    const from=offsets[current],to=offsets[proposed]
    return Number.isFinite(from)&&Number.isFinite(to)&&Math.abs(to!-from!)>=10
}
export function hasIndividualTierMarker(judgment:string,elements:unknown){
    const marks=judgment.trim().match(/\*+$/)?.[0].length||0
    return marks===1||marks>=3||/individual differences?/i.test(String(elements||''))
}
