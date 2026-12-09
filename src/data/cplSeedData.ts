import {
  AssessmentRecord,
  QuantityItem,
  SystemSettings,
  TransportZone,
} from '../types/quote';

export const KUMASI_ZONES: {
  zone: TransportZone;
  label: string;
  timeRange: string;
  areas: string[];
}[] = [
  {
    zone: 'local',
    label: 'Nearby (Kwadaso-Ohwimase Axis)',
    timeRange: '5 to 15 mins from base',
    areas: [
      'Ohwimase',
      'Kwadaso',
      'Bebu',
      'Bohyen',
      'Abrepo',
      'Santasi',
      'Patasi',
      'Tanoso',
      'Denkyemuoso',
      'Atasemanso',
      'Dakodwom',
      'Sofoline',
      'Asuoyeboah',
      'IPR',
      'Apire',
      'Nyankyerenease',
      'Edwenase',
    ],
  },
  {
    zone: 'metro',
    label: 'Within Town (Kumasi Metro)',
    timeRange: '15 to 35 mins from base',
    areas: [
      'Ahodwo',
      'Nhyiaeso',
      'Adum',
      'Danyame',
      'TUC',
      'Bantama',
      'Adiembra',
      'Asokwa',
      'Amakom',
      'Asafo',
      'Suame',
      'Tafo',
      'Kronum',
      'Atonsu',
      'Gyinyase',
      'KNUST',
      'Ayigya',
      'Bomso',
      'Oforikrom',
      'Ayeduase',
      'Kotei',
      'Boadi',
      'Emena',
      'Kentinkrono',
      'Buokrom',
      'Airport Roundabout',
      'Dichemso',
    ],
  },
  {
    zone: 'outskirts',
    label: 'Far / Outskirts (Greater Kumasi)',
    timeRange: '35 to 60+ mins from base',
    areas: [
      'Ejisu',
      'Fumesua',
      'Kwamo',
      'Pankrono',
      'Atimatim',
      'Ahwiaa',
      'Mamponteng',
      'Kenyasi',
      'Meduma',
      'Kodie',
      'Afrancho',
      'Offinso',
      'Barekese',
      'Abuakwa',
      'Nkawie',
      'Toase',
      'Sepaase',
      'Trede',
      'Pakyi No. 1',
      'Pakyi No. 2',
      'Aputuogya',
      'Esreso',
      'Feyiase',
      'Kuntenase',
      'Kokoben',
    ],
  },
];

export function detectKumasiZone(locationInput: string): TransportZone | null {
  const clean = locationInput.trim().toLowerCase();
  if (!clean) return null;
  for (const group of KUMASI_ZONES) {
    for (const area of group.areas) {
      if (clean.includes(area.toLowerCase())) {
        return group.zone;
      }
    }
  }
  return null;
}

export const DEFAULT_SETTINGS: SystemSettings = {
  companyName: 'Chapman Prestige Limited',
  companyAddress: 'Kwadaso-Ohwimase, Kumasi',
  companyPhone: '+233 534 134 809',
  companyEmail: 'chapmanprestigeltd1@gmail.com',
  signatoryName: 'William Chapman',
  bankName: 'CBG',
  accountName: 'Chapman Prestige Limited',
  accountNumber: '0590042100001',
  bankBranch: 'Adum, Kumasi',
  momoNumber: '0534134809',
  momoName: 'Millicent Odame',

  cleanerDailyRate: 150,
  cleanerMonthlyRate: 800,
  roomsPerCleaner: 3,
  transportLocal: 200,
  transportMetro: 350,
  transportOutskirts: 500,

  fixedMachineryFee: 300,
  baseConsumablesFee: 150,
  roomsPerConsumableStep: 3,
  consumablesStepFee: 40,
  monthlyAmortizedMaterials: 465,

  targetServiceMarginPercent: 45,
  minSafeMarginPercent: 25,
  bargainingBufferPercent: 12,
  minSofaCalloutFee: 350,

  fumigationBaseRate: 1600,
  fumigationPerRoomRate: 110,
  fumigationUlvPremium: 500,
};

