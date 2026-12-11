// Gemeinsame peppigminze-Leiste (pm-kit.js, wird als klassisches Script vor dem Modul geladen):
// Rück-Link zum Hub, Ton, Anleitung, Einstellungen und im Spiel der Pause-Knopf – im Look aller peppigminze-Spiele.
const LAST_VOL = 'lampenfieber.pmkit.lastVol';

export function mountBar(ctx) {
  if (typeof window === 'undefined' || !window.PMKit) return null;
  const on = () => { const s = ctx.settings(); return s.vol > 0 && (s.sfx || s.music); };
  return window.PMKit.mount({
    id: 'lampenfieber',
    name: 'Lampenfieber',
    // Farben aus den CSS-Variablen der Seite, damit helles und dunkles Theme automatisch passen
    theme: {
      bg: 'var(--bg)', surface: 'var(--panel)', text: 'var(--text)', muted: 'var(--muted)',
      accent: 'var(--primary)', onAccent: 'var(--primary-text)', line: 'var(--line)', lineStrong: 'var(--btn-line)',
      font: 'var(--body)', head: 'var(--display)', radius: 3,
      // Die Leiste liegt immer auf der dunklen Bühne – wie der alte Pause-Knopf
      barBg: '#120d22', barMuted: 'rgba(243, 230, 207, 0.8)', barLine: 'rgba(255, 207, 135, 0.3)', barAccent: '#ffcf87',
      btnBg: 'rgba(18, 13, 34, 0.6)', hubBg: 'rgba(18, 13, 34, 0.45)',
    },
    mode: () => {
      const sc = ctx.screen();
      if (sc === 'title') return 'home';
      if (sc === 'run') return 'play';
      if (sc === 'pause' || sc === 'over') return 'menu';
      return 'off'; // übrige Panels (Laternenwahl, Werkstatt, Kniffe …) füllen den Bildschirm selbst
    },
    // Im Spiel nur Pause, genau dort, wo vorher der alte Pause-Knopf sass (rechts daneben steht der Punktestand)
    buttons: { home: ['sound', 'info', 'settings'], menu: ['sound', 'info', 'settings'], play: ['pause'] },
    sound: {
      get: on,
      set: (want) => {
        const s = ctx.settings();
        if (want) {
          if (!(s.vol > 0)) { const last = parseFloat(localStorage.getItem(LAST_VOL)); s.vol = last > 0 ? last : 0.7; }
          if (!s.sfx && !s.music) { s.sfx = true; s.music = true; }
        } else {
          try { localStorage.setItem(LAST_VOL, String(s.vol)); } catch (e) { /* privater Modus */ }
          s.vol = 0;
        }
        ctx.apply();
      },
    },
    pause: () => ctx.pause(),
    settings: () => ctx.nav('settings'),
    info: {
      title: 'So spielst du Lampenfieber',
      intro: 'Ein Schattentheater in fünf Akten: Du trägst eine Laterne und hast keine Waffe. Schaden entsteht nur durch Licht und Schatten.',
      sections: [
        {
          h: 'Licht & Schatten',
          keys: [
            ['Funken', 'Lichtwesen. Sie verglühen im Schatten – stell Bäume, Grabsteine oder Zahnräder zwischen dich und sie.'],
            ['Schemen', 'Schattenwesen. Sie verbrennen in deinem Licht, je näher, desto schneller.'],
            ['Wechselbälger', 'Nehmen nur Schaden, wenn sie zwischen Licht und Schatten wechseln.'],
          ],
        },
        {
          h: 'Steuerung',
          keys: [
            ['WASD / Pfeile', 'Bewegen (Touch: Joystick, wo du hintippst)'],
            ['Leertaste · ✺', 'Aufflackern – Lichtstoss gegen Schemen und Geschosse'],
            ['Shift · ◐', 'Abdunkeln – Laterne kurz aus, alles um dich wird Schatten'],
            ['Esc / P', 'Pause'],
          ],
        },
        {
          h: 'Gut zu wissen',
          list: [
            'Flamme ist Leben und Lichtradius zugleich – verletzt hast du eine kleinere Bühne.',
            'Schnelle Siege heizen das Fieber an: mehr Licht, mehr Schaden, Punkte ×3. Treffer kühlen ab.',
            'Wachs bringt Stufen, jede Stufe einen neuen Kniff.',
          ],
        },
      ],
      more: { label: 'Ausführliche Anleitung', run: () => ctx.nav('howto') },
    },
  });
}
