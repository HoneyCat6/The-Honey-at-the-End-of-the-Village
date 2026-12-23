/**
 * All dialogue and story text: Malay first, then English.
 * DRAFT: every line is for Shelly to edit. Keep each one at 90 characters or fewer (PRD 4.4);
 * a test checks it. {name} is the player's name. The order of the story is in story.ts.
 */
import type { BuildingId, NpcId } from './village.ts';

export type Pair = readonly [ms: string, en: string];
export type Speaker = NpcId | 'player' | 'story';
export type Line = readonly [who: Speaker, ms: string, en: string];

interface Scene {
  /** On the task card while the step is open. */
  task: Pair;
  /** Shown when the step is done. */
  lines: readonly Line[];
}

export const scenes = {
  // ---------- Prologue: Pulang ----------
  home: {
    task: ['Bercakap dengan Nek Jah di tepi rumah', 'Talk to Nek Jah beside the house'],
    lines: [
      ['nekjah', 'Hah, sampai pun. Nek ingat kau dah lupa jalan balik.', 'There you are. I thought you had forgotten the way home.'],
      ['player', 'Mana boleh lupa, Nek. Sunyinya kampung sekarang.', 'I could never forget, Nek. The village is so quiet now.'],
      ['nekjah', 'Tiga tahun lepas banjir. Jambatan hanyut, sarang hanyut, orang pun pergi.', 'The flood, three years ago. It took the bridge, the hives, then the people.'],
      ['nekjah', 'Nek tak sunyi. Nek ada ayam. Ayam tu pun dah lari.', 'I am not lonely. I have a chicken. Well, it ran away too.'],
      ['nekjah', 'Tolong Nek kemas halaman dulu. Tangan Nek dah tak kuat.', 'Help me tidy the yard first. My hands are not what they were.'],
    ],
  },
  clean: {
    task: ['Bersihkan sampah banjir di halaman', 'Clear the flood rubbish from the yard'],
    lines: [
      ['nekjah', 'Cantik. Dah nampak macam halaman orang, bukan halaman sungai.', 'Lovely. It looks like our yard again, not the river\'s.'],
      ['nekjah', 'Sekarang tengok sarang tu. Itu saja yang tinggal.', 'Now have a look at that hive. It is the only one left.'],
    ],
  },
  lastHive: {
    task: ['Periksa sarang terakhir di halaman', 'Check the last hive in the yard'],
    lines: [
      ['player', 'Lebah dia masih ada, Nek! Macam mana sarang ni boleh selamat?', 'The bees are still here, Nek! How did this hive survive?'],
      ['nekjah', 'Tak ada siapa tahu. Pagi lepas banjir, dia dah ada di situ.', 'Nobody knows. The morning after the flood, there it was.'],
      ['nekjah', 'Tuai sikit. Lebah tak suka orang gopoh. Nek pun sama.', 'Harvest a little. Bees do not like people who rush. Nor do I.'],
      ['nekjah', 'Masukkan botol dalam peti merah tu, kemudian tidur. Esok adalah duitnya.', 'Put the bottle in the red box, then sleep. The money comes tomorrow.'],
    ],
  },
  firstSale: {
    task: ['Tuai madu, masukkan botol dalam peti jualan, dan tidur', 'Harvest honey, put a bottle in the red box, and sleep'],
    lines: [
      ['story', 'Botol pertama dari Kampung Hujung Rimba selepas tiga tahun, dah terjual.', 'The first bottle from Kampung Hujung Rimba in three years has been sold.'],
    ],
  },
  nekjahPhoto: {
    task: ['Beritahu Nek Jah tentang jualan pertama', 'Tell Nek Jah about the first sale'],
    lines: [
      ['nekjah', 'Dah laku? Sebotol? Hmm. Sedap lagilah tu madu kita.', 'It sold? One bottle? Hmm. So our honey is still good.'],
      ['nekjah', 'Ambil gambar ni. Dulu halaman ni penuh sarang, penuh bunga.', 'Take this photo. This yard was once full of hives, full of flowers.'],
      ['player', 'Siapa yang pegang sarang di belakang ni, Nek?', 'Who is that holding a hive at the back, Nek?'],
      ['nekjah', 'Tak ada siapa. Pergi siram pokok.', 'Nobody. Go and water the plants.'],
    ],
  },

  // ---------- Chapter 1: Haif Terakhir ----------
  kakyamBack: {
    task: ['Ada orang di kampung! Jumpa Kak Yam di simpang timur', 'Someone is in the village! Meet Kak Yam to the east'],
    lines: [
      ['kakyam', 'Eh, {name}! Kak Yam bau madu dari jalan besar tau!', '{name}! I could smell honey all the way from the main road!'],
      ['kakyam', 'Duduk dulu. Orang lapar tak boleh fikir pasal lebah.', 'Sit down first. Hungry people cannot think about bees.'],
      ['kakyam', 'Kak nak buka warung balik. Tapi bumbung dewan dengan warung dah bocor.', 'I want to open my warung again. But its roof leaks, and so does the hall\'s.'],
      ['player', 'Berapa nak baiki, Kak?', 'How much to fix them?'],
      ['kakyam', 'RM80. Tapi tunjuk dulu lebah kau boleh hidup. Tiga sarang, baru Kak percaya!', 'RM80. But first show me your bees will last. Three hives, then I believe it!'],
      ['kakyam', 'Papan pesanan tu dah ada orang tulis. Tengoklah, upah lebih sikit.', 'People already wrote on the order board. Have a look, it pays a bit more.'],
    ],
  },
  threeHives: {
    task: ['Ada tiga sarang. Koloni berkekuatan 3 boleh dibahagi', 'Have three hives. A colony of strength 3 can be split'],
    lines: [
      ['nekjah', 'Tiga sarang. Nek kira dua kali, takut salah.', 'Three hives. I counted twice, in case I was wrong.'],
      ['nekjah', 'Pergi baiki bumbung si Yam tu. Bising dia sampai ke sini.', 'Go and fix Yam\'s roof. I can hear her from here.'],
    ],
  },
  hall: {
    task: ['Bayar RM80 di papan tanda dewan', 'Pay RM80 at the sign by the hall'],
    lines: [
      ['story', 'Lampu dewan menyala. Bau ikan bakar sampai ke hujung lorong.', 'The hall lights are on. Grilled fish can be smelled down the lane.'],
    ],
  },
  kakyamPhoto: {
    task: ['Jumpa Kak Yam di warung', 'See Kak Yam at the warung'],
    lines: [
      ['kakyam', 'Tengok tu! Warung Kak dah hidup balik. Makan, jangan malu!', 'Look at that! My warung is alive again. Eat, do not be shy!'],
      ['kakyam', 'Kak jumpa gambar ni dalam laci. Malam banjir tu.', 'I found this photo in a drawer. It is from the night of the flood.'],
      ['player', 'Ini Pak Su Mat? Kenapa dia bawa tali naik ke bukit?', 'Is this Pak Su Mat? Why is he carrying rope up the hill?'],
      ['kakyam', 'Orang kata dia lari tinggalkan sarang. Kak tak tahu nak percaya apa.', 'People say he ran and left the hives. I do not know what to believe.'],
    ],
  },
  nekjahRefuses: {
    task: ['Tanya Nek Jah tentang Pak Su Mat', 'Ask Nek Jah about Pak Su Mat'],
    lines: [
      ['player', 'Nek, malam banjir tu, Pak Su Mat pergi mana?', 'Nek, where did Pak Su Mat go on the night of the flood?'],
      ['nekjah', 'Nasi dah sejuk. Makan.', 'The rice is getting cold. Eat.'],
      ['player', 'Nek...', 'Nek...'],
      ['nekjah', 'Dia adik Nek. Dia di seberang sungai. Cukup setakat tu.', 'He is my brother. He is across the river. That is enough.'],
    ],
  },

  // ---------- Chapter 2: Bunga Balik ----------
  raviBack: {
    task: ['Ada lori di depan bengkel. Jumpa Ravi', 'There is a lorry by the workshop. Meet Ravi'],
    lines: [
      ['ravi', '{name}? Saya Ravi, tukang kayu. Ini anak saya, Devi. Dia pemalu.', '{name}? I am Ravi, the carpenter. This is my daughter Devi. She is shy.'],
      ['ravi', 'Saya dengar kampung ni ada madu balik. Lebah mesti gembira, ya? Bee-gembira.', 'I hear there is honey here again. The bees must be happy. Bee-yond happy.'],
      ['player', '...', '...'],
      ['ravi', 'Maaf. Devi pun tak gelak. Saya nak tahu kampung ni boleh hidup atau tidak.', 'Sorry. Devi did not laugh either. I need to know this village can last.'],
      ['ravi', 'Kalau tiga jenis madu boleh jadi di sini, tanahnya masih baik.', 'If three kinds of honey can be made here, the land is still good.'],
    ],
  },
  threeFlavours: {
    task: ['Botolkan 3 jenis madu. Bunga di sekeliling sarang menentukan jenisnya', 'Bottle 3 kinds of honey. The flowers around a hive decide the kind'],
    lines: [
      ['ravi', 'Tiga rasa! Devi pilih yang masam. Muka dia pun masam sekejap.', 'Three flavours! Devi chose the sour one. So did her face, for a moment.'],
      ['ravi', 'Baik. Kami tinggal. Tapi bengkel ni perlukan bumbung dan mesin baru.', 'All right. We are staying. But this workshop needs a roof and new tools.'],
    ],
  },
  workshop: {
    task: ['Bayar RM350 di papan tanda bengkel', 'Pay RM350 at the sign by the workshop'],
    lines: [
      ['story', 'Bunyi gergaji pagi ini. Ada budak perempuan mengecat papan tanda.', 'There is the sound of a saw this morning. A small girl is painting a sign.'],
    ],
  },
  raviPhoto: {
    task: ['Jumpa Ravi di bengkel', 'See Ravi at the workshop'],
    lines: [
      ['ravi', 'Bengkel siap. Saya dah susun paku ikut saiz. Itu hobi, bukan masalah.', 'The workshop is ready. I sorted the nails by size. A hobby, not a problem.'],
      ['ravi', 'Isteri saya suka ambil gambar pokok. Ini pokok ibu, dalam hutan sana.', 'My wife loved to photograph trees. This is the mother tree, in the forest.'],
      ['player', 'Tak ada sarang langsung. Tarikhnya... dua bulan sebelum banjir?', 'There are no nests at all. The date... two months before the flood?'],
      ['ravi', 'Ya. Jadi bukan banjir yang halau lebah. Lebah dah pergi dulu.', 'Yes. So the flood did not chase the bees away. They had already gone.'],
    ],
  },
  nekjahTree: {
    task: ['Tunjuk gambar pokok ibu kepada Nek Jah', 'Show Nek Jah the photo of the mother tree'],
    lines: [
      ['nekjah', 'Pokok ibu kosong sebelum banjir? Mana kau dapat gambar ni?', 'The mother tree, empty before the flood? Where did you get this?'],
      ['nekjah', 'Mat ada cakap masa tu. Nek ingat dia cari alasan.', 'Mat did tell me, back then. I thought he was making excuses.'],
      ['nekjah', 'Dah. Nek nak baring sekejap.', 'Enough. I am going to lie down for a while.'],
    ],
  },

  // ---------- Chapter 3: Madu Palsu ----------
  meilingBack: {
    task: ['Mei Ling baru sampai. Jumpa dia di depan dewan', 'Mei Ling has just arrived. Meet her in front of the hall'],
    lines: [
      ['meiling', '{name}! Mei Ling. Reka bentuk bungkusan. Kita ada masalah, jom jalan.', '{name}! Mei Ling, packaging designer. We have a problem. Walk with me.'],
      ['meiling', 'Botol ni dijual di bandar. Labelnya nama kampung kita.', 'This bottle is being sold in town. It has our village\'s name on it.'],
      ['player', 'Ini bukan madu kita.', 'This is not our honey.'],
      ['meiling', 'Tepat. Kalau orang marah, kita yang kena. Cari bukti dulu, baru tuduh.', 'Exactly. If people get angry, we pay for it. Proof first, then blame.'],
      ['meiling', 'Saya nampak benda pelik di empat tempat sekitar kampung. Awak mata, saya otak.', 'I saw odd things in four places around the village. You look, I think.'],
    ],
  },
  clues: {
    task: ['Cari 4 petunjuk madu palsu di sekitar kampung', 'Find 4 clues about the fake honey around the village'],
    lines: [
      ['player', 'Dah cukup empat. Masa untuk fikir dengan Mei Ling.', 'That makes four. Time to think it through with Mei Ling.'],
    ],
  },
  solve: {
    task: ['Selesaikan kes ini dengan Mei Ling', 'Solve the case with Mei Ling'],
    lines: [
      ['meiling', 'Semuanya kena! Awak ni boleh tahan juga.', 'It all fits! You are rather good at this.'],
      ['meiling', 'Pergi cakap dengan Zul. Elok-elok. Orang terdesak bukan orang jahat.', 'Go and talk to Zul. Gently. A desperate man is not a bad man.'],
    ],
  },
  zulTruth: {
    task: ['Bercakap dengan Zul di hujung timur lorong', 'Talk to Zul at the east end of the lane'],
    lines: [
      ['zul', 'Madu asli, bang, kak! Murah, manis, tahan... eh. {name}.', 'Real honey, folks! Cheap, sweet, lasts... oh. {name}.'],
      ['player', 'Kami dah tahu, Zul. Karung gula, resit, label.', 'We know, Zul. The sugar sacks, the receipt, the label.'],
      ['zul', '...Banjir ambil kedai saya. Hutang tak ikut hanyut.', '...The flood took my shop. The debt did not wash away with it.'],
      ['zul', 'Saya guna nama kampung sebab orang percaya nama tu. Saya minta maaf.', 'I used the village\'s name because people trust it. I am sorry.'],
      ['player', 'Berhenti jual yang palsu. Kami perlukan orang yang pandai menjual.', 'Stop selling the fake. We could use someone who is good at selling.'],
      ['zul', 'Awak... bagi saya peluang? Baik. Baik! Kita mulakan dengan jambatan.', 'You are... giving me a chance? Right. Right! Let us start with the bridge.'],
    ],
  },
  bridge: {
    task: ['Bayar RM800 di papan tanda jambatan, di selatan lorong', 'Pay RM800 at the bridge sign, south of the lane'],
    lines: [
      ['story', 'Jambatan dah siap. Pondok bungkusan di seberang pun dah buka.', 'The bridge is finished. The packing shed on the other side is open too.'],
    ],
  },
  meilingPhoto: {
    task: ['Jumpa Mei Ling di pondok bungkusan, seberang sungai', 'See Mei Ling at the packing shed, across the river'],
    lines: [
      ['meiling', 'Label baru kita. Ada cop dewan, ada nombor botol. Cuba tiru, saya cabar.', 'Our new label. A hall stamp and a bottle number. Let them try to copy that.'],
      ['meiling', 'Saya ambil gambar ni dari bas, setahun sebelum banjir. Hulu sungai.', 'I took this from the bus, a year before the flood. Up the river.'],
      ['player', 'Tanah lapang. Asap. Dulu situ hutan bunga.', 'Bare land. Smoke. That used to be flowering forest.'],
      ['meiling', 'Lebah hilang bunga dulu. Lepas tu baru kita hilang lebah.', 'First the bees lost their flowers. Only then did we lose the bees.'],
      ['zul', '{name}! Ada pesanan besar. Lima botol ke atas, kita hantar dari sini!', '{name}! Big orders are coming. Five bottles or more, we send them from here!'],
    ],
  },

  // ---------- Chapter 4: Jejak Bulan ----------
  suriaBack: {
    task: ['Cikgu Suria menunggu di depan sekolah', 'Cikgu Suria is waiting in front of the school'],
    lines: [
      ['suria', '{name}, ya? Saya Suria. Cikgu terakhir di sekolah ini. Secara rasminya.', '{name}, yes? I am Suria, the last teacher at this school. Officially.'],
      ['suria', 'Sekolah akan tutup kalau tak cukup murid. Setakat pagi tadi, ada sembilan.', 'It will close without enough pupils. As of this morning, there are nine.'],
      ['suria', 'Satu lagi. Ada tapak beruang di pinggir hutan. Kecil. Saya dah ukur.', 'One more thing. There are bear tracks at the forest edge. Small. I measured.'],
      ['player', 'Beruang? Bahaya tak, Cikgu?', 'A bear? Is it dangerous, Cikgu?'],
      ['suria', 'Dia lapar, bukan jahat. Letak buah di batu pinggir hutan. Sehari sekali.', 'It is hungry, not bad. Leave fruit on the stone at the forest edge, once a day.'],
      ['suria', 'Kak Yam jual buah. Jangan kacau dia, jangan halau dia. Kita cuma tetamu.', 'Kak Yam sells fruit. Do not bother it or chase it. We are only guests.'],
    ],
  },
  bearFriend: {
    task: ['Letak buah di batu pinggir hutan (barat halaman), sekali sehari', 'Leave fruit on the stone at the forest edge, west of the yard, once a day'],
    lines: [
      ['story', 'Seekor beruang kecil duduk di tepi batu. Ada bulan sabit di dadanya.', 'A small bear is sitting by the stone. There is a crescent moon on its chest.'],
      ['player', 'Hai, Si Bulan.', 'Hello, Si Bulan.'],
      ['story', 'Dia pandang kau, ambil sebiji lagi, dan tidak lari.', 'It looks at you, takes one more fruit, and does not run.'],
    ],
  },
  school: {
    task: ['Bayar RM1600 di papan tanda sekolah', 'Pay RM1600 at the sign by the school'],
    lines: [
      ['story', 'Loceng sekolah berbunyi. Hujan turun di hutan, dan Si Bulan menunggu.', 'The school bell rings. Rain falls on the forest, and Si Bulan is waiting.'],
    ],
  },
  follow: {
    task: ['Ikut Si Bulan dalam hujan, di laluan hutan ke barat', 'Follow Si Bulan through the rain, along the forest path to the west'],
    lines: [
      ['story', 'Si Bulan berhenti. Di seberang paya, sebatang pokok tualang menjulang.', 'Si Bulan stops. Across the swamp stands a towering tualang tree.'],
      ['player', 'Pokok ibu. Dan di dahan tu... itu bekas tali?', 'The mother tree. And on that branch... are those rope marks?'],
    ],
  },
  suriaPhoto: {
    task: ['Beritahu Cikgu Suria apa yang kau jumpa', 'Tell Cikgu Suria what you found'],
    lines: [
      ['suria', 'Bekas tali? Tunggu. Saya ada gambar dron projek murid, sehari selepas banjir.', 'Rope marks? Wait. I have a pupil\'s drone photo, a day after the flood.'],
      ['player', 'Ada sarang. Terikat tinggi di atas pokok.', 'There is a hive. Tied high up in the tree.'],
      ['suria', 'Sarang tak panjat pokok sendiri. Ada orang selamatkannya sebelum air naik.', 'Hives do not climb trees. Someone moved it to safety before the water rose.'],
      ['suria', 'Dan sarang itu, saya rasa, sekarang ada di halaman nenek awak.', 'And that hive, I believe, is now in your grandmother\'s yard.'],
    ],
  },

  // ---------- Chapter 5: Malam Hitam Manis ----------
  paksumatPath: {
    task: ['Jumpa Pak Su Mat di seberang jambatan', 'Meet Pak Su Mat across the bridge'],
    lines: [
      ['paksumat', 'Hang cucu Kak Jah. Mata hang sama macam dia masa muda.', 'You are Jah\'s grandchild. You have her eyes, from when she was young.'],
      ['player', 'Pak Su, saya dah jumpa pokok ibu.', 'Pak Su, I found the mother tree.'],
      ['paksumat', 'Sungai dah surut. Saya je yang belum.', 'The river has gone down. Only I have not.'],
      ['paksumat', 'Nak sampai ke pokok tu kena ada titi. Lepas tu, tanam bunga keliling dia.', 'You need a boardwalk to reach it. After that, plant flowers all around.'],
      ['paksumat', 'Lebah liar balik ke tempat yang ada makanan. Orang pun lebih kurang.', 'Wild bees come back to where there is food. So do people, more or less.'],
    ],
  },
  boardwalk: {
    task: ['Bayar RM2800 di papan tanda titi, di hujung laluan hutan', 'Pay RM2800 at the boardwalk sign, at the end of the forest path'],
    lines: [
      ['story', 'Titi kayu merentas paya. Di hujungnya, pokok ibu menunggu.', 'A wooden boardwalk crosses the swamp. At its end, the mother tree waits.'],
    ],
  },
  grove: {
    task: ['Tanam di sekeliling pokok ibu sehingga 8 pokok berbunga', 'Plant around the mother tree until 8 plants are in bloom'],
    lines: [
      ['story', 'Angin bawa bau bunga ke dalam hutan. Ada bunyi dengung, jauh lagi.', 'The wind carries the scent into the forest. There is a hum, still far away.'],
    ],
  },
  paksumatPhoto: {
    task: ['Beritahu Pak Su Mat yang bunga dah kembang', 'Tell Pak Su Mat the flowers are open'],
    lines: [
      ['paksumat', 'Dah kembang? Pak Su dengar lebah tadi. Ingat telinga tua ni silap.', 'In bloom? I heard bees earlier. I thought these old ears were wrong.'],
      ['paksumat', 'Ambil ni. Orang lain tak pernah tengok.', 'Take this. Nobody else has ever seen it.'],
      ['player', 'Tali Pak Su, keliling sarang tu. Pak Su yang selamatkannya.', 'Your rope, around that hive. It was you who saved it.'],
      ['paksumat', 'Satu saja sempat. Yang lain hanyut depan mata. Macam mana nak cerita?', 'Only one, in time. The rest washed away before my eyes. How do you tell that?'],
      ['paksumat', 'Biar depa kata Pak Su lari. Lagi senang daripada dengar Kak Jah menangis.', 'Let them say I ran. It was easier than hearing Jah cry.'],
    ],
  },
  nekjahReady: {
    task: ['Bawa gambar itu kepada Nek Jah', 'Take the photo to Nek Jah'],
    lines: [
      ['nekjah', 'Ini tali Mat. Nek yang ajar dia ikat simpul ni.', 'This is Mat\'s rope. I taught him to tie that knot.'],
      ['nekjah', 'Tiga tahun Nek marah orang yang salah.', 'For three years I was angry at the wrong person.'],
      ['player', 'Dia tunggu Nek. Dekat pokok ibu.', 'He is waiting for you, Nek. At the mother tree.'],
      ['nekjah', 'Jemput semua orang. Malam ni kita padam lampu, macam orang dulu-dulu.', 'Invite everyone. Tonight we put out the lamps, as people used to.'],
    ],
  },
  invite: {
    task: ['Jemput Kak Yam, Ravi, Mei Ling, Cikgu Suria dan Zul', 'Invite Kak Yam, Ravi, Mei Ling, Cikgu Suria and Zul'],
    lines: [
      ['player', 'Semua dah tahu. Lepas pukul tujuh malam, di pokok ibu.', 'Everyone knows. After seven in the evening, at the mother tree.'],
    ],
  },
  finale: {
    task: ['Pergi ke pokok ibu selepas pukul 7 malam', 'Go to the mother tree after 7 in the evening'],
    lines: [
      ['story', 'Satu demi satu lampu dipadam. Tinggal bulan, dan bau bunga.', 'One by one the lamps go out. Only the moon is left, and the scent of flowers.'],
      ['nekjah', 'Mat.', 'Mat.'],
      ['paksumat', 'Kak.', 'Sister.'],
      ['nekjah', 'Simpul kau masih senget.', 'Your knot is still crooked.'],
      ['paksumat', 'Tapi dia tahan, Kak.', 'But it held.'],
      ['nekjah', 'Ya. Dia tahan. Balik makan nasi, Mat. Nek... Kakak masak lebih.', 'Yes. It held. Come home and eat, Mat. I... cooked too much.'],
      ['story', 'Dengung itu datang perlahan, dari jauh, kemudian dari semua arah.', 'The hum comes softly, from far away, and then from everywhere.'],
      ['story', 'Lebah liar pulang ke pokok ibu.', 'The wild bees have come home to the mother tree.'],
      ['suria', 'Tiga puluh dua murid. Saya baru dapat tahu petang tadi. Sekolah tak jadi tutup.', 'Thirty-two pupils. I heard this evening. The school is staying open.'],
      ['zul', '{name}, ada satu lagi hal. Ada kilang nak bercakap dengan kita.', '{name}, there is one more thing. A factory wants to talk to us.'],
    ],
  },
  choose: {
    task: ['Tentukan masa depan madu kampung', 'Decide the future of the village\'s honey'],
    lines: [],
  },
} as const satisfies Record<string, Scene>;
export type SceneId = keyof typeof scenes;

