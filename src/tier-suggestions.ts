// Rating offsets are independent of the picker adjacency rule.
// The regression test checks these offsets against the live rating formulas.
export const tierSuggestionOffsets:Record<string,Record<string,number>>={
    hololive:{'lowest-':-15,'last place':-8,lower:-4,appropriate:0,high:4,top:8,'top+':15,unclear:2},
    master:{'lowest-':-15,'last place':-8,lower:-4,appropriate:0,high:4,top:8,'top+':15,unclear:2},
    other:{'lowest-':-10,'last place':-4,lower:-1,appropriate:2,high:5,top:8,'top+':15,unclear:4},
}
export const suggestionTierOrder=['lowest-','last place','lower','appropriate','high','top','top+']
export function individualTierSuggestionAllowed(individual:boolean,_hololive:boolean,_difficulty:string,current:string,proposed:string){
    if(!individual||current===proposed)return true // selecting the current tier retracts a suggestion
    const from=suggestionTierOrder.indexOf(current),to=suggestionTierOrder.indexOf(proposed)
    return from>=0&&to>=0&&Math.abs(to-from)>1
}
export function hasIndividualTierMarker(judgment:string,elements:unknown){
    const marks=judgment.trim().match(/\*+$/)?.[0].length||0
    return marks===1||marks>=3||/individual differences?/i.test(String(elements||''))
}
