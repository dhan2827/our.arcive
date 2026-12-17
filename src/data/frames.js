

export const FRAMES = [
      { id: 'arsip-klasik', name: 'Arsip Klasik', cat: 'klasik', isNew: false, bg: '#FBF8F3', ink: '#2B2623', muted: '#6B5F57', accent: '#C95B3D', header: 'our.arcive' },
      { id: 'tiket-senja', name: 'Tiket Senja', cat: 'kreatif', isNew: true, bg: '#F8F1E5', ink: '#2B2623', muted: '#7A6B60', accent: '#C95B3D', header: 'OUR  ·  ✈  ·  ARC' },
      { id: 'klip-film', name: 'Klip Film 35mm', cat: 'gelap', isNew: true, bg: '#1D1B1A', ink: '#F5EFE6', muted: '#D9A75A', accent: '#D9A75A', header: 'OUR.ARCIVE 400' },
      { id: 'pesta-bunga', name: 'Pesta Bunga', cat: 'kreatif', isNew: true, bg: '#F3DFDA', ink: '#2B2623', muted: '#6D7C68', accent: '#6D7C68', header: 'pesta bunga' },
      { id: 'jurnal-nusantara', name: 'Jurnal Nusantara', cat: 'klasik', isNew: true, bg: '#5B3022', ink: '#F8EEDB', muted: '#D9A75A', accent: '#D9A75A', header: 'JURNAL NUSANTARA' },
      { id: 'studio-polka', name: 'Studio Polka', cat: 'kreatif', isNew: false, bg: '#F6E8CC', ink: '#2B2623', muted: '#6B5F57', accent: '#C95B3D', header: 'studio polka' },
      { id: 'langit-pagi', name: 'Langit Pagi', cat: 'kreatif', isNew: false, bg: '#DDEAF2', ink: '#233342', muted: '#546E82', accent: '#D9A75A', header: 'langit pagi' },
      { id: 'malam-bintang', name: 'Malam Bintang', cat: 'gelap', isNew: false, bg: '#1B2138', ink: '#F5EFE6', muted: '#EBD9A8', accent: '#D9A75A', header: 'malam bintang' },
      { id: 'kertas-polaroid', name: 'Kertas Polaroid', cat: 'klasik', isNew: false, bg: '#FCFBF8', ink: '#2B2623', muted: '#6B5F57', accent: '#C95B3D', header: 'our.arcive' },
      { id: 'pastel-y2k', name: 'Pastel Y2K', cat: 'kreatif', isNew: false, bg: '#E3DDF0', ink: '#2B263B', muted: '#5B567A', accent: '#6D7C68', header: 'our.arcive.exe' }
    ];

    export const LAYOUTS = {
      '3': { id: '3', name: '3 Pose', count: 3 },
      '4': { id: '4', name: '4 Pose', count: 4 },
      'grid': { id: 'grid', name: 'Grid 2×2', count: 4 }
    };

    export const FILTERS = {
      asli: { name: 'Asli', css: 'none' },
      krem: { name: 'Krem Hangat', css: 'sepia(0.16) saturate(1.12) brightness(1.04) contrast(1.02)' },
      film200: { name: 'Film 200', css: 'contrast(1.08) saturate(1.16) sepia(0.1)' },
      bw: { name: 'Hitam Putih', css: 'grayscale(1) contrast(1.14)' },
      sepia: { name: 'Sepia Arsip', css: 'sepia(0.58) contrast(0.96) brightness(1.03)' },
      sage: { name: 'Sage Pudar', css: 'saturate(0.75) hue-rotate(14deg) contrast(0.94) brightness(1.05)' },
      bloom: { name: 'Soft Bloom', css: 'brightness(1.08) contrast(0.92) saturate(1.12)' }
    };

    export const COLOR_PRESETS = [
      { key: 'default', name: 'Default Tema', hex: null },
      { key: 'krem', name: 'Krem Arsip', hex: '#FBF8F3' },
      { key: 'espresso', name: 'Espresso', hex: '#2B2623' },
      { key: 'terakota', name: 'Terakota', hex: '#C95B3D' },
      { key: 'sage', name: 'Sage', hex: '#6D7C68' },
      { key: 'mentega', name: 'Mentega', hex: '#EBD9A8' },
      { key: 'senja', name: 'Biru Senja', hex: '#26324A' }
    ];

    export const STICKERS = [
      { id: 'none', label: 'Tanpa' },
      { id: 'star', label: 'Bintang' },
      { id: 'heart', label: 'Hati' },
      { id: 'cap26', label: "Cap '26" },
      { id: 'flower', label: 'Bunga' }
    ];

    export const HERO_STRIP_THEMES = [
      { bg: '#FBF8F3', cap: 'momen manis' },
      { bg: '#DCE5D7', cap: 'sore santai' },
      { bg: '#F3D2C7', cap: 'tawa hangat' }
    ];