export const chapterNames: readonly Pair[] = [
  ['Prolog: Pulang', 'Prologue: Coming Home'],
  ['Bab 1: Haif Terakhir', 'Chapter 1: The Last Hive'],
  ['Bab 2: Bunga Balik', 'Chapter 2: The Flowers Return'],
  ['Bab 3: Madu Palsu', 'Chapter 3: Fake Honey'],
  ['Bab 4: Jejak Bulan', 'Chapter 4: Moon Tracks'],
  ['Bab 5: Malam Hitam Manis', 'Chapter 5: The Night of Hitam Manis'],
  ['Main bebas', 'Free play'],
];

export const freePlayTask: Pair = ['Cerita dah tamat. Kampung ini milik kau sekarang', 'The story is over. The village is yours now'];

export const npcNames: Record<NpcId, Pair> = {
  nekjah: ['Nek Jah', 'Nek Jah'],
  kakyam: ['Kak Yam', 'Kak Yam'],
  ravi: ['Ravi', 'Ravi'],
  meiling: ['Mei Ling', 'Mei Ling'],
  suria: ['Cikgu Suria', 'Cikgu Suria'],
  paksumat: ['Pak Su Mat', 'Pak Su Mat'],
  zul: ['Zul', 'Zul'],
};

export const buildingNames: Record<BuildingId, Pair> = {
  hall: ['Dewan dan warung', 'Village hall and warung'],
  workshop: ['Bengkel Ravi', 'Ravi\'s workshop'],
  bridge: ['Jambatan dan pondok bungkusan', 'Bridge and packing shed'],
  school: ['Sekolah dan makmal', 'School and lab'],
  boardwalk: ['Titi hutan', 'Forest boardwalk'],
};

