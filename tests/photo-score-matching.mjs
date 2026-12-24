import assert from "node:assert/strict";
import {matchPhotoChart,validatePhotoJudgements,photoCaptureDate} from "../src/photo-score-matching.ts";
const catalogue=[
{id:"a",songId:"1",title:"Example",difficulty:"MASTER",notes:703},
{id:"b",songId:"2",title:"Other",difficulty:"MASTER",notes:703},
{id:"c",songId:"1",title:"Example",difficulty:"HARD",notes:400}
];
assert.equal(matchPhotoChart({notes:703},catalogue).automatic,null);
assert.equal(matchPhotoChart({notes:703,title:"Example"},catalogue).automatic.id,"a");
assert.equal(matchPhotoChart({notes:703,jacketSongIds:["1"]},catalogue).automatic,null);
assert.equal(matchPhotoChart({notes:703,jacketSongIds:["1"]},catalogue).candidates.length,1);
assert.equal(matchPhotoChart({notes:703,coop:[{difficulty:"HARD",notes:400}]},catalogue).candidates.length,1);
assert.equal(matchPhotoChart({notes:703,coop:[{difficulty:"HARD",notes:400}]},catalogue).automatic,null);
assert.equal(matchPhotoChart({notes:703,title:"Wrong"},catalogue).conflictingEvidence,true);
assert.equal(matchPhotoChart({notes:999},catalogue).candidates.length,0);
assert.equal(validatePhotoJudgements({perfect:703,great:0,good:0,bad:0,miss:0,combo:703},703),true);
assert.equal(validatePhotoJudgements({perfect:703,great:0,good:0,bad:0,miss:0,combo:704},703),false);
assert.equal(photoCaptureDate("2023-07-01T04:26:00","2024-01-01"),"2023-07-01T04:26:00");
assert.equal(photoCaptureDate(),null);
console.log("Photo score matching: PASS");
