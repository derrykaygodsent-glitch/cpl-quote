import React, { useState, useMemo, useEffect } from 'react';
import {
  createBlankAssessment,
  DEFAULT_SETTINGS,
} from './data/cplSeedData';
import {
  AssessmentRecord,
  SystemSettings,
} from './types/quote';
import {
  calculateAssessment,
  formatWholeCurrency,
} from './utils/pricingEngine';
import {
  deleteAssessmentById,
  fetchAllAssessments,
  fetchRemoteSettings,
  saveRemoteSettings,
  upsertAssessment,
} from './lib/supabase';
import { InspectionQuoteBuilder } from './components/InspectionQuoteBuilder';
import { SavedAssessmentsView } from './components/SavedAssessmentsView';
import { SettingsDrawer } from './components/SettingsDrawer';
import { Settings } from 'lucide-react';

const STORAGE_KEY_SETTINGS = 'cpl_system_settings_v4';
const LEGACY_KEYS = [
  'cpl_saved_assessments_v1',
  'cpl_saved_assessments_v2',
  'cpl_saved_assessments_v3',
];

function normalizeSettings(s: SystemSettings): SystemSettings {
  return {
    ...s,
    companyName:
      !s.companyName || s.companyName.trim().toLowerCase() === 'chapman prestige'
        ? 'Chapman Prestige Limited'
        : s.companyName,
    companyEmail:
      !s.companyEmail || s.companyEmail === 'chapmanprestigelimited@gmail.com'
        ? 'chapmanprestigeltd1@gmail.com'
        : s.companyEmail,
  };
}

