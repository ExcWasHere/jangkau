/**
 * Terjemahan Inggris untuk **data demo** (design.md §8.1).
 *
 * Judul, ringkasan, dan wilayah berita disimpan di database dalam bahasa
 * Indonesia — itu bahasa sumber laporan warga, dan menerjemahkannya di server
 * akan mengubah data yang dilaporkan orang. Yang diterjemahkan di sini hanya
 * data seed yang memang sintetis, lewat peta id → teks.
 *
 * Konsekuensinya jujur: laporan yang dibuat pengguna tetap tampil dalam bahasa
 * aslinya, karena mesin penerjemah otomatis bukan bagian dari produk ini.
 * Kunci yang tidak ada di peta ini jatuh ke teks aslinya, bukan ke teks kosong.
 */

type EventCopy = { title: string; summary: string };

export const EVENT_COPY_EN: Record<string, EventCopy> = {
  "e0000000-0000-4000-8000-000000000001": {
    title: "Mount Arjuna Flash Flood",
    summary:
      "A wall of water from the Arjuna slopes hit three hamlets in one night. Residents evacuated to the village hall and the mosque.",
  },
  "e0000000-0000-4000-8000-000000000002": {
    title: "Cipulir Market Fire",
    summary:
      "Fire burned the textile kiosk block and spread to the middle rows. Traders lost both their goods and their stalls.",
  },
  "e0000000-0000-4000-8000-000000000003": {
    title: "Cianjur Earthquake",
    summary:
      "The tremor damaged hundreds of homes and cut off village roads. Residents stayed outdoors, afraid of aftershocks.",
  },
  "e0000000-0000-4000-8000-000000000004": {
    title: "Cisarua Landslide",
    summary:
      "A six-metre embankment collapsed onto houses and closed the Puncak route. Two hamlets are cut off.",
  },
  "e0000000-0000-4000-8000-000000000005": {
    title: "Tanjung Duren Flood",
    summary:
      "Chest-deep water submerged a dense neighbourhood. Residents took shelter in the prayer hall and with relatives.",
  },
  "e0000000-0000-4000-8000-000000000006": {
    title: "Tangerang Prison Fire",
    summary:
      "Fire swept through a cell block and killed dozens. Victims' families gathered at the gate looking for information.",
  },
  "e0000000-0000-4000-8000-000000000007": {
    title: "Mount Semeru Eruption",
    summary:
      "Pyroclastic flows and ashfall hit villages on the south-east slope. Residents moved into evacuation barracks.",
  },
  "e0000000-0000-4000-8000-000000000008": {
    title: "West Sumatra Flood",
    summary:
      "Flash floods submerged settlements and cut the regency road. Residents evacuated to higher buildings.",
  },
  "e0000000-0000-4000-8000-000000000009": {
    title: "Sukabumi Tornado",
    summary:
      "High winds tore off the school roof and dozens of houses. Residents are clearing the debris together.",
  },
  "e0000000-0000-4000-8000-000000000010": {
    title: "South Cianjur Landslide",
    summary:
      "The road linking two districts has been buried since early morning. No alternative route is open.",
  },
  "e0000000-0000-4000-8000-000000000011": {
    title: "West Aceh Flood",
    summary:
      "Rivers overflowed after three days of rain. Hundreds of homes are submerged and residents are collecting clean water.",
  },
  "e0000000-0000-4000-8000-000000000012": {
    title: "Riau Forest Fire",
    summary:
      "Hotspots are spreading and smoke has cut visibility. Schools are closed and residents need masks.",
  },
  "e0000000-0000-4000-8000-000000000013": {
    title: "North Lombok Earthquake",
    summary:
      "The tremor cracked house walls and collapsed a mosque. Residents chose to sleep outside.",
  },
  "e0000000-0000-4000-8000-000000000014": {
    title: "Sigi Flash Flood",
    summary:
      "The flood carried timber that blocked the village bridge. Two hamlets are cut off from the district centre.",
  },
  "e0000000-0000-4000-8000-000000000015": {
    title: "Mount Merapi Eruption",
    summary:
      "Light ashfall covered the southern slope. Residents sealed their wells and wear masks outdoors.",
  },
  "e0000000-0000-4000-8000-000000000016": {
    title: "East Sumba Drought",
    summary:
      "Water sources have dried up since early this month. Residents walk six kilometres for clean water.",
  },
  "e0000000-0000-4000-8000-000000000017": {
    title: "Demak Tidal Flood",
    summary:
      "Seawater reached coastal settlements and flooded the rice fields. Residents moved to higher ground.",
  },
  "e0000000-0000-4000-8000-000000000018": {
    title: "Jeneponto Tornado",
    summary:
      "Wind tore off dozens of roofs and felled trees on the main road. Residents need tarpaulins.",
  },
  "e0000000-0000-4000-8000-000000000019": {
    title: "Toraja Landslide",
    summary:
      "Debris closed the road and hit two houses. Residents are staying with relatives.",
  },
  "e0000000-0000-4000-8000-000000000020": {
    title: "Manado Flood",
    summary:
      "Heavy rain overwhelmed the drains and flooded the main road. Vehicles cannot pass.",
  },
  "e0000000-0000-4000-8000-000000000021": {
    title: "Bantul Earthquake",
    summary:
      "The tremor cracked school and village hall walls. Residents are inspecting buildings before going back in.",
  },
  "e0000000-0000-4000-8000-000000000022": {
    title: "Beringharjo Market Fire",
    summary:
      "Fire destroyed a dozen kiosks in the west block. Traders laid out what was left in the yard.",
  },
  "e0000000-0000-4000-8000-000000000023": {
    title: "Palu Flood",
    summary:
      "The river overflowed and submerged riverside settlements. Residents took shelter in the nearest mosque.",
  },
};

