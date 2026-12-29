// How WEST looks and opens. The shared viewer of the frame reads this.
(function(root) {
  // The magnets as line art, from the sizes in machine.js.
  function drawing({ tf, vessel, pf }) {
   const elevation = 19 * Math.PI / 180, tilt = Math.sin(elevation), rise = Math.cos(elevation);
   const rear = [], front = [];
   for (let i=0; i<tf.n; i++) {
     const a = (i+.5)*2*Math.PI/tf.n + 6*Math.PI/180, x = Math.cos(a), y = Math.sin(a)*tilt;
     const matrix = [x,y,0,rise,vessel.R*x,vessel.R*y].map(n=>n.toFixed(3)).join(' ');
     (y<0 ? rear : front).push(`<g transform="matrix(${matrix})"><circle r="${tf.ro}"/><circle r="${tf.ri}"/></g>`);
   }
   const bands = side => pf.map(([r,z]) => {
     const y = -z*rise;
     return `<path d="M${-r} ${y}a${r} ${r*tilt} 0 0 ${side} ${2*r} 0"/>`;
   }).join('');
   return `<g opacity=".42">${bands(1)}${rear.join('')}</g>
     <g class="stack"><path d="M-50 -184V-8q50 32 100 0V-184"/>
       <ellipse cy="-184" rx="50" ry="17"/>
       <path d="M-50 -140q50 32 100 0M-50 -96q50 32 100 0M-50 -52q50 32 100 0"/>
     </g>
     ${front.join('')}<g class="bands">${bands(0)}</g>`;
  }

  // The glow follows the D profile of machine.js. The cooler edge shines, most of all near the lower target.
  function plasma(THREE, D) {
    const { R, a, k, delta } = D.plasma;
    return {
      reach: R + a, top: k * a, bottom: -k * a, step: a / 14, gain: 0.9636,
      edge: [0.92, 0.075, 0.61], core: [1.0, 0.27, 0.50], tint: [1.35, 0.69, 0.65],
      uniforms: { uShape: { value: new THREE.Vector4(R, a, k, Math.asin(delta)) } },
      glsl: `
  uniform vec4 uShape;
  // Invert the section of machine.js at this height.
  float interior(vec3 p) {
    float z = p.z / (uShape.y * uShape.z);
    float a = uShape.w * z;
    float x = ((length(p.xy) - uShape.x) / uShape.y + z * sin(a)) / max(0.01, cos(a));
    return 1.0 - x * x - z * z;
  }
  vec2 glow(vec3 p) {
    float d = interior(p);
    if (d <= 0.0) return vec2(0.0);
    float lower = smoothstep(0.55, 0.99, -p.z / (uShape.y * uShape.z));
    float edge = smoothstep(0.0, 0.19, d) * (1.0 - smoothstep(0.17, 0.58, d));
    return vec2(edge * (0.68 + 1.34 * lower), lower);
  }`,
    };
  }
  root.MACHINE = {
    scale: { unit: 'cm', cmPerUnit: 1, line: 1, floorZ: -184, floorR: 450, dist: 2000, zMax: 450 },
    home: { az: -68, el: 26 },
    pointAt: 'piece', // the coils and ports sit close together: light the one under the pointer
    legend: [['steel', 'Steel'], ['copper', 'Copper'], ['tungsten', 'Tungsten'], ['glass', 'Viewing window'], ['plasma', 'Plasma']],
    ghost: { lab: 0.009, greyscale: 0.025, blueprint: 0.012, dark: 0.006 }, // faint: 58 pieces overlap behind the one in view
    draft: 'WEST · PHASE 2',
    say: 'Inspect lower divertor',
    drawing, plasma,
  };
})(globalThis);
