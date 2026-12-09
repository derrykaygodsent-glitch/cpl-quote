export type ServiceType =
  | 'cleaning'
  | 'sofa_carpet'
  | 'fumigation'
  | 'car_detailing'
  | 'laundry';

export type CleaningJobType =
  | 'one_off'
  | 'post_construction'
  | 'monthly_contract'
  | 'commercial_venue';

export type SoilCondition = 'standard' | 'moderate' | 'heavy';

export type EquipmentSupplyMode = 'full_cpl' | 'chemicals_only' | 'client_supplied';

export type CompoundSize = 'none' | 'standard' | 'large';

export type TransportZone = 'local' | 'metro' | 'outskirts' | 'custom';

export type ApprovalStatus = 'provisional' | 'pending_boss' | 'final_approved';

export interface RoomAssessment {
  bedrooms: number;
  bathrooms: number;
  kitchens: number;
  livingAreas: number;
  guestWashrooms: number;
  balconies: number;
  utilityRooms: number;
  boysQuarters: number;
  offices: number;
  compound: CompoundSize;
  staircase: boolean;
}

export interface QuantityItem {
  id: string;
  name: string;
  unitRate: number;
  quantity: number;
}

export interface AssessmentRecord {
  id: string;
  reference: string;
  date: string;
  clientName: string;
  clientPhone: string;
  location: string;
  assessorName: string;
  status: ApprovalStatus;

  services: ServiceType[];
  cleaningJobType: CleaningJobType;
  condition: SoilCondition;
  equipmentMode: EquipmentSupplyMode;
  rooms: RoomAssessment;

  sofaItems: QuantityItem[];
  carItems: QuantityItem[];
  laundryItems: QuantityItem[];

  fumigationMethod: 'standard_spray' | 'ulv_fogging';
  fumigationSeverity: 'routine' | 'heavy';

  transportZone: TransportZone;
  customTransportFee: number;

  // Manual adjustments / Boss finalization
  customCleanersCount: number | null;
  estimatedDays?: number | null;
  customLabourCost?: number | null;
  customMaterialsFee: number | null;
  customServiceCharge: number | null;
  discountPercent?: number | null;
  clientOfferedPrice: number | null;
  bossFinalPrice: number | null;
  includePaymentDetails: boolean;
  notes: string;
}

export interface SystemSettings {
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  signatoryName: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  bankBranch: string;
  momoNumber: string;
  momoName: string;

  // Labour & Transport
  cleanerDailyRate: number;
  cleanerMonthlyRate: number;
  roomsPerCleaner: number;
  transportLocal: number;
  transportMetro: number;
  transportOutskirts: number;

  // Cleaning Materials & Machinery (Fixed Machinery + Step-Based Consumables)
  fixedMachineryFee: number; // Fixed fee for machines, vacuum, blower, buckets, mops
  baseConsumablesFee: number; // Base soaps, powder, disinfectant for up to 5 areas
  roomsPerConsumableStep: number; // e.g. every 3 extra rooms
  consumablesStepFee: number; // e.g. +GH₵ 40 per step of 3 rooms
  monthlyAmortizedMaterials: number;

  // Pricing & Bargaining Protection Rules
  targetServiceMarginPercent: number;
  minSafeMarginPercent: number;
  bargainingBufferPercent: number;
  minSofaCalloutFee: number;

  // Fumigation
  fumigationBaseRate: number;
  fumigationPerRoomRate: number;
  fumigationUlvPremium: number;
}
