// El mundo de Fátima: empieza como plano a línea, un pincel lo pinta y la cámara entra por el puente hasta el lienzo.
// Escena(canvas, {quieto, botones}) devuelve {avance, visible, tema, mide}
window.Escena = (lienzo, {quieto, botones, temas, inicial}) => {
  const T = THREE, lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), tramo = (a, b, v) => lim((v - a) / (b - a)), suave = k => k * k * (3 - 2 * k), mz = (a, b, k) => a + (b - a) * k;
  const r = new T.WebGLRenderer({canvas: lienzo, antialias: true, alpha: true});
  r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 1.5 : 1.75)); r.autoClear = false;
  const PAPEL = 0xf3f5f4, AZUL = 0x2546b8;
  const s = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .3, 260);
  const sol = new T.DirectionalLight(0xffffff, 2.3); sol.position.set(-6, 12, 14); s.add(sol, new T.HemisphereLight(0xffffff, 0xd9c8ff, 1.5));

  // ---------- Materiales: cada objeto tiene versión pintada y versión boceto ----------
  const grad = new T.DataTexture(new Uint8Array([120, 195, 255]), 3, 1, T.RedFormat); grad.needsUpdate = true;
  const toon = (color, o = {}) => new T.MeshToonMaterial({color, gradientMap: grad, ...o});
  const papel = new T.MeshBasicMaterial({color: PAPEL, side: 2, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}), trazo = new T.MeshBasicMaterial({color: AZUL});
  const lineaB = new T.LineBasicMaterial({color: AZUL}), lineaP = new T.LineBasicMaterial({color: 0x101522});
  const pares = [], soloBoceto = [], soloPintura = [];
  const par = (o, boceto) => { pares.push([o, o.material, boceto]); return o; };
  const modo = boceto => { for (const [o, a, b] of pares) o.material = boceto ? b : a; soloBoceto.forEach(o => o.visible = boceto); soloPintura.forEach(o => o.visible = !boceto); };
  const pieza = (geo, mat, padre = s, angulo = 25) => { const m = par(new T.Mesh(geo, mat), papel); m.add(par(new T.LineSegments(new T.EdgesGeometry(geo, angulo), lineaP), lineaB)); padre.add(m); return m; };

  // Colores que cambian con cada tema
  const C = {cielo: new T.Color(), sol: new T.Color(), mar: new T.Color(), puente: new T.Color(), flor: new T.Color()}, meta = {}; for (const k in C) meta[k] = new T.Color();
  const mSol = new T.MeshBasicMaterial(), mMarFondo = new T.MeshBasicMaterial(), mPuente = toon(0xffffff), mBarra = toon(0xffffff), mPiso = toon(0xffffff), mFlor = toon(0xffffff, {vertexColors: true, side: 2});

  // ---------- Barras (cables, baranda, caballete) ----------
  const barras = (lista, mat) => {
    const m = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 6, 1), mat, lista.length), a = new T.Vector3(), b = new T.Vector3(), q = new T.Quaternion(), y = new T.Vector3(0, 1, 0), M = new T.Matrix4();
    lista.forEach(([p, k, g], i) => { a.set(...p); b.set(...k); const d = b.clone().sub(a), l = d.length(); q.setFromUnitVectors(y, d.normalize()); M.compose(a.add(b).multiplyScalar(.5), q, new T.Vector3(g, l, g)); m.setMatrixAt(i, M); });
    m.frustumCulled = false; s.add(par(m, trazo)); return m;
  };
  // ---------- El puente ----------
  const T1 = -7, T2 = -50, ALTO = 14, X = 3.1;
  for (let z = 26; z > -96; z -= 4) { const d = pieza(new T.BoxGeometry(5.8, .35, 3.9), mPiso); d.position.set(0, -.2, z); }
  for (const z of [T1, T2]) {
    for (const x of [-X, X]) { const l = pieza(new T.BoxGeometry(.8, ALTO + 7, 1.1), mPuente); l.position.set(x, ALTO / 2 - 3.5, z); const c = pieza(new T.BoxGeometry(1.1, .5, 1.4), mPuente); c.position.set(x, ALTO + .2, z); }
    for (const [y, h] of [[ALTO - 1.2, 1.1], [ALTO - 4, .6], [-1, .9]]) { const t = pieza(new T.BoxGeometry(X * 2, h, .8), mPuente); t.position.set(0, y, z); }
  }
  const L = [], cab = z => z > T1 ? .6 + (ALTO - .6) * (1 - tramo(T1, 28, z)) ** 1.7 : z < T2 ? .6 + (ALTO - .6) * (1 - tramo(-T2, 96, -z)) ** 1.7 : 1.6 + (ALTO - 1.6) * Math.pow(Math.abs((z - (T1 + T2) / 2) / ((T1 - T2) / 2)), 2);
  for (const x of [-X, X]) {
    for (let z = 28; z > -94; z--) L.push([[x, cab(z), z], [x, cab(z - 1), z - 1], .085]);
    for (let z = 26; z > -94; z -= 2) { L.push([[x, 0, z], [x, cab(z), z], .03]); L.push([[x, 0, z], [x, 1, z - 2], .035]); L.push([[x, 1, z], [x, 1, z - 2], .05]); }
  }
  for (const z of [T1, T2]) { L.push([[-X, ALTO - 3.8, z], [X, ALTO - 1.6, z], .07], [[X, ALTO - 3.8, z], [-X, ALTO - 1.6, z], .07]); }
  barras(L, mBarra);

  // ---------- Sol, con sus líneas de construcción en el boceto ----------
  const disco = par(new T.Mesh(new T.CircleGeometry(23, 96), mSol), papel); disco.position.set(0, 15, -110); s.add(disco);
  const guias = [], arco = (R, a0, a1, n = 96) => { for (let i = 0; i < n; i++) for (const k of [i, i + 1]) { const a = mz(a0, a1, k / n); guias.push(Math.cos(a) * R, 15 + Math.sin(a) * R, -109.5); } };
  arco(23, 0, 6.2832); arco(15.3, 0, 6.2832); arco(31, .5, 2.64); guias.push(-46, 15, -109.5, 46, 15, -109.5, 0, -20, -109.5, 0, 56, -109.5, -30, -15, -109.5, 30, 45, -109.5, 30, -15, -109.5, -30, 45, -109.5);
  for (const z of [T1, T2]) guias.push(-14, ALTO + .45, z, 14, ALTO + .45, z, -9, -4, z, -9, ALTO + .45, z, -9.4, ALTO, z, -8.6, ALTO + .9, z, -9.4, -.4, z, -8.6, .4, z, 0, -6, z, 0, ALTO + 5, z);
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(guias, 3)); const lg = new T.LineSegments(gg, new T.LineBasicMaterial({color: AZUL, transparent: true, opacity: .5})); s.add(lg); soloBoceto.push(lg);

  // ---------- Mar de ondas concéntricas (como el fondo de su espadachín) ----------
  const onda = boceto => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(0, 0, 124 - i * 21, 0, 7); x.fillStyle = boceto ? '#f3f5f4' : i % 2 ? '#ffffff' : '#d9d9dd'; x.fill(); x.lineWidth = boceto ? 2.2 : 5; x.strokeStyle = boceto ? '#2546b8' : '#101522'; x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const mOnda = new T.MeshBasicMaterial({map: onda(false)}), filas = [];
  for (let f = 0; f < 25; f++) for (let c = 0, n = 13 + f; c < n; c++) filas.push([(c - (n - 1) / 2) * 5.4 + (f % 2) * 2.7, 14 - f * 4.4, f, c]);
  const mar = new T.InstancedMesh(new T.CircleGeometry(3.4, 40), mOnda, filas.length), aux = new T.Object3D(); mar.frustumCulled = false; s.add(par(mar, new T.MeshBasicMaterial({map: onda(true)})));
  const fondoMar = par(new T.Mesh(new T.PlaneGeometry(400, 160), mMarFondo), papel); fondoMar.rotation.x = -Math.PI / 2; fondoMar.position.set(0, -8.4, -50); s.add(fondoMar);

  // ---------- Flores (las de su ilustración del músico) ----------
  const petalo = (() => {
    const pos = [], col = [], idx = [], nu = 12, nv = 8, a = new T.Color(0xffee6a), b = new T.Color(0xffffff), c = new T.Color(0xb79be8), k = new T.Color(), pt = (u, v) => { const w = .5 * Math.sin(Math.PI * Math.pow(u, .72)) ** .8 + .03 * (1 - u); return [v * w, u * 1.25 + .06, .42 * u * u - .22 * v * v * w + .1 * Math.sin(u * 3)]; };
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv * 2 - 1; pos.push(...pt(u, v)); u < .35 ? k.copy(a).lerp(b, u / .35) : k.copy(b).lerp(c, (u - .35) / .65 * (.45 + .55 * Math.abs(v))); col.push(k.r, k.g, k.b); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; idx.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const lin = []; for (const v of [-1, 1, 0]) for (let i = v ? 0 : 1; i < (v ? 24 : 15); i++) for (const n of [i, i + 1]) { const p = pt(n / 24, v); lin.push(p[0], p[1], p[2] + .008); }
    const lgeo = new T.BufferGeometry(); lgeo.setAttribute('position', new T.Float32BufferAttribute(lin, 3)); return {g, l: lgeo};
  })();
  const hojaG = petalo.g.clone(); hojaG.deleteAttribute('color'); const mHoja = toon(0x4fa02a, {side: 2}), mCentro = toon(0xffd84a);
  const flores = [[-9, 1.5, -16, 2.8, .5], [9.2, 5.6, -18, 4.2, -.45], [-17, 13, -52, 5, .4], [10.5, 1.2, 3, 3, -.5], [-22, 2, -46, 4.4, .5], [15, 11, -40, 5, -.4], [8.6, 0, -34, 3.2, -.3]].map(([x, y, z, e, ry], n) => {
    const g = new T.Group(); for (let i = 0; i < 5; i++) { const p = new T.Group(); const m = par(new T.Mesh(petalo.g, mFlor), papel); m.add(par(new T.LineSegments(petalo.l, lineaP), lineaB)); p.add(m); m.rotation.x = .25; p.rotation.z = i * 1.2566; g.add(p); }
    for (const a of [2.2, 3.4]) { const h = par(new T.Mesh(hojaG, mHoja), papel); h.add(par(new T.LineSegments(petalo.l, lineaP), lineaB)); h.position.z = -.3; h.rotation.z = a; h.scale.set(.9, 1.5, .6); g.add(h); }
    pieza(new T.SphereGeometry(.17, 16, 10), mCentro, g, 80).position.z = .1;
    g.position.set(x, y, z); g.scale.setScalar(e); s.add(g); return {g, y, ry, n};
  });
  // Pétalos sueltos
  const NP = 46, sueltos = new T.InstancedMesh(petalo.g, mFlor, NP); sueltos.frustumCulled = false; s.add(sueltos); soloPintura.push(sueltos);

  // ---------- Pentagrama que envuelve el puente ----------
  const eje = new T.CatmullRomCurve3([[-6, -4, 12], [-5.5, 1.5, 4], [3, 8.5, -4], [8, 13, -16], [0, 17, -28], [-11, 12, -38], [-8, 5, -52], [6, 7, -66], [22, 15, -84]].map(p => new T.Vector3(...p)));
  const mStaff = new T.MeshBasicMaterial({color: 0x9a4df0});
  const desvio = (t, d) => { const p = eje.getPoint(t); p.y += d; return p; };
  for (let k = 0; k < 5; k++) { const c = new T.CatmullRomCurve3([...Array(60)].map((_, i) => desvio(i / 59, (k - 2) * .42))); s.add(par(new T.Mesh(new T.TubeGeometry(c, 200, .045, 5), mStaff), trazo)); }
  const mNota = new T.MeshBasicMaterial({color: 0xfffbd0}), notas = [...Array(11)].map((_, i) => { const g = new T.Group(), a = pieza(new T.SphereGeometry(.42, 14, 10), mNota, g, 60); a.scale.set(1.2, .85, .6); a.rotation.z = .4; const p = pieza(new T.BoxGeometry(.1, 2.1, .1), mNota, g); p.position.set(.44, 1.1, 0); if (i % 2) { const b = a.clone(), q = p.clone(); pares.push([b, mNota, papel], [b.children[0], lineaP, lineaB], [q, mNota, papel], [q.children[0], lineaP, lineaB]); b.position.x = 1.5; q.position.x = 1.94; g.add(b, q); const u = pieza(new T.BoxGeometry(1.6, .3, .12), mNota, g); u.position.set(1.19, 2.05, 0); } else { const u = pieza(new T.BoxGeometry(.6, .22, .1), mNota, g); u.position.set(.7, 1.85, 0); u.rotation.z = -.6; } s.add(g); return {g, t: (i + .5) / 11}; });

  // ---------- Lienzo con las obras: cada cambio se pinta encima del anterior ----------
  const RUIDO = `float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float banda(int i){return i==0?2.:i==1?1.:i==2?3.:i==3?0.:4.;}
  // brochazos: devuelve cobertura; cerda = textura de las cerdas
  float brocha(vec2 uv,float P,out float cerda){float m=0.;cerda=.5;for(int i=0;i<5;i++){float fi=float(i),b=banda(i);float yc=1.-(b+.5)/5.+.028*sin(uv.x*4.+fi*2.);float v=(uv.y-yc)/.148;if(abs(v)>1.)continue;
   float d=mod(fi,2.)<.5?uv.x:1.-uv.x;float n=ru(vec2(v*17.+fi*9.,d*2.2))*.65+ru(vec2(v*52.+fi*5.,d*5.))*.35;
   float borde=smoothstep(0.,.05,1.-abs(v)-.3*ru(vec2(d*9.+fi*7.,sign(v)*3.))*ru(vec2(d*31.,v*9.)));
   float a=(P*5.35-fi)-d*1.02-n*.16-v*v*.05;float k=smoothstep(0.,.018,a)*borde;if(k>m){m=k;cerda=n;}}return max(m,smoothstep(.95,.995,P));}`;
  const uA = {tA: {value: null}, tB: {value: null}, k: {value: 1}};
  const mObra = new T.ShaderMaterial({uniforms: uA, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D tA,tB;uniform float k;varying vec2 u;${RUIDO}void main(){float c;float m=brocha(u,k,c);gl_FragColor=mix(texture2D(tA,u),texture2D(tB,u),m);#include <colorspace_fragment>\n}`.replace('#include', '\n#include')});
  const atril = new T.Group(); atril.position.set(0, 0, -27); s.add(atril);
  const AN = 5.25, AL = 7, CY = 5.2, bast = pieza(new T.BoxGeometry(AN + .3, AL + .3, .3), toon(0xffffff), atril); bast.position.set(0, CY, -.18);
  const obra = par(new T.Mesh(new T.PlaneGeometry(AN, AL), mObra), new T.MeshBasicMaterial({color: 0xffffff})); obra.position.set(0, CY, .01); atril.add(obra);
  barras([[[-2.3, 0, -27.45], [-.6, 10.2, -27.75], .13], [[2.3, 0, -27.45], [.6, 10.2, -27.75], .13], [[0, 0, -30], [0, 9.6, -27.7], .12], [[-2.5, 1.45, -26.7], [2.5, 1.45, -26.7], .16]], toon(0xd79a4c));

  let preparado = false; const tex = {}, prepara = (id, dibuja) => { const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 1200); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; tex[id] = t; dibuja(x, () => { t.needsUpdate = true; if (quieto && preparado) pinta(0); }); };
  const foto = (src, cubre) => (x, listo) => { const i = new Image(); i.onload = () => { const e = (cubre ? Math.max : Math.min)(900 / i.width, 1200 / i.height), w = i.width * e, h = i.height * e; x.drawImage(i, (900 - w) / 2, cubre ? (1200 - h) / 2 : 1200 - h, w, h); listo(); }; i.src = src; };
  prepara('musico', foto('img/musico.webp', 1)); prepara('espadachin', foto('img/espadachin.webp', 1)); prepara('retrato', foto('img/retrato.webp', 0)); prepara('perfil', foto('img/fatima.webp', 1));
  prepara('trayectoria', (x, listo) => { // un plano: puente a línea blanca que se vuelve color
    x.fillStyle = '#1d3fb4'; x.fillRect(0, 0, 900, 1200); x.strokeStyle = '#ffffff22'; x.lineWidth = 2; for (let i = 0; i < 1200; i += 50) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1200); x.moveTo(0, i); x.lineTo(900, i); x.stroke(); }
    const dib = color => { x.lineWidth = 7; x.strokeStyle = color ? '#101522' : '#fff'; x.lineCap = 'round'; if (color) { x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(520, 430, 190, 0, 7); x.fill(); } x.beginPath(); x.arc(520, 430, 190, 0, 7); x.stroke();
      const cable = X => X < 230 ? 780 - (X + 40) * 1.52 : X > 670 ? 370 + (X - 670) * 1.52 : 700 - 330 * ((X - 450) / 220) ** 2; x.lineWidth = 4; for (let X = 10; X < 900; X += 40) { x.beginPath(); x.moveTo(X, 780); x.lineTo(X, Math.min(780, cable(X))); x.stroke(); }
      x.lineWidth = 9; x.beginPath(); for (let X = 0; X <= 900; X += 6) x.lineTo(X, Math.min(780, cable(X))); x.stroke();
      for (const X of [230, 670]) { x.fillStyle = color ? '#e23b34' : '#1d3fb4'; x.lineWidth = 7; x.fillRect(X - 26, 350, 52, 620); x.strokeRect(X - 26, 350, 52, 620); } x.fillStyle = color ? '#e23b34' : '#1d3fb4'; x.fillRect(-10, 770, 920, 46); x.strokeRect(-10, 770, 920, 46);
      for (let f = 0; f < 4; f++) for (let c = -1; c < 7; c++) for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(c * 160 + (f % 2) * 80, 1040 + f * 60, 88 - k * 22, 0, 7); x.fillStyle = color ? (k % 2 ? '#fff' : '#cfd6f5') : '#1d3fb4'; x.fill(); x.lineWidth = 4; x.stroke(); } };
    dib(false); x.save(); x.beginPath(); x.moveTo(470, 0); for (let y = 0; y <= 1200; y += 14) x.lineTo(470 + Math.sin(y * .011) * 40 + Math.abs(Math.sin(y * 1.7)) * 46, y); x.lineTo(900, 1200); x.lineTo(900, 0); x.clip(); x.fillStyle = '#35b8ae'; x.fillRect(0, 0, 900, 1200); dib(true); x.restore(); listo(); });
  prepara('contacto', (x, listo) => { const d = () => { x.fillStyle = '#ffd84a'; x.fillRect(0, 0, 900, 1200); x.fillStyle = '#fff'; x.strokeStyle = '#101522'; x.lineWidth = 12; x.lineJoin = 'round'; x.beginPath(); x.roundRect(80, 260, 740, 520, 70); x.fill(); x.stroke(); x.beginPath(); x.moveTo(230, 774); x.lineTo(210, 950); x.lineTo(400, 774); x.fill(); x.beginPath(); x.moveTo(230, 780); x.lineTo(210, 950); x.lineTo(400, 780); x.stroke(); x.fillStyle = '#dc3431'; x.font = '190px "Dela Gothic One",sans-serif'; x.textAlign = 'center'; x.fillText('¡Hola!', 450, 588, 640); listo(); }; d(); document.fonts?.load('190px "Dela Gothic One"', '¡Hola!').then(d); });

  // ---------- El pincel ----------
  const sp = new T.Scene(), cp = new T.PerspectiveCamera(30, 1, .1, 60); cp.position.z = 10; const lp = new T.DirectionalLight(0xffffff, 2.6); lp.position.set(-4, 5, 8); sp.add(lp, new T.HemisphereLight(0xffffff, 0xb9a6e8, 1.5));
  const pincel = new T.Group(), torno = (pts, mat) => { const m = new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 40), mat); pincel.add(m); return m; }, tinte = new T.Color(0xdc3431);
  const mPelo = new T.MeshStandardMaterial({color: 0x5a3018, roughness: .8}), mTinta = new T.MeshStandardMaterial({color: tinte, roughness: .22});
  const cerdas = torno([[0, .0], [.03, .06], [.13, .28], [.25, .62], [.29, .9], [.25, 1.2]], mPelo), mojado = torno([[0, -.012], [.045, .06], [.15, .28], [.27, .6], [.285, .7], [.24, .72]], mTinta);
  { const st = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 13) * .035 + Math.sin(a * 29) * .02; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); if (p.getY(i) > .5 && p.getY(i) < .75) p.setY(i, p.getY(i) + Math.sin(a * 9) * .05); } g.computeVertexNormals(); }; st(cerdas.geometry); st(mojado.geometry); }
  const metal = new T.MeshStandardMaterial({color: 0xe9c46a, metalness: .35, roughness: .28}); torno([[.255, 1.12], [.262, 1.15], [.25, 1.3], [.262, 1.34], [.25, 1.4], [.235, 1.75], [.247, 1.8], [.225, 1.86], [.2, 2.06]], metal);
  torno([[.2, 2.04], [.235, 2.3], [.25, 2.7], [.2, 3.5], [.13, 4.6], [.085, 5.5], [.09, 5.75], [.05, 5.9], [0, 5.92]], new T.MeshStandardMaterial({color: 0x15233f, roughness: .25})); torno([[.0885, 5.35], [.092, 5.5], [.094, 5.75], [.053, 5.905], [0, 5.93]], new T.MeshStandardMaterial({color: 0x35b8ae, roughness: .3}));
  sp.add(pincel);

  // ---------- Capa de pintura sobre la pantalla ----------
  const RT = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: 4}), libre = document.createElement('canvas'), lx = libre.getContext('2d', {willReadFrequently: false}); libre.width = 256; libre.height = 144; const tl = new T.CanvasTexture(libre); let hayLibre = 0;
  const uC = {tP: {value: RT.texture}, tL: {value: tl}, P: {value: 0}, asp: {value: 1}};
  const sq = new T.Scene(), cq = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), capa = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({uniforms: uC, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tP,tL;uniform float P,asp;varying vec2 u;${RUIDO}
void main(){float c;float m=brocha(u,P,c);float n=ru(vec2(u.x*asp*60.+u.y*9.,u.y*60.))*.5+ru(u*vec2(asp,1.)*22.)*.5;float l=texture2D(tL,u).a;float f=smoothstep(.36,.42,l+(n-.5)*.42*step(.02,l));if(f>m){m=f;c=n;}
if(m<.004)discard;vec3 k=texture2D(tP,u).rgb;float fin=1.-smoothstep(.85,1.,P);k*=1.+(c-.5)*.2*fin;k*=1.-.45*fin*(1.-smoothstep(.0,.9,m));gl_FragColor=vec4(k,m);
#include <colorspace_fragment>
}`})); capa.frustumCulled = false; sq.add(capa);
  const tinteLibre = (x, y, x0, y0) => { lx.lineCap = 'round'; lx.lineWidth = libre.height * .2; lx.strokeStyle = 'rgba(255,255,255,.95)'; lx.beginPath(); lx.moveTo(x0 * libre.width, y0 * libre.height); lx.lineTo(x * libre.width + .01, y * libre.height); lx.stroke(); hayLibre = 1; };

  // ---------- Figuras 3D de los botones ----------
  const sm = new T.Scene(), cm = new T.PerspectiveCamera(26, 1, .1, 40), ml = new T.DirectionalLight(0xffffff, 2.4); ml.position.set(-3, 5, 6); sm.add(ml, new T.HemisphereLight(0xffffff, 0xc9b6f2, 1.7)); cm.position.set(0, .5, 7.6); cm.lookAt(0, 0, 0);
  const mp = (geo, color, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, toon(color, {side: 2})); m.add(new T.LineSegments(new T.EdgesGeometry(geo, 30), lineaP)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }, caja = (...a) => new T.BoxGeometry(...a), cil = (a, b, h) => new T.CylinderGeometry(a, b, h, 36);
  const FIG = {
    obras: g => { mp(caja(1.9, 2.1, .16), 0xffffff, g, 0, .25); mp(caja(1.6, 1.8, .06), 0x35b8ae, g, 0, .25, .1); mp(cil(.42, .42, .06), 0xffee6a, g, .3, .6, .15, 1.57); mp(caja(1.6, .5, .05), 0xdc3431, g, 0, -.38, .13); for (const x of [-.7, .7]) mp(caja(.14, 2.9, .12), 0xd79a4c, g, x, -.1, -.16, .06, 0, x * -.2); },
    perfil: g => { const c = mp(new T.SphereGeometry(1.15, 32, 16, 0, 6.2832, 0, 1.62), 0x1c2028, g, 0, -.45); c.scale.set(1, 1.08, 1.05); mp(cil(1, 1.02, .1), 0x1c2028, g, 0, -.47, 1.0, .16).scale.set(.95, 1, 1.05); mp(new T.SphereGeometry(.12, 12, 8), 0xffffff, g, 0, .8); mp(new T.TorusGeometry(.36, .07, 8, 5), 0xffffff, g, 0, .15, 1.0, -.35); },
    trayectoria: g => { for (const x of [-.95, .95]) mp(caja(.26, 2.3, .3), 0xdc3431, g, x, .1); mp(caja(3, .22, .7), 0xffd84a, g, 0, -.45); for (let i = -7; i < 7; i++) { const f = q => { const X = q * .2; return Math.abs(X) > .95 ? 1.2 - (Math.abs(X) - .95) * 2.9 : -.1 + 1.3 * (X / .95) ** 2; }, a = new T.Vector3(i * .2, f(i), 0), b = new T.Vector3((i + 1) * .2, f(i + 1), 0), d = b.clone().sub(a); mp(cil(.045, .045, d.length()), 0x15233f, g, (a.x + b.x) / 2, (a.y + b.y) / 2, 0, 0, 0, Math.atan2(d.y, d.x) - 1.57); } },
    contacto: g => { mp(caja(2.3, 1.55, .3), 0xffffff, g); const a = new T.Shape(); a.moveTo(-1.15, .77); a.lineTo(1.15, .77); a.lineTo(0, -.2); mp(new T.ExtrudeGeometry(a, {depth: .08, bevelEnabled: false}), 0xffd84a, g, 0, 0, .15); mp(cil(.24, .24, .1), 0xdc3431, g, 0, -.12, .26, 1.57); }
  };
  const minis = botones.map(b => { const g = new T.Group(); FIG[b.dataset.ver](g); g.visible = false; sm.add(g); return {b, g, c: b.querySelector('canvas').getContext('2d'), k: 0}; });

  // ---------- Estado ----------
  let W = 1, H = 1, dpr = 1, p = 0, P = 0, mov = false, ant = 0, ahora = inicial, kObra = 1, intro = quieto ? 1 : 0, giroBoton = 9; const raton = {x: 0, y: 0, u: .7, v: .5, dentro: 0, t: -9};
  const punta = new T.Vector2(1.2, .5), pv = new T.Vector3(), va = new T.Vector3(), vb = new T.Vector3();
  const camino = new T.CatmullRomCurve3([[11, 9.5, 29], [6.5, 8, 14], [.6, 5.6, 3], [0, 5.2, -9]].map(q => new T.Vector3(...q)));
  const aplica = () => { s.background = null; mSol.color.copy(C.sol); mMarFondo.color.copy(C.mar).multiplyScalar(.72); mOnda.color.copy(C.mar); mPuente.color.copy(C.puente); mBarra.color.copy(C.puente).multiplyScalar(.85); mPiso.color.copy(C.puente).lerp(new T.Color(0xffffff), .72); mFlor.color.copy(C.flor); };
  const pon = (id, ya) => { const t = temas[id]; for (const k in C) { meta[k].set(t[k]); if (ya) C[k].copy(meta[k]); } if (ya) aplica(); };
  uA.tA.value = uA.tB.value = tex[inicial]; pon(inicial, true); tinte.set(temas[inicial].puente);

  // recorrido del pincel: el mismo orden de bandas del sombreador
  const ruta = (k, o) => { const q = lim(k * 5.35, 0, 4.999), i = Math.floor(q), d = lim((q - i) * 1.02 / 1), b = [2, 1, 3, 0, 4][i], u = i % 2 ? 1 - d : d; return o.set(u, 1 - (b + .5) / 5 + .028 * Math.sin(u * 4 + i * 2)); };
  const o2 = new T.Vector2();

  const mide = () => { W = lienzo.clientWidth || 1; H = lienzo.clientHeight || 1; r.setSize(W, H, false); dpr = r.getPixelRatio(); RT.setSize(Math.round(W * dpr), Math.round(H * dpr)); mov = W < 900; cam.aspect = cp.aspect = W / H; cp.updateProjectionMatrix(); uC.asp.value = W / H; libre.height = Math.round(256 / Math.min(4, Math.max(.4, W / H))); tl.dispose(); if (quieto) pinta(0); };

  const mundo = t => {
    filas.forEach(([x, z, f, c], i) => { aux.position.set(x + Math.sin(t * .35 + f) * .5, -8.6 + Math.sin(t * .8 + f * 1.3 + c * .7) * .35, z); aux.rotation.set(-.12, 0, 0); aux.updateMatrix(); mar.setMatrixAt(i, aux.matrix); }); mar.instanceMatrix.needsUpdate = true;
    for (const f of flores) { f.g.position.y = f.y + Math.sin(t * .6 + f.n * 1.7) * .35; f.g.rotation.set(-.15 + Math.sin(t * .4 + f.n) * .08, f.ry + Math.sin(t * .33 + f.n * 2) * .12, f.n * .7 + t * .04 * (f.n % 2 ? 1 : -1)); }
    for (let i = 0; i < NP; i++) { const v = .5 + (i * 37 % 50) / 100, y = 15 - ((t * v + i * 1.31) % 20); aux.position.set(Math.sin(i * 12.9) * 15 + Math.sin(t * .6 + i) * 1.2, y, 16 - (i * 7.3) % 60); aux.rotation.set(t * v + i, t * .5 + i * 2, i); aux.scale.setScalar(.35 + (i % 4) * .08); aux.updateMatrix(); sueltos.setMatrixAt(i, aux.matrix); } aux.scale.setScalar(1); sueltos.instanceMatrix.needsUpdate = true;
    for (const n of notas) { const k = (n.t + t * .012) % 1; n.g.position.copy(desvio(k, Math.sin(t + n.t * 20) * .3)); n.g.rotation.z = Math.sin(t * .9 + n.t * 30) * .16; n.g.scale.setScalar(.85 * Math.min(1, k * 12, (1 - k) * 12)); }
  };
  const pinta = ms => {
    const t = quieto ? 3 : ms / 1000, dt = quieto ? 0 : Math.min(.05, Math.max(0, t - ant)); ant = t; giroBoton += dt;
    intro = Math.min(1, intro + dt / 1.7);
    // primer brochazo de bienvenida, luego el resto con el desplazamiento
    const P0 = .165 * suave(intro); P = Math.max(P0, mz(.165, 1.02, tramo(.05, .5, p))); if (p < .05) P = P0; uC.P.value = P;
    const entra = suave(tramo(.4, .9, p)), pre = suave(tramo(0, .45, p));
    // cámara
    camino.getPoint(entra, va); const lejos = mov ? Math.max(0, 12.4 / (cam.aspect * 1.05) * .62 - 9) : Math.max(0, (1.45 - cam.aspect) * 9); va.x += (1 - entra) * (pre * -2.5 + raton.x * 1.1) + entra * raton.x * .5; va.y += (1 - entra) * (pre * -.8 - raton.y * .6) - entra * raton.y * .25; va.z += entra * lejos + (1 - entra) * (mov ? 7 : 0); cam.position.copy(va);
    vb.set(mz(0, 0, entra), mz(5.2, 5.2, entra), mz(-20, -27, entra)); cam.lookAt(vb); cam.setViewOffset(W, H, mov ? 0 : W * mz(-.23, -.215, entra), H * (mov ? mz(-.13, .19, entra) : mz(-.02, .005, entra)), W, H);
    if (dt || quieto) { let dif = 0; for (const k in C) { dif += Math.abs(C[k].r - meta[k].r) + Math.abs(C[k].g - meta[k].g) + Math.abs(C[k].b - meta[k].b); C[k].lerp(meta[k], quieto ? 1 : 1 - Math.exp(-dt * 4)); } if (dif > .001) aplica(); }
    kObra = Math.min(1, kObra + dt / 1.35); uA.k.value = quieto ? 1 : kObra * 1.02;
    mundo(t);

    // figuras de los botones, en una esquina del lienzo
    if (p > .8) for (const m of minis) {
      const c = m.c.canvas, w = c.clientWidth, h = c.clientHeight, pw = Math.round(w * dpr), ph = Math.round(h * dpr); if (!w) continue; if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
      const act = m.b.getAttribute('aria-pressed') === 'true', so = m.b.matches(':hover'); m.k += ((act || so ? 1 : 0) - m.k) * (quieto ? 1 : Math.min(1, dt * 9));
      m.g.visible = true; m.g.rotation.set(.16, -.45 + m.k * .3 + Math.sin(t * 1.5 + m.g.id) * .16 + (!quieto && act && giroBoton < .7 ? (1 - suave(giroBoton / .7)) * -6.28 : 0), 0); m.g.scale.setScalar(.92 + m.k * .16);
      cm.aspect = w / h; cm.updateProjectionMatrix(); r.setViewport(0, H - h, w, h); r.setScissor(0, H - h, w, h); r.setScissorTest(true); r.setClearColor(0, 0); r.clear(); r.render(sm, cm); m.g.visible = false;
      m.c.clearRect(0, 0, pw, ph); m.c.drawImage(r.domElement, 0, 0, pw, ph, 0, 0, pw, ph);
    }
    r.setScissorTest(false); r.setViewport(0, 0, W, H);

    const todo = P >= 1; // ya todo está pintado: una sola pasada
    if (!todo) {
      if (hayLibre > .01) { lx.globalCompositeOperation = 'destination-out'; lx.fillStyle = `rgba(0,0,0,${Math.min(.2, dt * .75)})`; lx.fillRect(0, 0, 256, 256 * 3); lx.globalCompositeOperation = 'source-over'; hayLibre -= dt * .2; if (hayLibre <= .01) lx.clearRect(0, 0, 256, 768); tl.needsUpdate = true; }
      modo(false); r.setRenderTarget(RT); r.setClearColor(C.cielo, 1); r.clear(); r.render(s, cam); r.setRenderTarget(null);
      modo(true); r.setClearColor(0, 0); r.clear(); r.render(s, cam); r.render(sq, cq);
    } else { modo(false); r.setClearColor(C.cielo, 1); r.clear(); r.render(s, cam); }

    // pincel
    if (!quieto) {
      let ver = true, ex = 1; const enObra = p > .85 && kObra < 1;
      if (!todo) { if (raton.dentro && p < .05 && intro >= 1 && t - raton.t < 3.5) o2.set(raton.u, raton.v); else { ruta(P, o2); if (p < .05 && intro >= 1) { o2.x -= .02; o2.x = Math.min(o2.x, mov ? .74 : .8); o2.y += Math.sin(t * 1.5) * .012 + (mov ? 0 : .02); } } }
      else if (enObra) { ruta(kObra, o2); pv.set((o2.x - .5) * AN, CY + (o2.y - .5) * AL, -26.9).project(cam); o2.set((pv.x + 1) / 2, (pv.y + 1) / 2); ex = mov ? .55 : .75; }
      else { o2.set(1.25, 1.1); ver = punta.x < 1.2; }
      const vx = o2.x - punta.x, sg = 1 - Math.exp(-dt * (enObra ? 16 : 13)); punta.lerp(o2, sg); pincel.visible = ver;
      if (ver) { const al = Math.tan(Math.PI / 12) * 10; pincel.position.set((punta.x * 2 - 1) * al * cp.aspect, (punta.y * 2 - 1) * al, 0); pincel.scale.setScalar(ex * (mov ? .62 : .88)); pincel.rotation.set(.35, 0, lim(-.52 - vx * 1.6, -1.1, .25), 'ZXY'); mTinta.color.copy(tinte); r.clearDepth(); r.render(sp, cp); }
    }
  };
  if (!quieto) addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; raton.x = e.clientX / innerWidth * 2 - 1; raton.y = e.clientY / innerHeight * 2 - 1;
    const u = e.clientX / W, v = 1 - e.clientY / H; if (p < .05 && intro >= 1 && scrollY < H * .3) { tinteLibre(u, 1 - v, raton.dentro ? raton.u : u, 1 - (raton.dentro ? raton.v : v)); raton.dentro = 1; raton.t = ant; } else raton.dentro = 0; raton.u = u; raton.v = v;
  }, {passive: true});
  preparado = true; mide();
  return {
    mide, avance: v => { p = quieto ? 1 : v; if (p > .05) raton.dentro = 0; }, visible: v => r.setAnimationLoop(v && !quieto ? pinta : null), pinta,
    tema: id => { if (id === ahora) return; uA.tA.value = tex[ahora]; uA.tB.value = tex[id]; ahora = id; kObra = 0; giroBoton = 0; pon(id, false); tinte.set(temas[id].puente); if (quieto) pinta(0); }
  };
};
