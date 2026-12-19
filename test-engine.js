'use strict';
const {ACTIVITIES,THEMES,makeQuestion,sudokuSolutions,generate,AGE,generateMaze}=require('./engine.js');
const assert=require('node:assert/strict');
let count=0;
for(const a of ACTIVITIES) for(const age of a.ages) for(let level=1;level<=5;level++) for(const theme of Object.keys(THEMES)) for(let j=0;j<5;j++){
  const q=makeQuestion(a.id,age,level,theme);
  assert(q.options.includes(q.answer), `Missing answer for ${a.id}`);
  assert.equal(new Set(q.options).size,q.options.length, `Duplicate options for ${a.id}`);
  assert(q.options.length>=2, `Too few options for ${a.id}`);
  if(a.id==='sudoku'){
    const b=q.grid.map(v=>['?','·'].includes(v)?null:v);
    assert.equal(sudokuSolutions(b),1);
    b[q.grid.indexOf('?')]=q.answer;
    assert.equal(sudokuSolutions(b),1);
  }
  if(a.id==='count') assert.equal(Number(q.answer),q.display.length);
  if(a.id==='direction'){
    let end=q.start;
    for(const arrow of q.display) end+=({'←':-1,'→':1,'↑':-q.size,'↓':q.size})[arrow];
    assert.equal(q.grid[end],q.answer);
  }
  count++;
}
for(const age of Object.keys(AGE)) {
  const pages=generate({age,level:1,theme:'animals',activity:'mix',pages:5});
  assert.equal(pages.length,5);
  assert(pages.every(p=>p.length===AGE[age].cap));
}
for(const n of [4,5,7,9]){
  const m=generateMaze(n);
  assert.equal(m.walls.length,n);
}
console.log('PASS: '+count+' generated questions across '+ACTIVITIES.length+' activities & '+Object.keys(THEMES).length+' themes validated.');
