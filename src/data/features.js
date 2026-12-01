// Each step drives the 3D camera/shoe pose while its section is on screen.
// anchor = point on the shoe (model space, metres) that the callout line points to.
// yaw/pitch = shoe rotation (rad), zoom = camera distance multiplier, shift = shoe screen offset (-1..1)
// y = vertical offset (m), bg = [centre, edge] backdrop colours, word = big backdrop word
// tour = 360° view step: caption shown at the bottom, no card
export const STEPS = [
  { id: 'hero', yaw: -0.45, pitch: 0.12, zoom: 0.68, shift: 0.0, y: -0.02, spin: false, bg: ['#FFFFFF', '#E9E7E3'], word: '' },
  // ---- 360° tour: scroll turns the shoe to every side ----
  { id: 'medial', tour: ['01', 'Inner side', 'Clean full-grain panel with tonal seams'], yaw: 2.69, pitch: 0.12, zoom: 0.6, shift: 0, y: -0.022, bg: ['#FFFFFF', '#E4E6EA'], word: 'INSIDE' },
  { id: 'front', tour: ['02', 'Front', 'Rounded toe box wrapped in gum'], yaw: 4.71, pitch: 0.1, zoom: 0.58, shift: 0, y: -0.026, bg: ['#FFFAF3', '#EADCC8'], word: 'FRONT' },
  { id: 'top', tour: ['03', 'Top view', 'Eight gold-ringed eyelets, waxed cream laces'], yaw: 6.28, pitch: 1.15, zoom: 0.7, shift: 0, y: -0.058, bg: ['#FFFEFA', '#ECE5D6'], word: 'TOP' },
  { id: 'sole', tour: ['04', 'Gum sole', 'Natural gum rubber outsole'], yaw: 6.28, pitch: -1.15, zoom: 0.7, shift: 0, y: -0.04, bg: ['#FFF6EC', '#E7CBA6'], word: 'SOLE' },
  {
    id: 'outsole', title: 'Gum Rubber Cupsole', tag: 'Grip', icon: 'Footprints',
    text: 'Natural gum outsole wraps the toe for court-grade grip and a vintage warm tone that ages beautifully.',
    specs: ['Natural gum compound', 'Herringbone tread', 'Toe wrap 18 mm'],
    meshes: ['Outsole_Gum'], anchor: [0.128, 0.014, 0.04],
    yaw: 5.53, pitch: 0.08, zoom: 0.54, shift: -0.36, y: -0.028, side: 'right', bg: ['#FFF8F0', '#EBD2B3'], word: 'GRIP',
  },
  {
    id: 'midsole', title: 'Cushioned Midsole', tag: 'Comfort', icon: 'Layers',
    text: 'A sculpted white EVA midsole sits on the gum base, softening every step without losing court feel.',
    specs: ['Lightweight EVA', 'Low-profile 22 mm stack', 'Bonded + stitched'],
    meshes: ['Midsole'], anchor: [0.02, 0.016, 0.049],
    yaw: 6.28, pitch: 0.05, zoom: 0.55, shift: -0.32, y: -0.028, side: 'right', bg: ['#FFFFFF', '#E3E6EA'], word: 'COMFORT',
  },
  {
    id: 'heel', title: 'Structured Heel', tag: 'Support', icon: 'ShieldCheck',
    text: 'Reinforced heel counter locks the foot in place, finished with a heat-pressed gold heel print.',
    specs: ['Internal TPU counter', 'Gold foil heel print', 'Rounded heel strike'],
    meshes: ['Heel_Print', 'Midsole'], anchor: [-0.141, 0.035, 0.0],
    yaw: 8.28, pitch: 0.12, zoom: 0.62, shift: -0.3, y: -0.028, side: 'right', bg: ['#FFFAEE', '#E8DBB8'], word: 'SUPPORT',
  },
  {
    id: 'collar', title: 'Padded Collar Roll', tag: 'Fit', icon: 'CircleDot',
    text: 'A soft rolled collar hugs the ankle with plush lining that merges smoothly into the inner boot.',
    specs: ['Memory-foam padding', 'Breathable lining', 'Seamless inner merge'],
    meshes: ['Collar_Roll'], anchor: [-0.1, 0.09, 0.028],
    yaw: 6.83, pitch: 0.35, zoom: 0.50, shift: 0.32, y: -0.028, side: 'left', bg: ['#FFFBF6', '#E6DCCF'], word: 'FIT',
  },
  {
    id: 'laces', title: 'Cream Laces & Gold Eyelets', tag: 'Detail', icon: 'Link2',
    text: 'Waxed cotton laces run through gold-tone metal eyelets for a crisp, premium lockdown.',
    specs: ['Waxed cotton laces', '8 metal eyelets per side', 'Padded tongue'],
    meshes: ['Laces', 'Eyelet_Gold_1', 'Eyelet_Gold_-1'], anchor: [0.03, 0.098, 0.0],
    yaw: 5.93, pitch: 0.6, zoom: 0.50, shift: -0.32, y: -0.028, side: 'right', bg: ['#FFFEFA', '#EDE4D1'], word: 'DETAIL',
  },
  {
    id: 'stitch', title: 'Signature ∞ Stitching', tag: 'Craft', icon: 'Sparkles',
    text: 'The green infinity stitch-line sweeps across premium full-grain leather — the mark of the Seam series.',
    specs: ['Full-grain white leather', 'Tonal green embroidery', 'Double-needle seams'],
    meshes: ['Stitch_Logo_Green', 'Upper'], anchor: [-0.02, 0.055, 0.046],
    yaw: 6.33, pitch: 0.1, zoom: 0.56, shift: 0.32, y: -0.028, side: 'left', bg: ['#F6FBF8', '#CBDFD4'], word: 'CRAFT',
  },
  { id: 'buy', yaw: 5.78, pitch: 0.15, zoom: 0.67, shift: -0.38, y: -0.02, spin: true, bg: ['#FFFFFF', '#E9E7E3'], word: 'OG' },
]

export const COLORWAYS = [
  { name: 'OG White / Gum', upper: '#F4F1EA', gum: '#C68A4E', stitch: '#2F6B57' },
  { name: 'Cream / Forest', upper: '#EDE3CF', gum: '#9A6431', stitch: '#1F4A3C' },
  { name: 'Sand / Honey', upper: '#E6D3B3', gum: '#D79A57', stitch: '#5C9A84' },
]

export const SIZES = [6, 7, 8, 9, 10, 11, 12]
