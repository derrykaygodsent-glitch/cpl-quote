import React, { useState } from 'react';
import { SystemSettings } from '../types/quote';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: SystemSettings;
  onSaveSettings: (next: SystemSettings) => void;
  onResetDefaults: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  settings,
  onSaveSettings,
  onResetDefaults,
}) => {
  const [section, setSection] = useState<'rates' | 'bargaining' | 'company'>('rates');

  if (!open) return null;

  const updateNum = (field: keyof SystemSettings, val: string) => {
    onSaveSettings({
      ...settings,
      [field]: Number(val) || 0,
    });
  };

  const updateStr = (field: keyof SystemSettings, val: string) => {
    onSaveSettings({
      ...settings,
      [field]: val,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] print:hidden">
      <div className="bg-white w-full max-w-md h-full border-l border-slate-200 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="bg-[#1B396B] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">Settings &amp; Prices</h2>
            <p className="text-xs text-slate-300">Change base prices and company info</p>
          </div>
          <button
            onClick={onClose}
            className="text-xs font-bold bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-lg"
          >
            Done
          </button>
        </div>

        {/* Sub-nav */}
        <div className="px-5 pt-3 border-b border-slate-200 flex gap-4 text-xs font-bold">
          <button
            onClick={() => setSection('rates')}
            className={`pb-2.5 border-b-2 transition ${
              section === 'rates'
                ? 'border-[#1B396B] text-[#1B396B]'
                : 'border-transparent text-slate-400'
            }`}
          >
            Service Prices
          </button>
          <button
            onClick={() => setSection('bargaining')}
            className={`pb-2.5 border-b-2 transition ${
              section === 'bargaining'
                ? 'border-[#1B396B] text-[#1B396B]'
                : 'border-transparent text-slate-400'
            }`}
          >
            Bargaining Rules
          </button>
          <button
            onClick={() => setSection('company')}
            className={`pb-2.5 border-b-2 transition ${
              section === 'company'
                ? 'border-[#1B396B] text-[#1B396B]'
                : 'border-transparent text-slate-400'
            }`}
          >
            Company &amp; Bank
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {section === 'rates' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    1 Cleaner Per Day (GH₵)
                  </label>
                  <input
                    type="number"
                    value={settings.cleanerDailyRate}
                    onChange={(e) => updateNum('cleanerDailyRate', e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-3 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    1 Cleaner Monthly (GH₵)
                  </label>
                  <input
                    type="number"
                    value={settings.cleanerMonthlyRate}
                    onChange={(e) => updateNum('cleanerMonthlyRate', e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-3 font-bold"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="font-bold text-[#1B396B]">
                  Machinery &amp; Materials Setup
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Fixed Machinery Fee (GH₵)
                    </label>
                    <input
                      type="number"
                      value={settings.fixedMachineryFee}
                      onChange={(e) => updateNum('fixedMachineryFee', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-3 font-bold"
                    />
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      Stays fixed for machines &amp; tools
                    </span>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Base Materials (1-5 Rooms)
                    </label>
                    <input
                      type="number"
                      value={settings.baseConsumablesFee}
                      onChange={(e) => updateNum('baseConsumablesFee', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-3 font-bold"
                    />
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      Starting soap, powder &amp; Bine
                    </span>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Rooms Before Step-Up
                    </label>
                    <input
                      type="number"
                      min={2}
                      value={settings.roomsPerConsumableStep}
                      onChange={(e) => updateNum('roomsPerConsumableStep', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-3 font-bold"
                    />
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      e.g. Every 3 extra rooms
                    </span>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Small Add Per Step (GH₵)
                    </label>
                    <input
                      type="number"
                      value={settings.consumablesStepFee}
                      onChange={(e) => updateNum('consumablesStepFee', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-3 font-bold"
                    />
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      Added per group of rooms
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <div className="font-bold text-[#1B396B] mb-2">Transport Fees (GH₵)</div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-slate-500 mb-1">Nearby</label>
                    <input
                      type="number"
                      value={settings.transportLocal}
                      onChange={(e) => updateNum('transportLocal', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-2.5 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Within Town</label>
                    <input
                      type="number"
                      value={settings.transportMetro}
                      onChange={(e) => updateNum('transportMetro', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-2.5 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Far / Outskirts</label>
                    <input
                      type="number"
                      value={settings.transportOutskirts}
                      onChange={(e) => updateNum('transportOutskirts', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-2.5 font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <div className="font-bold text-[#1B396B] mb-2">Fumigation Prices (GH₵)</div>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-slate-500 mb-1">Base Spray</label>
                    <input
                      type="number"
                      value={settings.fumigationBaseRate}
                      onChange={(e) => updateNum('fumigationBaseRate', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-2.5 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Per Room</label>
                    <input
                      type="number"
                      value={settings.fumigationPerRoomRate}
                      onChange={(e) => updateNum('fumigationPerRoomRate', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-2.5 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Fogging Add-on</label>
                    <input
                      type="number"
                      value={settings.fumigationUlvPremium}
                      onChange={(e) => updateNum('fumigationUlvPremium', e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-xl px-2.5 font-bold"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {section === 'bargaining' && (
            <>
              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Normal Company Profit (%)
                </label>
                <input
                  type="number"
                  value={settings.targetServiceMarginPercent}
                  onChange={(e) => updateNum('targetServiceMarginPercent', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-xl px-3 font-bold"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Used to calculate the Service Charge on normal quotes.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Lowest Safe Profit (%)
                </label>
                <input
                  type="number"
                  value={settings.minSafeMarginPercent}
                  onChange={(e) => updateNum('minSafeMarginPercent', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-xl px-3 font-bold"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Sets the "Lowest Price" so bargaining never makes us lose money.
                </span>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Extra Bargaining Top-Up (%)
                </label>
                <input
                  type="number"
                  value={settings.bargainingBufferPercent}
                  onChange={(e) => updateNum('bargainingBufferPercent', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-xl px-3 font-bold"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Added to create the "Bargain Start" price you tell clients first.
                </span>
              </div>
            </>
          )}

          {section === 'company' && (
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Company Name</label>
                <input
                  type="text"
                  value={settings.companyName}
                  onChange={(e) => updateStr('companyName', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-xl px-3"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={settings.companyAddress}
                  onChange={(e) => updateStr('companyAddress', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-xl px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={settings.companyPhone}
                    onChange={(e) => updateStr('companyPhone', e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-3"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Boss Name</label>
                  <input
                    type="text"
                    value={settings.signatoryName}
                    onChange={(e) => updateStr('signatoryName', e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-3"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={settings.bankName}
                    onChange={(e) => updateStr('bankName', e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-3"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Branch</label>
                  <input
                    type="text"
                    value={settings.bankBranch}
                    onChange={(e) => updateStr('bankBranch', e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-3"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Account Number</label>
                <input
                  type="text"
                  value={settings.accountNumber}
                  onChange={(e) => updateStr('accountNumber', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-xl px-3"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">MoMo Number</label>
                  <input
                    type="text"
                    value={settings.momoNumber}
                    onChange={(e) => updateStr('momoNumber', e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-3"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">MoMo Name</label>
                  <input
                    type="text"
                    value={settings.momoName}
                    onChange={(e) => updateStr('momoName', e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-3"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
          <button
            type="button"
            onClick={onResetDefaults}
            className="text-xs font-bold text-slate-500 hover:text-slate-900 underline"
          >
            Reset defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bg-[#1B396B] hover:bg-[#12274A] text-white text-xs font-bold px-5 py-2.5 rounded-xl"
          >
            Save &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
};
