export interface DistrictMeta {
  name: string;
  region: string;
  latitude: number;
  longitude: number;
  taluks: string[];
}

export const KARNATAKA_DISTRICTS_META: DistrictMeta[] = [
  { name: "Bagalkot", region: "Kittur Karnataka", latitude: 16.185, longitude: 75.6961, taluks: ["Bagalkot", "Badami", "Hunagund", "Jamkhandi", "Mudhol", "Bilagi"] },
  { name: "Ballari", region: "Kalyana Karnataka", latitude: 15.1394, longitude: 76.9214, taluks: ["Ballari", "Sandur", "Siruguppa", "Kampli", "Kurugodu"] },
  { name: "Belagavi", region: "Kittur Karnataka", latitude: 15.8497, longitude: 74.4977, taluks: ["Belagavi", "Gokak", "Khanapur", "Bailhongal", "Saundatti", "Chikkodi"] },
  { name: "Bengaluru Rural", region: "Bengaluru Region", latitude: 13.2846, longitude: 77.7114, taluks: ["Devanahalli", "Doddaballapura", "Hoskote", "Nelamangala"] },
  { name: "Bengaluru Urban", region: "Bengaluru Region", latitude: 12.9716, longitude: 77.5946, taluks: ["Bengaluru North", "Bengaluru South", "Bengaluru East", "Anekal", "Yelahanka"] },
  { name: "Bidar", region: "Kalyana Karnataka", latitude: 17.9104, longitude: 77.5199, taluks: ["Bidar", "Basavakalyan", "Bhalki", "Humnabad", "Aurad"] },
  { name: "Chamarajanagar", region: "Old Mysuru", latitude: 11.9261, longitude: 76.9437, taluks: ["Chamarajanagar", "Gundlupet", "Kollegal", "Yelandur", "Hanur"] },
  { name: "Chikkaballapura", region: "Bengaluru Region", latitude: 13.4355, longitude: 77.7315, taluks: ["Chikkaballapura", "Chintamani", "Gauribidanur", "Gudibande", "Bagepalli"] },
  { name: "Chikkamagaluru", region: "Malnad & Western Ghats", latitude: 13.3161, longitude: 75.772, taluks: ["Chikkamagaluru", "Mudigere", "Sringeri", "Koppa", "Kadur", "Tarikere", "Kalasa"] },
  { name: "Chitradurga", region: "Central Karnataka", latitude: 14.2251, longitude: 76.398, taluks: ["Chitradurga", "Hiriyur", "Hosadurga", "Holalkere", "Challakere"] },
  { name: "Dakshina Kannada", region: "Karavali Coast", latitude: 12.9141, longitude: 74.856, taluks: ["Mangaluru", "Bantwal", "Belthangady", "Puttur", "Sullia", "Moodabidri"] },
  { name: "Davanagere", region: "Central Karnataka", latitude: 14.4644, longitude: 75.9218, taluks: ["Davanagere", "Harihara", "Channagiri", "Honnali", "Jagalur"] },
  { name: "Dharwad", region: "Kittur Karnataka", latitude: 15.4589, longitude: 75.0078, taluks: ["Dharwad", "Hubballi", "Kalghatgi", "Kundgol", "Navalgund"] },
  { name: "Gadag", region: "Kittur Karnataka", latitude: 15.4315, longitude: 75.6355, taluks: ["Gadag", "Mundargi", "Ron", "Shirahatti", "Nargund"] },
  { name: "Hassan", region: "Old Mysuru", latitude: 13.0033, longitude: 76.1004, taluks: ["Hassan", "Belur", "Channarayapatna", "Sakleshpur", "Arkalgud", "Arsikere"] },
  { name: "Haveri", region: "Kittur Karnataka", latitude: 14.7951, longitude: 75.3991, taluks: ["Haveri", "Ranebennur", "Hangal", "Shiggaon", "Byadgi", "Savanur"] },
  { name: "Kalaburagi", region: "Kalyana Karnataka", latitude: 17.3297, longitude: 76.8343, taluks: ["Kalaburagi", "Chittapur", "Aland", "Chincholi", "Sedam", "Jewargi"] },
  { name: "Kodagu", region: "Malnad & Western Ghats", latitude: 12.4244, longitude: 75.7382, taluks: ["Madikeri", "Virajpet", "Somwarpet", "Kushalnagar", "Ponnampet"] },
  { name: "Kolar", region: "Bengaluru Region", latitude: 13.1362, longitude: 78.1291, taluks: ["Kolar", "Bangarapet", "KGF", "Mulbagal", "Malur", "Srinivaspur"] },
  { name: "Koppal", region: "Kalyana Karnataka", latitude: 15.3455, longitude: 76.1548, taluks: ["Koppal", "Gangavathi", "Kanakagiri", "Kuknoor", "Yelburga"] },
  { name: "Mandya", region: "Old Mysuru", latitude: 12.5218, longitude: 76.8951, taluks: ["Mandya", "Srirangapatna", "Pandavapura", "Maddur", "Malavalli", "Krishnarajapet"] },
  { name: "Mysuru", region: "Old Mysuru", latitude: 12.2958, longitude: 76.6394, taluks: ["Mysuru", "Nanjangud", "Hunsur", "T. Narasipura", "Periyapatna", "H.D. Kote"] },
  { name: "Raichur", region: "Kalyana Karnataka", latitude: 16.212, longitude: 77.3439, taluks: ["Raichur", "Lingsugur", "Devadurga", "Manvi", "Sindhanur"] },
  { name: "Ramanagara", region: "Bengaluru Region", latitude: 12.715, longitude: 77.2814, taluks: ["Ramanagara", "Channapatna", "Kanakapura", "Magadi"] },
  { name: "Shivamogga", region: "Malnad & Western Ghats", latitude: 13.9299, longitude: 75.5681, taluks: ["Shivamogga", "Sagara", "Thirthahalli", "Hosanagara", "Soraba", "Bhadravathi"] },
  { name: "Tumakuru", region: "Central Karnataka", latitude: 13.3379, longitude: 77.1173, taluks: ["Tumakuru", "Madhugiri", "Tiptur", "Kunigal", "Sira", "Pavagada"] },
  { name: "Udupi", region: "Karavali Coast", latitude: 13.3409, longitude: 74.7421, taluks: ["Udupi", "Kundapura", "Karkala", "Kaup", "Hebri", "Brahmavar"] },
  { name: "Uttara Kannada", region: "Karavali Coast", latitude: 14.7937, longitude: 74.6869, taluks: ["Karwar", "Kumta", "Sirsi", "Honnavar", "Dandeli", "Siddapur", "Yellapur"] },
  { name: "Vijayanagara", region: "Kalyana Karnataka", latitude: 15.2689, longitude: 76.3909, taluks: ["Hosapete", "Hagaribommanahalli", "Hadagali", "Harapanahalli", "Kudligi"] },
  { name: "Vijayapura", region: "Kittur Karnataka", latitude: 16.8302, longitude: 75.71, taluks: ["Vijayapura", "Basavana Bagewadi", "Indi", "Muddebihal", "Sindagi"] },
  { name: "Yadgir", region: "Kalyana Karnataka", latitude: 16.77, longitude: 77.1376, taluks: ["Yadgir", "Shahapur", "Shorapur", "Gurmitkal", "Wadagera"] },
];

