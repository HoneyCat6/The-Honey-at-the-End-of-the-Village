/**
 * All interface text, by key: Malay first, then English.
 * DRAFT: every line is for Shelly to edit, except names that come from the PRD.
 * {curly} parts are filled in by the game. Dialogue lives in story-text.ts.
 */
export const text = {
  'game.name': ['Madu Hujung Kampung', 'The Honey at the End of the Village'],
  'scene.label': ['Dunia permainan: halaman dan kampung', 'The game world: yard and village'],
  'error.webgl': [
    'Maaf, pelayar ini tak dapat paparkan 3D. Cuba kemas kini atau guna pelayar lain.',
    'Sorry, this browser cannot show 3D. Try updating it or using another one.',
  ],

  // Honey and plant names, from PRD 6.2 and 6.3.
  'honey.airMata': ['Madu Air Mata Pengantin', 'Coral Vine Honey'],
  'honey.belimbing': ['Madu Belimbing Buluh', 'Belimbing Buluh Honey'],
  'honey.rambutan': ['Madu Rambutan', 'Rambutan Honey'],
  'honey.gelam': ['Madu Gelam', 'Gelam Honey'],
  'honey.senduduk': ['Madu Senduduk', 'Senduduk Honey'],
  'honey.rimba': ['Madu Rimba', 'Forest Honey'],
  'honey.campur': ['Madu Campur', 'Mixed Honey'],
  'plant.airMata': ['Air mata pengantin', 'Coral vine'],
  'plant.belimbing': ['Belimbing buluh', 'Belimbing buluh'],
  'plant.rambutan': ['Rambutan', 'Rambutan'],
  'plant.gelam': ['Gelam', 'Gelam'],
  'plant.senduduk': ['Senduduk', 'Senduduk'],

  'title.tagline': ['Bawa pulang lebah. Bawa pulang orang.', 'Bring back the bees. Bring back the people.'],
  'title.continue': ['Sambung', 'Continue'],
  'title.continueInfo': ['Hari {day} · RM{money}', 'Day {day} · RM{money}'],
  'title.new': ['Permainan baru', 'New game'],
  'title.file': ['Buka fail simpanan', 'Open save file'],
  'title.install': ['Pasang di peranti', 'Install on this device'],
  'title.installIos': ['Di iPhone: tekan Kongsi, kemudian Tambah ke Skrin Utama.', 'On iPhone: tap Share, then Add to Home Screen.'],
  'title.full': [
    'Ketiga-tiga slot dah penuh. Pilih satu untuk diganti dalam menu.',
    'All three slots are full. Choose one to replace in the menu.',
  ],

  'hud.day': ['Hari {day}', 'Day {day}'],
  'hud.energy': ['Tenaga', 'Energy'],
  'hud.menu': ['Menu', 'Menu'],
  'hud.tools': ['Alat', 'Tools'],
  'hud.plants': ['Pilih benih', 'Choose seeds'],
  'hud.task': ['Tugas', 'Task'],
  'time.morning': ['pagi', 'am'],
  'time.noon': ['tengah hari', 'pm'],
  'time.evening': ['petang', 'pm'],
  'time.night': ['malam', 'pm'],

  'tool.hand': ['Tangan', 'Hand'],
  'tool.plant': ['Tanam', 'Plant'],
  'tool.water': ['Siram', 'Water'],
  'tool.harvest': ['Tuai', 'Harvest'],
  'tool.hive': ['Sarang', 'Hive'],

  'act.none': ['Guna', 'Use'],
  'act.look': ['Lihat sarang', 'Check hive'],
  'act.plant': ['Tanam', 'Plant'],
  'act.water': ['Siram', 'Water'],
  'act.harvest': ['Tuai madu', 'Harvest'],
  'act.hive': ['Letak sarang', 'Place hive'],
  'act.door': ['Tidur', 'Sleep'],
  'act.box': ['Buka peti', 'Open box'],

  'refuse.not-found': ['Tak ada apa-apa di sini.', 'There is nothing here.'],
  'refuse.locked': ['Benih ini belum ada.', 'These seeds are not available yet.'],
  'refuse.occupied': ['Tempat ini tak boleh guna.', 'This spot cannot be used.'],
  'refuse.limit': ['Dah cukup banyak buat masa ini.', 'That is as many as you can have for now.'],
  'refuse.no-money': ['Duit tak cukup.', 'Not enough money.'],
  'refuse.no-energy': ['Dah penat. Esok sambung lagi.', 'Too tired. Try again tomorrow.'],
  'refuse.already-watered': ['Yang ini dah basah.', 'This one is already wet.'],
  'refuse.too-weak': ['Perlu satu koloni berkekuatan 3 dulu.', 'You need a colony of strength 3 first.'],
  'refuse.not-enough-honey': ['Belum ada madu untuk dituai.', 'There is no honey to harvest yet.'],
  'refuse.not-enough-bottles': ['Botol tak cukup.', 'Not enough bottles.'],
  'refuse.over-harvest': ['Bahagian selamat hari ini dah habis.', "Today's safe share is used up."],

  'preview.plant': ['{name} · RM{cost} · {nectar} nektar sehari, kembang selepas {days} malam', '{name} · RM{cost} · {nectar} nectar a day, blooms after {days} nights'],
  'preview.hive': ['Sarang baru · RM{cost} · koloni terkuat hilang {loss} kekuatan', 'New hive · RM{cost} · the strongest colony loses {loss} strength'],
  'preview.nectar': ['Nektar dalam jarak: {tonight} malam ini, {bloom} bila semua kembang', 'Nectar in range: {tonight} tonight, {bloom} when all in bloom'],
  'preview.none': ['Tiada sarang dalam jarak bunga ini.', 'No hive can reach this plant.'],
  'preview.nectarNone': ['Tiada bunga dalam jarak sarang ini.', 'No plants within reach of this hive.'],
  'preview.tomorrow': ['Esok: {ml} ml, {type}', 'Tomorrow: {ml} ml, {type}'],
  'preview.bloom': ['Bila semua kembang: {ml} ml sehari, {type}', 'When all in bloom: {ml} ml a day, {type}'],
  'preview.hiveName': ['Sarang {n}', 'Hive {n}'],
  'preview.more': ['+{n} sarang lagi', '+{n} more hives'],

  'hive.title': ['Sarang {n}', 'Hive {n}'],
  'hive.strength': ['Kekuatan koloni: {strength} daripada {max}', 'Colony strength: {strength} of {max}'],
  'hive.stored': ['Madu: {ml} ml daripada {limit} ml', 'Honey: {ml} ml of {limit} ml'],
  'hive.safe': ['Selamat dituai hari ini: {ml} ml', 'Safe to harvest today: {ml} ml'],
  'hive.type': ['Jenis: {type}', 'Type: {type}'],
  'hive.sources': ['Asal nektar', 'Nectar sources'],
  'hive.noSources': ['Asal madu ini tak diketahui.', 'Nobody knows where this honey came from.'],

  'game.title': ['Tuai madu', 'Harvest honey'],
  'game.help': ['Gerakkan muncung ke balang madu. Jangan sentuh anak lebah.', 'Move the nozzle over the honey pots. Do not touch the brood.'],
  'game.arena': ['Dalam sarang. Guna tetikus, jari atau anak panah.', 'Inside the hive. Use the mouse, a finger or the arrow keys.'],
  'game.time': ['Masa: {seconds} saat', 'Time: {seconds} seconds'],
  'game.relaxed': ['Mod santai, tiada had masa', 'Relaxed mode, no time limit'],
  'game.pots': ['Balang: {count} (selamat: {safe})', 'Pots: {count} (safe: {safe})'],
  'game.touches': ['Anak lebah disentuh: {count}', 'Brood touched: {count}'],
  'game.finish': ['Selesai', 'Finish'],
  'game.skip': ['Langkau (gred B)', 'Skip (grade B)'],
  'game.warnTitle': ['Tinggalkan sikit untuk lebah?', 'Leave some for the bees?'],
  'game.warn': ['Kalau ambil lagi hari ini, koloni akan hilang 1 kekuatan.', 'Taking more today will cost the colony 1 strength.'],
  'game.more': ['Ambil lagi', 'Take more'],
  'game.result': ['Gred {grade} · {type} · {ml} ml', 'Grade {grade} · {type} · {ml} ml'],
  'game.nothing': ['Tiada madu diambil.', 'No honey taken.'],

  'box.title': ['Peti jualan', 'Collection box'],
  'box.help': ['Semua dalam peti dijual malam ini.', 'Everything in the box is sold tonight.'],
  'box.empty': ['Belum ada botol. Tuai madu dulu.', 'No bottles yet. Harvest some honey first.'],
  'box.yours': ['Botol awak', 'Your bottles'],
  'box.inside': ['Dalam peti', 'In the box'],
  'box.row': ['{type}, gred {grade} · {count} botol · RM{price} sebotol', '{type}, grade {grade} · {count} bottles · RM{price} each'],
  'box.leftover': ['Baki {type}, gred {grade}: {ml} ml, tunggu cukup 100 ml', 'Left over {type}, grade {grade}: {ml} ml, waiting for 100 ml'],
  'box.one': ['Masuk 1', 'Add 1'],
  'box.all': ['Masuk semua', 'Add all'],

  'sleep.title': ['Tidur sampai pagi?', 'Sleep until morning?'],
  'sleep.unsold': ['Ada {count} botol belum masuk peti jualan.', '{count} bottles are not in the collection box yet.'],
  'sleep.yes': ['Tidur', 'Sleep'],
  'sleep.morning': ['Hari {day}. Madu baru: {ml} ml. Jualan: RM{money}.', 'Day {day}. New honey: {ml} ml. Sales: RM{money}.'],
  'sleep.midnight': ['Awak tertidur di luar. Nek Jah bawa awak balik.', 'You fell asleep outside. Nek Jah brought you home.'],

  'menu.title': ['Menu', 'Menu'],
  'menu.resume': ['Sambung main', 'Back to the game'],
  'menu.settings': ['Tetapan', 'Settings'],
  'menu.saves': ['Simpanan', 'Saves'],
  'menu.about': ['Perihal', 'About'],
  'menu.help': ['Cara main', 'How to play'],
  'menu.slot': ['Slot {n}: hari {day}, RM{money}', 'Slot {n}: day {day}, RM{money}'],
  'menu.slotCurrent': ['Slot {n}: hari {day}, RM{money} (sedang main)', 'Slot {n}: day {day}, RM{money} (playing)'],
  'menu.slotEmpty': ['Slot {n}: kosong', 'Slot {n}: empty'],
  'menu.slotBroken': ['Slot {n}: tak dapat dibaca', 'Slot {n}: cannot be read'],
  'menu.play': ['Main', 'Play'],
  'menu.new': ['Mula baru', 'Start new'],
  'menu.export': ['Simpan ke fail', 'Save to a file'],
  'menu.import': ['Buka fail simpanan', 'Open save file'],
  'menu.exportHint': [
    'Pelayar boleh memadam simpanan. Simpan satu fail sekali-sekala.',
    'Browsers can clear saves. Keep a file copy now and then.',
  ],
  'menu.replaceNew': ['Mula baru di slot {n}? Simpanan lama di situ akan hilang.', 'Start new in slot {n}? The old save there will be lost.'],
  'menu.replaceFile': ['Fail ini hari {day}, RM{money}. Ganti slot {n} dengan fail ini?', 'This file is day {day}, RM{money}. Replace slot {n} with it?'],
  'menu.replace': ['Ganti', 'Replace'],
  'menu.badFile': ['Fail ini rosak atau bukan simpanan. Simpanan awak tak berubah.', 'This file is damaged or is not a save. Your save has not changed.'],
  'save.failed': ['Pelayar tak dapat simpan. Guna "Simpan ke fail" dalam menu.', 'The browser could not save. Use "Save to a file" in the menu.'],
  'save.broken': ['Slot {n} tak dapat dibaca. Satu salinan disimpan.', 'Slot {n} cannot be read. A copy has been kept.'],

  'settings.language': ['Bahasa', 'Language'],
  'settings.size': ['Saiz tulisan', 'Text size'],
  'settings.size1': ['Biasa', 'Normal'],
  'settings.size2': ['Besar', 'Large'],
  'settings.size3': ['Paling besar', 'Largest'],
  'settings.music': ['Muzik', 'Music'],
  'settings.effects': ['Bunyi', 'Sound effects'],
  'settings.relaxed': ['Mod santai: tuai madu tanpa had masa', 'Relaxed mode: harvest with no time limit'],

  'help.move': ['Gerak: WASD atau anak panah. Di telefon, seret di sebelah kiri skrin.', 'Move: WASD or arrows. On a phone, drag on the left of the screen.'],
  'help.act': ['Guna atau bercakap: E, Space, atau butang bulat besar.', 'Use or talk: E, Space, or the big round button.'],
  'help.tools': ['Alat: 1 hingga 5. Tekan 2 sekali lagi untuk tukar benih.', 'Tools: 1 to 5. Press 2 again to change seeds.'],
  'help.range': ['Jarak lebah: tahan Q, atau tahan jari pada sarang.', 'Bee range: hold Q, or hold a finger on a hive.'],
  'help.bees': ['Lebah guna bunga dalam 5 petak. Bunga menentukan rasa madu.', 'Bees use flowers within 5 tiles. The flowers decide the flavour.'],
  'help.leave': ['Tinggalkan 30% madu, dan koloni kekal kuat.', 'Leave 30% of the honey, and the colony stays strong.'],

  'about.made': ['Projek solo oleh Shelly, dibina dengan Claude Code.', 'A solo project by Shelly, built with Claude Code.'],
  'about.inspired': [
    'Diilhamkan oleh Dusun Tok Wan. Semua kod, cerita, model dan muzik di sini dibuat sendiri.',
    'Inspired by Dusun Tok Wan. All code, story, models and music here are original.',
  ],
  'about.invented': [
    'Harga, hasil dan cara menuai dalam permainan ini rekaan, bukan panduan bertani.',
    'Prices, yields and harvesting here are invented for play, not farming advice.',
  ],
  'about.privacy': ['Tiada akaun, iklan atau penjejakan. Simpanan kekal di peranti ini.', 'No accounts, ads or tracking. Saves stay on this device.'],
  'about.font': ['Fon: Fredoka (SIL Open Font License 1.1).', 'Font: Fredoka (SIL Open Font License 1.1).'],

  'panel.close': ['Tutup', 'Close'],
  'panel.back': ['Kembali', 'Back'],
  'panel.cancel': ['Batal', 'Cancel'],
} as const satisfies Record<string, readonly [ms: string, en: string]>;

export type TextKey = keyof typeof text;
export type Lang = 'ms' | 'en';
export type Values = Record<string, string | number>;

let lang: Lang = 'ms';
export const getLang = (): Lang => lang;
export function setLang(next: Lang): void {
  lang = next;
}

/** Picks the language and fills in the {curly} parts. */
export function say([ms, en]: readonly [string, string], values: Values = {}): string {
  return (lang === 'ms' ? ms : en).replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));
}

export const t = (key: TextKey, values?: Values): string => say(text[key], values);
