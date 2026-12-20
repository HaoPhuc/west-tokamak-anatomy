// Exercise the actual menu and link code with a pinned detail open.
await settle();
const label=document.getElementById('lookName'),trigger=document.getElementById('bLook'), menu=document.getElementById('looks');
const names={lab:'Colour',greyscale:'Greyscale',blueprint:'Blueprint',dark:'Hologram'};
const getLook=()=>document.documentElement.dataset.theme;
const choose=key=>{trigger.click();menu.querySelector('[data-look="'+key+'"]').click()};
ok(getLook()==='lab' && label.textContent==='Colour','the initial appearance is Colour');
A.inspect('lower');A.setUnit(19);A.keep('Cooling tube');await settle();
const prior=JSON.stringify(A.goal);
const images=new Set();
for(const key of Object.keys(names)){
 choose(key);await settle();
 ok(menu.hidden && getLook()===key && label.textContent===names[key] && menu.querySelector('[aria-checked=true]').dataset.look===key,key+' updates the theme and checked menu item');
 ok(location.hash.includes('theme='+key)&&localStorage.getItem('anatomy-theme')===key,key+' persists to the link and preference');
 ok(A.iso.unit===19 && A.iso.pins.includes('Cooling tube') && JSON.stringify(A.goal)===prior,key+' keeps the camera and PFU sheet');
 const sample=document.createElement('canvas');sample.width=96;sample.height=96;
 sample.getContext('2d').drawImage(document.getElementById('canvas'),0,0,96,96);
 images.add(sample.toDataURL());
}
ok(images.size===4,'each theme renders a distinct canvas');
trigger.click();
document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
ok(getLook()==='lab'&&document.activeElement.dataset.look==='lab','arrow key wraps to Colour');
document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
ok(menu.hidden&&document.activeElement===trigger&&A.iso.unit===19,'Escape closes only the theme menu and restores focus');
A.applyLink('#part=lower&unit=19&theme=blueprint');await settle();
ok(getLook()==='blueprint'&&A.iso.unit===19,'a themed link restores the detail');
A.applyLink('#theme=drawing');await settle();
ok(getLook()==='lab','old WEST drawing links use Colour');
A.setTheme('unknown');
ok(getLook()==='lab','unrecognised themes do not break the viewer');
return out;
