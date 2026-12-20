// Create a portable copy. Serve index.html instead when editing.
import { readFileSync, writeFileSync } from 'node:fs';
const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const page=read('index.html')
.replace(/<link rel="stylesheet" href="([a-z]+.css)">/g,(_,file)=>'<style>\n'+read(file)+'\n</style>')
.replace(/<script src="(vendor\/three.min.js|data.js|machine.js)"><\/script>/g,(_,file)=>{
  const license=file.startsWith('vendor/')?'/*\n'+read('vendor/LICENSE.txt')+'\n*/\n':'';
  return '<script>\n'+license+read(file).replace(/<\/script/gi,'<\\/script')+'\n</script>';
});
if(/<script src=/.test(page))throw Error('Missing local script');
writeFileSync(new URL('../WEST.html',import.meta.url),page);
