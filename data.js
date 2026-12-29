// Public evidence for WEST. A drawing choice is never a measured machine dimension.
(function(root) {
  const sources=[
    ['WEST parameters','WEST main plasma parameters','CEA / IRFM','https://irfm.cea.fr/en/presentation-of-west/west-main-plasma-parameters/','Undated, includes 2025 upgrade','Nominal plasma radii, field, current and RF powers.'],
    ['Installed target','WEST s’habille en monobloc','CEA / IRFM','https://irfm.cea.fr/2021/09/west-s-habille-en-monobloc/','2021-09-02','Installed unit and block counts, materials, cooling and embedded sensors.'],
    ['Design','WEST research plan, chapter 2 and annexes 3–5','CEA / IRFM','https://irfm.cea.fr/wp-content/uploads/2024/12/WEST_research_plan_v1_2015_02-1.pdf#page=26','2015','Design baseline. See pp. 26–28 and 102 for magnet and plasma geometry, 105–108 for targets, 110–112 for RF.'],
    ['Test units','Results of high heat flux qualification tests of W monoblock components for WEST','IPP / CEA','https://pure.mpg.de/rest/items/item_2504053/component/file_2603380/content#page=2','2018-03-02','Approximate dimensions of six qualification units. Use the later installation report for quantities.'],
    ['TF magnet','Large superconducting magnet systems, Tore Supra','CERN','https://cds.cern.ch/record/1507630/files/CERN-2014-005.pdf#page=585','2014','Inherited winding packs, circular geometry, support cases and helium bath.'],
    ['Original machine','Tore Supra meridian cross-section, fig. 1','IAEA','https://nucleus.iaea.org/sites/fusion-portal/Shared%20Documents/PDF_FEC/FEC1988-Volume%201.pdf#page=37','1988 conference','Location of the vacuum boundary, viewing ports, shields and magnet system before conversion.'],
    ['WEST overview','Presentation of WEST','CEA / IRFM','https://irfm.cea.fr/en/presentation-of-west/','Undated','Conversion from Tore Supra and the role of the divertor.'],
    ['Triple products','Progress toward fusion energy breakeven and ignition as measured against the Lawson criterion','S. E. Wurzel and S. C. Hsu','https://arxiv.org/abs/2105.10954','2022','Published triple products of other machines, table VI. WEST is not in the table.']
  ];
  const SOURCES=sources.map(([short,title,who,url,date,gives],i)=>({id:'S'+(i+1),short,title,who,url,date,gives,accessed:'2026-12-19'}));
  const GROUPS=[{id:'inside',name:'Plasma and exhaust'},{id:'field',name:'Magnetic system'},{id:'boundary',name:'Vessel and heating'}];
  const a='assumed', s='S3', i='S2', t='S5', u='awaiting', d='derived';
  const PARTS=[], SUBMAP={}, SUBDOCS={};
  function part(id,name,group,count,color,what,specs,know,basis=a){
    PARTS.push({id,name,group,count,color,what,specs,know,basis,connects:[]});
  }
  function sheet(id,sub,rows,note,key=id+'|'+sub){
    SUBMAP[id+'|'+sub]=key;
    SUBDOCS[key]={title:sub,rows,note};
  }
  part('plasma','Plasma','inside',1,'#f6509e','Magnetic fields confine this hot, electrically charged gas. Particles leaving its edge follow field lines towards the divertor.',[
    ['Major radius','2.5 m','S1'],['Minor radius','0.5 m','S1'],['Typical elongation','1.5',s],['Typical triangularity','0.5',s],['Design current','1 MA','S1'],['Surface','Smooth D profile',a]
  ],'The illustration shows a pink glow at the plasma edge, brightest near the lower divertor. The model does not calculate field lines.','spec');
  sheet('plasma','Plasma boundary',[['Aspect ratio','2.5 ÷ 0.5 = 5',d],['Drawn height','2 × 0.5 m × 1.5 = 1.5 m',d]],'Actual shapes vary with the discharge.');
  part('lower','Lower divertor','inside',12,'#405a75','Tungsten blocks intercept heat and particles below the plasma. Water flows through the centre of each plasma-facing unit (PFU) to carry heat away.',[
    ['Target','Phase 2, installed 2021',i],['Sectors','12 × 30°',s],['PFUs per sector','38',i],['Installed PFUs','456',i],['Blocks per PFU','35',i],['Total blocks','456 × 35 = 15,960',d],['Sector attachment drawing',null,u]
  ],'The 2018 qualification paper anticipated 480 units. The 2021 installation report confirms 456. Sector angles here are drawing coordinates. The support layout and the separation sequence are illustrative.');
  sheet('lower','Tungsten monoblocks',[['Armour','Bulk tungsten',i],['Per sector','38 × 35 = 1,330',d],['Test block','12 × ~32 × 26 mm','S4'],['Design gap','0.5 mm',s],['Drawn width','Tapers with radius',a]],'Each block surrounds the cooling channel. The PFU detail exposes the bonds in section.');
  sheet('lower','Copper interlayer',[['Material','Soft copper',i],['Drawn thickness','1 mm',a]],'This compliant sleeve accommodates the difference in thermal expansion between tungsten and the tube.');
  sheet('lower','Cooling tube',[['Material','CuCrZr alloy',i],['Coolant','Water',s],['Drawn bore / outside','12 / 15 mm',a],['Test PFU envelope','~612 × 32 × 42 mm','S4']],'The copper alloy tube supports the blocks and conducts heat into the water.');
  sheet('lower','Twisted tape',[['Location','Inside cooling channel',s],['Pitch shown','60 mm',a]],'The twist makes the water swirl inside the tube. The cutaway shows only a short length.');
  sheet('lower','Water boxes',[['Function','Supply and return',s],['Manifold shape','Simplified',a]],'The two headers serve the row ends. Internal channels and welded pipework are omitted.');
  sheet('lower','Steel attachments',[['Material','Steel',s],['Mount geometry',null,u]],'The supports beneath the tubes transfer load to the plate.');
  sheet('lower','Support plate',[['Location','Below PFU array',s],['Thickness shown','40 mm',a]],'The plate supports the target array. The exploded view illustrates load paths only.');
  part('upper','Upper divertor','inside',1,'#8398ab','The overhead target receives heat when plasma exhaust is directed upwards.',[['Design surface','Tungsten coating',s],['Heat sink','Copper',s],['Panel divisions','Illustrative',a]],'A coated surface differs from the bulk tungsten blocks of the lower target.');
  sheet('upper','Coated tiles',[['Coating design','~30 µm tungsten',s]],'The copper substrate conducts heat away from the coating.');
  part('baffle','Pumping baffle','inside',1,'#527c83','This annular lip guides neutral particles towards pumping ports below the chamber.',[['Design heat sink','Copper',s],['Surface','Tungsten coating',s],['Profile','Simplified lip',a]]);
  sheet('baffle','Baffle panels',[['Design coating','~30 µm tungsten',s]],'The baffle also intercepts some particles that escape confinement.');
  part('coils','Toroidal field coils','field',18,'#357695','Superconducting windings circle the vessel cross-section. Together they create a toroidal field around the long way of the machine.',[
    ['Circular coils','18',[s,t]],['Nominal field','3.7 T','S1'],['Design reference','3.65 T at 2.5 m',s],['Angular pitch','360° ÷ 18 = 20°',d],['Case cross-section',null,u],['Drawn radii','1.24 to 1.59 m',a]
  ],'The magnet comes from Tore Supra. The field values reflect the precision of the two publications. The open case faces expose the windings for study.');
  sheet('coils','Coil case',[['Material','Stainless steel',t],['Presentation','Open face, blue tint',a]],'The cases react the inward forces on the magnet.');
  sheet('coils','Winding pack',[['Per coil','26 double pancakes',t],['Conductor','Nb–Ti in copper',t],['Helium bath','1.8 K',t]],'Each double pancake consists of a pair of wound discs. The model groups the turns into a continuous band.');
  part('pf','Poloidal field coils','field',4,'#c2753d','Horizontal copper windings help shape and position the plasma. The rings here represent the external poloidal system.',[['Conductor','Copper',s],['Rings shown','4 representative bands',a],['Coil schedule',null,u]],'The diagram groups conductors by location. Counts in the list refer to the displayed bands.');
  sheet('pf','Copper turns',[['Material','Copper',s],['Turn spacing','Illustrative',a]],'Insulation and connections are omitted.');
  part('central','Central winding','field',1,'#ab5736','The central winding represents the transformer primary. Changing its magnetic flux induces current in the plasma.',[['Drawing','Central stack',a],['Winding schedule',null,u]],'This is a schematic of inductive drive. The iron circuit and return limbs are omitted.');
  sheet('central','Primary stack',[['Winding bands','Illustrative',a]],'The ribs indicate winding layers.');
  part('divCoils','Divertor coils','field',2,'#df9950','Inside the vessel, these windings shape the edge field so the exhaust reaches the targets.',[['Positions','Upper and lower',s],['Windings','Water-cooled copper',s],['Cross-section','Grouped bands',a]]);
  sheet('divCoils','Divertor winding',[['Design current limit','20 kA',s]],'These coils also help control vertical position.');
  part('vessel','Vacuum vessel','boundary',1,'#9babbc','The vessel separates the evacuated chamber from room air and encloses the plasma-facing components.',[['Origin','Tore Supra','S7'],['Shell centre radius shown','2.4 m',a],['Bore radius shown','1.1 m',a],['As-built wall profile',null,u]],'Cutaway removes the near shell and selected outer components. The angular seams are drawing divisions.');
  sheet('vessel','Vessel wall',[['Drawn shell thickness','60 mm',a],['Construction drawing',null,u]],'The port bores continue through the wall.');
  part('ports','Viewing ports','boundary',6,'#657889','A viewing port gives diagnostics a line of sight into the chamber. This example shows how a removable window seals against a flange.',[['Viewing access','Original cross-section','S6'],['Examples drawn','6 identical joints',a],['Actual port schedule',null,u],['Joint type','Illustrative flat seal',a]],'These teaching examples show joint geometry only. Their positions, sizes and hardware are illustrative. No fitting instructions are implied.');
  sheet('ports','Port neck',[['Bore shown','300 mm',a]],'The neck stays with the vessel.');
  sheet('ports','Window and flange',[['Pane shown','Clear glass',a],['Flange thickness shown','30 mm',a]],'The pane remains fixed in its carrier.');
  sheet('ports','Gasket',[['Thickness shown','4 mm',a],['Seal material',null,u]],'The ring lies between mating faces, inside the bolt circle.','gasket');
  sheet('ports','12 bolts',[['Illustrative set','12 × M16 × 90 mm',a],['Clamp stack','30 + 4 + 30 = 64 mm',d],['Tightening torque',null,u]],'The shanks pass through both drilled flanges.');
  sheet('ports','12 nuts',[['Nut height shown','13 mm',a],['Exposed shank','90 − 64 − 13 = 13 mm',d]],'The bores line up with the holes in the flange.');
  part('bumpers','Inner bumpers','boundary',6,'#566572','Six sets of protective tiles face the plasma on the inboard side of the chamber.',[['Sets','6',s],['Substrate','Carbon fibre composite',s],['Tile pattern','Schematic',a]]);
  sheet('bumpers','Bumper tiles',[['Design coating','~15 µm tungsten',s]],'These surfaces can contact the plasma during start-up.');
  part('rf','RF antennas','boundary',5,'#aa8045','Radio-frequency waves transfer energy to the plasma. Ion cyclotron antennas heat the ions. Lower hybrid launchers drive electric current.',[['Ion cyclotron (ICRH)','3 antennas',s],['Lower hybrid (LHCD)','2 launchers',s],['ICRH design power','9 MW','S1'],['LHCD design power','7 MW','S1'],['Port locations','Illustrative',a]]);
  sheet('rf','Antenna face',[['Plasma side','Outboard',s],['Grille geometry','Symbolic',a]],'Bars indicate ICRH faces. Grids represent the lower hybrid launchers.');
  const JOINS=[
    ['plasma','lower','Particles escaping the edge reach the lower target along field lines.','S7'],
    ['plasma','upper','The upper target can receive exhaust in an upper single-null configuration.',s],
    ['plasma','coils','The main field confines charged particles around the torus.',s],
    ['plasma','pf','The poloidal field shapes the plasma cross-section.',s],
    ['central','plasma','Induction couples the winding to the plasma without contact.',a],
    ['rf','plasma','Waves cross the gap from the outboard launchers.',s],
    ['rf','vessel','The illustrated launchers face inwards from the outer wall.',a],
    ['vessel','coils','The circular windings surround the vessel with clearance.','S6'],
    ['ports','vessel','Access necks pass through the outboard wall.',a],
    ['bumpers','vessel','The bumper sets line the inner side of the chamber.',s],
    ['baffle','lower','The baffle channels gas away from the lower target region.',s],
    ['divCoils','vessel','The divertor coils sit inside the vacuum boundary.',s],
    ['divCoils','lower','The lower coil lies beneath the target assembly.',s],
    ['divCoils','upper','The upper coil lies above the target.',s],
    ['coils','pf','The horizontal bands are drawn outside the circular cases.',a]
  ].map(([x,y,n,tag])=>{for(const p of PARTS)if([x,y].includes(p.id))p.connects.push(p.id===x?y:x);return[x,y,n,[tag]]});
  const ORDER={
    lower:{tag:a,steps:[
      {subs:['Tungsten monoblocks','Copper interlayer','Cooling tube','Twisted tape','Water boxes'],say:'Lift the cooled array as one bonded assembly'},
      {subs:['Support plate'],say:'Lower the plate to see the steel attachments'}
    ]},
    ports:{tag:a,steps:[
      {subs:['12 nuts'],say:'Separate the nuts on the vessel side'},
      {subs:['12 bolts'],say:'Withdraw the bolts along the port axis'},
      {subs:['Window and flange'],say:'Lift the window carrier clear'},
      {subs:['Gasket'],say:'Expose the sealing ring'}
    ]}
  };
  const GLOSSARY=[
    ['Divertor','A target system that receives particles and heat leaving the confined plasma.'],
    ['PFU','A plasma-facing unit. On the lower target it is a row of blocks on a cooling tube.'],
    ['Toroidal','Following the long way around the central axis.'],
    ['Poloidal','Following the short way around the plasma cross-section.'],
    ['Flange','A rim that joins two components and provides a sealing surface.'],
    ['Outboard','On the side furthest from the central axis.'],
    ['Inboard','On the side closest to the central axis.']
  ].map(([term,def])=>({id:term.toLowerCase(),term,def,match:new RegExp('\\b'+term+'s?\\b','i')}));
  const NOT_DRAWN=[
    ['Cryostat, thermal shields and iron circuit','The outer structure would obscure the magnet and vessel.','S6'],
    ['Stabilising plates and outer limiter','Omitted to keep the divertor visible.',s],
    ['Pumps, pipes, diagnostics, ECRH and protection panels','Service routing and port assignments are outside this model.',s],
    ['Embedded sensors and sector fixings','Installation details are unavailable in the selected references.',i]
  ];
  // Reference points only. WEST is not in the table, so it is not plotted.
  const LAWSON={
    lead:'A power plant needs hot, dense plasma that keeps its heat. The triple product combines the three in one number.',
    none:'WEST has no point on this chart. No source opened here gives its triple product.',
    t:[1,100],n:[1e18,1e23],
    curve:{name:'Ignition line, D-T',label:['D-T ignition',17,1.35e22],what:'Our own calculation. Lowest at 3.0 × 10²¹ near 14 keV',tag:d,points:[[4.6,3.64e22],[5,1.64e22],[6,7.55e21],[7,5.26e21],[8,4.24e21],[10,3.35e21],[12,3.04e21],[14,2.95e21],[17,3.04e21],[20,3.28e21],[25,3.9e21],[30,4.74e21],[40,7.03e21],[50,1.02e22],[70,1.94e22],[100,4.22e22]]},
    points:[
      {name:'EAST',what:'2017, tokamak',t:2.1,n:9.6e18,tag:'S8',kind:'ref'},
      {name:'W7-X',what:'2017, stellarator',t:3.5,n:6.2e19,tag:'S8',kind:'ref'},
      {name:'JET',what:'1991, tokamak',t:18.6,n:6.1e20,tag:'S8',kind:'ref',at:[-9,4,'end']},
      {name:'TFTR',what:'1995, tokamak',t:43,n:7.9e20,tag:'S8',kind:'ref',at:[0,16,'middle']}],
    notes:[['WEST tests a tungsten divertor under long heat loads. It was not built to reach ignition.',['S7']]]
  };
  // The Install view reads ORDER and JOINS. Only the text and the open questions live here.
  const INSTALL={
    machine:'WEST',status:'Reference only',rev:'Study R1',date:'2026-12-24',config:'WEST study model',
    note:'The joints and the order of the steps are illustrative. Quantities count what is drawn. No installation procedure was found in the sources opened here.',
    gaps:{
      any:[['Fasteners','Size, grade, number and torque'],['Lifting','Weight, lifting points and clearances'],['Procedure','Approved sequence and acceptance criteria']],
      ports:[['Seal','Seal type, material and replacement rule'],['Fasteners','Thread, grade and torque'],['Acceptance','Leak test and limit']],
      lower:[['Fasteners','Size, grade, number and torque'],['Cooling','Water connections and leak test'],['Procedure','Approved sequence and acceptance criteria']]
    }
  };
  const IDENTITY={
    name:'WEST',model:'Phase 2',kind:'Superconducting tokamak',place:'CEA · Cadarache, France',
    intro:'WEST uses the superconducting magnets of Tore Supra to study how tungsten components withstand long plasma discharges. The lower divertor carries heat away in water-cooled tubes.',
    tags:['S7','S2'],drawing:'-425 -288 850 576',
    line:'WEST · CEA Cadarache, France. Phase 2 with the 2021 full tungsten lower target.',
    schematic:'Geometry and separation sequences are illustrative.'
  };
  const VESSEL_VIEW={label:'Vacuum vessel',parts:['vessel']};
  const EXAMPLE={part:'lower',unit:19,button:'Divertor example'};
  // Figures at the top of the panel, read from the rows of the parts.
  const HEADLINE=[['plasma','Major radius','Major radius',''],['coils','Nominal field','TF field',''],['plasma','Design current','Design current',''],['lower','Installed PFUs','Lower divertor',' PFUs']]
    .map(([id,key,label,after])=>{const r=PARTS.find(p=>p.id===id).specs.find(x=>x[0]===key);return[label,r[1]+after,r[2]]});
  const RUN_LEAD='Follow the heat from the plasma to a cooling channel. These views illustrate the physics of WEST.';
  const RUN=[
    {title:'Confine the plasma',text:'The coils produce a magnetic field around the torus. Open the vessel to see the plasma.',tags:[s],go:'home'},
    {title:'Follow the exhaust',text:'The lower divertor receives particles and heat from the edge of the plasma.',tags:['S7'],go:'part',part:'lower'},
    {title:'Separate a sector',text:'Examine the relationship between the target and its support. The separation is illustrative.',tags:[a],go:'part',part:'lower',piece:'Sector at 0°',apart:true},
    {title:'Look inside a PFU',text:'Follow the heat path through tungsten and copper to the water channel.',tags:[i,s],go:'part',part:'lower',unit:19}
  ];
  const HELP=[['Inside the lower divertor','Inspect a sector and choose Inside a PFU. The partial section exposes the tube, copper and twisted tape. The bonded structure stays together.']];
  root.MACHINE_DOCS={IDENTITY,VESSEL_VIEW,EXAMPLE,HEADLINE,RUN_LEAD,RUN,SOURCES,GROUPS,PARTS,JOINS,ORDER,SUBMAP,SUBDOCS,GLOSSARY,NOT_DRAWN,LAWSON,INSTALL,HELP};
})(globalThis);
