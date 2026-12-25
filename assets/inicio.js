{
const $ = i => document.getElementById(i), todos = q => [...document.querySelectorAll(q)], quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lim = v => Math.min(1, Math.max(0, v)), tramo = (a, b, v) => lim((v - a) / (b - a));
const WHATSAPP = '573128709322';
for (const a of todos('[data-wa]')) { a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(a.dataset.wa)}`; a.target = '_blank'; a.rel = 'noopener'; }

// Obras del lienzo 3D. Para sumar una: agrégala aquí, en TEMAS y con su textura en escena.js
const OBRAS = [
  {id: 'musico', titulo: 'Music, nature & companionship', texto: 'Ilustración personalizada: un músico, su perro y una flor gigante.'},
  {id: 'espadachin', titulo: 'One Piece, character study', texto: 'Fan art: silueta, sol rojo y olas de tinta.'},
  {id: 'retrato', titulo: 'Presencia y expresión', texto: 'Retrato digital: mirada, volumen y luz cálida.'}];
// Colores del mundo, tomados de cada pieza
const TEMAS = {
  musico: {cielo: '#35b8ae', sol: '#ffe95c', mar: '#a8ece4', puente: '#dc3431', flor: '#ffffff', letra: '#08201e'},
  espadachin: {cielo: '#0b0b0d', sol: '#dc3431', mar: '#d8d2c8', puente: '#1f7a72', flor: '#f3e3df', letra: '#ffffff'},
  retrato: {cielo: '#f0bda4', sol: '#fff3e4', mar: '#d58a76', puente: '#6b3524', flor: '#ffe9dc', letra: '#3a1d18'},
  perfil: {cielo: '#c9b2f2', sol: '#ffd84a', mar: '#f0e8ff', puente: '#2546b8', flor: '#ffffff', letra: '#1d1238'},
  trayectoria: {cielo: '#2546b8', sol: '#ffffff', mar: '#8fa6f5', puente: '#ffd84a', flor: '#ffffff', letra: '#ffffff'},
  contacto: {cielo: '#dc3431', sol: '#ffd84a', mar: '#ffb9a8', puente: '#ffffff', flor: '#ffffff', letra: '#ffffff'}};

// Visor
const D = $('visor'), abre = id => { const i = document.querySelector(`[data-obra="${id}"] img`); $('vi').src = i.getAttribute('src'); $('vi').alt = i.alt; D.showModal(); };
$('vx').onclick = () => D.close(); D.onclick = e => { if (e.target === D) D.close(); }; for (const b of todos('[data-obra]')) b.onclick = () => abre(b.dataset.obra);

// Secciones del mundo
const botones = [...$('secciones').children]; let E, obra = 0, sec = 'obras', p = 0;
const muestra = () => {
  const id = sec === 'obras' ? OBRAS[obra].id : sec, t = TEMAS[id], o = OBRAS[obra];
  botones.forEach(b => b.setAttribute('aria-pressed', b.dataset.ver === sec)); todos('.panel').forEach(x => x.classList.toggle('activa', x.dataset.panel === sec));
  $('ot').textContent = o.titulo; $('od').textContent = o.texto; $('on').textContent = `${obra + 1} de ${OBRAS.length}`;
  $('fijo').style.setProperty('--letra', t.letra); $('fijo').style.setProperty('--cielo', t.cielo); E?.tema(id);
};
$('secciones').onclick = e => { const b = e.target.closest('button'); if (b) { sec = b.dataset.ver; muestra(); } };
const pasa = n => { obra = (obra + n + OBRAS.length) % OBRAS.length; muestra(); }; $('antes').onclick = () => pasa(-1); $('luego').onclick = () => pasa(1); $('ov').onclick = () => abre(OBRAS[obra].id);

const M = $('inicio');
try { M.classList.add('vivo'); if (quieto) M.classList.add('quieto'); E = Escena($('mundo'), {quieto, botones, temas: TEMAS, inicial: 'musico'}); } catch (e) { console.error(e); M.classList.remove('vivo', 'quieto'); }
muestra();
if (E) {
  const largo = () => M.offsetHeight - $('fijo').offsetHeight;
  const mira = () => {
    p = quieto ? 1 : lim(scrollY / largo()); E.avance(p); E.visible(scrollY < M.offsetHeight && !document.hidden);
    const o = 1 - tramo(.04, .13, p); $('fijo').style.setProperty('--uno', o); $('rotulo').classList.toggle('fuera', o < .02); $('fijo').classList.toggle('dentro', p > .86);
  };
  addEventListener('scroll', mira, {passive: true}); addEventListener('resize', () => { E.mide(); mira(); }); document.addEventListener('visibilitychange', mira); mira(); if (quieto) { E.pinta(0); $('volver').remove(); }
  let viaje = 0; for (const x of ['wheel', 'touchstart', 'keydown']) addEventListener(x, () => viaje++, {passive: true});
  const ve = (y, ms) => { const a = scrollY, t0 = performance.now(), n = ++viaje, f = t => { if (n !== viaje) return; const k = lim((t - t0) / ms); scrollTo(0, a + (y - a) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  $('pinta').onclick = e => { e.preventDefault(); ve(largo() * .97, 5600); }; if (!quieto) $('volver').onclick = () => ve(0, 2600);
}
}