/** Small talk. The first is there from the start, and each friendship level adds the next. */
export const smallTalk: Record<NpcId, readonly Pair[]> = {
  nekjah: [
    ['Siram pagi-pagi. Pokok pun nak minum lepas bangun.', 'Water early. Plants want a drink when they wake up too.'],
    ['Tinggalkan sikit untuk lebah. Tamak tu berat, tahu?', 'Leave some for the bees. Greed is heavy, you know?'],
    ['Dulu Nek boleh cam bau setiap madu. Sekarang pun boleh. Nek menipu tadi.', 'I used to know each honey by smell. I still do. I was being modest.'],
    ['Nek dah biasa sorang. Tapi kau bising sikit pun tak apa.', 'I am used to being alone. But a little noise from you is fine.'],
    ['Datuk kau tak pandai menuai. Dia pandai senyum. Lebah pun maafkan dia.', 'Your grandfather could not harvest. He could smile. The bees forgave him.'],
    ['Kau balik ni... Nek tak pernah cakap terima kasih, kan? Hah. Dah cakap.', 'You coming home... I never said thank you, did I? There. I said it.'],
  ],
  kakyam: [
    ['Dah makan? Belum? Kenapa belum?', 'Have you eaten? No? Why not?'],
    ['Teh tarik Kak kurang manis sekarang. Doktor suruh. Kak yang nangis.', 'My teh tarik is less sweet now. Doctor\'s orders. I cried.'],
    ['Kalau penat, makan. Kalau sedih, makan. Kalau gembira, tambah.', 'If you are tired, eat. If you are sad, eat. If you are happy, second helpings.'],
    ['Kak simpan satu meja untuk Pak Su Mat. Tiap hari. Mana tahu.', 'I keep one table for Pak Su Mat. Every day. You never know.'],
    ['Anak Kak telefon. Dia kata nak balik raya ni. Naik bas pun jadi!', 'My son called. He is coming home for Raya. Even if it is by bus!'],
    ['Warung ni bukan jual makanan sangat. Jual tempat duduk.', 'This warung does not really sell food. It sells a place to sit.'],
  ],
  ravi: [
    ['Ukur dua kali, potong sekali. Buat lawak sekali, minta maaf dua kali.', 'Measure twice, cut once. Joke once, apologise twice.'],
    ['Kenapa kayu tak pernah sunyi? Sebab dia ada papan kawan.', 'Why is wood never lonely? It always has a board of friends.'],
    ['Devi dah ada kawan. Dia tak perasan saya nampak. Jangan beritahu dia.', 'Devi has a friend now. She does not know I saw. Do not tell her.'],
    ['Saya buat kotak madu lebih besar. Lebah tak bayar sewa, tapi tak apa.', 'I make bigger honey boxes. The bees pay no rent, but never mind.'],
    ['Devi tanya kalau kita tinggal terus. Saya dah beli cat. Itulah jawapannya.', 'Devi asked if we are staying for good. I bought paint. That is my answer.'],
    ['Kerusi ni untuk awak. Senget sikit. Macam lawak saya.', 'This chair is for you. It leans a little. Like my jokes.'],
  ],
  meiling: [
    ['Saya ada tiga idea. Satu bagus. Teka yang mana.', 'I have three ideas. One is good. Guess which.'],
    ['Di bandar saya reka kotak untuk benda yang orang buang. Di sini lain.', 'In the city I designed boxes for things people throw away. Not here.'],
    ['Warna label ni dari bunga senduduk. Jangan beritahu pesaing kita.', 'The label colour is from the senduduk flower. Do not tell our rivals.'],
    ['Saya tidur lapan jam semalam. Lapan! Badan saya ingat saya sakit.', 'I slept eight hours last night. Eight! My body thought I was ill.'],
    ['Ibu saya simpan setiap label yang saya buat. Yang gagal pun dia simpan.', 'My mother keeps every label I make. Even the failed ones.'],
    ['Dulu saya nak cepat pergi. Sekarang saya nak lambat habis.', 'I used to be in a hurry to leave. Now I want this to last.'],
  ],
  suria: [
    ['Soalan yang baik lebih mahal daripada jawapan yang cepat.', 'A good question is worth more than a quick answer.'],
    ['Murid saya kira 41 lebah hari ini. Seorang kira lalat sekali. Kita betulkan.', 'My pupils counted 41 bees today. One counted a fly. We corrected it.'],
    ['Buku madu ada pada saya. Yang ada sumber saja saya tulis.', 'I keep the honey book. I only write down what has a source.'],
    ['Si Bulan lalu di padang sekolah. Kelas berhenti sepuluh minit. Berbaloi.', 'Si Bulan crossed the school field. Class stopped for ten minutes. Worth it.'],
    ['Saya pernah minta tukar sekolah. Suratnya masih dalam laci. Biar di situ.', 'I once asked for a transfer. The letter is still in my drawer. It can stay.'],
    ['Cikgu terakhir. Sekarang cikgu pertama. Lebih sedap bunyinya.', 'The last teacher. Now the first one. It sounds much better.'],
  ],
  paksumat: [
    ['Hati-hati jalan. Tanah tepi sungai ni lembut lagi.', 'Mind your step. The ground by the river is still soft.'],
    ['Orang ambil madu waktu malam tak bulan. Dan minta izin dulu.', 'Honey was taken on moonless nights. And we asked permission first.'],
    ['Pak Su tak pandai cakap banyak. Pokok lagi pandai dengar.', 'I am not one for talking. Trees are better listeners.'],
    ['Kak Jah suka gulai pucuk paku. Kalau hang jumpa, petik sikit.', 'Jah likes fern shoot curry. If you find some, pick a few.'],
    ['Tali ni dah tua. Pak Su pun. Dua-dua boleh pakai lagi.', 'This rope is old. So am I. Both still work.'],
    ['Semalam Pak Su makan di rumah Kak Jah. Masin. Pak Su tambah dua kali.', 'I ate at Jah\'s last night. Too salty. I had seconds, twice.'],
  ],
  zul: [
    ['Madu asli! Kali ni betul-betul asli, sumpah!', 'Real honey! This time it really is, I swear!'],
    ['Hutang dah kurang separuh. Saya kira tiap malam. Macam kira bintang.', 'The debt is down by half. I count it every night. Like counting stars.'],
    ['Orang bandar tanya, "ini betul ke?" Dulu saya takut soalan tu.', 'Town people ask, "is this real?" I used to be afraid of that question.'],
    ['Buah lebih ni ambillah. Si Bulan pun pelanggan juga.', 'Take these spare fruits. Si Bulan is a customer too.'],
    ['Kak Yam masih kira duit baki saya dua kali. Adil.', 'Kak Yam still checks my change twice. Fair enough.'],
    ['Awak boleh laporkan saya masa tu. Awak ajak saya kerja. Saya tak lupa.', 'You could have reported me. You offered me work. I have not forgotten.'],
  ],
};
/** Before he admits the truth in Chapter 3. */
export const zulBefore: Pair = ['Madu asli Kampung Hujung Rimba! Murah hari ini saja!', 'Real honey from Kampung Hujung Rimba! Cheap, today only!'];

