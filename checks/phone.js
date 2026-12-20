// The diagram is followed by a scrollable record on small screens.
await settle();
const p=document.getElementById('inspPanel'),pr=p.getBoundingClientRect();
ok(A.phone() && pr.top>=document.querySelector('canvas').getBoundingClientRect().bottom-1 && pr.top<innerHeight,'phone record follows the diagram');
ok(A.iso.part==='coils','a link opens straight into inspect');
const r=A.screenRectOf('coils');
ok(inside(r,freeRect())&&!covers(r).length,'phone inspector frames the coils '+fmt(r));
const title=document.querySelector('#record h2');
ok(title && title.getBoundingClientRect().top<innerHeight,'the record title is visible below the diagram');
const before=JSON.stringify(A.goal);
p.scrollIntoView();await settle();
ok(scrollY>0 && title.getBoundingClientRect().top<innerHeight/2,'the full record is reachable by scrolling');
document.getElementById('toDiagram').click();await settle();
ok(scrollY===0 && JSON.stringify(A.goal)===before,'Diagram returns to the same camera');
return out;
