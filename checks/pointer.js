// Use a known visible coil in the assembled view, independently of the pick API.
await document.fonts.ready;
await settle();
const canvas = document.getElementById('canvas'), rect = canvas.getBoundingClientRect();
const x = Math.floor(rect.left + rect.width * .22), y = Math.floor(rect.top + rect.height * .54);
const expected = innerWidth === 1379 ? 'Coil at 210°' : 'Coil at 230°';
const tip = document.getElementById('tip'), ring = document.getElementById('pickRing');
const sample = document.createElement('canvas').getContext('2d');
function colour() {
  const sx = Math.floor((x - rect.left) * canvas.width / rect.width);
  const sy = Math.floor((y - rect.top) * canvas.height / rect.height);
  sample.drawImage(canvas, sx - 2, sy - 2, 5, 5, 0, 0, 5, 5);
  return sample.getImageData(0, 0, 5, 5).data;
}
const original = colour();
window.coilPoint = [x, y];
window.checkPointer = async phase => {
  await settle();
  if (phase === 'hover') {
    const r = ring.getBoundingClientRect(), t = tip.getBoundingClientRect();
    ok(A.state.hover?.part === 'coils' && A.state.hover.piece === expected, 'pointer finds ' + expected);
    ok(colour().some((c,i) => Math.abs(c-original[i]) > 15), 'the coil changes colour under the pointer');
    ok(t.width && +getComputedStyle(tip).opacity > .5 && tip.textContent.includes(expected), 'visible tooltip identifies the coil');
    ok(Math.abs(r.left+r.width/2-x)<1 && Math.abs(r.top+r.height/2-y)<1 &&
       document.elementFromPoint(x,y) === canvas, 'pointer ring is centred and lets clicks through');
  } else if (phase === 'leave') {
    ok(!A.state.hover && tip.hidden && ring.hidden, 'moving into empty space clears the hover');
  } else {
    ok(A.state.select === 'coils' && A.state.selPiece?.userData.label === expected, 'click selects ' + expected);
    ok(document.getElementById('gSelected').getBoundingClientRect().top >
       document.getElementById('rowExplore').getBoundingClientRect().bottom, 'selection controls clear the toolbar');
  }
  return out.splice(0);
};
return out.splice(0);