export const invitations: Partial<Record<NpcId, Pair>> = {
  kakyam: ['Malam ni? Kak bawa nasi untuk empat puluh orang. Berapa yang datang? Sembilan?', 'Tonight? I will bring rice for forty. How many are coming? Nine?'],
  ravi: ['Devi nak bawa lampu suluh. Saya kata padam lampu. Dia bawa juga.', 'Devi wants to bring a torch. I said no lamps. She is bringing it anyway.'],
  meiling: ['Saya tak akan bawa telefon. Baik, saya bawa. Tapi senyap.', 'I will not bring my phone. Fine, I will. But on silent.'],
  suria: ['Langit cerah, bunga kembang. Saya akan bawa buku nota.', 'A clear sky, flowers open. I will bring my notebook.'],
  zul: ['Saya pun? Betul? ...Saya pakai baju elok sikit.', 'Me too? Really? ...I will wear something decent.'],
};

export const clueText: Record<'clue1' | 'clue2' | 'clue3' | 'clue4', Pair> = {
  clue1: ['Botol di warung. Labelnya "Kampong Hujong Rimba". Nama kampung pun salah eja.', 'A bottle at the warung. The label says "Kampong Hujong Rimba". Even the name is wrong.'],
  clue2: ['Poster di dewan: "200 botol seminggu!" Sarang kita tak sampai sepuluh pun.', 'A poster at the hall: "200 bottles a week!" We do not have even ten hives.'],
  clue3: ['Karung gula kosong dan periuk besar, di belakang meja jualan Zul.', 'Empty sugar sacks and a big pot, behind Zul\'s table.'],
  clue4: ['Resit basah di tepi jalan: gula 50 kg, dibayar tunai, "En. Z".', 'A wet receipt by the road: 50 kg of sugar, paid in cash, "Mr Z".'],
};

