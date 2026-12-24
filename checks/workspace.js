await settle();
const by=id=>document.getElementById(id);
const click=id=>by(id).click();
ok(document.documentElement.dataset.theme==='lab'&&!A.state.cut && !A.state.explode,'workbench opens assembled in Colour');
ok(Object.keys(window.PART_ART).length===A.docs.PARTS.length && !!document.querySelector('.ti .thumb'),'every part has generated art');
by('tsDocs').onclick();
const guide=await (await fetch(by('tsDocs').href)).text();
ok(guide.includes('WEST')&&guide.includes('Cooling tube')&&guide.includes('Awaiting owner data')&&!guide.includes('SPM1'),'downloaded guide uses WEST evidence and preserves gaps');
for(const id of ['bSettings','bVoice','bHand','bHelp','tSources']){
 click(id);ok(by('dialog').open&&by('contents').children.length,id+' opens without hardware access');click('closeDialog');
}
click('bFind');by('search').value='lower divertor';by('search').dispatchEvent(new Event('input'));
ok(document.querySelector('[data-part=lower]'),'component search finds the lower target');
by('search').value='';by('search').dispatchEvent(new Event('input'));
by('compFilter').value='field';by('compFilter').dispatchEvent(new Event('change'));
ok(document.querySelectorAll('#list .tg').length===1 && document.querySelector('[data-part=coils]'),'group filter limits the tree');
document.querySelector('[data-part=coils] .eye').click();await settle();
ok(A.linkOf().includes('hide=coils')&&!A.piecesOf.get('coils').some(p=>p.children.some(m=>m.visible)),'visibility toggles affect the model and link');
document.querySelector('[data-part=coils] .eye').click();
click('bViews');document.querySelector('button[data-view=front]').click();await settle();
ok(A.goal.el===0&&A.goal.az===-90,'camera dock sets a front view');
click('bHome');click('bPanels');await settle();
ok(!by('openInsp').hidden,'inspector can be folded and reopened');
click('openInsp');click('tsInstall');
ok(!by('install').hidden&&!by('dialog').open&&by('install').textContent.includes('illustrative')&&by('install').textContent.includes('Awaiting owner data'),'Install opens in the study area and shows its gaps');
for(const id of [...A.install.pick]){
 A.openJoint(id);const c=by('instDoc').querySelector('[data-joint]');
 ok(c?.dataset.joint===id&&c.querySelectorAll('ol li').length>0&&/Awaiting owner data/.test(c.textContent),'Install sheet '+id+' lists its steps and gaps');
}
click('instKit');await settle();const kit=A.linkOf();A.closeInstall();await settle();A.applyLink(kit);await settle();
ok(A.install.open&&kit.startsWith('#install='),'a link reopens Install');
by('tsExplore').click();await settle();ok(!A.install.open&&by('install').hidden,'Study returns to the model');
click('tRun');by('inspBody').querySelectorAll('button.primary')[3].click();await settle();
ok(A.iso.part==='lower' && A.iso.unit===19 && by('record').isConnected,'Run guide reaches the PFU section');
click('bSheets');A.keep('Cooling tube');await settle();
ok(document.querySelector('#hud .sheet')?.offsetWidth>0,'keeping a sheet brings the sheet back into view');
return out;
