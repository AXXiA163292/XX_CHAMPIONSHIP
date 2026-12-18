import { calculatePP } from './pp.ts'

// Reuse the same chart constant and note count for both additions and edits.
export function personalScoreJudgements(score:Record<string,unknown>,changes:Record<string,unknown>){
    const noteCount=Number(score.noteCount),rating=Number(score.rating),difficulty=String(score.difficulty||'').toUpperCase()
    const value=(key:string)=>Number(changes[key]??score[key]??0)
    const combo=value('combo'),great=value('great'),good=value('good'),bad=value('bad'),miss=value('miss')
    const perfect=noteCount-great-good-bad-miss,breaks=bad+miss,maximum=noteCount-breaks
    if(!['EASY','NORMAL','HARD','EXPERT','MASTER','APPEND'].includes(difficulty)||!Number.isFinite(rating)||rating<=0||rating>60||
        ![noteCount,combo,perfect,great,good,bad,miss].every(n=>Number.isSafeInteger(n)&&n>=0)||noteCount<1||noteCount>100000||
        combo>maximum||combo<Math.ceil(maximum/(breaks+1))||changes.perfect!==undefined&&Number(changes.perfect)!==perfect)return null
    const result=calculatePP({rating,noteCount,combo,great,good,bad,miss,perfect,difficulty})
    return {combo,great,good,bad,miss,perfect,pp:result.pp}
}