export function App() {
  const [view, setView] = useState<'assessment' | 'saved'>('assessment');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [savedNotification, setSavedNotification] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(true);

  const [settings, setSettings] = useState<SystemSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
      return raw
        ? normalizeSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) })
        : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [savedAssessments, setSavedAssessments] = useState<AssessmentRecord[]>([]);

  const [currentRecord, setCurrentRecord] = useState<AssessmentRecord>(() =>
    createBlankAssessment(1)
  );

  // Clear any legacy template cache and load live data from Supabase
  useEffect(() => {
    try {
      LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore storage errors
    }

    let cancelled = false;

    async function loadFromSupabase() {
      try {
        const [remoteAssessments, remoteSettings] = await Promise.all([
          fetchAllAssessments(),
          fetchRemoteSettings(),
        ]);
        if (cancelled) return;
        setSavedAssessments(remoteAssessments);
        if (remoteSettings) {
          setSettings((prev) => normalizeSettings({ ...prev, ...remoteSettings }));
        }
      } catch {
        // fallback silently if offline
      } finally {
        if (!cancelled) {
          setLoadingCloud(false);
        }
      }
    }

    loadFromSupabase();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    const client = currentRecord.clientName.trim();
    document.title = client ? `CPL Quote - ${client}` : 'CPL Quote';
  }, [currentRecord.clientName]);

  const calculation = useMemo(
    () => calculateAssessment(currentRecord, settings),
    [currentRecord, settings]
  );

  const handleSaveSettings = (nextSettings: SystemSettings) => {
    setSettings(nextSettings);
    saveRemoteSettings(nextSettings).catch(() => {
      // ignore network error
    });
  };

  const handleSaveCurrent = async () => {
    const recordToSave = currentRecord;
    const totalToSave = calculation.effectiveQuoteTotal;

    setSavedAssessments((prev) => {
      const exists = prev.some((r) => r.id === recordToSave.id);
      if (exists) {
        return prev.map((r) => (r.id === recordToSave.id ? recordToSave : r));
      }
      return [recordToSave, ...prev];
    });

    setSavedNotification(true);
    setTimeout(() => setSavedNotification(false), 2000);

    try {
      await upsertAssessment(recordToSave, totalToSave);
    } catch {
      // ignore network error
    }
  };

  const handleStartNew = () => {
    const nextSeq = savedAssessments.length + 1;
    setCurrentRecord(createBlankAssessment(nextSeq));
    setView('assessment');
  };

  const handleSelectSaved = (rec: AssessmentRecord) => {
    setCurrentRecord(rec);
    setView('assessment');
  };

  const handleQuickApprove = async (id: string, finalAmount: number) => {
    let updatedRecord: AssessmentRecord | null = null;

    setSavedAssessments((prev) =>
      prev.map((rec) => {
        if (rec.id === id) {
          updatedRecord = {
            ...rec,
            status: 'final_approved',
            bossFinalPrice: finalAmount,
          };
          return updatedRecord;
        }
        return rec;
      })
    );

    if (currentRecord.id === id) {
      setCurrentRecord((prev) => ({
        ...prev,
        status: 'final_approved',
        bossFinalPrice: finalAmount,
      }));
    }

    if (updatedRecord) {
      try {
        await upsertAssessment(updatedRecord, finalAmount);
      } catch {
        // ignore network error
      }
    }
  };

  const handleDeleteSaved = async (id: string) => {
    setSavedAssessments((prev) => prev.filter((r) => r.id !== id));
    try {
      await deleteAssessmentById(id);
    } catch {
      // ignore network error
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col pt-[84px] print:pt-0 print:bg-white">
      {/* FIXED NON-SCROLLING TOP BAR WITH LOGO & LIVE TOTAL */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-[#1B396B] text-white shadow-lg print:hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 min-h-[74px] py-1.5 flex items-center justify-between gap-2">
          {/* Left: CPL Logo & Name */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="bg-white rounded-lg p-1 w-10 h-9 sm:w-13 sm:h-10 flex items-center justify-center shrink-0 shadow-xs">
              <img
                src="/cpl-logo.png"
                alt="CPL Logo"
                className="max-h-7 sm:max-h-8 w-auto object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="font-serif font-bold text-[11px] sm:text-base tracking-wide text-white leading-tight">
                CHAPMAN PRESTIGE LIMITED
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <button
                  type="button"
                  onClick={() => setView('assessment')}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold transition ${
                    view === 'assessment'
                      ? 'bg-[#8DC53E] text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  Quote
                </button>
                <button
                  type="button"
                  onClick={() => setView('saved')}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold transition ${
                    view === 'saved'
                      ? 'bg-[#8DC53E] text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  Saved ({loadingCloud ? '...' : savedAssessments.length})
                </button>
                <button
                  type="button"
                  onClick={handleStartNew}
                  className="px-2 py-0.5 rounded text-[11px] font-bold bg-white/10 text-slate-200 hover:bg-white/20 transition sm:hidden"
                >
                  + New
                </button>
              </div>
            </div>
          </div>

          {/* Center / Right: Live Running Total + New + Settings Gear */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Live Running Total Badge */}
            <div className="bg-[#12274A] border border-white/15 rounded-xl px-3 py-1.5 text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-300 leading-none">
                Total
              </div>
              <div className="text-sm sm:text-lg font-bold text-[#8DC53E] tabular-nums leading-tight mt-0.5">
                {formatWholeCurrency(calculation.effectiveQuoteTotal)}
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartNew}
              className="h-10 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition hidden sm:inline-flex items-center"
            >
              + New
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Settings & Prices"
              aria-label="Settings"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* CPL Brand Accent Strip */}
        <div className="flex h-1.5 w-full">
          <div className="w-[35%] bg-[#12274A]" />
          <div className="w-[65%] bg-[#8DC53E]" />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 print:p-0 print:max-w-none">
        {view === 'assessment' ? (
          <InspectionQuoteBuilder
            record={currentRecord}
            onChange={setCurrentRecord}
            calc={calculation}
            settings={settings}
            onSaveAssessment={handleSaveCurrent}
            savedNotification={savedNotification}
          />
        ) : (
          <SavedAssessmentsView
            assessments={savedAssessments}
            settings={settings}
            onSelect={handleSelectSaved}
            onQuickApprove={handleQuickApprove}
            onDelete={handleDeleteSaved}
            onCreateNew={handleStartNew}
          />
        )}
      </main>

      {/* Settings Drawer (Hidden behind Gear Icon) */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        onResetDefaults={() => handleSaveSettings(DEFAULT_SETTINGS)}
      />
    </div>
  );
}

export default App;
