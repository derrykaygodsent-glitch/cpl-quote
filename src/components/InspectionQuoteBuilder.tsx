import React, { useRef, useState } from 'react';
import {
  detectKumasiZone,
  KUMASI_ZONES,
} from '../data/cplSeedData';
import {
  ApprovalStatus,
  AssessmentRecord,
  CleaningJobType,
  RoomAssessment,
  ServiceType,
  SoilCondition,
  SystemSettings,
  TransportZone,
} from '../types/quote';
import {
  AssessmentCalculation,
  formatCurrency,
  formatWholeCurrency,
} from '../utils/pricingEngine';
import { downloadInvoicePdf } from '../utils/pdfExport';
import { CplDocumentPreview } from './CplDocumentPreview';

interface InspectionQuoteBuilderProps {
  record: AssessmentRecord;
  onChange: (next: AssessmentRecord) => void;
  calc: AssessmentCalculation;
  settings: SystemSettings;
  onSaveAssessment: () => void;
  savedNotification: boolean;
}

const SERVICE_TABS: { id: ServiceType; label: string }[] = [
  { id: 'cleaning', label: 'House Cleaning' },
  { id: 'sofa_carpet', label: 'Sofa & Carpet' },
  { id: 'fumigation', label: 'Fumigation' },
  { id: 'car_detailing', label: 'Car Detailing' },
  { id: 'laundry', label: 'Laundry' },
];

const MAIN_ROOMS: { key: keyof RoomAssessment; label: string }[] = [
  { key: 'bedrooms', label: 'Bedrooms' },
  { key: 'bathrooms', label: 'Bathrooms' },
  { key: 'kitchens', label: 'Kitchens' },
  { key: 'livingAreas', label: 'Halls' },
];

const EXTRA_ROOMS: { key: keyof RoomAssessment; label: string }[] = [
  { key: 'guestWashrooms', label: 'Guest Washroom' },
  { key: 'balconies', label: 'Balcony' },
  { key: 'utilityRooms', label: 'Laundry / Store' },
  { key: 'boysQuarters', label: 'Boys Quarters' },
  { key: 'offices', label: 'Study / Office' },
];

