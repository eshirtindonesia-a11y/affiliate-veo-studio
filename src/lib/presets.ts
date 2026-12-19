import { ScenePreset } from "./types";

export const MODEL_GENDER_OPTIONS = [
  "Wanita Indonesia",
  "Pria Indonesia",
  "Fokus Tangan / Netral",
] as const;

export const CLOTHING_TYPE_OPTIONS = [
  "Dress Wanita Muslim Berenda Putih Lengan Panjang",
  "Kemeja Berenda Putih Lengan Panjang & Rok Panjang",
  "Kemeja Berenda Putih Lengan Panjang & Celana Panjang",
  "Tunik / Blouse Muslimah Casual & Celana/Rok Panjang",
  "Kemeja Kasual Lengan Panjang & Celana Panjang",
  "Cardigan / Outer Rajut Minimalis",
  "Kaos / Polo Rapi Casual",
] as const;

export const SCENE_PRESETS: ScenePreset[] = [
  {
    id: "innova-car-pov",
    name: "Dalam Mobil Innova (Perumahan)",
    badge: "Favorit UGC",
    visualStyle:
      "Ultra-realistic smartphone UGC video, natural daylight through car window, authentic handheld iPhone 15 Pro look, sharp focus on product, realistic skin texture & natural shadows",
    backgroundSetting:
      "Di dalam mobil Toyota Innova dengan interior hitam, duduk di kursi penumpang sebelah kiri depan, pemandangan di luar jendela mobil adalah komplek perumahan Indonesia di siang hari yang cerah",
    handAndModel:
      "Tangan wanita Indonesia dengan nail art pink rapi estetik, memakai dress wanita muslim (gamis/maxi dress) berenda putih berlengan panjang yang sopan (modest long-sleeved white lace Muslimah dress) dan gelang emas tipis yang berkilau lembut; dari sudut pandang orang pertama terlihat juga bagian bawah dress panjang serta sepatu/alas kaki rapi di karpet mobil",
    motionAction:
      "Tangan perlahan mengangkat produk ke arah kamera, memutar sedikit agar label dan tekstur kemasan terlihat jelas, gerakan natural seperti sedang mereview produk di TikTok",
  },
  {
    id: "aesthetic-vanity",
    name: "Meja Rias Estetik (Cahaya Pagi)",
    badge: "Skincare / Beauty",
    visualStyle:
      "Hyper-realistic 4K natural morning sunlight, soft window blinds shadow, authentic TikTok beauty creator POV, shallow depth of field",
    backgroundSetting:
      "Di kamar tidur minimalis estetik Indonesia, meja rias kayu terang dengan cermin bulat dan tirai putih tipis terkena sinar matahari pagi",
    handAndModel:
      "Tangan wanita Indonesia berkulit sawo matang cerah, kuku manicured nude pink, mengenakan cardigan rajut warna cream",
    motionAction:
      "Tangan mengambil produk dari meja, membuka tutup atau menunjukkan detail kemasan dari jarak dekat dengan fokus tajam dan gerakan halus",
  },
  {
    id: "cafe-outdoor",
    name: "Kafe Outdoor Jakarta (Golden Hour)",
    badge: "Lifestyle / Fashion",
    visualStyle:
      "Realistic golden hour warm lighting, candid lifestyle TikTok affiliate video, crisp micro-details, natural bokeh background",
    backgroundSetting:
      "Meja kayu kafe outdoor estetik dengan latar belakang tanaman hijau tropis dan suasana sore santai di kota Indonesia",
    handAndModel:
      "Tangan wanita dengan jam tangan tipis elegan dan cincin minimalis, mengenakan blus linen putih",
    motionAction:
      "Produk diletakkan di atas meja di samping es kopi, lalu tangan mengangkat dan memiringkan produk ke arah kamera dengan gerakan natural",
  },
  {
    id: "kitchen-home",
    name: "Dapur Minimalis Modern",
    badge: "Home & Living",
    visualStyle:
      "Ultra-realistic crisp indoor daylight, clean modern Indonesian home aesthetic, authentic handheld review video, true-to-life colors",
    backgroundSetting:
      "Di dapur rumah minimalis modern dengan countertop marmer putih dan kabinet kayu hangat, pencahayaan alami terang",
    handAndModel:
      "Tangan bersih rapi dengan pakaian kasual rumah warna earth tone",
    motionAction:
      "Tangan mendemonstrasikan cara memegang dan menggunakan produk secara langsung dengan transisi gerakan yang mulus",
  },
];