/** Every answer can be worked out from the clues, and there is no limit on tries (F18). */
export const caseQuestions: readonly { ask: Pair; answers: readonly { say: Pair; right?: true; reply: Pair }[] }[] = [
  {
    ask: ['Apa sebenarnya dalam botol tu?', 'What is really in the bottle?'],
    answers: [
      { say: ['Madu dari kampung lain', 'Honey from another village'], reply: ['Boleh jadi. Tapi untuk apa karung gula dengan periuk besar tu?', 'Could be. But then what are the sugar sacks and the big pot for?'] },
      { say: ['Air gula', 'Sugar syrup'], right: true, reply: ['Ya. Karung kosong, periuk besar. Dimasak, bukan dituai.', 'Yes. Empty sacks, a big pot. It was cooked, not harvested.'] },
      { say: ['Madu kita yang dicuri', 'Our honey, stolen'], reply: ['Dua ratus botol seminggu? Sarang kita tak mampu buat sebanyak tu.', 'Two hundred bottles a week? Our hives could never make that much.'] },
    ],
  },
  {
    ask: ['Siapa yang buat?', 'Who made it?'],
    answers: [
      { say: ['Ravi, sebab dia ada lori', 'Ravi, because he has a lorry'], reply: ['Dia beli paku, bukan gula. Tengok semula nama pada resit.', 'He buys nails, not sugar. Look again at the name on the receipt.'] },
      { say: ['Kak Yam, sebab botol ada di warung', 'Kak Yam, because the bottle was at the warung'], reply: ['Dia pun tertipu. Resit tu tulis nama lain.', 'She was fooled as well. The receipt has another name on it.'] },
      { say: ['Zul', 'Zul'], right: true, reply: ['"En. Z", dan karung di belakang meja dia. Kesian juga saya.', '"Mr Z", and the sacks behind his table. I feel a bit sorry for him.'] },
    ],
  },
  {
    ask: ['Macam mana orang boleh kenal botol kita yang betul?', 'How can people tell which bottles are really ours?'],
    answers: [
      { say: ['Label kita sendiri, dengan cop dewan dan nombor', 'Our own label, with a hall stamp and a number'], right: true, reply: ['Betul! Dia eja nama kampung pun salah. Cop dan nombor lagi susah ditiru.', 'Yes! He could not even spell our name. A stamp and number are harder to copy.'] },
      { say: ['Jual lebih murah daripada dia', 'Sell it cheaper than he does'], reply: ['Gula lagi murah daripada madu. Kita takkan menang lawan harga.', 'Sugar is cheaper than honey. We would never win on price.'] },
      { say: ['Berhenti guna nama kampung', 'Stop using the village\'s name'], reply: ['Nama tu milik kita. Kenapa kita pula yang kena sorok?', 'The name is ours. Why should we be the ones to hide it?'] },
    ],
  },
];