/**
 * Nama wilayah yang muncul di seed. Provinsi dan kabupaten/kota adalah nama
 * diri, tetapi bentuk Inggrisnya sudah baku dan dipakai peta internasional —
 * "South Jakarta" lebih berguna daripada "Jakarta Selatan" bagi pembaca Inggris.
 */
const REGION_EN: Record<string, string> = {
  "Jawa Timur": "East Java",
  "Jawa Barat": "West Java",
  "Jawa Tengah": "Central Java",
  "DKI Jakarta": "Jakarta",
  "DI Yogyakarta": "Yogyakarta",
  Banten: "Banten",
  Aceh: "Aceh",
  Riau: "Riau",
  "Sumatera Barat": "West Sumatra",
  "Sumatera Utara": "North Sumatra",
  "Nusa Tenggara Barat": "West Nusa Tenggara",
  "Nusa Tenggara Timur": "East Nusa Tenggara",
  "Sulawesi Tengah": "Central Sulawesi",
  "Sulawesi Selatan": "South Sulawesi",
  "Sulawesi Utara": "North Sulawesi",
  "Kalimantan Barat": "West Kalimantan",
  "Kalimantan Selatan": "South Kalimantan",
  Malang: "Malang",
  "Jakarta Selatan": "South Jakarta",
  "Jakarta Barat": "West Jakarta",
  "Jakarta Pusat": "Central Jakarta",
  "Jakarta Timur": "East Jakarta",
  "Jakarta Utara": "North Jakarta",
  Cianjur: "Cianjur",
  Bogor: "Bogor",
  Tangerang: "Tangerang",
  Lumajang: "Lumajang",
  "Padang Pariaman": "Padang Pariaman",
  Sukabumi: "Sukabumi",
  "Aceh Barat": "West Aceh",
  Siak: "Siak",
  "Lombok Utara": "North Lombok",
  Sigi: "Sigi",
  Sleman: "Sleman",
  "Sumba Timur": "East Sumba",
  Demak: "Demak",
  Jeneponto: "Jeneponto",
  "Tana Toraja": "Tana Toraja",
  Manado: "Manado",
  Bantul: "Bantul",
  Yogyakarta: "Yogyakarta",
  Palu: "Palu",
};

/** Terjemahkan satu nilai wilayah; kembalikan apa adanya bila tidak ada di peta. */
export function translateRegionName(name: string | null | undefined, locale: string): string | null {
  if (!name) return null;
  if (!locale.startsWith("en")) return name;
  return REGION_EN[name] ?? name;
}

/**
 * Judul dan ringkasan berita untuk locale aktif.
 * Kunci yang tidak dikenal (laporan buatan pengguna) memakai teks aslinya.
 */
export function localizeEvent(
  event: { id: string; title: string; summary: string | null },
  locale: string,
): { title: string; summary: string | null } {
  if (!locale.startsWith("en")) return { title: event.title, summary: event.summary };
  const copy = EVENT_COPY_EN[event.id];
  return copy ? { title: copy.title, summary: copy.summary } : { title: event.title, summary: event.summary };
}