export const DEFAULT_SOFA_ITEMS: QuantityItem[] = [
  { id: 'sofa-3', name: '3-Seater Sofa', unitRate: 220, quantity: 0 },
  { id: 'sofa-2', name: '2-Seater Sofa', unitRate: 150, quantity: 0 },
  { id: 'sofa-1', name: 'Single Sofa Chair / Armchair', unitRate: 120, quantity: 0 },
  { id: 'sofa-l', name: 'L-Shaped / Sectional Sofa', unitRate: 350, quantity: 0 },
  { id: 'dining-ch', name: 'Dining Chair (Upholstered)', unitRate: 40, quantity: 0 },
  { id: 'carpet-sm', name: 'Center Rug / Carpet (Standard)', unitRate: 160, quantity: 0 },
  { id: 'carpet-lg', name: 'Large Carpet / Runner', unitRate: 260, quantity: 0 },
  { id: 'mattress', name: 'Mattress Deep Extraction', unitRate: 180, quantity: 0 },
];

export const DEFAULT_CAR_ITEMS: QuantityItem[] = [
  { id: 'car-saloon', name: 'Saloon / Sedan Full Detailing', unitRate: 450, quantity: 0 },
  { id: 'car-suv', name: 'SUV / 4x4 Full Detailing', unitRate: 650, quantity: 0 },
  { id: 'car-pickup', name: 'Pickup / Van Full Detailing', unitRate: 600, quantity: 0 },
  { id: 'car-interior', name: 'Interior Seats & Roof Extraction Only', unitRate: 300, quantity: 0 },
  { id: 'car-engine', name: 'Engine Bay Steam Cleaning', unitRate: 150, quantity: 0 },
];

export const DEFAULT_LAUNDRY_ITEMS: QuantityItem[] = [
  { id: 'laun-load', name: 'Wash, Dry & Fold (Per Basket)', unitRate: 120, quantity: 0 },
  { id: 'laun-duvet', name: 'Duvet / Comforter & Bedding Set', unitRate: 100, quantity: 0 },
  { id: 'laun-curtain', name: 'Curtains / Heavy Drapes (Per Panel)', unitRate: 50, quantity: 0 },
  { id: 'laun-suit', name: 'Suit (2-Piece Dry Clean & Press)', unitRate: 80, quantity: 0 },
  { id: 'laun-trad', name: 'Traditional Wear (Kaftan / Kente)', unitRate: 70, quantity: 0 },
  { id: 'laun-shirt', name: 'Shirt / Trousers (Wash & Iron)', unitRate: 20, quantity: 0 },
];

export function createBlankAssessment(seqNumber = 1): AssessmentRecord {
  const today = new Date().toISOString().split('T')[0];
  return {
    id: `asmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    reference: `CPL-${new Date().getFullYear()}-${String(seqNumber).padStart(3, '0')}`,
    date: today,
    clientName: '',
    clientPhone: '',
    location: '',
    assessorName: '',
    status: 'provisional',
    services: ['cleaning'],
    cleaningJobType: 'one_off',
    condition: 'standard',
    equipmentMode: 'full_cpl',
    rooms: {
      bedrooms: 0,
      bathrooms: 0,
      kitchens: 0,
      livingAreas: 0,
      guestWashrooms: 0,
      balconies: 0,
      utilityRooms: 0,
      boysQuarters: 0,
      offices: 0,
      compound: 'none',
      staircase: false,
    },
    sofaItems: DEFAULT_SOFA_ITEMS.map((i) => ({ ...i })),
    carItems: DEFAULT_CAR_ITEMS.map((i) => ({ ...i })),
    laundryItems: DEFAULT_LAUNDRY_ITEMS.map((i) => ({ ...i })),
    fumigationMethod: 'ulv_fogging',
    fumigationSeverity: 'routine',
    transportZone: 'local',
    customTransportFee: 200,
    customCleanersCount: null,
    estimatedDays: null,
    customLabourCost: null,
    customMaterialsFee: null,
    customServiceCharge: null,
    discountPercent: null,
    clientOfferedPrice: null,
    bossFinalPrice: null,
    includePaymentDetails: true,
    notes: '',
  };
}

export const INITIAL_SAVED_ASSESSMENTS: AssessmentRecord[] = [];
