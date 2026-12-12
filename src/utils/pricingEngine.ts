import {
  AssessmentRecord,
  RoomAssessment,
  SystemSettings,
} from '../types/quote';

export interface LineBreakdownItem {
  label: string;
  detail: string;
  amount: number;
}

export type BargainSafetyStatus = 'safe' | 'tight' | 'loss';

export interface AssessmentCalculation {
  totalRoomsCount: number;
  scopeSummaryList: string[];
  recommendedCleaners: number;
  effectiveCleaners: number;

  // Component Costs
  labourCost: number;
  machineryPortion: number;
  consumablesPortion: number;
  materialsCost: number; // machineryPortion + consumablesPortion
  transportCost: number;
  serviceCharge: number;
  serviceAndLogisticsCost: number;

  // Department Subtotals
  cleaningSubtotal: number;
  sofaSubtotal: number;
  fumigationSubtotal: number;
  carSubtotal: number;
  laundrySubtotal: number;

  // Bargaining & Margin Guard
  directCost: number;
  walkAwayFloor: number;
  targetQuote: number;
  initialAskPrice: number;
  maxSafeDiscount: number;

  // Active & Bargain Evaluation
  discountPercent: number;
  discountAmount: number;
  effectiveQuoteTotal: number;
  evaluatedOffer: number;
  offerMarginAmount: number;
  offerMarginPercent: number;
  offerSafety: BargainSafetyStatus;
  offerDifferenceFromFloor: number;

  lineItems: LineBreakdownItem[];
}

export function getRoomScopeList(rooms: RoomAssessment): string[] {
  const list: string[] = [];
  if (rooms.bedrooms > 0) list.push(`${rooms.bedrooms} Bedroom${rooms.bedrooms > 1 ? 's' : ''}`);
  if (rooms.bathrooms > 0) list.push(`${rooms.bathrooms} Bathroom${rooms.bathrooms > 1 ? 's' : ''}`);
  if (rooms.kitchens > 0) list.push(`${rooms.kitchens} Kitchen${rooms.kitchens > 1 ? 's' : ''}`);
  if (rooms.livingAreas > 0) list.push(`${rooms.livingAreas} Hall${rooms.livingAreas > 1 ? 's' : ''}`);
  if (rooms.guestWashrooms > 0) list.push(`${rooms.guestWashrooms} Guest Washroom${rooms.guestWashrooms > 1 ? 's' : ''}`);
  if (rooms.balconies > 0) list.push(`${rooms.balconies} Balcon${rooms.balconies > 1 ? 'ies' : 'y'}`);
  if (rooms.utilityRooms > 0) list.push(`${rooms.utilityRooms} Laundry / Store`);
  if (rooms.boysQuarters > 0) list.push(`${rooms.boysQuarters} Boys Quarters`);
  if (rooms.offices > 0) list.push(`${rooms.offices} Study / Office`);
  if (rooms.compound === 'standard') list.push('Outside Compound');
  if (rooms.compound === 'large') list.push('Large Compound');
  if (rooms.staircase) list.push('Staircase');
  return list;
}

export function countRoomsTotal(rooms: RoomAssessment): number {
  return (
    rooms.bedrooms +
    rooms.bathrooms +
    rooms.kitchens +
    rooms.livingAreas +
    rooms.guestWashrooms +
    rooms.balconies +
    rooms.utilityRooms +
    rooms.boysQuarters +
    rooms.offices +
    (rooms.compound === 'standard' ? 1 : rooms.compound === 'large' ? 2 : 0) +
    (rooms.staircase ? 1 : 0)
  );
}

function roundToNearest50(val: number): number {
  return Math.round(val / 50) * 50;
}

function roundToNearest100(val: number): number {
  return Math.round(val / 100) * 100;
}

export function calculatePaymentSplit(total: number): {
  advance70: number;
  balance30: number;
} {
  const cleanTotal = Math.round(total);
  if (cleanTotal <= 0) {
    return { advance70: 0, balance30: 0 };
  }
  const raw70 = cleanTotal * 0.7;
  const advance70 =
    cleanTotal >= 500
      ? roundToNearest50(raw70)
      : Math.round(raw70 / 10) * 10;
  const balance30 = Math.max(0, cleanTotal - advance70);
  return { advance70, balance30 };
}

