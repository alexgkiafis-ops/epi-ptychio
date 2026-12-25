/* What is the same for every dot of a thing goes to its dots with its corners.

   Without a graphics card a uniform is dear: a dot that asks for one colour that way pays half as much for it as for all the rest of itself, and again for the next
   (measured 24/12/2026, docs/tech.md: 0.8 ms for a picture of 640 × 360, where twenty multiplications cost 1.6 and a look into a picture 1.8). What comes with the corners costs
   nearly nothing, and a flat one arrives as it was sent. On a graphics card it makes no difference.

     steady(material) → the same ShaderMaterial. Every `uniform float | vec2 | vec3 | vec4` of its fragment shader is asked for once at each corner and handed on.
                        Lists and pictures stay what they are. It is set and changed as before, through material.uniforms */
export function steady(material) {
  const all = [], vs = material.vertexShader, known = n => new RegExp(`uniform[^;]*\\b${n}\\b[^;]*;`).test(vs);
  let fs = material.fragmentShader.replace(/uniform\s+(float|vec[234])\s+([^;[\]]+);/g, (_, type, names) => { for (const n of names.split(',')) all.push([type, n.trim()]); return ''; });
  for (const [, n] of all) fs = fs.replace(new RegExp(`(?<![.\\w])${n}\\b`, 'g'), `own_${n}`);   /* not the r of colour.r */
  material.fragmentShader = all.map(([type, n]) => `flat varying ${type} own_${n};\n`).join('') + fs;
  material.vertexShader = all.map(([type, n]) => `${known(n) ? '' : `uniform ${type} ${n}; `}flat varying ${type} own_${n};\n`).join('') + vs.replace(/void main\(\)\s*\{/, m => `${m} ${all.map(([, n]) => `own_${n} = ${n};`).join(' ')}`);
  return material;
}
