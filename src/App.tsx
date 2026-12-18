import { useEffect, useState } from 'react';
import { AppFooter } from './components/AppFooter';
import { AppHeader, AppScreen } from './components/AppHeader';
import { DiseaseDetectionView } from './components/DiseaseDetectionView';
import { HomeView } from './components/HomeView';
import { PlantAssistantWidget } from './components/PlantAssistantWidget';
import { ReportView } from './components/ReportView';
import { SAMPLE_DIAGNOSES } from './data/botanicalData';
import { PlantDiagnosis } from './types/plantcare';

const STORAGE_KEY = 'plantcare_history_v1';

function loadInitialHistory(): PlantDiagnosis[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is PlantDiagnosis =>
            Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.plantName === 'string'),
        );
      }
    }
  } catch {
    // Sandboxed iframe or corrupted storage fallback
  }
  return [];
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [history, setHistory] = useState<PlantDiagnosis[]>([]);
  const [historyHydrated, setHistoryHydrated] = useState(false);
  const [currentDiagnosis, setCurrentDiagnosis] = useState<PlantDiagnosis | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [pendingBase64, setPendingBase64] = useState<{
    base64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  } | null>(null);

  useEffect(() => {
    setHistory(loadInitialHistory());
    setHistoryHydrated(true);
  }, []);

  useEffect(() => {
    if (!historyHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 12)));
    } catch {
      // Ignore storage quota / sandbox restrictions
    }
  }, [history, historyHydrated]);

  const navigateTo = (nextScreen: AppScreen, hash?: string) => {
    setScreen(nextScreen);
    if (hash) {
      setTimeout(() => {
        const target = document.getElementById(hash);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectSample = (sampleKey: 'blight' | 'healthy') => {
    const sample = SAMPLE_DIAGNOSES[sampleKey];
    setPreviewImageUrl(sample.imageUrl);
    setCurrentDiagnosis(null);
    setPendingBase64(null);
  };

  const handleSelectConditionFromHome = (sampleKey: 'blight' | 'healthy') => {
    handleSelectSample(sampleKey);
    navigateTo('detection', 'upload-panel');
  };

  const handleAnalysisComplete = (diagnosis: PlantDiagnosis) => {
    setCurrentDiagnosis(diagnosis);
    if (diagnosis.isPlant && diagnosis.isClear && diagnosis.severity !== 'Uncertain') {
      setHistory((prev) =>
        [
          diagnosis,
          ...prev.filter((item) => item.id !== diagnosis.id && item.imageHash !== diagnosis.imageHash),
        ].slice(0, 12),
      );
    }
  };

  const handleOpenReport = (diagnosis: PlantDiagnosis) => {
    setCurrentDiagnosis(diagnosis);
    setPreviewImageUrl(diagnosis.imageUrl);
    setPendingBase64(null);
    navigateTo('report');
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-background selection:bg-lime-accent/40 selection:text-light-on-background">
      <AppHeader currentScreen={screen} onNavigate={navigateTo} />

      {screen === 'home' && (
        <HomeView
          onNavigate={navigateTo}
          onSelectConditionSample={handleSelectConditionFromHome}
        />
      )}

      {screen === 'detection' && (
        <DiseaseDetectionView
          currentDiagnosis={currentDiagnosis}
          history={history}
          previewImageUrl={previewImageUrl}
          pendingBase64={pendingBase64}
          onSetPreview={(url, encoded) => {
            setPreviewImageUrl(url);
            setPendingBase64(encoded);
            setCurrentDiagnosis(null);
          }}
          onSelectSample={handleSelectSample}
          onAnalysisComplete={handleAnalysisComplete}
          onOpenReport={handleOpenReport}
          onClearHistory={handleClearHistory}
        />
      )}

      {screen === 'report' && currentDiagnosis && (
        <ReportView
          diagnosis={currentDiagnosis}
          onBackToDetection={() => navigateTo('detection')}
          onAnalyzeAnother={() => {
            setPreviewImageUrl(null);
            setCurrentDiagnosis(null);
            setPendingBase64(null);
            navigateTo('detection', 'upload-panel');
          }}
        />
      )}

      <AppFooter onNavigate={navigateTo} />

      <PlantAssistantWidget activeDiagnosis={screen !== 'home' ? currentDiagnosis : null} />
    </div>
  );
}