export const photoText: Record<NpcId, { title: Pair; about: Pair }> = {
  nekjah: { title: ['Halaman penuh bunga', 'A yard full of flowers'], about: ['Halaman Nek Jah dulu. Ada seseorang di belakang sarang.', 'Nek Jah\'s yard, long ago. Someone is standing behind the hives.'] },
  kakyam: { title: ['Tali dalam hujan', 'Rope in the rain'], about: ['Pak Su Mat mendaki bukit pada malam banjir, dengan tali di bahu.', 'Pak Su Mat climbing the hill on the night of the flood, rope on his shoulder.'] },
  ravi: { title: ['Pokok ibu kosong', 'The empty mother tree'], about: ['Dua bulan sebelum banjir. Lebah liar dah tak ada.', 'Two months before the flood. The wild bees had already gone.'] },
  meiling: { title: ['Asap di hulu', 'Smoke upstream'], about: ['Tanah dibersihkan di hulu sungai. Bunga hilang dulu.', 'Land cleared up the river. The flowers went first.'] },
  suria: { title: ['Sarang di atas pokok', 'A hive in a tree'], about: ['Sehari selepas banjir. Seseorang dah selamatkan satu sarang.', 'A day after the flood. Someone had saved one hive.'] },
  paksumat: { title: ['Simpul yang tahan', 'The knot that held'], about: ['Tali Pak Su Mat sendiri, keliling sarang terakhir.', 'Pak Su Mat\'s own rope, around the last hive.'] },
  zul: { title: ['', ''], about: ['', ''] },
};

