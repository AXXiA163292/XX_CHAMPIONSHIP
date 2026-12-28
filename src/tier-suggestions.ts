import {judgmentConstant} from './sheets.ts'
import {hololiveConstant} from './hololive.ts'

const tiers=['lowest-','last place','lower','appropriate','high','top','top+','unclear']
// Integer tenths keep exactly 1.0 changes eligible without floating-point errors.
export const tierSuggestionOffsets=Object.fromEntries(['hololive','master','other'].map(scale=>[scale,Object.fromEntries(tiers.map(tier=>[tier,Math.round(10*(scale==='hololive'?hololiveConstant(23,tier):judgmentConstant(30,tier,scale==='master'?'ms':'ex',false)!))]))]))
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