export const KARNATAKA_DISTRICTS = KARNATAKA_DISTRICTS_META.map((d) => d.name);

export const TOURIST_CATEGORIES = [
  { key: "HISTORICAL", label: "Historical Places & Monuments" },
  { key: "FORT_PALACE", label: "Forts & Palaces" },
  { key: "TEMPLE", label: "Temples & Religious Places" },
  { key: "BEACH_COASTAL", label: "Beaches & Coastal" },
  { key: "WATERFALL", label: "Waterfalls" },
  { key: "HILL_STATION", label: "Hill Stations & Viewpoints" },
  { key: "ADVENTURE", label: "Trekking & Adventure" },
  { key: "WILDLIFE", label: "Wildlife Sanctuaries" },
  { key: "NATIONAL_PARK", label: "National Parks" },
  { key: "NATURE", label: "Forests & Nature" },
  { key: "LAKE_DAM", label: "Lakes & Dams" },
  { key: "RIVER_BACKWATER", label: "Rivers & Backwaters" },
  { key: "CAVE_ROCK", label: "Caves & Rock Formations" },
  { key: "MUSEUM_GALLERY", label: "Museums & Art Galleries" },
  { key: "CULTURAL", label: "Cultural & Heritage Villages" },
  { key: "LOCAL_FOOD", label: "Local Food & Famous Kitchens" },
  { key: "HIDDEN_GEM", label: "Hidden Tourist Places" },
  { key: "ECO_TOURISM", label: "Eco-Tourism Destinations" },
  { key: "HOMESTAY_RURAL", label: "Homestays & Rural Tourism" },
  { key: "FAMILY_PICNIC", label: "Family & Picnic Destinations" },
  { key: "PHOTOGRAPHY", label: "Photography Locations" },
  // Preserve legacy aliases cleanly
  { key: "HERITAGE", label: "Heritage Sites" },
] as const;

export function getCategoryLabel(key: string): string {
  return TOURIST_CATEGORIES.find((c) => c.key === key)?.label ?? key.replace(/_/g, " ");
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}
