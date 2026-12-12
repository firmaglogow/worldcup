/* Rdzeń analizy: z punktów sylwetki (33 na klatkę) liczy powtórzenia, tempo, kąty i ocenę. */
(function (root) {
  'use strict';
  const SIDE = {
    L: { sh: 11, el: 13, wr: 15, hip: 23, kn: 25, an: 27, he: 29, ft: 31 },
    R: { sh: 12, el: 14, wr: 16, hip: 24, kn: 26, an: 28, he: 30, ft: 32 }
  };
  const EDGES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32], [0, 11], [0, 12]];
  const deg = r => r * 180 / Math.PI;
  const f1 = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
  const f2 = x => x.toFixed(2).replace('.', ',');
  const r0 = x => String(Math.round(x));

  function ang(a, b, c) {
    const ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1];
    const d = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    if (!d) return NaN;
    return deg(Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / d))));
  }
  // kąt odcinka a→b od pionu w górę (0 = b dokładnie nad a)
  const fromUp = (a, b) => deg(Math.atan2(Math.abs(b[0] - a[0]), a[1] - b[1]));
  // kąt odcinka a→b od pionu w dół (0 = b dokładnie pod a)
  const fromDown = (a, b) => deg(Math.atan2(Math.abs(b[0] - a[0]), b[1] - a[1]));
  function pct(arr, p) {
    const s = arr.filter(Number.isFinite).sort((a, b) => a - b);
    if (!s.length) return NaN;
    return s[Math.min(s.length - 1, Math.max(0, Math.round((p / 100) * (s.length - 1))))];
  }

  // Ćwiczenia: sygnał do liczenia powtórzeń, kierunek "wysiłku", punkt do prędkości, kryteria
  const heels = R => {
    if (R.avg('footVis') < 0.5) return { label: 'Pięty na ziemi', val: 'nie widać stóp', ok: true, pen: 0, na: true, tip: '' };
    const up = R.maxOf(i => R.at('heelY', i)) - Math.max(R.at('heelY', R.i0), R.at('heelY', R.i1));
    return { label: 'Pięty na ziemi', val: f1(Math.max(0, up)) + ' cm', ok: up <= 3, pen: 10, tip: 'Nie odrywaj pięt: ciężar na środku stopy i pięcie.' };
  };
  const tempo = (min, tip, label) => R => ({ label: label || 'Tempo opuszczania', val: f1(R.ecc) + ' s', ok: R.ecc >= min, pen: 10, tip });
  const EX = {
    squat: {
      name: 'Przysiad', view: 'Nagraj z boku.', zones: [[0,100],[160,180]], feat: 'knee', dir: -1, track: 'hipY', conc: false,
      ph: ['w dół', 'na dole', 'w górę'], key: ['hip', 'kn', 'an'], keyName: 'Kąt w kolanie', unit: '°', minAmp: 30, travelName: 'Ruch bioder',
      checks: [
        R => ({ label: 'Głębokość', val: r0(R.min('knee')) + '° w kolanie', ok: R.min('knee') <= 100, pen: 25, tip: 'Zejdź niżej: biodro co najmniej do wysokości kolana (kąt w kolanie do 100°).' }),
        R => ({ label: 'Wyprost na górze', val: r0(R.restMax('knee')) + '°', ok: R.restMax('knee') >= 160, pen: 10, tip: 'Na górze wyprostuj kolana do końca.' }),
        R => ({ label: 'Pochylenie tułowia', val: r0(R.max('lean')) + '° od pionu', ok: R.max('lean') <= 50, pen: 15, tip: 'Trzymaj klatkę wyżej: tułów pochyla się o ponad 50°.' }),
        heels,
        tempo(1.0, 'Schodź wolniej: około 1,5–2 s w dół.')
      ]
    },
    pullup: {
      plumb: true, name: 'Podciąganie', view: 'Nagraj z tyłu lub z przodu.', zones: [[155,180]], feat: 'shY', dir: 1, track: 'shY', conc: true,
      ph: ['w górę', 'na górze', 'w dół'], key: ['sh', 'el', 'wr'], keyName: 'Kąt w łokciu', unit: ' cm', minAmp: 12, travelName: 'Ruch barków',
      checks: [
        R => ({ label: 'Pełny zwis na dole', val: r0(R.restMax('elb')) + '° w łokciu', ok: R.restMax('elb') >= 155, pen: 20, tip: 'Na dole wyprostuj ręce do pełnego zwisu.' }),
        R => { const d = R.at('noseY', R.ip) - R.at('wrY', R.ip); return { label: 'Broda nad drążkiem', val: (d >= 0 ? '+' : '') + r0(d) + ' cm', ok: d >= -3, pen: 25, tip: 'Ciągnij wyżej: broda ponad drążek.' }; },
        R => ({ label: 'Bez bujania', val: f1(R.range('hipMX')) + ' cm', ok: R.range('hipMX') <= 10, pen: 15, tip: 'Napnij brzuch i pośladki, żeby ciało się nie bujało.' }),
        tempo(1.0, 'Opuszczaj się wolniej: około 1,5–2 s.')
      ]
    },
    pushup: {
      name: 'Pompki', view: 'Nagraj z boku.', zones: [[0,95],[155,180]], feat: 'elb', dir: -1, track: 'shY', conc: false,
      ph: ['w dół', 'na dole', 'w górę'], key: ['sh', 'el', 'wr'], keyName: 'Kąt w łokciu', unit: '°', minAmp: 30, travelName: 'Ruch barków',
      checks: [
        R => ({ label: 'Głębokość', val: r0(R.min('elb')) + '° w łokciu', ok: R.min('elb') <= 95, pen: 25, tip: 'Schodź niżej: łokcie przynajmniej do 90°.' }),
        R => ({ label: 'Wyprost na górze', val: r0(R.restMax('elb')) + '°', ok: R.restMax('elb') >= 155, pen: 10, tip: 'Na górze wyprostuj ręce do końca.' }),
        R => ({ label: 'Ciało w linii', val: r0(R.min('line')) + '°', ok: R.min('line') >= 160, pen: 20, tip: 'Trzymaj ciało w jednej linii: biodra opadają albo uciekają w górę.' }),
        tempo(1.0, 'Opuszczaj się wolniej: około 1,5–2 s.')
      ]
    },
    curl: {
      name: 'Uginanie ramion', view: 'Nagraj z boku.', zones: [[0,65],[145,180]], feat: 'elb', dir: -1, track: 'wrY', conc: true,
      ph: ['w górę', 'na górze', 'w dół'], key: ['sh', 'el', 'wr'], keyName: 'Kąt w łokciu', unit: '°', minAmp: 40, travelName: 'Ruch ciężaru',
      checks: [
        R => ({ label: 'Pełny wyprost na dole', val: r0(R.restMax('elb')) + '°', ok: R.restMax('elb') >= 145, pen: 15, tip: 'Na dole wyprostuj rękę prawie do końca.' }),
        R => ({ label: 'Pełne ugięcie', val: r0(R.min('elb')) + '°', ok: R.min('elb') <= 65, pen: 15, tip: 'Podnoś wyżej, do pełnego ugięcia.' }),
        R => ({ label: 'Łokieć przy tułowiu', val: r0(R.max('arm')) + '° od pionu', ok: R.max('arm') <= 25, pen: 15, tip: 'Łokieć ucieka do przodu: trzymaj go przy boku.' }),
        R => ({ label: 'Bez bujania tułowiem', val: f1(R.range('shX')) + ' cm', ok: R.range('shX') <= 8, pen: 15, tip: 'Nie bujaj tułowiem: zmniejsz ciężar.' }),
        tempo(1.2, 'Opuszczaj wolniej: około 2 s.')
      ]
    },
    press: {
      plumb: true, name: 'Wyciskanie nad głowę', view: 'Nagraj z boku.', zones: [[160,180]], feat: 'wrRel', dir: 1, track: 'wrY', conc: true,
      ph: ['w górę', 'na górze', 'w dół'], key: ['sh', 'el', 'wr'], keyName: 'Kąt w łokciu', unit: ' cm', minAmp: 20, travelName: 'Ruch ciężaru',
      checks: [
        R => ({ label: 'Wyprost nad głową', val: r0(R.peakMax('elb')) + '°', ok: R.peakMax('elb') >= 160, pen: 15, tip: 'Dociśnij do pełnego wyprostu łokci nad głową.' }),
        R => { const d = Math.abs(R.at('wrX', R.ip) - R.at('shX', R.ip)); return { label: 'Ciężar nad barkiem', val: f1(d) + ' cm', ok: d <= 10, pen: 10, tip: 'Na górze ciężar ma być nad barkiem, nie przed nim.' }; },
        R => ({ label: 'Bez odchylania', val: r0(R.max('lean')) + '° od pionu', ok: R.max('lean') <= 15, pen: 15, tip: 'Nie odchylaj się do tyłu: napnij brzuch i pośladki.' }),
        R => ({ label: 'Opuszczanie do barków', val: r0(R.restMin('wrRel')) + ' cm', ok: R.restMin('wrRel') <= 8, pen: 10, tip: 'Opuszczaj ciężar do wysokości barków.' }),
        tempo(1.0, 'Opuszczaj wolniej: około 1,5–2 s.')
      ]
    },
    deadlift: {
      plumb: true, name: 'Martwy ciąg', view: 'Nagraj z boku.', zones: [[165,180]], feat: 'hip', dir: 1, track: 'wrY', conc: true,
      ph: ['w górę', 'na górze', 'w dół'], key: ['sh', 'hip', 'kn'], keyName: 'Kąt w biodrze', unit: '°', minAmp: 30, travelName: 'Ruch ciężaru',
      checks: [
        R => ({ label: 'Wyprost bioder', val: r0(R.peakMax('hip')) + '°', ok: R.peakMax('hip') >= 165, pen: 15, tip: 'Na górze dokończ wyprost bioder.' }),
        R => { const d = R.maxOf(i => Math.abs(R.at('wrX', i) - R.at('ftX', i))); return { label: 'Ciężar blisko nóg', val: f1(d) + ' cm', ok: d <= 12, pen: 15, tip: 'Prowadź ciężar blisko nóg, nad środkiem stopy.' }; },
        R => { const k = R.hipLead(); return { label: 'Biodra razem z barkami', val: k.toFixed(1).replace('.', ',') + '×', ok: k <= 1.6, pen: 15, tip: 'Biodra uciekają w górę szybciej niż barki: wypychaj podłogę nogami.' }; },
        tempo(0.8, 'Kontroluj opuszczanie, nie rzucaj ciężaru.')
      ]
    },
    legext: {
      name: 'Prostowanie nóg', view: 'Maszyna, nagraj z boku.', zones: [[0,100],[155,180]], feat: 'knee', dir: 1, track: 'anY', conc: true,
      ph: ['w górę', 'na górze', 'w dół'], key: ['hip', 'kn', 'an'], keyName: 'Kąt w kolanie', unit: '°', minAmp: 30, travelName: 'Ruch stopy',
      checks: [
        R => ({ label: 'Pełny wyprost', val: r0(R.peakMax('knee')) + '° w kolanie', ok: R.peakMax('knee') >= 155, pen: 20, tip: 'Dociskaj do pełnego wyprostu kolan na górze.' }),
        R => ({ label: 'Pełny zakres w dół', val: r0(R.restMin('knee')) + '°', ok: R.restMin('knee') <= 100, pen: 10, tip: 'Opuszczaj do końca: kolano zgięte co najmniej do 90–100°.' }),
        R => ({ label: 'Zatrzymanie na górze', val: f1(R.pause) + ' s', ok: R.pause >= 0.3, pen: 5, tip: 'Zatrzymaj nogi na górze na ułamek sekundy, bez odbijania.' }),
        R => ({ label: 'Plecy przy oparciu', val: r0(R.range('lean')) + '°', ok: R.range('lean') <= 10, pen: 10, tip: 'Nie odrywaj pleców od oparcia i nie bujaj tułowiem.' }),
        tempo(1.2, 'Opuszczaj wolniej: około 2 s.')
      ]
    },
    hipthrust: {
      name: 'Hip thrust', view: 'Nagraj z boku, ławka i stopy w kadrze.', zones: [[170,180]], feat: 'hip', dir: 1, track: 'hipY', conc: true,
      ph: ['w górę', 'na górze', 'w dół'], key: ['sh', 'hip', 'kn'], keyName: 'Kąt w biodrze', unit: '°', minAmp: 30, travelName: 'Ruch bioder',
      checks: [
        R => ({ label: 'Pełny wyprost bioder', val: r0(R.peakMax('hip')) + '°', ok: R.peakMax('hip') >= 168, pen: 20, tip: 'Na górze dociśnij biodra do końca: barki, biodra i kolana w jednej linii.' }),
        R => { const k = R.at('knee', R.ip); return { label: 'Kolano około 90° na górze', val: r0(k) + '°', ok: k >= 75 && k <= 110, pen: 10, tip: k < 75 ? 'Odsuń stopy dalej: na górze piszczele mają stać pionowo.' : 'Przysuń stopy bliżej pośladków: na górze piszczele mają stać pionowo.' }; },
        R => ({ label: 'Zatrzymanie na górze', val: f1(R.pause) + ' s', ok: R.pause >= 0.4, pen: 10, tip: 'Zatrzymaj biodra na górze na sekundę i mocno ściśnij pośladki.' }),
        R => ({ label: 'Barki w miejscu na ławce', val: f1(R.range('shX')) + ' cm', ok: R.range('shX') <= 10, pen: 10, tip: 'Barki mają leżeć w jednym miejscu na ławce: nie zsuwaj się po niej.' }),
        tempo(1.0, 'Opuszczaj biodra wolniej: około 2 s.')
      ]
    },
    bench: {
      name: 'Wyciskanie leżąc', view: 'Nagraj z boku, na wysokości ławki.', zones: [[0,95],[155,180]], feat: 'elb', dir: -1, track: 'wrY', conc: false,
      ph: ['w dół', 'na dole', 'w górę'], key: ['sh', 'el', 'wr'], keyName: 'Kąt w łokciu', unit: '°', minAmp: 30, travelName: 'Ruch sztangi',
      checks: [
        R => ({ label: 'Głębokość', val: r0(R.min('elb')) + '° w łokciu', ok: R.min('elb') <= 95, pen: 25, tip: 'Opuszczaj sztangę do klatki: łokcie co najmniej do 90°.' }),
        R => ({ label: 'Wyprost na górze', val: r0(R.restMax('elb')) + '°', ok: R.restMax('elb') >= 155, pen: 10, tip: 'Na górze wyprostuj ręce do końca.' }),
        R => { const d = Math.abs(R.at('wrX', R.ip) - R.at('elX', R.ip)); return { label: 'Nadgarstek nad łokciem', val: f1(d) + ' cm', ok: d <= 8, pen: 10, tip: 'Na dole przedramię ma stać pionowo: nadgarstek dokładnie nad łokciem.' }; },
        tempo(1.0, 'Opuszczaj sztangę wolniej: około 2 s.')
      ]
    },
    lunge: {
      name: 'Wykroki', view: 'Nagraj z boku.', frontLeg: true, zones: [[0,100],[150,180]], feat: 'knee', dir: -1, track: 'hipY', conc: false,
      ph: ['w dół', 'na dole', 'w górę'], key: ['hip', 'kn', 'an'], keyName: 'Kąt w kolanie (noga z przodu)', unit: '°', minAmp: 30, travelName: 'Ruch bioder',
      checks: [
        R => ({ label: 'Głębokość', val: r0(R.min('knee')) + '° w kolanie', ok: R.min('knee') <= 100, pen: 25, tip: 'Schodź niżej: kolano nogi z przodu do około 90°.' }),
        R => ({ label: 'Wyprost na górze', val: r0(R.restMax('knee')) + '°', ok: R.restMax('knee') >= 150, pen: 10, tip: 'Na górze wyprostuj nogę z przodu prawie do końca.' }),
        R => ({ label: 'Tułów pionowo', val: r0(R.max('lean')) + '° od pionu', ok: R.max('lean') <= 30, pen: 15, tip: 'Trzymaj tułów pionowo, nie kładź się nad kolanem.' }),
        heels,
        tempo(1.0, 'Schodź wolniej: około 1,5–2 s w dół.')
      ]
    },
    bulgarian: {
      name: 'Przysiad bułgarski', view: 'Nagraj z boku, z ławką w kadrze.', frontLeg: true, zones: [[0,100],[150,180]], feat: 'knee', dir: -1, track: 'hipY', conc: false,
      ph: ['w dół', 'na dole', 'w górę'], key: ['hip', 'kn', 'an'], keyName: 'Kąt w kolanie (noga z przodu)', unit: '°', minAmp: 30, travelName: 'Ruch bioder',
      checks: [
        R => ({ label: 'Głębokość', val: r0(R.min('knee')) + '° w kolanie', ok: R.min('knee') <= 100, pen: 25, tip: 'Schodź niżej: udo nogi z przodu do poziomu.' }),
        R => ({ label: 'Wyprost na górze', val: r0(R.restMax('knee')) + '°', ok: R.restMax('knee') >= 150, pen: 10, tip: 'Na górze wyprostuj nogę z przodu prawie do końca.' }),
        R => ({ label: 'Pochylenie tułowia', val: r0(R.max('lean')) + '° od pionu', ok: R.max('lean') <= 40, pen: 15, tip: 'Mniej pochylaj tułów: klatka do przodu, nie w dół.' }),
        heels,
        tempo(1.0, 'Schodź wolniej: około 2 s w dół.')
      ]
    },
    pulldown: {
      name: 'Ściąganie drążka', view: 'Nagraj z boku lub z tyłu.', zones: [[150,180]], feat: 'wrRel', dir: -1, track: 'wrY', conc: true,
      ph: ['w dół', 'na dole', 'w górę'], key: ['sh', 'el', 'wr'], keyName: 'Kąt w łokciu', unit: ' cm', minAmp: 20, travelName: 'Ruch drążka',
      checks: [
        R => ({ label: 'Pełne rozciągnięcie na górze', val: r0(R.restMax('elb')) + '° w łokciu', ok: R.restMax('elb') >= 150, pen: 15, tip: 'Na górze wyprostuj ręce do pełnego rozciągnięcia.' }),
        R => { const d = R.at('wrRel', R.ip); return { label: 'Drążek do klatki', val: r0(d) + ' cm nad barkiem', ok: d <= 8, pen: 20, tip: 'Ściągaj niżej: drążek do górnej części klatki.' }; },
        R => ({ label: 'Bez bujania tułowiem', val: r0(R.range('lean')) + '°', ok: R.range('lean') <= 20, pen: 15, tip: 'Nie bujaj tułowiem: lekko odchylony i nieruchomy.' }),
        tempo(1.2, 'Puszczaj drążek w górę wolniej: około 2 s.', 'Tempo powrotu')
      ]
    },
    row: {
      plumb: true, name: 'Wiosłowanie', view: 'Nagraj z boku.', zones: [[0,95],[145,180]], feat: 'elb', dir: -1, track: 'wrY', conc: true,
      ph: ['w górę', 'na górze', 'w dół'], key: ['sh', 'el', 'wr'], keyName: 'Kąt w łokciu', unit: '°', minAmp: 30, travelName: 'Ruch ciężaru',
      checks: [
        R => ({ label: 'Zakres przyciągania', val: r0(R.min('elb')) + '°', ok: R.min('elb') <= 95, pen: 20, tip: 'Przyciągaj wyżej: łokieć za linię pleców.' }),
        R => ({ label: 'Pełne rozciągnięcie', val: r0(R.restMax('elb')) + '°', ok: R.restMax('elb') >= 145, pen: 10, tip: 'Na dole wyprostuj rękę do pełnego rozciągnięcia.' }),
        R => ({ label: 'Stabilny tułów', val: r0(R.range('lean')) + '°', ok: R.range('lean') <= 15, pen: 15, tip: 'Nie szarp tułowiem: plecy mają stać w miejscu.' }),
        tempo(1.2, 'Opuszczaj wolniej: około 2 s.')
      ]
    }
  };
  const FEAT_NAME = { knee: 'Kąt w kolanie (°)', elb: 'Kąt w łokciu (°)', hip: 'Kąt w biodrze (°)', shY: 'Wysokość barków (cm)', wrRel: 'Dłonie nad barkami (cm)' };

  // 1. Uzupełnij brakujące klatki i wygładź
  function prep(frames, dt) {
    const n = frames.length;
    const found = frames.filter(f => f.lm).length;
    if (found < Math.max(5, n * 0.4)) throw new Error('nobody');
    const out = frames.map(f => (f.lm ? f.lm.map(p => p.slice()) : null));
    let prev = -1;
    for (let i = 0; i < n; i++) {
      if (!out[i]) continue;
      if (prev < 0) { for (let j = 0; j < i; j++) out[j] = out[i].map(p => [p[0], p[1], p[2] * 0.5]); }
      else if (i - prev > 1) {
        for (let j = prev + 1; j < i; j++) {
          const w = (j - prev) / (i - prev);
          out[j] = out[prev].map((p, k) => [p[0] + (out[i][k][0] - p[0]) * w, p[1] + (out[i][k][1] - p[1]) * w, Math.min(p[2], out[i][k][2]) * 0.5]);
        }
      }
      prev = i;
    }
    for (let j = prev + 1; j < n; j++) out[j] = out[prev].map(p => [p[0], p[1], p[2] * 0.5]);
    const r = Math.max(1, Math.round(0.1 / dt));
    return out.map((lm, i) => lm.map((p, k) => {
      let sx = 0, sy = 0, c = 0;
      for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) { sx += out[j][k][0]; sy += out[j][k][1]; c++; }
      return [sx / c, sy / c, p[2]];
    }));
  }

  function pickSide(lm) {
    const sum = S => lm.reduce((a, f) => a + Object.values(S).reduce((b, k) => b + (f[k][2] || 0), 0), 0);
    return sum(SIDE.L) >= sum(SIDE.R) ? 'L' : 'R';
  }

  // 2. Skala: udo + podudzie + tułów ≈ 77,9% wzrostu (proporcje antropometryczne)
  function calib(lm, S, heightCm, cmPerPx) {
    const seg = (a, b) => lm.map(f => Math.hypot(f[S[a]][0] - f[S[b]][0], f[S[a]][1] - f[S[b]][1]));
    const px = pct(seg('hip', 'kn'), 90) + pct(seg('kn', 'an'), 90) + pct(seg('sh', 'hip'), 90);
    if (cmPerPx > 0) return { cmPerPx, bodyPx: px / 0.779, src: 'ref', heightEq: cmPerPx * px / 0.779 };
    return { cmPerPx: (heightCm * 0.779) / px, bodyPx: px / 0.779, src: 'height' };
  }

  function features(f, S, c) {
    const P = k => f[S[k]];
    const sh = P('sh'), hip = P('hip');
    return {
      knee: ang(hip, P('kn'), P('an')), hip: ang(sh, hip, P('kn')), elb: ang(sh, P('el'), P('wr')),
      line: ang(sh, hip, P('an')), lean: fromUp(hip, sh), arm: fromDown(sh, P('el')),
      sho: ang(hip, sh, P('el')), body: fromUp(P('an'), sh),
      shY: -sh[1] * c, hipY: -hip[1] * c, anY: -P('an')[1] * c, wrY: -P('wr')[1] * c, noseY: -f[0][1] * c,
      wrRel: (sh[1] - P('wr')[1]) * c,
      shX: sh[0] * c, hipX: hip[0] * c, wrX: P('wr')[0] * c, elX: P('el')[0] * c, anX: P('an')[0] * c, ftX: ((P('an')[0] + P('ft')[0]) / 2) * c,
      hipMX: ((f[23][0] + f[24][0]) / 2) * c,
      heelY: -P('he')[1] * c, footVis: Math.min(P('he')[2], P('ft')[2]),
      kneeOver: (P('kn')[0] - P('ft')[0]) * Math.sign(P('ft')[0] - P('he')[0] || 1) * c
    };
  }

  // 3. Powtórzenia: histereza na znormalizowanym sygnale (0 = spoczynek, 1 = szczyt ruchu)
  function findReps(u, thr = 0.3) {
    // zygzak: kolejne dołki i szczyty, każdy potwierdzony zmianą o co najmniej thr zakresu ruchu
    const ext = [];
    let hiI = 0, loI = 0, dir = 0;
    for (let i = 1; i < u.length; i++) {
      if (u[i] >= u[hiI]) hiI = i;
      if (u[i] <= u[loI]) loI = i;
      if (dir <= 0 && u[i] - u[loI] >= thr) { ext.push({ i: loI, max: false }); dir = 1; hiI = i; }
      else if (dir >= 0 && u[hiI] - u[i] >= thr) { ext.push({ i: hiI, max: true }); dir = -1; loI = i; }
    }
    // ostatnie powtórzenie ucięte końcem filmu: licz, jeśli opuszczanie zaszło już daleko
    if (dir === -1 && ext.length && u[ext[ext.length - 1].i] - u[loI] >= 0.4) ext.push({ i: loI, max: false });
    const reps = [];
    for (let k = 1; k < ext.length - 1; k++) {
      if (ext[k].max && !ext[k - 1].max && !ext[k + 1].max) reps.push({ i0: ext[k - 1].i, ip: ext[k].i, i1: ext[k + 1].i });
    }
    return reps;
  }

  function analyze(frames, opt) {
    const ex = EX[opt.ex], dt = opt.dt;
    const lm = prep(frames, dt);
    let side = pickSide(lm);
    if (ex.frontLeg) {
      let deep = 0; lm.forEach((f, i) => { if (f[23][1] + f[24][1] > lm[deep][23][1] + lm[deep][24][1]) deep = i; });
      const shin = S => fromUp(lm[deep][S.an], lm[deep][S.kn]);
      const vis = S => pct(frames.filter(f => f.lm).map(f => Math.min(f.lm[S.kn][2], f.lm[S.an][2])), 50);
      if (vis(SIDE.L) >= 0.3 && vis(SIDE.R) >= 0.3) side = shin(SIDE.L) <= shin(SIDE.R) ? 'L' : 'R';
    }
    const S = SIDE[side];
    const cal = calib(lm, S, opt.height, opt.cmPerPx);
    const F = lm.map(f => features(f, S, cal.cmPerPx));
    const n = F.length;
    const col = k => F.map(f => f[k]);
    const sig = col(ex.feat);
    const tr = col(ex.track);
    const vel = tr.map((_, i) => {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      return b > a ? ((tr[b] - tr[a]) / ((b - a) * dt)) / 100 : 0;
    });
    const u0 = sig.map(v => v * ex.dir);
    const lo = pct(u0, 3), hi = pct(u0, 97), amp = hi - lo;
    const u = u0.map(v => (amp > 0 ? (v - lo) / amp : 0));
    let reps = amp >= ex.minAmp ? findReps(u) : [];

    reps = reps.map((r, idx) => {
      const firstAt = (a, b, test) => { for (let i = a; i <= b; i++) if (test(u[i])) return i; return b; };
      const lastAt = (a, b, test) => { for (let i = b; i >= a; i--) if (test(u[i])) return i; return a; };
      const base0 = u[r.i0], base1 = u[r.i1], top = u[r.ip];
      const tA = lastAt(r.i0, r.ip, v => v <= base0 + (top - base0) * 0.05);
      const tB = firstAt(tA, r.ip, v => v >= base0 + (top - base0) * 0.95);
      const tC = lastAt(r.ip, r.i1, v => v >= base1 + (top - base1) * 0.95);
      const tD = firstAt(tC, r.i1, v => v <= base1 + (top - base1) * 0.05);
      const toPeak = (tB - tA) * dt, pause = Math.max(0, (tC - tB) * dt), fromPeak = (tD - tC) * dt;
      const conc = ex.conc ? toPeak : fromPeak, ecc = ex.conc ? fromPeak : toPeak;
      const cw = ex.conc ? [tA, tB] : [tC, tD];
      const rng = (k, a = r.i0, b = r.i1) => { const s = col(k).slice(a, b + 1); return s; };
      const R = {
        i0: r.i0, ip: r.ip, i1: r.i1, ecc, conc, pause,
        at: (k, i) => F[i][k],
        min: k => Math.min(...rng(k)), max: k => Math.max(...rng(k)), avg: k => { const v = rng(k); return v.reduce((a, b) => a + b, 0) / v.length; },
        range: k => { const s = rng(k); return Math.max(...s) - Math.min(...s); },
        restMax: k => Math.max(...rng(k, r.i0, tA), ...rng(k, tD, r.i1)),
        restMin: k => Math.min(...rng(k, r.i0, tA), ...rng(k, tD, r.i1)),
        peakMax: k => Math.max(...rng(k, tB, tC)),
        maxOf: fn => { let m = -Infinity; for (let i = r.i0; i <= r.i1; i++) m = Math.max(m, fn(i)); return m; },
        hipLead: () => {
          const a = cw[0], b = Math.max(a + 1, Math.round(cw[0] + (cw[1] - cw[0]) * 0.35));
          const dh = F[b].hipY - F[a].hipY, ds = F[b].shY - F[a].shY;
          return ds > 0.5 ? Math.max(0, dh / ds) : dh > 2 ? 3 : 1;
        }
      };
      const checks = ex.checks.map(c => { const o = c(R); return Object.assign(o, { ok: !!o.ok }); });
      const score = Math.max(0, 100 - checks.reduce((a, c) => a + (c.ok ? 0 : c.pen), 0));
      let vmax = 0;
      for (let i = cw[0]; i <= cw[1]; i++) vmax = Math.max(vmax, Math.abs(vel[i]));
      const travel = Math.max(...tr.slice(r.i0, r.i1 + 1)) - Math.min(...tr.slice(r.i0, r.i1 + 1));
      // odchylenie toru: jak daleko w bok od linii pionu ucieka śledzony punkt
      const tx = col({ hipY: 'hipX', shY: 'shX', wrY: 'wrX', anY: 'anX' }[ex.track]).slice(r.i0, r.i1 + 1);
      const drift = Math.max(...tx) - Math.min(...tx);
      const kf = { kn: 'knee', hip: 'hip', el: 'elb' }[ex.key[1]];
      const kv = col(kf).slice(r.i0, r.i1 + 1);
      const angMin = Math.min(...kv), angMax = Math.max(...kv);
      return { angMin, angMax, n: idx + 1, i0: r.i0, ip: r.ip, i1: r.i1, tA, tB, tC, tD, toPeak, pause, fromPeak, conc, ecc, vmax, travel, drift, checks, score };
    });

    const score = reps.length ? Math.round(reps.reduce((a, r) => a + r.score, 0) / reps.length) : 0;
    const flags = {};
    reps.forEach(r => r.checks.forEach(c => { if (!c.ok) { flags[c.tip] = (flags[c.tip] || 0) + c.pen; } }));
    const tips = Object.entries(flags).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    const fatigue = reps.length >= 3 && reps[0].vmax > 0 ? reps[reps.length - 1].vmax / reps[0].vmax - 1 : null;
    // powtarzalność: na ile powtórzenia są do siebie podobne zakresem i czasem trwania
    let consistency = null;
    if (reps.length >= 3) {
      const cv = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return m > 0 ? Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / a.length) / m : 0; };
      const c = (cv(reps.map(r => r.travel)) + cv(reps.map(r => r.conc + r.ecc + r.pause))) / 2;
      consistency = Math.max(0, Math.min(100, Math.round(100 - 200 * c)));
    }
    let sym = null;
    const shW = pct(lm.map(f => Math.abs(f[11][0] - f[12][0])), 50);
    if (reps.length && shW > 0.15 * cal.bodyPx && visOf(frames, [11, 12, 23, 24]) >= 0.6) {
      const tilt = (f, a, b) => deg(Math.atan2(f[a][1] - f[b][1], Math.abs(f[a][0] - f[b][0]) || 1));
      const A = (f, S2, k) => (k === 'elb' ? ang(f[S2.sh], f[S2.el], f[S2.wr]) : ang(f[S2.hip], f[S2.kn], f[S2.an]));
      const mean = fn => reps.reduce((a, r) => a + fn(lm[r.ip]), 0) / reps.length;
      const legsOk = visOf(frames, [25, 26, 27, 28]) >= 0.6;
      sym = {
        shTilt: mean(f => tilt(f, 11, 12)), hipTilt: mean(f => tilt(f, 23, 24)),
        elbDiff: mean(f => A(f, SIDE.L, 'elb') - A(f, SIDE.R, 'elb')),
        kneeDiff: legsOk ? mean(f => A(f, SIDE.L, 'knee') - A(f, SIDE.R, 'knee')) : null
      };
    }
    const legEx = ex.key[1] === 'kn';
    if (sym && legEx && visOf(frames, [23, 24, 25, 26, 27, 28]) >= 0.6) {
      // kolano względem linii biodro–kostka, dodatnio = do środka
      const kin = (f, S2) => {
        const h = f[S2.hip], a = f[S2.an], k = f[S2.kn], mid = (f[23][0] + f[24][0]) / 2;
        const u = (k[1] - h[1]) / ((a[1] - h[1]) || 1), xl = h[0] + (a[0] - h[0]) * u;
        return (k[0] - xl) * Math.sign(mid - xl || 1) * cal.cmPerPx;
      };
      const mean = fn => reps.reduce((a, r) => a + fn(lm[r.ip]), 0) / reps.length;
      sym.kneeInL = mean(f => kin(f, SIDE.L)); sym.kneeInR = mean(f => kin(f, SIDE.R));
    }
    let d3 = null;
    const wi = frames.map((f, i) => (f.w ? i : -1)).filter(i => i >= 0);
    if (reps.length && wi.length >= frames.length * 0.5) {
      const W = i => { let b = wi[0]; for (const j of wi) if (Math.abs(j - i) < Math.abs(b - i)) b = j; return frames[b].w; };
      const a3 = (a, b, c) => { const u = [0, 1, 2].map(q => a[q] - b[q]), v = [0, 1, 2].map(q => c[q] - b[q]); const d = Math.hypot(...u) * Math.hypot(...v); return d ? deg(Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / d)))) : NaN; };
      const views = wi.map(i => { const w = frames[i].w; return deg(Math.atan2(Math.abs(w[11][2] - w[12][2]), Math.abs(w[11][0] - w[12][0]))); });
      const kj = ex.key.map(k => S[k]), kf = { kn: 'knee', hip: 'hip', el: 'elb' }[ex.key[1]];
      const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
      d3 = {
        view: pct(views, 50),
        k2: avg(reps.map(r => F[r.ip][kf])),
        k3: avg(reps.map(r => { const w = W(r.ip); return a3(w[kj[0]], w[kj[1]], w[kj[2]]); })),
        kneeRatio: opt.ex === 'squat' ? avg(reps.map(r => { const w = W(r.ip), hz = (p, q) => Math.hypot(w[p][0] - w[q][0], w[p][2] - w[q][2]); return hz(25, 26) / (hz(27, 28) || 1); })) : null
      };
    }
    const keyVis = visOf(frames, ex.key.map(k => S[k]));
    const warn = keyVis < 0.5 ? 'Kluczowe stawy są słabo widoczne na nagraniu, więc wyniki mogą być niedokładne. Nagraj tak, żeby całe ciało było w kadrze.' : '';
    return { ex: opt.ex, side, cal, warn, F, lm, sig, vel, u, reps, score, tips, fatigue, consistency, sym, d3, dt, n, amp };
  }

  // mediana widoczności wskazanych punktów w klatkach, gdzie wykryto sylwetkę
  function visOf(frames, ids) {
    return pct(frames.filter(f => f.lm).map(f => Math.min(...ids.map(k => f.lm[k][2]))), 50);
  }

  // Rozpoznanie ćwiczenia z samego ruchu
  function detect(frames, dt, height, cmPerPx) {
    const lm = prep(frames, dt), S = SIDE[pickSide(lm)];
    const cal = calib(lm, S, height, cmPerPx);
    const F = lm.map(f => features(f, S, cal.cmPerPx));
    const col = k => F.map(f => f[k]);
    const rng = k => pct(col(k), 95) - pct(col(k), 5);
    const r = { knee: rng('knee'), hip: rng('hip'), elb: rng('elb'), shY: rng('shY'), wrY: rng('wrY'), wrRel: rng('wrRel') };
    const lean = pct(col('lean'), 50), body = pct(col('body'), 50);
    const handsUp = F.filter(f => f.wrY > f.noseY).length / F.length;
    const legVis = visOf(frames, [S.kn, S.an]);
    const legs = legVis >= 0.6;
    const kneeMed = pct(col('knee'), 50);
    const stance = pct(lm.map(f => Math.abs(f[27][0] - f[28][0]) * cal.cmPerPx), 50), elev = pct(lm.map(f => Math.abs(f[27][1] - f[28][1]) * cal.cmPerPx), 50);
    if (lean > 60 && r.elb >= 40 && r.shY < 8 && r.hip < 30) return { ex: 'bench', why: 'leżysz, barki w miejscu, pracują łokcie' };
    if (legs && body > 55 && r.elb >= 25 && r.shY >= 8) return { ex: 'pushup', why: 'ciało w poziomie, pracują łokcie' };
    if (handsUp > 0.5 && r.shY >= 10 && r.wrY < r.shY * 0.6) return { ex: 'pullup', why: 'dłonie nad głową w miejscu, ruszają się barki' };
    if (legs && lean < 35 && r.wrRel >= 25 && pct(col('wrRel'), 95) > 15 && r.shY < 10 && kneeMed < 140 && r.knee < 35) return { ex: 'pulldown', why: 'siedzisz, dłonie ściągają z góry do klatki' };
    if (r.wrRel >= 25 && pct(col('wrRel'), 95) > 15 && r.knee < 35) return { ex: 'press', why: 'dłonie wędrują od barków nad głowę' };
    if (legs && r.knee >= 40 && rng('hipY') < 8 && r.hip < 30) return { ex: 'legext', why: 'biodra w miejscu, pracują same kolana' };
    if (legs && r.hip >= 35 && r.shY < 12 && rng('hipY') >= 12 && body > 50) return { ex: 'hipthrust', why: 'barki oparte w miejscu, unoszą się biodra' };
    if (legs && visOf(frames, [25, 26, 27, 28]) >= 0.5 && stance >= 35 && (r.knee >= 35 || rng('hipY') >= 15)) return elev >= 15 ? { ex: 'bulgarian', why: 'nogi w wykroku, tylna stopa na podwyższeniu' } : { ex: 'lunge', why: 'nogi w wykroku, biodra idą w dół' };
    if (legs && r.knee >= 45 && r.knee >= 0.75 * r.hip) return { ex: 'squat', why: 'mocno zginają się kolana i biodra' };
    if (legs && r.hip >= 35) return { ex: 'deadlift', why: 'zgięcie głównie w biodrach' };
    if (r.elb >= 40) return lean > 30 ? { ex: 'row', why: 'tułów pochylony, pracuje łokieć' } : { ex: 'curl', why: 'tułów prosto, pracuje łokieć' };
    // nic oczywistego: wybierz ćwiczenie z największą liczbą powtórzeń
    let best = null;
    for (const k of Object.keys(EX)) {
      if (visOf(frames, EX[k].key.map(j => S[j])) < 0.6) continue;
      try { const a = analyze(frames, { ex: k, dt, height }); if (!best || a.reps.length > best.n) best = { ex: k, n: a.reps.length }; } catch (e) {}
    }
    return best && best.n ? { ex: best.ex, why: 'najwyraźniejszy powtarzalny ruch' } : { ex: null, why: '' };
  }

  // Faza ruchu w danej klatce
  function phaseAt(res, i) {
    const ex = EX[res.ex];
    const r = res.reps.find(r => i >= r.i0 && i <= r.i1);
    if (!r) return { rep: null, label: 'przerwa' };
    if (i < r.tA || i > r.tD) return { rep: r, label: 'start' };
    if (i < r.tB) return { rep: r, label: ex.ph[0] };
    if (i <= r.tC) return { rep: r, label: ex.ph[1] };
    return { rep: r, label: ex.ph[2] };
  }

  // Przykładowe dane: przysiad z boku, 5 powtórzeń (do podglądu bez filmu)
  function demoFrames() {
    const dt = 0.05, W = 540, H = 960, Hp = 640, floor = 860, ax = 250;
    const reps = [
      { d: 1.0, down: 1.7, hold: 0.2, up: 1.0 }, { d: 1.0, down: 1.8, hold: 0.3, up: 1.0 },
      { d: 0.55, down: 1.6, hold: 0.1, up: 0.9 }, { d: 1.0, down: 0.7, hold: 0.0, up: 1.1 },
      { d: 0.95, down: 1.9, hold: 0.2, up: 1.4 }
    ];
    const prof = [];
    let t = 0;
    const push = (dur, f) => { for (let s = 0; s < dur; s += dt) prof.push(f(s / dur)); };
    push(0.8, () => 0);
    reps.forEach(r => {
      push(r.down, x => r.d * (0.5 - 0.5 * Math.cos(Math.PI * x)));
      push(r.hold, () => r.d);
      push(r.up, x => r.d * (0.5 + 0.5 * Math.cos(Math.PI * x)));
      push(0.7, () => 0);
    });
    const Ls = 0.246 * Hp, Lt = 0.245 * Hp, Lb = 0.288 * Hp, Lu = 0.17 * Hp, Lf = 0.15 * Hp, Ln = 0.12 * Hp;
    let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280 - 0.5) * 2;
    return {
      W, H, dt,
      frames: prof.map((p, i) => {
        const rad = Math.PI / 180;
        const ts = p * 38 * rad, tt = p * 98 * rad, tb = (8 + p * 36) * rad;
        const an = [ax, floor - 30];
        const kn = [an[0] + Ls * Math.sin(ts), an[1] - Ls * Math.cos(ts)];
        const hip = [kn[0] - Lt * Math.sin(tt), kn[1] - Lt * Math.cos(tt)];
        const sh = [hip[0] + Lb * Math.sin(tb), hip[1] - Lb * Math.cos(tb)];
        const el = [sh[0] + Lu * 0.55, sh[1] + Lu * 0.83];
        const wr = [el[0] + Lf * 0.9, el[1] - Lf * 0.4];
        const nose = [sh[0] + Ln * (Math.sin(tb) + 0.35), sh[1] - Ln * Math.cos(tb)];
        const he = [an[0] - 22, floor - 12], ft = [an[0] + 48, floor - 8];
        const pts = new Array(33).fill(null).map(() => [nose[0], nose[1], 0.9]);
        const set = (k, p, v) => { pts[k] = [p[0] + rnd() * 1.5, p[1] + rnd() * 1.5, v]; };
        const off = 6;
        for (let k = 0; k < 11; k++) set(k, [nose[0] - 6 + (k % 3) * 4, nose[1] - 4 + (k % 2) * 6], 0.9);
        set(0, nose, 0.95);
        [['sh', sh], ['el', el], ['wr', wr], ['hip', hip], ['kn', kn], ['an', an], ['he', he], ['ft', ft]].forEach(([k, p]) => {
          set(SIDE.L[k], p, 0.95);
          set(SIDE.R[k], [p[0] - off, p[1] - 2], 0.4);
        });
        for (let k = 17; k <= 22; k++) set(k, wr, 0.7);
        return { t: i * dt, lm: pts };
      })
    };
  }

  // samples: [{t (s), a: [x,y,z] bez grawitacji lub null, g: [x,y,z] z grawitacją}]
  function motion(samples) {
    const n = samples.length;
    if (n < 20) return { reps: [], v: [], t: [] };
    const t = samples.map(s => s.t);
    let gl = samples[0].g.slice();
    const av = [], still = [];
    for (let i = 0; i < n; i++) {
      const s = samples[i], dt = i ? Math.max(0.001, t[i] - t[i - 1]) : 0.016, al = dt / (0.5 + dt);
      gl = gl.map((v, q) => v + (s.g[q] - v) * al);
      const gn = Math.hypot(...gl) || 1, a = s.a || s.g.map((v, q) => v - gl[q]);
      av.push((a[0] * gl[0] + a[1] * gl[1] + a[2] * gl[2]) / gn);
      still.push(Math.hypot(...a));
    }
    // prędkość z całkowania; dryf usuwam tam, gdzie prędkość na pewno jest zerowa:
    // w dłuższych postojach i w punktach zwrotu ruchu (dół i góra powtórzenia)
    const vr = [0];
    for (let i = 1; i < n; i++) vr.push(vr[i - 1] + 0.5 * (av[i] + av[i - 1]) * (t[i] - t[i - 1]));
    const quiet = still.map((_, i) => { if (t[i] - t[0] < 0.5) return false; for (let j = i; j >= 0 && t[i] - t[j] <= 0.5; j--) if (still[j] > 0.2) return false; return true; });
    const fix = anc => {
      const A = [...new Set([0, n - 1, ...anc])].sort((x, y) => x - y), out = new Array(n);
      for (let k = 0; k < A.length - 1; k++) {
        const a = A[k], b = A[k + 1];
        for (let q = a; q <= b; q++) out[q] = vr[q] - (vr[a] + (vr[b] - vr[a]) * ((t[q] - t[a]) / ((t[b] - t[a]) || 1)));
      }
      return out;
    };
    const qa = []; quiet.forEach((x, i) => { if (x) qa.push(i); });
    const short = still.map((_, i) => { if (t[i] - t[0] < 0.12) return false; for (let j = i; j >= 0 && t[i] - t[j] <= 0.12; j--) if (still[j] > 0.25) return false; return true; });
    // pierwsze przybliżenie: filtr górnoprzepustowy
    let v = vr.slice(); { let y = 0; for (let i = 1; i < n; i++) { const d = t[i] - t[i - 1], al = 1.5 / (1.5 + d); y = al * (y + vr[i] - vr[i - 1]); v[i] = quiet[i] ? 0 : y; } }
    for (let it = 0; it < 4; it++) {
      const cr = [];
      let last = 0, pk = 0;
      for (let i = 1; i < n; i++) {
        pk = Math.max(pk, Math.abs(v[i]));
        if ((v[i - 1] > 0) !== (v[i] > 0) && pk > 0.08) { cr.push(Math.abs(v[i - 1]) < Math.abs(v[i]) ? i - 1 : i); last = i; pk = 0; }
      }
      // krótkie postoje (np. pauza na dole), o ile prędkość i tak jest tam mała
      const sq = []; for (let i = 0; i < n; i++) if (short[i] && Math.abs(v[i]) < 0.15) sq.push(i);
      v = fix(qa.concat(cr, sq));
    }
    const reps = [];
    let q = 0;
    while (q < n) {
      if (v[q] <= 0.03) { q++; continue; }
      let e = q, d = 0, pk = 0;
      while (e < n && v[e] > 0.03) { d += v[e] * (e ? t[e] - t[e - 1] : 0); pk = Math.max(pk, v[e]); e++; }
      const dur = t[Math.min(n - 1, e)] - t[q];
      if (d >= 0.12 && dur >= 0.2) reps.push({ t0: t[q], t1: t[Math.min(n - 1, e)], disp: d, mcv: d / dur, peak: pk, dur });
      q = e;
    }
    reps.forEach((r, k) => { r.n = k + 1; });
    const best = reps.length ? Math.max(...reps.map(r => r.mcv)) : 0;
    const loss = reps.length >= 2 && best > 0 ? 1 - reps[reps.length - 1].mcv / best : null;
    return { reps, v, t, loss };
  }

  const api = { motion, EX, EDGES, SIDE, FEAT_NAME, analyze, detect, phaseAt, demoFrames, ang, f1, f2, r0, findReps, pct };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Forma = api;
})(this);
