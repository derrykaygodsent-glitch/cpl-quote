import React from 'react';
import {
  AssessmentRecord,
  SystemSettings,
} from '../types/quote';
import {
  calculateAssessment,
  formatWholeCurrency,
} from '../utils/pricingEngine';

interface SavedAssessmentsViewProps {
  assessments: AssessmentRecord[];
  settings: SystemSettings;
  onSelect: (record: AssessmentRecord) => void;
  onQuickApprove: (id: string, finalAmount: number) => void;
  onDelete: (id: string) => void;
  onCreateNew: () => void;
}

export const SavedAssessmentsView: React.FC<SavedAssessmentsViewProps> = ({
  assessments,
  settings,
  onSelect,
  onQuickApprove,
  onDelete,
  onCreateNew,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-sm">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#1B396B]">Saved Quotes</h2>
          <p className="text-xs text-slate-500">
            Tap any quote to open it, or approve the final price
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="bg-[#8DC53E] hover:bg-[#7ab030] text-slate-950 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow-sm"
        >
          + New Quote
        </button>
      </div>

      {assessments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          No saved quotes yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assessments.map((rec) => {
            const calc = calculateAssessment(rec, settings);
            return (
              <div
                key={rec.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="font-bold text-base text-[#1B396B]">
                        {rec.clientName || 'Unnamed Client'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {rec.location || 'No location'} &middot; {rec.date}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        rec.status === 'final_approved'
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {rec.status === 'final_approved' ? 'Final Approved' : 'Estimate'}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100">
                    {calc.scopeSummaryList.length > 0
                      ? calc.scopeSummaryList.join(' • ')
                      : rec.services.join(', ')}
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                    <div className="bg-red-50/60 rounded-lg p-2">
                      <div className="text-[10px] font-bold text-red-700">Lowest Price</div>
                      <div className="text-xs sm:text-sm font-bold text-red-950 tabular-nums">
                        {formatWholeCurrency(calc.walkAwayFloor)}
                      </div>
                    </div>
                    <div className="bg-blue-50/60 rounded-lg p-2">
                      <div className="text-[10px] font-bold text-[#1B396B]">Normal Price</div>
                      <div className="text-xs sm:text-sm font-bold text-[#1B396B] tabular-nums">
                        {formatWholeCurrency(calc.targetQuote)}
                      </div>
                    </div>
                    <div className="bg-emerald-50/70 rounded-lg p-2">
                      <div className="text-[10px] font-bold text-emerald-800">
                        Current Total
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-emerald-950 tabular-nums">
                        {formatWholeCurrency(calc.effectiveQuoteTotal)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onSelect(rec)}
                    className="flex-1 h-10 rounded-xl bg-[#1B396B] hover:bg-[#12274A] text-white text-xs font-bold"
                  >
                    Open Quote
                  </button>
                  {rec.status !== 'final_approved' && (
                    <button
                      type="button"
                      onClick={() => onQuickApprove(rec.id, calc.effectiveQuoteTotal)}
                      className="h-10 px-3.5 rounded-xl bg-[#8DC53E] hover:bg-[#7ab030] text-slate-950 text-xs font-bold"
                    >
                      Approve Final
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDelete(rec.id)}
                    className="h-10 px-3 rounded-xl border border-slate-200 text-slate-500 hover:text-red-600 text-xs font-bold"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