export const endingText = {
  ask: ['Kilang nak beli semua madu kampung, setiap bulan. Atau kita jual sendiri, bersama.', 'A factory will buy all our honey, every month. Or we sell it ourselves, together.'],
  factory: {
    choose: ['Terima tawaran kilang', 'Accept the factory\'s offer'],
    about: ['Gaji tetap dan jalan baru. Tapi label dan harga, mereka yang tentukan.', 'Steady pay and a new road. But they decide the label and the price.'],
    lines: [
      ['story', 'Setahun kemudian, lori datang setiap Isnin. Jalan ke kampung dah berturap.', 'A year later, a lorry comes every Monday. The road to the village is paved.'],
      ['zul', 'Hutang saya langsai! Tapi botol tu... nama kampung kita kecil sangat.', 'My debt is paid! But the bottle... our village\'s name is so small on it.'],
      ['kakyam', 'Tiga keluarga lagi pindah balik. Ada gaji, ada orang. Kak masak tak henti!', 'Three more families moved back. Steady pay brings people. I never stop cooking!'],
      ['meiling', 'Saya masih buat label sendiri untuk botol raya. Yang tu, kita tak jual.', 'I still make our own label for the Raya bottles. Those are not for sale.'],
      ['nekjah', 'Lebah tak tahu pasal kontrak. Dia tahu bunga saja. Jaga bunga tu.', 'Bees know nothing of contracts. Only flowers. So look after the flowers.'],
    ],
  },
  coop: {
    choose: ['Tubuhkan koperasi kampung', 'Start a village cooperative'],
    about: ['Nama dan harga milik kita. Tapi untung tak tentu, dan kerja lebih.', 'Our name and our price. But the income goes up and down, and it is more work.'],
    lines: [
      ['story', 'Setahun kemudian, papan tanda Devi tergantung di dewan: Koperasi Hujung Rimba.', 'A year later, Devi\'s sign hangs on the hall: Hujung Rimba Cooperative.'],
      ['suria', 'Mesyuarat pertama ambil empat jam. Kita bersetuju pasal warna kerusi.', 'The first meeting took four hours. We agreed on the colour of the chairs.'],
      ['ravi', 'Musim hujan tu susah. Ada bulan yang tak ada untung langsung. Tapi kita kongsi.', 'The rainy season was hard. Some months there was no profit. But we shared it.'],
      ['meiling', 'Orang bandar dah kenal nama kampung kita. Yang dieja betul.', 'People in town know our village\'s name now. Spelled correctly.'],
      ['nekjah', 'Bising betul dewan tu sekarang. Hmm. Biarlah bising.', 'That hall is so noisy now. Hmm. Let it be noisy.'],
    ],
  },
  end: ['TAMAT. Terima kasih kerana pulang. Kampung ini terus hidup, selagi kau mahu.', 'THE END. Thank you for coming home. The village goes on for as long as you like.'],
} as const satisfies Record<string, unknown>;