export function calculateAssessment(
  record: AssessmentRecord,
  settings: SystemSettings
): AssessmentCalculation {
  const { rooms, services } = record;
  const totalRoomsCount = countRoomsTotal(rooms);
  const scopeSummaryList = getRoomScopeList(rooms);

  const conditionMult =
    record.condition === 'heavy'
      ? 1.35
      : record.condition === 'moderate'
      ? 1.15
      : 1.0;

  const jobTypeMult =
    record.cleaningJobType === 'post_construction' ? 1.3 : 1.0;

  // Transport Cost
  const transportCost =
    record.transportZone === 'local'
      ? settings.transportLocal
      : record.transportZone === 'metro'
      ? settings.transportMetro
      : record.transportZone === 'outskirts'
      ? settings.transportOutskirts
      : record.customTransportFee;

  // 1. Cleaning Calculation
  let recommendedCleaners = 0;
  let effectiveCleaners = 0;
  let labourCost = 0;
  let machineryPortion = 0;
  let consumablesPortion = 0;
  let materialsCost = 0;
  let serviceCharge = 0;
  let cleaningSubtotal = 0;

  const hasCleaning = services.includes('cleaning');
  const hasCleaningActivity =
    hasCleaning &&
    (totalRoomsCount > 0 ||
      record.customCleanersCount != null ||
      record.customLabourCost != null ||
      record.customMaterialsFee != null ||
      record.customServiceCharge != null);

  if (hasCleaningActivity) {
    const weightedUnits = totalRoomsCount * conditionMult * jobTypeMult;
    if (record.cleaningJobType === 'monthly_contract') {
      recommendedCleaners = Math.max(2, Math.min(6, Math.ceil(totalRoomsCount / 4)));
    } else if (weightedUnits <= 4) {
      recommendedCleaners = 2;
    } else if (weightedUnits <= 6) {
      recommendedCleaners = 3;
    } else if (weightedUnits <= 11) {
      recommendedCleaners = 4;
    } else {
      recommendedCleaners = Math.min(10, Math.ceil(weightedUnits / settings.roomsPerCleaner));
    }

    effectiveCleaners =
      record.customCleanersCount != null
        ? record.customCleanersCount
        : recommendedCleaners;

    const cleanerRate =
      record.cleaningJobType === 'monthly_contract' && totalRoomsCount <= 6
        ? settings.cleanerMonthlyRate
        : settings.cleanerDailyRate;

    const daysCount =
      record.estimatedDays != null && record.estimatedDays >= 2
        ? record.estimatedDays
        : 1;

    const autoLabourCost =
      effectiveCleaners *
      cleanerRate *
      (record.cleaningJobType === 'monthly_contract' ? 1 : daysCount);
    labourCost =
      record.customLabourCost != null ? record.customLabourCost : autoLabourCost;

    // Materials & Machinery: Fixed Machinery + Small Step-Based Consumables
    if (record.equipmentMode === 'client_supplied') {
      machineryPortion = 0;
      consumablesPortion = 0;
    } else if (record.cleaningJobType === 'monthly_contract') {
      machineryPortion = 200;
      consumablesPortion = Math.max(0, settings.monthlyAmortizedMaterials - 200);
    } else {
      // Fixed Machinery Fee (does not hike with room count)
      machineryPortion =
        record.equipmentMode === 'chemicals_only' ? 0 : settings.fixedMachineryFee;

      // Consumable Materials only step up every N rooms (e.g. every 3 rooms above 5)
      const stepSize = Math.max(2, settings.roomsPerConsumableStep || 3);
      const extraRoomsAboveBase = Math.max(0, totalRoomsCount - 5);
      const extraSteps = Math.floor(extraRoomsAboveBase / stepSize);

      const dirtExtraSoap =
        record.condition === 'heavy'
          ? 60
          : record.condition === 'moderate'
          ? 30
          : 0;

      const postConstructionExtra =
        record.cleaningJobType === 'post_construction' ? 70 : 0;

      consumablesPortion = roundToNearest50(
        settings.baseConsumablesFee +
          extraSteps * settings.consumablesStepFee +
          dirtExtraSoap +
          postConstructionExtra
      );
    }

    const autoMaterialsTotal = roundToNearest50(machineryPortion + consumablesPortion);

    materialsCost =
      record.customMaterialsFee != null
        ? Math.round(record.customMaterialsFee)
        : autoMaterialsTotal;

    // Service Charge: round total cleaning quote to a clean hundred figure (e.g. 2000, 3500, 5000)
    const baseOperating = labourCost + materialsCost + transportCost;
    const rawServiceCharge = Math.max(
      400,
      baseOperating * (settings.targetServiceMarginPercent / 100) +
        (rooms.bedrooms >= 4 ? 250 : 0)
    );
    const roundedTargetTotal = roundToNearest100(baseOperating + rawServiceCharge);
    const autoServiceCharge = Math.max(400, roundedTargetTotal - baseOperating);

    serviceCharge =
      record.customServiceCharge != null
        ? Math.round(record.customServiceCharge)
        : autoServiceCharge;

    cleaningSubtotal = labourCost + materialsCost + transportCost + serviceCharge;
  }

  // 2. Sofa & Carpet Calculation
  let sofaItemsRaw = 0;
  let sofaCallout = 0;
  let sofaSubtotal = 0;
  if (services.includes('sofa_carpet')) {
    sofaItemsRaw = record.sofaItems.reduce(
      (sum, item) => sum + item.unitRate * item.quantity,
      0
    );
    if (sofaItemsRaw > 0) {
      sofaCallout = hasCleaning
        ? 0
        : roundToNearest50(settings.minSofaCalloutFee + transportCost);
      sofaSubtotal = sofaItemsRaw + sofaCallout;
    }
  }

  // 3. Fumigation Calculation
  let fumigationSubtotal = 0;
  if (services.includes('fumigation')) {
    const severityMult = record.fumigationSeverity === 'heavy' ? 1.2 : 1.0;
    const baseSpray = roundToNearest100(
      (settings.fumigationBaseRate + totalRoomsCount * settings.fumigationPerRoomRate) *
        severityMult
    );
    fumigationSubtotal =
      record.fumigationMethod === 'ulv_fogging'
        ? baseSpray + settings.fumigationUlvPremium
        : baseSpray;
  }

  // 4. Car Detailing Calculation
  let carSubtotal = 0;
  if (services.includes('car_detailing')) {
    const rawCar = record.carItems.reduce(
      (sum, item) => sum + item.unitRate * item.quantity,
      0
    );
    carSubtotal =
      rawCar > 0 && !hasCleaning && !services.includes('sofa_carpet')
        ? rawCar + transportCost
        : rawCar;
  }

  // 5. Laundry Calculation
  let laundrySubtotal = 0;
  if (services.includes('laundry')) {
    laundrySubtotal = record.laundryItems.reduce(
      (sum, item) => sum + item.unitRate * item.quantity,
      0
    );
  }

  // Line items for Quote Sheet (Only Labour shows cleaner count; zero commentary on Materials & Service Charge)
  const lineItems: LineBreakdownItem[] = [];
  if (hasCleaningActivity) {
    const daysCount =
      record.estimatedDays != null && record.estimatedDays >= 2
        ? record.estimatedDays
        : 1;
    const cleanerLabel = `${effectiveCleaners} Cleaner${effectiveCleaners > 1 ? 's' : ''}`;
    lineItems.push({
      label: 'Labour',
      detail: daysCount >= 2 ? `${cleanerLabel}, ${daysCount} Days` : cleanerLabel,
      amount: labourCost,
    });
    if (materialsCost > 0) {
      lineItems.push({
        label:
          record.equipmentMode === 'chemicals_only'
            ? 'Cleaning Materials'
            : 'Materials & Machinery',
        detail: '',
        amount: materialsCost,
      });
    }
    lineItems.push({
      label: 'Service Charge, Logistics & Supervision',
      detail: '',
      amount: serviceCharge + transportCost,
    });
  }

  if (services.includes('sofa_carpet')) {
    record.sofaItems
      .filter((i) => i.quantity > 0)
      .forEach((item) => {
        lineItems.push({
          label: `Cleaning of ${item.name}`,
          detail: `${item.quantity} x GH₵ ${item.unitRate}`,
          amount: item.unitRate * item.quantity,
        });
      });
    if (sofaCallout > 0) {
      lineItems.push({
        label: 'Service Charge, Logistics & Supervision',
        detail: '',
        amount: sofaCallout,
      });
    }
  }

  if (services.includes('fumigation') && fumigationSubtotal > 0) {
    lineItems.push({
      label:
        record.fumigationMethod === 'ulv_fogging'
          ? 'Fumigation & Pest Control (Fogging)'
          : 'Fumigation & Pest Control (Standard Spray)',
      detail: `${totalRoomsCount} areas covered`,
      amount: fumigationSubtotal,
    });
  }

  if (services.includes('car_detailing')) {
    record.carItems
      .filter((i) => i.quantity > 0)
      .forEach((item) => {
        lineItems.push({
          label: item.name,
          detail: `${item.quantity} x GH₵ ${item.unitRate}`,
          amount: item.unitRate * item.quantity,
        });
      });
    if (carSubtotal > 0 && !hasCleaning && !services.includes('sofa_carpet')) {
      lineItems.push({
        label: 'Service Charge, Logistics & Supervision',
        detail: '',
        amount: transportCost,
      });
    }
  }

  if (services.includes('laundry')) {
    record.laundryItems
      .filter((i) => i.quantity > 0)
      .forEach((item) => {
        lineItems.push({
          label: item.name,
          detail: `${item.quantity} x GH₵ ${item.unitRate}`,
          amount: item.unitRate * item.quantity,
        });
      });
  }

  // Totals & Bargaining Guard Math
  const targetQuote =
    cleaningSubtotal + sofaSubtotal + fumigationSubtotal + carSubtotal + laundrySubtotal;

  const cleaningDirect = hasCleaningActivity ? labourCost + materialsCost + transportCost : 0;
  const otherDepartmentsTotal =
    sofaSubtotal + fumigationSubtotal + carSubtotal + laundrySubtotal;
  const otherDepartmentsDirect = Math.round(otherDepartmentsTotal * 0.58);

  const directCost = cleaningDirect + otherDepartmentsDirect;

  const walkAwayFloor = roundToNearest100(
    Math.min(
      targetQuote,
      directCost * (1 + settings.minSafeMarginPercent / 100)
    )
  );

  const initialAskPrice = roundToNearest100(
    targetQuote * (1 + settings.bargainingBufferPercent / 100)
  );

  const maxSafeDiscount = Math.max(0, initialAskPrice - walkAwayFloor);

  const activeDiscountPercent =
    record.discountPercent != null && record.discountPercent > 0
      ? Math.min(100, Math.max(0, record.discountPercent))
      : 0;

  const rawDiscounted =
    activeDiscountPercent > 0
      ? targetQuote * (1 - activeDiscountPercent / 100)
      : targetQuote;

  const discountedFromPercent =
    activeDiscountPercent > 0
      ? Math.max(0, targetQuote >= 1000 ? roundToNearest50(rawDiscounted) : Math.round(rawDiscounted / 10) * 10)
      : null;

  const discountAmount =
    discountedFromPercent != null ? Math.max(0, targetQuote - discountedFromPercent) : 0;

  const effectiveQuoteTotal = Math.round(
    record.bossFinalPrice != null && record.bossFinalPrice > 0
      ? record.bossFinalPrice
      : record.clientOfferedPrice != null && record.clientOfferedPrice > 0
      ? record.clientOfferedPrice
      : discountedFromPercent != null
      ? discountedFromPercent
      : targetQuote
  );

  const evaluatedOffer =
    record.clientOfferedPrice != null && record.clientOfferedPrice > 0
      ? record.clientOfferedPrice
      : discountedFromPercent != null
      ? discountedFromPercent
      : effectiveQuoteTotal;

  const offerMarginAmount = evaluatedOffer - directCost;
  const offerMarginPercent =
    evaluatedOffer > 0 ? Math.round((offerMarginAmount / evaluatedOffer) * 100) : 0;
  const offerDifferenceFromFloor = evaluatedOffer - walkAwayFloor;

  let offerSafety: BargainSafetyStatus = 'safe';
  if (evaluatedOffer < walkAwayFloor) {
    offerSafety = 'loss';
  } else if (evaluatedOffer < targetQuote) {
    offerSafety = 'tight';
  }

  return {
    totalRoomsCount,
    scopeSummaryList,
    recommendedCleaners,
    effectiveCleaners,
    labourCost,
    machineryPortion,
    consumablesPortion,
    materialsCost,
    transportCost,
    serviceCharge,
    serviceAndLogisticsCost: hasCleaningActivity ? serviceCharge + transportCost : 0,
    cleaningSubtotal,
    sofaSubtotal,
    fumigationSubtotal,
    carSubtotal,
    laundrySubtotal,
    directCost,
    walkAwayFloor,
    targetQuote,
    initialAskPrice,
    maxSafeDiscount,
    discountPercent: activeDiscountPercent,
    discountAmount,
    effectiveQuoteTotal,
    evaluatedOffer,
    offerMarginAmount,
    offerMarginPercent,
    offerSafety,
    offerDifferenceFromFloor,
    lineItems,
  };
}

export function formatCurrency(amount: number): string {
  return `GH₵ ${amount.toLocaleString('en-GH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatWholeCurrency(amount: number): string {
  return `GH₵ ${Math.round(amount).toLocaleString('en-GH')}`;
}
