import React from 'react';
import {
  AssessmentRecord,
  SystemSettings,
} from '../types/quote';
import {
  AssessmentCalculation,
  formatCurrency,
  LineBreakdownItem,
} from '../utils/pricingEngine';

interface CplDocumentPreviewProps {
  record: AssessmentRecord;
  calc: AssessmentCalculation;
  settings: SystemSettings;
  forceA4Desktop?: boolean;
}

function formatTableAmount(amount: number): string {
  return amount.toLocaleString('en-GH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const CplDocumentPreview: React.FC<CplDocumentPreviewProps> = ({
  record,
  calc,
  settings,
  forceA4Desktop = false,
}) => {
  const isFinal = record.status === 'final_approved';
  const rawLineSum = calc.lineItems.reduce((s, l) => s + l.amount, 0);
  const priceDifference = calc.effectiveQuoteTotal - rawLineSum;

  // If Boss Final Price is higher than rawLineSum, fold the difference into Service Charge, Logistics & Supervision
  // so the 3 lines always sum cleanly to Total Amount without showing an awkward "+ Price Adjustment" row.
  const displayLines: LineBreakdownItem[] = calc.lineItems.map((line, idx, arr) => {
    if (priceDifference > 0 && idx === arr.length - 1) {
      return {
        ...line,
        amount: line.amount + priceDifference,
      };
    }
    return line;
  });

  const discountRowAmount = priceDifference < 0 ? Math.abs(priceDifference) : 0;

  const advancePayment70 = Math.round(calc.effectiveQuoteTotal * 0.7 * 100) / 100;
  const balancePayment30 =
    Math.round((calc.effectiveQuoteTotal - advancePayment70) * 100) / 100;

  const activeSofas = record.sofaItems.filter((i) => i.quantity > 0);
  const activeCars = record.carItems.filter((i) => i.quantity > 0);
  const activeLaundry = record.laundryItems.filter((i) => i.quantity > 0);

  return (
    <div
      className={`a4-sheet bg-white text-slate-800 mx-auto overflow-hidden ${
        forceA4Desktop
          ? 'w-[794px] p-8'
          : 'border border-slate-200 rounded-xl p-3.5 sm:p-8 w-full max-w-[794px] shadow-md'
      }`}
    >
      {/* Official CPL Letterhead with Logo */}
      <div className="mb-3">
        <div className="flex flex-row items-center justify-between gap-2 sm:gap-4 pb-2.5">
          <div className="flex flex-row items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div
              className={`${
                forceA4Desktop ? 'w-28' : 'w-16 sm:w-28'
              } shrink-0 bg-white p-1 flex items-center justify-center border border-slate-100 rounded`}
            >
              <img
                src="/cpl-logo.png"
                alt="Chapman Prestige Limited"
                className={`${
                  forceA4Desktop ? 'max-h-14' : 'max-h-11 sm:max-h-14'
                } w-auto object-contain`}
              />
            </div>
            <div className="min-w-0">
              <h1
                className={`font-serif ${
                  forceA4Desktop ? 'text-xl' : 'text-sm sm:text-xl'
                } font-bold tracking-wide text-[#1B396B] uppercase leading-tight`}
              >
                {settings.companyName}
              </h1>
              <p
                className={`italic text-slate-500 ${
                  forceA4Desktop ? 'text-xs' : 'text-[10px] sm:text-xs'
                }`}
              >
                Professional Cleaning &amp; Laundry Services
              </p>
              <p
                className={`text-slate-600 ${
                  forceA4Desktop ? 'text-[11px]' : 'text-[10px] sm:text-[11px]'
                } mt-0.5`}
              >
                {settings.companyAddress} | Tel: {settings.companyPhone}
              </p>
              <p
                className={`text-slate-600 ${
                  forceA4Desktop ? 'text-[11px]' : 'text-[10px] sm:text-[11px]'
                }`}
              >
                {settings.companyEmail} | www.chapmanprestige.com
              </p>
            </div>
          </div>

          <div className="text-right text-[10px] sm:text-[11px] text-slate-500 shrink-0">
            <div className="font-mono font-bold text-[#1B396B] text-[11px] sm:text-xs">
              {record.reference}
            </div>
            <div>{record.date}</div>
          </div>
        </div>

        {/* CPL Brand Bar */}
        <div className="flex h-2.5 w-full rounded-xs overflow-hidden">
          <div className="w-[35%] bg-[#1B396B]" />
          <div className="w-[65%] bg-[#8DC53E]" />
        </div>
      </div>

      {/* Title Banner */}
      <div
        className={`bg-[#1B396B] text-white text-center font-bold py-2 ${
          forceA4Desktop ? 'text-sm' : 'text-xs sm:text-sm'
        } tracking-widest uppercase my-2.5 rounded-xs`}
      >
        {isFinal ? 'INVOICE' : 'QUOTATION / INVOICE'}
      </div>

      {/* Client Info (if provided) */}
      {(record.clientName || record.location || record.clientPhone) && (
        <div className="mb-3 bg-slate-50 border border-slate-200 rounded px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          {record.clientName && (
            <div>
              <span className="font-bold text-[#1B396B]">Client: </span>
              <span className="text-slate-800 font-semibold">{record.clientName}</span>
            </div>
          )}
          {record.location && (
            <div>
              <span className="font-bold text-[#1B396B]">Location: </span>
              <span className="text-slate-800">{record.location}</span>
            </div>
          )}
          {record.clientPhone && (
            <div>
              <span className="font-bold text-[#1B396B]">Tel: </span>
              <span className="text-slate-800">{record.clientPhone}</span>
            </div>
          )}
        </div>
      )}

      {/* Details of Work + Total Areas Count */}
      <div className="mb-3">
        <div className="flex items-center justify-between border-b border-slate-300 pb-1 mb-2 gap-2">
          <span className="text-xs font-bold text-[#1B396B] uppercase tracking-wider">
            Details of Work
          </span>
          <div className="flex items-center gap-1.5">
            {record.estimatedDays != null && record.estimatedDays >= 2 && (
              <span className="text-[11px] font-bold bg-[#8DC53E]/25 text-[#1B396B] px-2.5 py-0.5 rounded">
                Duration: {record.estimatedDays} Days
              </span>
            )}
            {(record.services.includes('cleaning') || record.services.includes('fumigation')) &&
              calc.totalRoomsCount > 0 && (
                <span className="text-[11px] font-bold bg-[#1B396B] text-white px-2.5 py-0.5 rounded">
                  Total: {calc.totalRoomsCount} {calc.totalRoomsCount === 1 ? 'Area' : 'Areas'}
                </span>
              )}
          </div>
        </div>

        {(record.services.includes('cleaning') || record.services.includes('fumigation')) &&
          calc.scopeSummaryList.length > 0 && (
            <div className="mb-2">
              <p className="italic text-[11px] text-slate-600 mb-1.5">
                The following{' '}
                <span className="font-bold not-italic text-[#1B396B]">
                  {calc.totalRoomsCount} {calc.totalRoomsCount === 1 ? 'area is' : 'areas are'}
                </span>{' '}
                covered under this service agreement:
              </p>
              <div
                className={`grid ${
                  forceA4Desktop ? 'grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'
                } border border-slate-300 divide-x divide-y divide-slate-300 text-center text-xs font-semibold text-slate-800 bg-white`}
              >
                {calc.scopeSummaryList.map((item, idx) => (
                  <div key={idx} className="p-1.5 flex items-center justify-center">
                    {item}
                  </div>
                ))}
                <div className="p-1.5 flex items-center justify-center bg-slate-100 text-[#1B396B] font-bold">
                  Total: {calc.totalRoomsCount} Areas
                </div>
              </div>
            </div>
          )}

        {record.services.includes('sofa_carpet') && activeSofas.length > 0 && (
          <div className="mb-2">
            <p className="italic text-[11px] text-slate-600 mb-1">
              The following items are to be cleaned:
            </p>
            <div
              className={`grid ${
                forceA4Desktop ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'
              } border border-slate-300 divide-x divide-y divide-slate-300 text-center text-xs font-semibold text-slate-800 bg-white`}
            >
              {activeSofas.map((item) => (
                <div key={item.id} className="p-1.5">
                  {item.quantity} x {item.name}
                </div>
              ))}
            </div>
          </div>
        )}

        {record.services.includes('car_detailing') && activeCars.length > 0 && (
          <div className="mb-2">
            <p className="italic text-[11px] text-slate-600 mb-1">Vehicles to be detailed:</p>
            <div
              className={`grid ${
                forceA4Desktop ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'
              } border border-slate-300 divide-x divide-y divide-slate-300 text-center text-xs font-semibold text-slate-800 bg-white`}
            >
              {activeCars.map((item) => (
                <div key={item.id} className="p-1.5">
                  {item.quantity} x {item.name}
                </div>
              ))}
            </div>
          </div>
        )}

        {record.services.includes('laundry') && activeLaundry.length > 0 && (
          <div className="mb-2">
            <p className="italic text-[11px] text-slate-600 mb-1">Laundry items:</p>
            <div
              className={`grid ${
                forceA4Desktop ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'
              } border border-slate-300 divide-x divide-y divide-slate-300 text-center text-xs font-semibold text-slate-800 bg-white`}
            >
              {activeLaundry.map((item) => (
                <div key={item.id} className="p-1.5">
                  {item.quantity} x {item.name}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Cost Breakdown Table */}
      <div className="mb-3 break-inside-avoid">
        <div className="bg-[#1B396B] text-white font-bold px-3 py-1.5 text-xs uppercase tracking-wider">
          Cost Breakdown
        </div>
        <table className="w-full border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300 text-[#1B396B] font-bold">
              <th className="border-r border-slate-300 px-2 py-1.5 text-center w-12">Item</th>
              <th className="border-r border-slate-300 px-3 py-1.5 text-left">Description</th>
              <th className="px-3 py-1.5 w-32 text-right">Amount (GH₵)</th>
            </tr>
          </thead>
          <tbody>
            {displayLines.map((line, idx) => (
              <tr
                key={idx}
                className="border-b border-slate-200 odd:bg-white even:bg-slate-50/60"
              >
                <td className="border-r border-slate-200 px-2 py-2 text-center font-semibold text-slate-700">
                  {idx + 1}
                </td>
                <td className="border-r border-slate-200 px-3 py-2 font-semibold text-slate-800">
                  {line.label}
                  {line.detail ? ` (${line.detail})` : ''}
                </td>
                <td className="px-3 py-2 font-bold text-slate-900 text-right tabular-nums">
                  {formatTableAmount(line.amount)}
                </td>
              </tr>
            ))}

            {discountRowAmount > 0 && (
              <tr className="border-b border-slate-200 bg-emerald-50/40">
                <td className="border-r border-slate-200 px-2 py-2 text-center font-semibold text-slate-700">
                  {displayLines.length + 1}
                </td>
                <td className="border-r border-slate-200 px-3 py-2 font-semibold text-emerald-900">
                  {calc.discountPercent > 0
                    ? `Discount (${calc.discountPercent}% Off)`
                    : 'Agreed Discount'}
                </td>
                <td className="px-3 py-2 font-bold text-emerald-900 text-right tabular-nums">
                  - {formatTableAmount(discountRowAmount)}
                </td>
              </tr>
            )}

            {/* TOTAL AMOUNT ROW */}
            <tr className="bg-[#1B396B] text-white font-bold">
              <td colSpan={2} className="px-3 py-2 text-xs sm:text-sm uppercase tracking-wider">
                TOTAL AMOUNT
              </td>
              <td className="px-3 py-2 text-sm sm:text-base text-right text-[#8DC53E] tabular-nums">
                {formatCurrency(calc.effectiveQuoteTotal)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* PAYMENT TERMS: 70% ADVANCE & 30% BALANCE */}
        <div className="mt-2.5 border border-slate-300 rounded-lg overflow-hidden">
          <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-300 text-xs font-bold text-[#1B396B] uppercase tracking-wider">
            Payment Terms
          </div>

          <div
            className={`grid ${
              forceA4Desktop
                ? 'grid-cols-2 divide-x'
                : 'grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x'
            } divide-slate-200 bg-white text-xs`}
          >
            <div
              className={`p-2.5 bg-[#8DC53E]/15 ${
                forceA4Desktop ? 'block' : 'flex items-center justify-between sm:block'
              }`}
            >
              <div className="font-bold text-[#1B396B] text-[11px] uppercase">
                70% Advance Payment (Before Work Commences)
              </div>
              <div className="font-bold text-sm sm:text-base text-[#1B396B] tabular-nums sm:mt-0.5 shrink-0 ml-2 sm:ml-0">
                {formatCurrency(advancePayment70)}
              </div>
            </div>
            <div
              className={`p-2.5 ${
                forceA4Desktop ? 'block' : 'flex items-center justify-between sm:block'
              }`}
            >
              <div className="font-bold text-slate-700 text-[11px] uppercase">
                30% Balance Payment (Upon Completion)
              </div>
              <div className="font-bold text-sm sm:text-base text-slate-900 tabular-nums sm:mt-0.5 shrink-0 ml-2 sm:ml-0">
                {formatCurrency(balancePayment30)}
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border-t border-slate-200 px-3 py-2 text-[11px] text-[#1B396B]">
            <span className="font-bold">Important:</span> Clients are required to pay{' '}
            <span className="font-bold">70% ({formatCurrency(advancePayment70)})</span> before
            work begins and the remaining{' '}
            <span className="font-bold">30% ({formatCurrency(balancePayment30)})</span>{' '}
            immediately upon satisfactory completion of the work.
          </div>
        </div>
      </div>

      {/* Payment Details */}
      <div className="mt-2.5 break-inside-avoid">
        <div className="text-xs font-bold text-[#1B396B] pb-1 border-b-2 border-[#8DC53E] uppercase tracking-wider">
          Payment Details
        </div>
        <div
          className={`bg-slate-50 border border-slate-200 p-2.5 mt-1 grid ${
            forceA4Desktop ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
          } gap-y-1 gap-x-4 text-xs`}
        >
          <div className="flex">
            <span className="w-28 font-bold text-[#1B396B] shrink-0">Bank Name:</span>
            <span className="text-slate-800 font-medium">{settings.bankName}</span>
          </div>
          <div className="flex">
            <span className="w-28 font-bold text-[#1B396B] shrink-0">Account Name:</span>
            <span className="text-slate-800 font-medium">{settings.accountName}</span>
          </div>
          <div className="flex">
            <span className="w-28 font-bold text-[#1B396B] shrink-0">Account No:</span>
            <span className="text-[#1B396B] font-mono font-bold">
              {settings.accountNumber}
            </span>
          </div>
          <div className="flex">
            <span className="w-28 font-bold text-[#1B396B] shrink-0">Branch:</span>
            <span className="text-slate-800">{settings.bankBranch}</span>
          </div>
          <div className={`flex ${forceA4Desktop ? 'col-span-2' : 'sm:col-span-2'}`}>
            <span className="w-28 font-bold text-[#1B396B] shrink-0">Mobile Money:</span>
            <span className="text-slate-800 font-medium">
              {settings.momoNumber} ({settings.momoName})
            </span>
          </div>
        </div>
      </div>

      {/* Notes */}
      {record.notes.trim() && (
        <div className="mt-2.5 text-[11px] text-slate-700 break-inside-avoid">
          <div className="font-bold text-[#1B396B] mb-0.5">Additional Notes:</div>
          <p className="text-slate-700">{record.notes}</p>
        </div>
      )}

      {/* Signatures */}
      <div className="mt-3 pt-1.5 break-inside-avoid">
        <p className="italic text-[11px] text-slate-500 mb-1.5">
          By accepting this quotation, both parties agree to the 70% advance payment and terms outlined above.
        </p>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
          <div className="border border-slate-200 bg-slate-50/70 p-2 sm:p-2.5 border-t-4 border-t-[#1B396B]">
            <div className="text-[10px] sm:text-[11px] font-bold text-[#1B396B] mb-1.5">
              Authorised: {settings.companyName}
            </div>
            <div className="text-[10px] sm:text-[11px] text-slate-700 space-y-1">
              <div>Signature: ________________</div>
              <div>
                Name: <span className="font-semibold text-slate-900">{settings.signatoryName}</span>
              </div>
              <div>
                Date: <span className="text-slate-600">{record.date}</span>
              </div>
            </div>
          </div>
          <div className="border border-slate-200 bg-slate-50/70 p-2 sm:p-2.5 border-t-4 border-t-[#8DC53E]">
            <div className="text-[10px] sm:text-[11px] font-bold text-[#1B396B] mb-1.5">
              Accepted: Client
            </div>
            <div className="text-[10px] sm:text-[11px] text-slate-700 space-y-1">
              <div>Signature: ________________</div>
              <div>
                Name:{' '}
                <span className="font-medium text-slate-800">
                  {record.clientName || '________________'}
                </span>
              </div>
              <div>Date: ________________</div>
            </div>
          </div>
        </div>
        <div className="mt-2.5 pt-1 border-t border-slate-200 text-center text-[10px] text-slate-400">
          {settings.companyName} | {settings.companyAddress} | {settings.companyEmail}
        </div>
      </div>
    </div>
  );
};