/** Real facts only, each with its source (PRD Appendix B). */
export const honeyFacts: readonly { fact: Pair; source: string; link: string }[] = [
  {
    fact: ['Kelulut Heterotrigona itama banyak dipelihara, dan selalunya mencari makan dekat dengan sarangnya.', 'The stingless bee Heterotrigona itama is widely kept, and mostly forages close to its hive.'],
    source: 'Basari et al., 2018, Insects', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6315735',
  },
  {
    fact: ['Satu koloni kelulut boleh dibahagi untuk membuat koloni baru.', 'A stingless bee colony can be split to make a new one.'],
    source: 'Jailani et al., 2019', link: 'https://agris.fao.org/search/es/records/647480e22d3f560f80b18c74',
  },
  {
    fact: ['Gelam, belimbing buluh dan senduduk ialah tumbuhan yang sesuai untuk kelulut.', 'Gelam, belimbing buluh and senduduk are plants that suit stingless bees.'],
    source: 'Razali, UiTM, 2025', link: 'https://ir.uitm.edu.my/id/eprint/110290',
  },
  {
    fact: ['Air mata pengantin sesuai untuk kelulut. Lebah kurang mencari makan waktu hujan.', 'Coral vine suits stingless bees. Bees forage less in the rain.'],
    source: 'The Star, 27 June 2026', link: 'https://www.thestar.com.my/metro/metro-news/2026/06/27/kelulut-care-goes-beyond-honey-harvests',
  },
  {
    fact: ['Lebah madu liar bersarang di pokok tualang yang tinggi. Pemburu madu ada legenda Hitam Manis.', 'Wild honeybees nest in tall tualang trees. Honey hunters tell the legend of Hitam Manis.'],
    source: 'Blue Planet Biomes', link: 'https://blueplanetbiomes.org/tualang.php',
  },
];
