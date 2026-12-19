// phone.js: below 660 px the panel is a bottom sheet that peeks, and the camera frames the part above it.
await settle();
const vh = innerHeight, p = document.getElementById('panel'), pr = p.getBoundingClientRect();
ok(A.phone() && getComputedStyle(p).position === 'absolute', 'the panel is a bottom sheet on a phone');
ok(pr.top > vh * 0.55 && pr.top < vh * 0.8, `the sheet peeks: its top at ${Math.round((100 * pr.top) / vh)}% of the window`);
ok(A.iso.part === 'coils', 'a link opens straight into inspect');
const r = A.screenRectOf('coils');
ok(inside(r, freeRect()) && !covers(r).length, `the inspected part is framed above the sheet, nothing over it ${fmt(r)} ${covers(r).join(', ')}`);
ok(document.querySelector('#record h2') && document.querySelector('#record h2').getBoundingClientRect().top < vh, "the peeking sheet shows the part's record first");
const before = JSON.stringify([A.goal.az, A.goal.el, A.goal.zoom, A.goal.target.x, A.goal.target.y, A.goal.target.z]);
document.getElementById('bSheet').click(); await settle();
ok(p.classList.contains('open') && p.getBoundingClientRect().top < vh * 0.3, 'the handle pulls the sheet up');
ok(JSON.stringify([A.goal.az, A.goal.el, A.goal.zoom, A.goal.target.x, A.goal.target.y, A.goal.target.z]) === before, 'pulling the sheet up does not move the camera');
document.getElementById('bSheet').click(); await settle();
return out;
