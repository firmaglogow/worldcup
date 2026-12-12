/* Wzorce: animowana makieta z poprawną techniką dla każdego ćwiczenia.
   Generuje te same 33 punkty sylwetki co model, więc wzorzec przechodzi przez tę samą analizę. */
(function (root) {
  'use strict';
  const SIDE = {
    L: { sh: 11, el: 13, wr: 15, hip: 23, kn: 25, an: 27, he: 29, ft: 31 },
    R: { sh: 12, el: 14, wr: 16, hip: 24, kn: 26, an: 28, he: 30, ft: 32 }
  };
  const W = 540, H = 960, FLOOR = 860, Hp = 640, DT = 0.05;
  const L = { s: 0.246 * Hp, t: 0.245 * Hp, b: 0.288 * Hp, u: 0.17 * Hp, f: 0.15 * Hp, n: 0.12 * Hp, foot: 0.085 * Hp };
  const rad = Math.PI / 180;
  // kierunek: kąt od pionu w górę, dodatni do przodu (w prawo, tam patrzy makieta)
  const dir = a => [Math.sin(a * rad), -Math.cos(a * rad)];
  const add = (p, a, len) => { const d = dir(a); return [p[0] + d[0] * len, p[1] + d[1] * len]; };
  const mix = (a, b, p) => a + (b - a) * p;
  const mixP = (a, b, p) => [mix(a[0], b[0], p), mix(a[1], b[1], p)];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // dwa odcinki z a do c; staw środkowy po stronie znaku `side` (1 = po lewej od kierunku a→c)
  function ik(a, c, l1, l2, side) {
    let d = dist(a, c);
    d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const ux = (c[0] - a[0]) / dist(a, c), uy = (c[1] - a[1]) / dist(a, c);
    return [a[0] + ux * x - uy * h * side, a[1] + uy * x + ux * h * side];
  }
  let DL = [20, 62, 56, -10];
  let DLb = null;
  const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * x);

  // Stopa ustawiona na podłodze: pięta za kostką, palce przed nią
  const footOn = (an, fl) => ({ he: [an[0] - 14, fl - 6], ft: [an[0] + L.foot, fl - 4] });
  const headOf = (sh, lean, fwd = 0.32) => { const up = dir(lean); return [sh[0] + up[0] * L.n + L.n * fwd * Math.cos(lean * rad), sh[1] + up[1] * L.n + L.n * fwd * Math.sin(lean * rad)]; };

  // Każdy wzorzec: pose(p) dla p od 0 (start) do 1 (drugi koniec ruchu) → stawy + sprzęt
  const P = {
    squat: {
      tempo: { first: 2.6, hold: 0.3, second: 1.2, rest: 0.9 },
      cues: ['Stopy na szerokość barków, ciężar na całej stopie.', 'Schodź 2 s, biodra do wysokości kolan lub niżej.', 'Kolana idą w kierunku palców, pięty na podłodze.', 'Klatka wysoko, plecy proste przez cały ruch.'],
      pose(p) {
        const an = [250, FLOOR - 26];
        const ts = 34 * p, tt = 74 * p, tb = 8 + 34 * p;
        const kn = add(an, ts, L.s), hip = add(kn, -tt, L.t), sh = add(hip, tb, L.b);
        const el = add(sh, 205, L.u), wr = add(el, 30, L.f);
        const bar = [sh[0] - 6, sh[1] + 4];
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, tb), eq: [{ t: 'bar', a: bar, r: 58 }] };
      }
    },
    pushup: {
      W: 720, H: 900, dy: -300,
      tempo: { first: 2.6, hold: 0.2, second: 1.2, rest: 0.8 },
      cues: ['Dłonie pod barkami, ciało w jednej linii od głowy do pięt.', 'Napnij brzuch i pośladki, biodra nie opadają.', 'Schodź 2 s, łokcie do 90° lub niżej, blisko tułowia.', 'Na górze wyprostuj ręce do końca.'],
      pose(p) {
        const an = [40, FLOOR - 18], wr = [470, FLOOR - 10];
        const body = L.s + L.t + L.b;
        const e = mix(176, 78, p);
        const d = Math.sqrt(L.u * L.u + L.f * L.f - 2 * L.u * L.f * Math.cos(e * rad));
        const sh = ik(an, wr, body, d, -1);
        const v = [(sh[0] - an[0]) / body, (sh[1] - an[1]) / body];
        const kn = [an[0] + v[0] * L.s, an[1] + v[1] * L.s], hip = [an[0] + v[0] * (L.s + L.t), an[1] + v[1] * (L.s + L.t)];
        const el = ik(sh, wr, L.u, L.f, 1);
        const lean = Math.atan2(v[0], -v[1]) / rad;
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, lean, 0.25), he: [an[0] - 8, an[1] - 12], ft: [an[0] + 22, FLOOR - 2], eq: [] };
      }
    },
    pullup: {
      tempo: { first: 1.3, hold: 0.4, second: 2.6, rest: 0.8 },
      cues: ['Zacznij z pełnego zwisu, ręce proste.', 'Ściągnij łopatki w dół, potem ciągnij łokcie do żeber.', 'Broda ponad drążek, bez wymachu nogami.', 'Opuszczaj się 2 s do pełnego wyprostu.'],
      pose(p) {
        const wr = [282, 200];
        const e = mix(172, 42, p);
        const d = Math.sqrt(L.u * L.u + L.f * L.f - 2 * L.u * L.f * Math.cos(e * rad));
        const sh = [wr[0] - mix(4, 22, p), wr[1] + d];
        const el = ik(sh, wr, L.u, L.f, -1);
        const hip = add(sh, 182, L.b), kn = add(hip, 162, L.t), an = add(kn, 228, L.s);
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, 0, 0.3), he: add(an, 230, 16), ft: add(an, 150, L.foot), eq: [{ t: 'pull', a: [150, wr[1] - 6], b: [470, wr[1] - 6] }] };
      }
    },
    curl: {
      tempo: { first: 1.2, hold: 0.3, second: 2.8, rest: 0.8 },
      cues: ['Stań prosto, łokcie przyklejone do boków.', 'Podnoś samym przedramieniem, bez bujania tułowiem.', 'Na górze pełne ugięcie, krótko przytrzymaj.', 'Opuszczaj 2 s prawie do pełnego wyprostu.'],
      pose(p) {
        const an = [250, FLOOR - 26];
        const kn = add(an, 2, L.s), hip = add(kn, -3, L.t), sh = add(hip, 2, L.b);
        const el = add(sh, 182, L.u);
        const e = mix(168, 40, p);
        const wr = add(el, e, L.f);
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, 2), eq: [{ t: 'db', a: wr }] };
      }
    },
    press: {
      tempo: { first: 1.3, hold: 0.4, second: 2.6, rest: 0.8 },
      cues: ['Stań stabilnie, napnij brzuch i pośladki.', 'Ciężar startuje z wysokości barków.', 'Wyciskaj w górę po linii prostej, nad środek stopy.', 'Na górze łokcie proste, ciężar nad barkami.'],
      pose(p) {
        const an = [320, FLOOR - 26];
        const kn = add(an, 2, L.s), hip = add(kn, -2, L.t), sh = add(hip, 1, L.b);
        const q = ease(p);
        const wr = [sh[0] + mix(46, 6, q) + 10 * Math.sin(Math.PI * q), sh[1] - mix(6, (L.u + L.f) * 0.995, q)];
        const el = ik(sh, wr, L.u, L.f, -1);
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, 1), eq: [{ t: 'bar', a: [wr[0], wr[1] - 6], r: 46 }] };
      }
    },
    deadlift: {
      tempo: { first: 1.3, hold: 0.4, second: 2.2, rest: 0.7 },
      cues: ['Sztanga nad środkiem stopy, blisko piszczeli.', 'Plecy proste, klatka do przodu, wzrok przed siebie.', 'Wypychaj podłogę nogami: biodra i barki rosną razem.', 'Na górze dokończ wyprost bioder, bez odchylania.'],
      pose(p) {
        const an = [210, FLOOR - 26];
        const q = ease(p);
        const ts = mix(DL[0], 0, q), tt = mix(DL[1], 0, q), tb = mix(DL[2], 0, q);
        const kn = add(an, ts, L.s), hip = add(kn, -tt, L.t), sh = add(hip, tb, L.b);
        const wr = [sh[0] + mix(DL[3], 10, q), sh[1] + (L.u + L.f) * 0.99];
        const el = ik(sh, wr, L.u, L.f, 1);
        if (p === 0 && !DLb) DLb = [wr[0], wr[1] + 10 + 78];
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, tb * 0.8), eq: [{ t: 'block', a: DLb }, { t: 'bar', a: [wr[0], wr[1] + 10], r: 78 }] };
      }
    },
    legext: {
      tempo: { first: 1.2, hold: 0.6, second: 2.8, rest: 0.6 },
      cues: ['Plecy przy oparciu, kolano na linii osi maszyny.', 'Prostuj nogi płynnie, bez wybicia.', 'Na górze zatrzymaj na pół sekundy.', 'Opuszczaj 2 s do kąta około 90°.'],
      pose(p) {
        const hip = [190, 600], lean = -14;
        const kn = [hip[0] + L.t, hip[1] + 4];
        const k = mix(92, 172, ease(p)) * rad;
        const sd = [-Math.cos(k) * 1, Math.sin(k)];
        const an = [kn[0] + sd[0] * L.s, kn[1] + sd[1] * L.s];
        const sh = add(hip, lean, L.b), el = add(sh, 175, L.u * 0.95), wr = add(el, 120, L.f * 0.8);
        const sdn = [sd[1], -sd[0]];
        return {
          an, kn, hip, sh, el, wr, nose: headOf(sh, lean),
          he: [an[0] - sdn[0] * 10 - sd[0] * 4, an[1] - sdn[1] * 10 - sd[1] * 4], ft: [an[0] + sdn[0] * L.foot * 0.9, an[1] + sdn[1] * L.foot * 0.9],
          eq: [{ t: 'seat', hip, sh, kn }, { t: 'pad', a: [an[0] - sdn[0] * 16, an[1] - sdn[1] * 16], arm: kn }]
        };
      }
    },
    hipthrust: {
      W: 640, H: 900, dy: -300,
      tempo: { first: 1.2, hold: 0.5, second: 2.6, rest: 0.6 },
      cues: ['Dolna część łopatek na krawędzi ławki, sztanga na biodrach.', 'Stopy na szerokość bioder, na górze piszczele pionowo.', 'Wypchnij biodra piętami do pełnej linii barki–biodra–kolana.', 'Na górze ściśnij pośladki na sekundę, broda lekko przy klatce.'],
      pose(p) {
        const sh = [150, FLOOR - 183];
        const an = [sh[0] + L.b + L.t, FLOOR - 26];
        const a = mix(44, 0, ease(p)) * rad;
        const hip = [sh[0] + L.b * Math.cos(a), sh[1] + L.b * Math.sin(a)];
        const kn = ik(hip, an, L.t, L.s, -1);
        const bar = [hip[0] + 4, hip[1] - 40];
        const wr = [bar[0] - 8, bar[1] + 4];
        const el = ik(sh, wr, L.u, L.f, -1);
        const tv = [(sh[0] - hip[0]) / L.b, (sh[1] - hip[1]) / L.b];
        const nose = [sh[0] + tv[0] * L.n * 0.75 + 4, sh[1] + tv[1] * L.n * 0.75 - L.n * 0.55];
        return { an, kn, hip, sh, el, wr, nose, eq: [{ t: 'bench', a: [40, sh[1] + 24], b: [sh[0] + 6, 0] }, { t: 'bar', a: bar, r: 46 }] };
      }
    },
    bench: {
      W: 640, H: 900, dy: -300,
      tempo: { first: 2.6, hold: 0.2, second: 1.2, rest: 0.8 },
      cues: ['Łopatki ściągnięte i wciśnięte w ławkę, stopy mocno na podłodze.', 'Opuszczaj sztangę 2 s do dolnej części klatki.', 'Na dole przedramiona pionowo, łokcie około 45° od tułowia.', 'Wyciskaj do pełnego wyprostu, bez odrywania bioder.'],
      pose(p) {
        const sh = [210, FLOOR - 172], hip = [sh[0] + L.b, sh[1] + 6];
        const an = [hip[0] + 150, FLOOR - 26], kn = ik(hip, an, L.t, L.s, -1);
        const lowEl = add(sh, 100, L.u), low = [lowEl[0], lowEl[1] - L.f];
        const wr = mixP([sh[0] + 10, sh[1] - (L.u + L.f) * 0.992], low, p);
        const el = ik(sh, wr, L.u, L.f, 1);
        const nose = [sh[0] - L.n * 0.8, sh[1] - L.n * 0.4];
        return { an, kn, hip, sh, el, wr, nose, eq: [{ t: 'bench', a: [100, sh[1] + 24], b: [hip[0] + 30, 0] }, { t: 'bar', a: [wr[0], wr[1] - 6], r: 46 }] };
      }
    },
    lunge: {
      W: 720,
      tempo: { first: 2.6, hold: 0.2, second: 1.2, rest: 0.8 },
      cues: ['Długi krok: na dole oba kolana zgięte około 90°.', 'Tułów pionowo, ciężar na pięcie nogi z przodu.', 'Schodź 2 s prosto w dół, kolano z tyłu tuż nad podłogą.', 'Wypchnij się nogą z przodu do wyprostu.'],
      pose(p) {
        const an = [340, FLOOR - 26], anR = [130, FLOOR - 44];
        const hip = [222, mix(FLOOR - 322, FLOOR - 176, p)];
        const kn = ik(hip, an, L.t, L.s, -1), knR = ik(hip, anR, L.t, L.s, -1);
        const sh = add(hip, 4, L.b), el = add(sh, 180, L.u), wr = add(el, 178, L.f);
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, 4), R: { kn: knR, an: anR, he: [anR[0] - 16, anR[1] - 22], ft: [anR[0] + 30, FLOOR - 4] }, eq: [{ t: 'db', a: [wr[0], wr[1] + 14] }] };
      }
    },
    bulgarian: {
      W: 720,
      tempo: { first: 2.6, hold: 0.2, second: 1.2, rest: 0.8 },
      cues: ['Tylna stopa na ławce, noga z przodu daleko przed nią.', 'Schodź 2 s, aż udo nogi z przodu będzie poziomo.', 'Kolano idzie nad stopą, pięta zostaje na podłodze.', 'Tułów lekko do przodu, biodra prosto.'],
      pose(p) {
        const an = [350, FLOOR - 26], anR = [108, FLOOR - 170];
        const hip = [236, mix(FLOOR - 320, FLOOR - 180, p)];
        const kn = ik(hip, an, L.t, L.s, -1), knR = ik(hip, anR, L.t, L.s, -1);
        const lean = 8 + 14 * p, sh = add(hip, lean, L.b), el = add(sh, 180, L.u), wr = add(el, 178, L.f);
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, lean), R: { kn: knR, an: anR, he: [anR[0] + 6, anR[1] - 20], ft: [anR[0] - 40, anR[1] + 14] }, eq: [{ t: 'bench', a: [20, FLOOR - 150], b: [150, 0] }, { t: 'db', a: [wr[0], wr[1] + 14] }] };
      }
    },
    pulldown: {
      W: 720,
      tempo: { first: 1.2, hold: 0.4, second: 2.8, rest: 0.6 },
      cues: ['Usiądź stabilnie, uda pod wałkami, tułów lekko odchylony.', 'Najpierw ściągnij łopatki w dół, potem ciągnij łokcie do boków.', 'Drążek do górnej części klatki, bez bujania.', 'Puszczaj 2 s do pełnego wyprostu rąk.'],
      pose(p) {
        const hip = [230, FLOOR - 26 - L.s], kn = [hip[0] + L.t, hip[1] + 2], an = [kn[0] + 8, FLOOR - 26];
        const sh = add(hip, -8, L.b), q = ease(p);
        const wr = [sh[0] + mix(26, 52, q), sh[1] - mix(200, 8, q)];
        const el = ik(sh, wr, L.u, L.f, 1);
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, -8), eq: [{ t: 'stool', hip, kn }, { t: 'cable', a: wr }] };
      }
    },
    row: {
      tempo: { first: 1.2, hold: 0.4, second: 2.8, rest: 0.6 },
      cues: ['Pochyl tułów około 45°, plecy proste, kolana lekko ugięte.', 'Ciągnij łokieć do tyłu, sztanga do dolnych żeber.', 'Tułów stoi w miejscu, bez szarpania.', 'Opuszczaj 2 s do pełnego wyprostu ręki.'],
      pose(p) {
        const an = [230, FLOOR - 26];
        const kn = add(an, 16, L.s), hip = add(kn, -34, L.t), sh = add(hip, 52, L.b);
        const q = ease(p);
        const low = [sh[0] + 10, sh[1] + (L.u + L.f) * 0.98];
        const rib = mixP(sh, hip, 0.42);
        const wr = mixP(low, [rib[0] + 14, rib[1] + 16], q);
        const el = ik(sh, wr, L.u, L.f, 1);
        return { an, kn, hip, sh, el, wr, nose: headOf(sh, 40), eq: [{ t: 'bar', a: [wr[0], wr[1] + 8], r: 46 }] };
      }
    }
  };

  function build(key) {
    const pat = P[key];
    if (!pat) return null;
    const tp = pat.tempo, prof = [], dy = pat.dy || 0;
    const push = (dur, f) => { const n = Math.max(1, Math.round(dur / DT)); for (let s = 0; s < n; s++) prof.push(f(s / n)); };
    push(0.8, () => 0);
    for (let r = 0; r < 4; r++) {
      push(tp.first, x => ease(x));
      push(tp.hold, () => 1);
      push(tp.second, x => 1 - ease(x));
      push(tp.rest, () => 0);
    }
    let seed = 11; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280 - 0.5) * 2;
    const frames = [], eqs = [];
    prof.forEach((p, i) => {
      const j = pat.pose(p);
      if (dy) {
        const mv = q => [q[0], q[1] + dy];
        for (const kk of ['an', 'kn', 'hip', 'sh', 'el', 'wr', 'nose', 'he', 'ft']) if (j[kk]) j[kk] = mv(j[kk]);
        if (j.R) for (const kk in j.R) j.R[kk] = mv(j.R[kk]);
        j.eq = (j.eq || []).map(e => { const o = Object.assign({}, e); for (const kk in o) if (Array.isArray(o[kk])) o[kk] = mv(o[kk]); return o; });
      }
      (j.eq || []).forEach(e => { e.floor = FLOOR + dy; });
      const ft = j.ft ? { he: j.he, ft: j.ft } : footOn(j.an, FLOOR + dy);
      const pts = new Array(33).fill(null).map(() => [j.nose[0], j.nose[1], 0.9]);
      const set = (k, q, v) => { pts[k] = [q[0] + rnd() * 0.6, q[1] + rnd() * 0.6, v]; };
      for (let k = 0; k < 11; k++) set(k, [j.nose[0] - 6 + (k % 3) * 4, j.nose[1] - 4 + (k % 2) * 6], 0.9);
      set(0, j.nose, 0.95);
      const S = SIDE;
      [['sh', j.sh], ['el', j.el], ['wr', j.wr], ['hip', j.hip], ['kn', j.kn], ['an', j.an], ['he', ft.he], ['ft', ft.ft]].forEach(([k, q]) => {
        set(S.L[k], q, 0.97);
        const qr = j.R && j.R[k] ? j.R[k] : (k === 'he' || k === 'ft') && j.R ? null : [q[0] - 5, q[1] - 2];
        set(S.R[k], qr || [q[0] - 5, q[1] - 2], j.R && j.R[k] ? 0.9 : 0.45);
      });
      for (let k = 17; k <= 22; k++) set(k, j.wr, 0.7);
      frames.push({ t: i * DT, lm: pts });
      eqs.push(j.eq || []);
    });
    return { key, W: pat.W || W, H: pat.H || H, dt: DT, floor: FLOOR + dy, frames, eqs, cues: pat.cues, tempo: pat.tempo };
  }

  // Sprzęt pod makietą: sztanga, hantla, drążek, siedzisko maszyny
  function drawEq(ctx, items, k, r) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    items.forEach(e => {
      if (e.t === 'stool') {
        ctx.strokeStyle = 'rgba(70,76,88,.95)'; ctx.lineWidth = 24 * k;
        ctx.beginPath(); ctx.moveTo((e.hip[0] - 34) * k, (e.hip[1] + 26) * k); ctx.lineTo((e.kn[0] - 30) * k, (e.kn[1] + 26) * k); ctx.stroke();
        ctx.lineWidth = 8 * k; ctx.strokeStyle = 'rgba(90,96,108,.9)';
        ctx.beginPath(); ctx.moveTo((e.hip[0] + 30) * k, (e.hip[1] + 36) * k); ctx.lineTo((e.hip[0] + 30) * k, e.floor * k); ctx.stroke();
        ctx.fillStyle = 'rgba(70,76,88,.95)'; ctx.beginPath(); ctx.arc((e.kn[0] - 26) * k, (e.kn[1] - 30) * k, 15 * k, 0, 7); ctx.fill();
      } else if (e.t === 'cable') {
        ctx.strokeStyle = 'rgba(160,168,182,.8)'; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.moveTo(e.a[0] * k, e.a[1] * k); ctx.lineTo(e.a[0] * k, 0); ctx.stroke();
        ctx.fillStyle = 'rgba(160,168,182,.95)'; ctx.beginPath(); ctx.arc(e.a[0] * k, e.a[1] * k, 11 * k, 0, 7); ctx.fill();
      } else if (e.t === 'bench') {
        ctx.fillStyle = 'rgba(70,76,88,.95)';
        ctx.fillRect(e.a[0] * k, e.a[1] * k, (e.b[0] - e.a[0]) * k, 22 * k);
        ctx.fillStyle = 'rgba(52,57,66,.95)';
        ctx.fillRect((e.a[0] + 14) * k, (e.a[1] + 22) * k, (e.b[0] - e.a[0] - 28) * k, (e.floor - e.a[1] - 22) * k);
      } else if (e.t === 'block' && e.a) {
        ctx.fillStyle = 'rgba(52,57,66,.95)';
        ctx.fillRect((e.a[0] - 70) * k, e.a[1] * k, 140 * k, (e.floor - e.a[1]) * k);
      } else if (e.t === 'bar') {
        ctx.fillStyle = 'rgba(70,76,88,.85)'; ctx.strokeStyle = 'rgba(160,168,182,.9)'; ctx.lineWidth = 3 * r;
        ctx.beginPath(); ctx.arc(e.a[0] * k, e.a[1] * k, e.r * k, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(160,168,182,.9)';
        ctx.beginPath(); ctx.arc(e.a[0] * k, e.a[1] * k, 6 * k, 0, 7); ctx.fill();
      } else if (e.t === 'db') {
        ctx.fillStyle = 'rgba(150,158,172,.95)';
        ctx.beginPath(); ctx.arc(e.a[0] * k, e.a[1] * k, 16 * k, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(70,76,88,1)';
        ctx.beginPath(); ctx.arc(e.a[0] * k, e.a[1] * k, 7 * k, 0, 7); ctx.fill();
      } else if (e.t === 'pull') {
        ctx.strokeStyle = 'rgba(160,168,182,.95)'; ctx.lineWidth = 8 * k;
        ctx.beginPath(); ctx.moveTo(e.a[0] * k, e.a[1] * k); ctx.lineTo(e.b[0] * k, e.b[1] * k); ctx.stroke();
        ctx.lineWidth = 6 * k; ctx.strokeStyle = 'rgba(90,96,108,.9)';
        ctx.beginPath(); ctx.moveTo(e.a[0] * k, e.a[1] * k); ctx.lineTo(e.a[0] * k, 0); ctx.moveTo(e.b[0] * k, e.b[1] * k); ctx.lineTo(e.b[0] * k, 0); ctx.stroke();
      } else if (e.t === 'seat') {
        ctx.strokeStyle = 'rgba(70,76,88,.95)'; ctx.lineWidth = 26 * k;
        const s0 = [e.hip[0] - 30, e.hip[1] + 26], s1 = [e.kn[0] - 6, e.kn[1] + 26];
        const back = [e.sh[0] - 26, e.sh[1] - 10];
        ctx.beginPath(); ctx.moveTo(back[0] * k, back[1] * k); ctx.lineTo(s0[0] * k, s0[1] * k); ctx.lineTo(s1[0] * k, s1[1] * k); ctx.stroke();
        ctx.lineWidth = 8 * k; ctx.strokeStyle = 'rgba(90,96,108,.9)';
        ctx.beginPath(); ctx.moveTo((s0[0] + 40) * k, (s0[1] + 10) * k); ctx.lineTo((s0[0] + 40) * k, e.floor * k); ctx.stroke();
      } else if (e.t === 'pad') {
        ctx.strokeStyle = 'rgba(90,96,108,.9)'; ctx.lineWidth = 7 * k;
        ctx.beginPath(); ctx.moveTo(e.arm[0] * k, e.arm[1] * k); ctx.lineTo(e.a[0] * k, e.a[1] * k); ctx.stroke();
        ctx.fillStyle = 'rgba(70,76,88,.95)';
        ctx.beginPath(); ctx.arc(e.a[0] * k, e.a[1] * k, 17 * k, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(160,168,182,.9)';
        ctx.beginPath(); ctx.arc(e.arm[0] * k, e.arm[1] * k, 7 * k, 0, 7); ctx.fill();
      }
    });
    ctx.restore();
  }

  // Makieta: grube, zaokrąglone segmenty ciała; strona dalsza ciemniejsza
  function drawBody(ctx, lm, k, r, sc) {
    sc = sc || 1;
    const S = SIDE;
    const Q = j => [lm[j][0] * k, lm[j][1] * k];
    const limb = (a, b, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w * k * sc; ctx.beginPath(); ctx.moveTo(...Q(a)); ctx.lineTo(...Q(b)); ctx.stroke(); };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const far = '#3a404b', near = '#5d6676';
    const sideLimbs = (s, col) => {
      limb(s.hip, s.kn, 34, col); limb(s.kn, s.an, 26, col); limb(s.an, s.ft, 14, col); limb(s.he, s.ft, 12, col);
    };
    const arms = (s, col) => { limb(s.sh, s.el, 22, col); limb(s.el, s.wr, 18, col); };
    sideLimbs(S.R, far); arms(S.R, far);
    // tułów jako szeroki pas od barku do biodra
    limb(S.L.sh, S.L.hip, 52, near);
    limb(0, S.L.sh, 16, near);
    sideLimbs(S.L, near);
    const nose = Q(0), sh = Q(S.L.sh);
    const hc = [nose[0] - (nose[0] - sh[0]) * 0.2, nose[1] - 6 * k * sc];
    ctx.fillStyle = near; ctx.beginPath(); ctx.arc(hc[0], hc[1], 34 * k * sc, 0, 7); ctx.fill();
    arms(S.L, '#6c7587');
    ctx.restore();
  }

  const api = { setDL: v => { DL = v; DLb = null; }, build, drawEq, drawBody, keys: Object.keys(P) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FormaWzorce = api;
})(this);