export const InspectionQuoteBuilder: React.FC<InspectionQuoteBuilderProps> = ({
  record,
  onChange,
  calc,
  settings,
  onSaveAssessment,
  savedNotification,
}) => {
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showZoneGuide, setShowZoneGuide] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const pdfCaptureRef = useRef<HTMLDivElement | null>(null);

  const handleDownloadPdf = async () => {
    if (!pdfCaptureRef.current || generatingPdf) return;
    setGeneratingPdf(true);
    try {
      await downloadInvoicePdf(
        pdfCaptureRef.current,
        record.clientName,
        record.reference
      );
    } finally {
      setGeneratingPdf(false);
    }
  };

  const toggleService = (service: ServiceType) => {
    const active = record.services.includes(service);
    let nextServices: ServiceType[];
    if (active) {
      if (record.services.length === 1) return;
      nextServices = record.services.filter((s) => s !== service);
    } else {
      nextServices = [...record.services, service];
    }

    let nextSofas = record.sofaItems;
    if (
      service === 'sofa_carpet' &&
      !active &&
      record.sofaItems.every((i) => i.quantity === 0)
    ) {
      nextSofas = record.sofaItems.map((i, idx) =>
        idx === 0 ? { ...i, quantity: 1 } : i
      );
    }

    let nextCars = record.carItems;
    if (
      service === 'car_detailing' &&
      !active &&
      record.carItems.every((i) => i.quantity === 0)
    ) {
      nextCars = record.carItems.map((i, idx) =>
        idx === 0 ? { ...i, quantity: 1 } : i
      );
    }

    let nextLaundry = record.laundryItems;
    if (
      service === 'laundry' &&
      !active &&
      record.laundryItems.every((i) => i.quantity === 0)
    ) {
      nextLaundry = record.laundryItems.map((i, idx) =>
        idx === 0 ? { ...i, quantity: 1 } : i
      );
    }

    onChange({
      ...record,
      services: nextServices,
      sofaItems: nextSofas,
      carItems: nextCars,
      laundryItems: nextLaundry,
    });
  };

  const adjustRoom = (key: keyof RoomAssessment, delta: number) => {
    const current = Number(record.rooms[key] || 0);
    onChange({
      ...record,
      rooms: {
        ...record.rooms,
        [key]: Math.max(0, current + delta),
      },
      customCleanersCount: null,
      customLabourCost: null,
      customMaterialsFee: null,
      customServiceCharge: null,
    });
  };

  const updateItemQty = (
    listKey: 'sofaItems' | 'carItems' | 'laundryItems',
    id: string,
    delta: number
  ) => {
    onChange({
      ...record,
      [listKey]: record[listKey].map((item) =>
        item.id === id ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
      ),
    });
  };

  const updateItemRate = (
    listKey: 'sofaItems' | 'carItems' | 'laundryItems',
    id: string,
    rate: number
  ) => {
    onChange({
      ...record,
      [listKey]: record[listKey].map((item) =>
        item.id === id ? { ...item, unitRate: Math.max(0, rate) } : item
      ),
    });
  };

  const handleLocationChange = (loc: string) => {
    const detected = detectKumasiZone(loc);
    const nextZone = detected || (record.transportZone === 'custom' ? 'local' : record.transportZone);
    const baseZoneFee =
      nextZone === 'metro'
        ? settings.transportMetro
        : nextZone === 'outskirts'
        ? settings.transportOutskirts
        : settings.transportLocal;

    onChange({
      ...record,
      location: loc,
      transportZone: nextZone,
      customTransportFee: baseZoneFee,
    });
  };

  const getBaseZoneRate = (): number => {
    const detected = detectKumasiZone(record.location);
    const zone = record.transportZone !== 'custom' ? record.transportZone : detected || 'local';
    if (zone === 'metro') return settings.transportMetro;
    if (zone === 'outskirts') return settings.transportOutskirts;
    return settings.transportLocal;
  };

  const handleCopySummary = () => {
    const advance70 = Math.round(calc.effectiveQuoteTotal * 0.7 * 100) / 100;
    const balance30 = Math.round((calc.effectiveQuoteTotal - advance70) * 100) / 100;

    const lines = [
      `*${settings.companyName.toUpperCase()}*`,
      `Client: ${record.clientName || 'Valued Client'}${
        record.location ? ` (${record.location})` : ''
      }`,
      `----------------------------------`,
    ];

    if (
      (record.services.includes('cleaning') || record.services.includes('fumigation')) &&
      calc.scopeSummaryList.length > 0
    ) {
      lines.push(
        `Work Covered (${calc.totalRoomsCount} Areas): ${calc.scopeSummaryList.join(', ')}`
      );
    }

    calc.lineItems.forEach((item) => {
      const desc = item.detail ? `${item.label} (${item.detail})` : item.label;
      lines.push(`• ${desc}: ${formatCurrency(item.amount)}`);
    });

    if (calc.discountPercent > 0 && calc.discountAmount > 0) {
      lines.push(
        `• Discount (${calc.discountPercent}% Off): -${formatWholeCurrency(calc.discountAmount)}`
      );
    }

    lines.push(`----------------------------------`);
    lines.push(`*Total Amount: ${formatCurrency(calc.effectiveQuoteTotal)}*`);
    lines.push(`*70% Advance (Before Work Begins): ${formatCurrency(advance70)}*`);
    lines.push(`*30% Balance (Upon Completion): ${formatCurrency(balance30)}*`);
    lines.push(`----------------------------------`);
    lines.push(`Bank: ${settings.bankName} (${settings.accountNumber})`);
    lines.push(`MoMo: ${settings.momoNumber} (${settings.momoName})`);
    lines.push(`Email: ${settings.companyEmail}`);

    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start no-print print:hidden">
        {/* LEFT SIDE: EASY TOUCH COUNTERS */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. PICK SERVICE */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Select Service
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {SERVICE_TABS.map((tab) => {
                const isSelected = record.services.includes(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => toggleService(tab.id)}
                    className={`py-3 px-3 rounded-xl text-xs sm:text-sm font-bold border transition active:scale-[0.98] ${
                      isSelected
                        ? 'bg-[#1B396B] text-white border-[#1B396B] shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. ROOM COUNTER (FOR CLEANING & FUMIGATION) */}
          {(record.services.includes('cleaning') ||
            record.services.includes('fumigation')) && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#1B396B]">Count Rooms</h2>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#8DC53E]/20 text-[#1B396B]">
                  {calc.totalRoomsCount} Areas &middot; {calc.effectiveCleaners} Cleaners
                </span>
              </div>

              {/* Big Easy Touch Cards for Main Rooms */}
              <div className="grid grid-cols-2 gap-3">
                {MAIN_ROOMS.map((field) => {
                  const count = Number(record.rooms[field.key] || 0);
                  return (
                    <div
                      key={field.key}
                      className="border border-slate-200 bg-slate-50/70 rounded-xl p-3.5 flex flex-col justify-between"
                    >
                      <span className="text-xs sm:text-sm font-bold text-slate-700 mb-2">
                        {field.label}
                      </span>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => adjustRoom(field.key, -1)}
                          className="w-11 h-11 rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-xl font-bold shadow-sm"
                        >
                          -
                        </button>
                        <span className="text-xl sm:text-2xl font-bold tabular-nums text-[#1B396B]">
                          {count}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustRoom(field.key, 1)}
                          className="w-11 h-11 rounded-xl bg-[#1B396B] text-white hover:bg-[#12274A] active:scale-95 flex items-center justify-center text-xl font-bold shadow-sm"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Extra Areas Simple Tap Pills */}
              <div>
                <div className="text-xs font-bold text-slate-500 mb-2">
                  Other Areas (Tap to Add)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {EXTRA_ROOMS.map((field) => {
                    const count = Number(record.rooms[field.key] || 0);
                    return (
                      <div
                        key={field.key}
                        className={`rounded-xl border px-3 py-2.5 flex items-center justify-between ${
                          count > 0
                            ? 'border-[#1B396B] bg-blue-50/50'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <span className="text-xs font-semibold text-slate-700">
                          {field.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustRoom(field.key, -1)}
                            className="w-8 h-8 rounded-lg border border-slate-300 bg-white text-slate-700 font-bold flex items-center justify-center"
                          >
                            -
                          </button>
                          <span className="w-5 text-center text-sm font-bold text-[#1B396B] tabular-nums">
                            {count}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustRoom(field.key, 1)}
                            className="w-8 h-8 rounded-lg bg-[#1B396B] text-white font-bold flex items-center justify-center"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Outside Compound Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...record,
                        rooms: {
                          ...record.rooms,
                          compound:
                            record.rooms.compound === 'none' ? 'standard' : 'none',
                        },
                      })
                    }
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-between text-xs font-bold transition ${
                      record.rooms.compound !== 'none'
                        ? 'bg-[#1B396B] text-white border-[#1B396B]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <span>Outside Compound</span>
                    <span>{record.rooms.compound !== 'none' ? 'Yes' : 'No'}</span>
                  </button>

                  {/* Staircase Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...record,
                        rooms: {
                          ...record.rooms,
                          staircase: !record.rooms.staircase,
                        },
                      })
                    }
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-between text-xs font-bold transition ${
                      record.rooms.staircase
                        ? 'bg-[#1B396B] text-white border-[#1B396B]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    <span>Staircase</span>
                    <span>{record.rooms.staircase ? 'Yes' : 'No'}</span>
                  </button>
                </div>
              </div>

              {/* Simple Job Type & Dirt Level Buttons */}
              {record.services.includes('cleaning') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">
                      Type of Cleaning
                    </label>
                    <select
                      value={record.cleaningJobType}
                      onChange={(e) =>
                        onChange({
                          ...record,
                          cleaningJobType: e.target.value as CleaningJobType,
                          customCleanersCount: null,
                          customMaterialsFee: null,
                          customServiceCharge: null,
                        })
                      }
                      className="w-full h-11 border border-slate-300 rounded-xl px-3 text-sm font-semibold bg-white text-slate-800"
                    >
                      <option value="one_off">One-Time Full Cleaning</option>
                      <option value="post_construction">New Building / Post-Construction</option>
                      <option value="monthly_contract">Monthly Cleaning</option>
                      <option value="commercial_venue">Event Center / Commercial</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">
                      How Dirty is the Place?
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 h-11">
                      {(
                        [
                          { id: 'standard', label: 'Normal' },
                          { id: 'moderate', label: 'Medium' },
                          { id: 'heavy', label: 'Very Dirty' },
                        ] as { id: SoilCondition; label: string }[]
                      ).map((lvl) => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...record,
                              condition: lvl.id,
                              customCleanersCount: null,
                              customMaterialsFee: null,
                              customServiceCharge: null,
                            })
                          }
                          className={`rounded-xl text-xs font-bold border transition ${
                            record.condition === lvl.id
                              ? 'bg-[#1B396B] text-white border-[#1B396B]'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SOFA & CARPET ITEMS */}
          {record.services.includes('sofa_carpet') && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#1B396B] mb-3">
                Sofa &amp; Carpet Items
              </h2>
              <div className="space-y-2.5">
                {record.sofaItems.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      item.quantity > 0
                        ? 'border-[#1B396B] bg-blue-50/40'
                        : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="text-xs sm:text-sm font-bold text-slate-800">
                        {item.name}
                      </div>
                      <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                        <span>GH₵</span>
                        <input
                          type="number"
                          value={item.unitRate}
                          onChange={(e) =>
                            updateItemRate('sofaItems', item.id, Number(e.target.value))
                          }
                          className="w-20 border border-slate-300 rounded-lg px-2 py-1 font-bold text-slate-800 bg-white"
                        />
                        <span>each</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => updateItemQty('sofaItems', item.id, -1)}
                        className="w-10 h-10 rounded-xl border border-slate-300 bg-white text-slate-800 font-bold text-lg flex items-center justify-center shadow-sm"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-base font-bold text-[#1B396B] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateItemQty('sofaItems', item.id, 1)}
                        className="w-10 h-10 rounded-xl bg-[#1B396B] text-white font-bold text-lg flex items-center justify-center shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FUMIGATION */}
          {record.services.includes('fumigation') && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#1B396B] mb-3">Fumigation Type</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...record, fumigationMethod: 'standard_spray' })
                  }
                  className={`p-4 rounded-xl border text-left transition ${
                    record.fumigationMethod === 'standard_spray'
                      ? 'bg-[#1B396B] text-white border-[#1B396B]'
                      : 'bg-slate-50 text-slate-800 border-slate-200'
                  }`}
                >
                  <div className="text-sm font-bold">Option A: Normal Spraying</div>
                  <div
                    className={`text-xs mt-1 ${
                      record.fumigationMethod === 'standard_spray'
                        ? 'text-slate-200'
                        : 'text-slate-500'
                    }`}
                  >
                    Manual chemical spray on floors, walls &amp; corners
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onChange({ ...record, fumigationMethod: 'ulv_fogging' })
                  }
                  className={`p-4 rounded-xl border text-left transition ${
                    record.fumigationMethod === 'ulv_fogging'
                      ? 'bg-[#1B396B] text-white border-[#1B396B]'
                      : 'bg-slate-50 text-slate-800 border-slate-200'
                  }`}
                >
                  <div className="text-sm font-bold">Option B: Fogging Machine (Smoke/Mist)</div>
                  <div
                    className={`text-xs mt-1 ${
                      record.fumigationMethod === 'ulv_fogging'
                        ? 'text-slate-200'
                        : 'text-slate-500'
                    }`}
                  >
                    Reaches high ceilings, cracks &amp; hidden pests (+GH₵{' '}
                    {settings.fumigationUlvPremium})
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* CAR DETAILING */}
          {record.services.includes('car_detailing') && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#1B396B] mb-3">Car Detailing</h2>
              <div className="space-y-2.5">
                {record.carItems.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      item.quantity > 0
                        ? 'border-[#1B396B] bg-blue-50/40'
                        : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="text-xs sm:text-sm font-bold text-slate-800">
                        {item.name}
                      </div>
                      <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                        <span>GH₵</span>
                        <input
                          type="number"
                          value={item.unitRate}
                          onChange={(e) =>
                            updateItemRate('carItems', item.id, Number(e.target.value))
                          }
                          className="w-20 border border-slate-300 rounded-lg px-2 py-1 font-bold text-slate-800 bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => updateItemQty('carItems', item.id, -1)}
                        className="w-10 h-10 rounded-xl border border-slate-300 bg-white text-slate-800 font-bold text-lg flex items-center justify-center shadow-sm"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-base font-bold text-[#1B396B] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateItemQty('carItems', item.id, 1)}
                        className="w-10 h-10 rounded-xl bg-[#1B396B] text-white font-bold text-lg flex items-center justify-center shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LAUNDRY */}
          {record.services.includes('laundry') && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
              <h2 className="text-base font-bold text-[#1B396B] mb-3">Laundry Items</h2>
              <div className="space-y-2.5">
                {record.laundryItems.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      item.quantity > 0
                        ? 'border-[#1B396B] bg-blue-50/40'
                        : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="text-xs sm:text-sm font-bold text-slate-800">
                        {item.name}
                      </div>
                      <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                        <span>GH₵</span>
                        <input
                          type="number"
                          value={item.unitRate}
                          onChange={(e) =>
                            updateItemRate('laundryItems', item.id, Number(e.target.value))
                          }
                          className="w-20 border border-slate-300 rounded-lg px-2 py-1 font-bold text-slate-800 bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => updateItemQty('laundryItems', item.id, -1)}
                        className="w-10 h-10 rounded-xl border border-slate-300 bg-white text-slate-800 font-bold text-lg flex items-center justify-center shadow-sm"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-base font-bold text-[#1B396B] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateItemQty('laundryItems', item.id, 1)}
                        className="w-10 h-10 rounded-xl bg-[#1B396B] text-white font-bold text-lg flex items-center justify-center shadow-sm"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CLIENT NAME & KUMASI LOCATION WITH AUTO-ZONE */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1B396B]">
                Location &amp; Client Details
              </h2>
              <button
                type="button"
                onClick={() => setShowZoneGuide(!showZoneGuide)}
                className="text-xs font-bold text-[#1B396B] underline"
              >
                {showZoneGuide ? 'Hide Kumasi Towns' : 'See Kumasi Towns & Zones'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Client Name
                </label>
                <input
                  type="text"
                  placeholder="Enter client name"
                  value={record.clientName}
                  onChange={(e) => onChange({ ...record, clientName: e.target.value })}
                  className="w-full h-11 border border-slate-300 rounded-xl px-3.5 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Town / Area in Kumasi
                </label>
                <input
                  type="text"
                  list="kumasi-areas-list"
                  placeholder="e.g. Bebu, Ahodwo, Ejisu"
                  value={record.location}
                  onChange={(e) => handleLocationChange(e.target.value)}
                  className="w-full h-11 border border-slate-300 rounded-xl px-3.5 text-sm font-semibold text-slate-900"
                />
                <datalist id="kumasi-areas-list">
                  {KUMASI_ZONES.flatMap((group) =>
                    group.areas.map((area) => (
                      <option
                        key={area}
                        value={`${area}, Kumasi`}
                        label={`${group.label}`}
                      />
                    ))
                  )}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Distance from Ohwimase
                </label>
                <select
                  value={record.transportZone}
                  onChange={(e) => {
                    const zone = e.target.value as TransportZone;
                    const nextFee =
                      zone === 'local'
                        ? settings.transportLocal
                        : zone === 'metro'
                        ? settings.transportMetro
                        : zone === 'outskirts'
                        ? settings.transportOutskirts
                        : calc.transportCost;
                    onChange({
                      ...record,
                      transportZone: zone,
                      customTransportFee: nextFee,
                    });
                  }}
                  className="w-full h-11 border border-slate-300 rounded-xl px-3 text-sm font-semibold bg-white text-slate-800"
                >
                  <option value="local">
                    Nearby ({formatWholeCurrency(settings.transportLocal)})
                  </option>
                  <option value="metro">
                    Within Town ({formatWholeCurrency(settings.transportMetro)})
                  </option>
                  <option value="outskirts">
                    Far / Outskirts ({formatWholeCurrency(settings.transportOutskirts)})
                  </option>
                  <option value="custom">
                    Custom Amount ({formatWholeCurrency(calc.transportCost)})
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Transportation Amount (GH₵)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="Enter transport amount"
                  value={calc.transportCost}
                  onChange={(e) =>
                    onChange({
                      ...record,
                      transportZone: 'custom',
                      customTransportFee: Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-full h-11 border-2 border-[#1B396B]/40 focus:border-[#1B396B] rounded-xl px-3.5 text-sm font-bold text-[#1B396B] tabular-nums bg-blue-50/30"
                />
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="text-[10px] font-bold text-slate-500">Quick Cars:</span>
                  {[1, 2, 3].map((carCount) => {
                    const targetAmt = getBaseZoneRate() * carCount;
                    const active = calc.transportCost === targetAmt;
                    return (
                      <button
                        key={carCount}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...record,
                            transportZone: 'custom',
                            customTransportFee: targetAmt,
                          })
                        }
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition ${
                          active
                            ? 'bg-[#1B396B] text-white border-[#1B396B]'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {carCount} {carCount === 1 ? 'Car' : 'Cars'} (GH₵ {targetAmt})
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Interactive Kumasi Towns & Zones Guide (Tap any town to select it) */}
            {showZoneGuide && (
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {KUMASI_ZONES.map((group) => (
                  <div
                    key={group.zone}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-3"
                  >
                    <div className="font-bold text-[#1B396B]">{group.label}</div>
                    <div className="text-[11px] text-slate-500 mb-2">{group.timeRange}</div>
                    <div className="flex flex-wrap gap-1">
                      {group.areas.map((area) => {
                        const isCurrent = record.location
                          .toLowerCase()
                          .includes(area.toLowerCase());
                        return (
                          <button
                            key={area}
                            type="button"
                            onClick={() => handleLocationChange(`${area}, Kumasi`)}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition ${
                              isCurrent
                                ? 'bg-[#1B396B] text-white border-[#1B396B]'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            {area}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDE: SIMPLE PRICE GUIDE, BARGAINING CHECK & ACTIONS */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-md">
            {/* Navy Top Header */}
            <div className="bg-[#1B396B] text-white p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-300 font-medium">Estimated Total</div>
                  <div className="text-2xl sm:text-3xl font-bold tabular-nums text-[#8DC53E]">
                    {formatCurrency(calc.effectiveQuoteTotal)}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/15 text-white">
                  {record.status === 'final_approved'
                    ? 'Boss Approved'
                    : 'Estimate (Not Final)'}
                </span>
              </div>

              {/* 70% Advance Payment Banner */}
              <div className="mt-3 pt-2.5 border-t border-white/15 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white/10 rounded-lg px-2.5 py-1.5">
                  <div className="text-[10px] uppercase tracking-wider text-slate-300 font-semibold">
                    70% Before Work Begins
                  </div>
                  <div className="font-bold text-sm text-[#8DC53E] tabular-nums">
                    {formatCurrency(Math.round(calc.effectiveQuoteTotal * 0.7 * 100) / 100)}
                  </div>
                </div>
                <div className="bg-white/10 rounded-lg px-2.5 py-1.5">
                  <div className="text-[10px] uppercase tracking-wider text-slate-300 font-semibold">
                    30% Balance After Work
                  </div>
                  <div className="font-bold text-sm text-white tabular-nums">
                    {formatCurrency(
                      Math.round(
                        (calc.effectiveQuoteTotal -
                          Math.round(calc.effectiveQuoteTotal * 0.7 * 100) / 100) *
                          100
                      ) / 100
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-5">
              {/* 3 Simple Price Boxes for Bargaining */}
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase mb-2">
                  Price Guide (So Bargaining Won't Make Us Lose)
                </div>
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-xl border border-red-200 bg-red-50/50 p-3">
                    <div className="text-[11px] font-bold text-red-800">Lowest Price</div>
                    <div className="text-sm sm:text-base font-bold text-red-950 tabular-nums mt-1">
                      {formatWholeCurrency(calc.walkAwayFloor)}
                    </div>
                    <div className="text-[10px] text-red-700 mt-0.5">Don't go below</div>
                  </div>

                  <div className="rounded-xl border-2 border-[#1B396B] bg-blue-50/50 p-3">
                    <div className="text-[11px] font-bold text-[#1B396B]">Normal Price</div>
                    <div className="text-sm sm:text-base font-bold text-[#1B396B] tabular-nums mt-1">
                      {formatWholeCurrency(calc.targetQuote)}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-0.5">Actual price</div>
                  </div>

                  <div className="rounded-xl border border-emerald-300 bg-emerald-50/60 p-3">
                    <div className="text-[11px] font-bold text-emerald-900">
                      Bargain Start
                    </div>
                    <div className="text-sm sm:text-base font-bold text-emerald-950 tabular-nums mt-1">
                      {formatWholeCurrency(calc.initialAskPrice)}
                    </div>
                    <div className="text-[10px] text-emerald-800 mt-0.5">
                      Call this first
                    </div>
                  </div>
                </div>
              </div>

              {/* Simple "What Client Wants to Pay" Check + Percentage Discount Buttons */}
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-3">
                {/* Percentage Discount Buttons */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-700">
                      Give Discount (%):
                    </span>
                    {calc.discountPercent > 0 && (
                      <span className="text-xs font-bold text-[#1B396B]">
                        -{formatWholeCurrency(calc.discountAmount)} ({calc.discountPercent}% off)
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[5, 10, 15, 20].map((pct) => {
                      const isActive =
                        record.discountPercent === pct && record.clientOfferedPrice == null;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...record,
                              discountPercent: isActive ? null : pct,
                              clientOfferedPrice: null,
                            })
                          }
                          className={`h-10 rounded-xl text-xs font-bold border transition active:scale-95 ${
                            isActive
                              ? 'bg-[#1B396B] text-white border-[#1B396B] shadow-xs'
                              : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}

                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        placeholder="%"
                        value={record.discountPercent ?? ''}
                        onChange={(e) =>
                          onChange({
                            ...record,
                            discountPercent: e.target.value
                              ? Math.min(100, Math.max(0, Number(e.target.value)))
                              : null,
                            clientOfferedPrice: null,
                          })
                        }
                        className="w-full h-10 border border-slate-300 rounded-xl px-2 text-center text-xs font-bold text-[#1B396B] bg-white tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Or Enter Client's Price Directly (GH₵):
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder={
                        calc.discountPercent > 0
                          ? `${calc.effectiveQuoteTotal} (${calc.discountPercent}% off)`
                          : `e.g. ${calc.targetQuote}`
                      }
                      value={record.clientOfferedPrice ?? ''}
                      onChange={(e) =>
                        onChange({
                          ...record,
                          clientOfferedPrice: e.target.value ? Number(e.target.value) : null,
                          discountPercent: e.target.value ? null : record.discountPercent,
                        })
                      }
                      className="flex-1 h-11 border border-slate-300 rounded-xl px-3.5 text-base font-bold text-slate-900 bg-white tabular-nums"
                    />
                    {(record.clientOfferedPrice != null || record.discountPercent != null) && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...record,
                            clientOfferedPrice: null,
                            discountPercent: null,
                          })
                        }
                        className="px-3.5 h-11 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-600"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Plain English Answer (Yellow warning sign kept, golden border replaced with clean slate/blue border & separated badge) */}
                <div
                  className={`mt-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border flex flex-wrap items-center justify-between gap-2 ${
                    calc.offerSafety === 'safe'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : calc.offerSafety === 'tight'
                      ? 'bg-blue-50/70 border-[#1B396B]/30 text-[#1B396B]'
                      : 'bg-red-50 border-red-300 text-red-900'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {calc.offerSafety === 'safe' && (
                      <span className="text-emerald-600 text-sm">✓</span>
                    )}
                    {calc.offerSafety === 'tight' && (
                      <span className="text-yellow-500 text-sm">⚠</span>
                    )}
                    {calc.offerSafety === 'loss' && (
                      <span className="text-red-600 text-sm">✕</span>
                    )}
                    <span>
                      {calc.offerSafety === 'safe'
                        ? 'Good Price: Safe to Accept'
                        : calc.offerSafety === 'tight'
                        ? 'Small Profit: Confirm with Boss'
                        : 'Too Low: We Will Lose Money'}
                    </span>
                  </span>

                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 tabular-nums shrink-0">
                    {calc.offerDifferenceFromFloor >= 0
                      ? `${formatWholeCurrency(calc.offerDifferenceFromFloor)} safe`
                      : `${formatWholeCurrency(Math.abs(calc.offerDifferenceFromFloor))} short`}
                  </span>
                </div>
              </div>

              {/* Simple Cost Breakdown (Editable directly to match Boss's exact figures) */}
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">
                    Cost Breakdown (Tap Any Box to Edit)
                  </span>
                  {(record.customCleanersCount != null ||
                    record.estimatedDays != null ||
                    record.customLabourCost != null ||
                    record.customMaterialsFee != null ||
                    record.customServiceCharge != null ||
                    record.transportZone === 'custom') && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...record,
                          customCleanersCount: null,
                          estimatedDays: null,
                          customLabourCost: null,
                          customMaterialsFee: null,
                          customServiceCharge: null,
                          bossFinalPrice: null,
                          transportZone: detectKumasiZone(record.location) || 'local',
                        })
                      }
                      className="text-xs font-bold text-[#1B396B] underline"
                    >
                      Reset to Auto
                    </button>
                  )}
                </div>

                {record.services.includes('cleaning') && (
                  <div className="space-y-2.5 pb-1">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Number of Cleaners
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={calc.effectiveCleaners}
                          onChange={(e) =>
                            onChange({
                              ...record,
                              customCleanersCount: Math.max(1, Number(e.target.value)),
                            })
                          }
                          className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm font-bold text-[#1B396B] tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Days (Optional)
                        </label>
                        <select
                          value={record.estimatedDays ?? 1}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            onChange({
                              ...record,
                              estimatedDays: val >= 2 ? val : null,
                            });
                          }}
                          className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-xs font-bold text-[#1B396B] bg-white"
                        >
                          <option value={1}>1 Day (Hidden on Invoice)</option>
                          <option value={2}>2 Days (Show on Invoice)</option>
                          <option value={3}>3 Days (Show on Invoice)</option>
                          <option value={4}>4 Days (Show on Invoice)</option>
                          <option value={5}>5 Days (Show on Invoice)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          1. Labour (GH₵)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={calc.labourCost}
                          onChange={(e) =>
                            onChange({
                              ...record,
                              customLabourCost: Math.max(0, Number(e.target.value)),
                              bossFinalPrice: null,
                            })
                          }
                          className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm font-bold text-[#1B396B] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          2. Materials (GH₵)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={calc.materialsCost}
                          onChange={(e) =>
                            onChange({
                              ...record,
                              customMaterialsFee: Math.max(0, Number(e.target.value)),
                              bossFinalPrice: null,
                            })
                          }
                          className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm font-bold text-[#1B396B] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          3. Service &amp; Sup. (GH₵)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={calc.serviceAndLogisticsCost}
                          onChange={(e) => {
                            const desiredTotal = Math.max(0, Number(e.target.value));
                            onChange({
                              ...record,
                              customServiceCharge: desiredTotal - calc.transportCost,
                              bossFinalPrice: null,
                            });
                          }}
                          className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm font-bold text-[#1B396B] tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 text-xs sm:text-sm">
                  {calc.lineItems.map((line, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between py-1.5 border-b border-slate-100"
                    >
                      <div>
                        <span className="font-semibold text-slate-800">{line.label}</span>
                        {line.detail && (
                          <span className="text-xs text-slate-500 ml-1.5">
                            ({line.detail})
                          </span>
                        )}
                      </div>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatCurrency(line.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Boss Final Approval Box */}
              <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Quote Status
                  </label>
                  <select
                    value={record.status}
                    onChange={(e) =>
                      onChange({ ...record, status: e.target.value as ApprovalStatus })
                    }
                    className="w-full h-11 border border-slate-300 rounded-xl px-3 text-xs font-bold bg-white text-slate-800"
                  >
                    <option value="provisional">Estimate (Waiting for Boss)</option>
                    <option value="pending_boss">Sent to Boss for Final Price</option>
                    <option value="final_approved">Final Price Approved by Boss</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Boss Final Price (GH₵)
                  </label>
                  <input
                    type="number"
                    placeholder="Optional final amount"
                    value={record.bossFinalPrice ?? ''}
                    onChange={(e) =>
                      onChange({
                        ...record,
                        bossFinalPrice: e.target.value ? Number(e.target.value) : null,
                        status: e.target.value ? 'final_approved' : record.status,
                      })
                    }
                    className="w-full h-11 border border-slate-300 rounded-xl px-3.5 text-sm font-bold text-[#1B396B] tabular-nums"
                  />
                </div>
              </div>

              {/* Big Easy Action Buttons */}
              <div className="pt-2 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onSaveAssessment}
                  className="col-span-2 h-12 rounded-xl bg-[#8DC53E] hover:bg-[#7ab030] text-slate-950 font-bold text-sm shadow transition active:scale-[0.99]"
                >
                  {savedNotification ? '✓ Quote Saved!' : 'Save Quote'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(true)}
                  className="h-11 rounded-xl bg-[#1B396B] hover:bg-[#12274A] text-white font-bold text-xs sm:text-sm transition"
                >
                  View / Download PDF
                </button>

                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="h-11 rounded-xl border-2 border-[#1B396B] text-[#1B396B] hover:bg-blue-50 font-bold text-xs sm:text-sm transition"
                >
                  {copiedText ? '✓ Copied!' : 'Copy for WhatsApp'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ON-SCREEN INVOICE PREVIEW MODAL */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs overflow-y-auto p-2 sm:p-6 no-print print:hidden">
          <div className="max-w-[820px] mx-auto">
            <div className="bg-[#1B396B] text-white rounded-t-2xl px-4 py-3 flex items-center justify-between">
              <span className="text-sm font-bold">A4 Invoice Preview</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={generatingPdf}
                  className="bg-[#8DC53E] hover:bg-[#7ab030] disabled:opacity-60 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg"
                >
                  {generatingPdf ? 'Generating PDF...' : 'Download A4 PDF'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="bg-white/15 hover:bg-white/25 text-white font-bold text-xs px-3.5 py-2 rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="bg-slate-200 p-2 sm:p-6 rounded-b-2xl">
              <CplDocumentPreview record={record} calc={calc} settings={settings} />
            </div>
          </div>
        </div>
      )}

      {/* HIDDEN LOCKED-A4 CONTAINER FOR DIRECT PDF EXPORT (NO BROWSER URL WATERMARK EVER) */}
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] top-0 pointer-events-none no-print print:hidden"
      >
        <div ref={pdfCaptureRef}>
          <CplDocumentPreview
            record={record}
            calc={calc}
            settings={settings}
            forceA4Desktop={true}
          />
        </div>
      </div>

      {/* DEDICATED CLEAN A4 PRINT SHEET */}
      <div className="hidden print:block w-full">
        <CplDocumentPreview
          record={record}
          calc={calc}
          settings={settings}
          forceA4Desktop={true}
        />
      </div>
    </div>
  );
};
