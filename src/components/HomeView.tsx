import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  FlaskConical,
  HeartPulse,
  Languages,
  Leaf,
  Microscope,
  Radar,
  Scan,
  ShieldCheck,
  Sprout,
  Zap,
} from 'lucide-react';
import { COMMON_CONDITIONS, HERO_PLANT_IMAGE } from '../data/botanicalData';
import { AppScreen } from './AppHeader';

interface HomeViewProps {
  onNavigate: (screen: AppScreen, hash?: string) => void;
  onSelectConditionSample: (sampleKey: 'blight' | 'healthy') => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onSelectConditionSample }) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 md:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full bg-light-primary-container/80 border border-light-primary/20">
              <span className="w-2 h-2 rounded-full bg-emerald" aria-hidden="true" />
              <span className="font-label text-[12px] leading-4 font-semibold text-light-on-primary-container">
                AI Botanical Vision Diagnostics
              </span>
            </div>

            <h1 className="font-headline text-[32px] leading-[38px] md:text-[48px] md:leading-[56px] tracking-[-0.5px] md:tracking-[-0.75px] font-bold text-light-on-background text-balance">
              Protect Your Plants with AI-Powered Disease Detection
            </h1>

            <p className="text-[17px] leading-[26px] text-light-on-surface-variant max-w-prose text-pretty">
              Upload a picture of your plant and let artificial intelligence identify potential
              diseases, understand symptoms, and discover the right treatment.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('detection')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-light-primary text-light-on-primary font-label text-[14px] font-semibold shadow-sm hover:bg-light-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                <Scan className="w-5 h-5" aria-hidden="true" />
                <span>Detect Disease</span>
              </button>

              <a
                href="#plant-library"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-[14px] font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald transition-colors duration-150 whitespace-nowrap"
              >
                <BookOpen className="w-5 h-5" aria-hidden="true" />
                <span>Explore Plant Library</span>
              </a>
            </div>

            {/* Trust & Transparency Bar */}
            <div className="flex flex-wrap items-center gap-6 pt-2 text-light-on-surface-variant">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-[18px] h-[18px] text-light-primary" aria-hidden="true" />
                <span className="text-[13px] leading-[19px]">Client-side image preprocessing</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Languages className="w-[18px] h-[18px] text-light-primary" aria-hidden="true" />
                <span className="text-[13px] leading-[19px]">English &amp; Urdu assistant</span>
              </div>
              <div className="flex items-center gap-1.5">
                <FlaskConical className="w-[18px] h-[18px] text-light-primary" aria-hidden="true" />
                <span className="text-[13px] leading-[19px]">Transparent uncertainty cues</span>
              </div>
            </div>
          </div>

          {/* Hero Plant Illustration with Glowing AI Scanning Elements */}
          <div className="lg:col-span-5">
            <div className="relative rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/70 p-2 shadow-lg overflow-hidden">
              <div className="relative rounded-lg overflow-hidden bg-light-surface-container-low">
                {!heroImgFailed ? (
                  <img
                    src={HERO_PLANT_IMAGE}
                    alt="3D-style healthy plant illustration with glowing AI leaf scanning grid"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-80 md:h-96 object-cover"
                  />
                ) : (
                  <div className="w-full h-80 md:h-96 bg-gradient-to-br from-light-primary-container via-light-surface to-light-secondary-container flex flex-col items-center justify-center gap-3">
                    <Leaf className="w-16 h-16 text-light-primary" aria-hidden="true" />
                    <span className="font-headline text-[18px] font-semibold text-light-on-primary-container">
                      Botanical Leaf Scanner
                    </span>
                  </div>
                )}

                {/* Glowing AI Scan Line */}
                <div className="ai-scan-beam pointer-events-none absolute inset-x-4 top-6 h-0.5 bg-lime-accent shadow-[0_0_16px_4px_rgba(163,230,53,0.75)] rounded-full" />

                {/* Glassmorphic Top-Left Scan Status */}
                <div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-light-surface-bright/85 backdrop-blur-md border border-light-outline-variant/60 flex items-center gap-1.5 shadow-sm">
                  <Radar className="w-4 h-4 text-light-primary" aria-hidden="true" />
                  <span className="font-mono text-[12px] leading-4 font-medium text-light-on-surface tabular-nums">
                    LEAF_SCAN: ACTIVE
                  </span>
                </div>

                {/* Glassmorphic Bottom Diagnostic Readout */}
                <div className="absolute bottom-4 inset-x-4 p-4 rounded-lg bg-light-surface-bright/90 backdrop-blur-md border border-light-outline-variant/70 flex items-center justify-between gap-4 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-md bg-healthy-container text-on-healthy-container flex items-center justify-center shrink-0">
                      <Sprout className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-label text-[14px] leading-5 font-semibold text-light-on-surface">
                        Foliage Health Check
                      </p>
                      <p className="text-[13px] leading-[19px] text-light-on-surface-variant">
                        No chlorosis or fungal lesions detected
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-healthy-container text-on-healthy-container font-label text-[12px] leading-4 font-semibold shrink-0">
                    Healthy
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards Section */}
      <section className="py-12 bg-light-surface-container-low/60 border-y border-light-outline-variant/50">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[28px] leading-[34px] tracking-[-0.25px] font-semibold text-light-on-background">
                Built for Accurate Field &amp; Garden Diagnostics
              </h2>
              <p className="text-[15px] leading-[23px] text-light-on-surface-variant max-w-prose">
                From instant leaf preprocessing to evidence-backed care plans, every step prioritizes clarity and plant safety.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            <article className="h-full flex flex-col gap-4 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm">
              <header className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                  <Zap className="w-[22px] h-[22px]" aria-hidden="true" />
                </div>
                <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface pt-1">
                  Instant Disease Detection
                </h3>
              </header>
              <p className="text-[15px] leading-[23px] text-light-on-surface-variant text-pretty">
                Drag, drop, or capture a leaf photo directly from your phone camera for rapid symptom screening.
              </p>
            </article>

            <article className="h-full flex flex-col gap-4 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm">
              <header className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-md bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                  <Microscope className="w-[22px] h-[22px]" aria-hidden="true" />
                </div>
                <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface pt-1">
                  AI-Powered Analysis
                </h3>
              </header>
              <p className="text-[15px] leading-[23px] text-light-on-surface-variant text-pretty">
                Evaluates spots, lesions, and discoloration while transparently flagging unclear or non-plant images.
              </p>
            </article>

            <article className="h-full flex flex-col gap-4 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm">
              <header className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-md bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center shrink-0">
                  <HeartPulse className="w-[22px] h-[22px]" aria-hidden="true" />
                </div>
                <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface pt-1">
                  Treatment Recommendations
                </h3>
              </header>
              <p className="text-[15px] leading-[23px] text-light-on-surface-variant text-pretty">
                Receive immediate pruning steps, safe fungicide guidance, and natural remedies tailored to the condition.
              </p>
            </article>

            <article className="h-full flex flex-col gap-4 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm">
              <header className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                  <Activity className="w-[22px] h-[22px]" aria-hidden="true" />
                </div>
                <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface pt-1">
                  Plant Health Monitoring
                </h3>
              </header>
              <p className="text-[15px] leading-[23px] text-light-on-surface-variant text-pretty">
                Track past scans locally in your browser to monitor recovery and spot recurring crop patterns.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Common Diseases Preview Strip */}
      <section id="plant-library" className="py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[28px] leading-[34px] tracking-[-0.25px] font-semibold text-light-on-background">
                Common Conditions We Screen
              </h2>
              <p className="text-[15px] leading-[23px] text-light-on-surface-variant">
                Explore reference symptoms across fungal, bacterial, viral, and nutritional categories.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('detection')}
              className="font-label text-[14px] font-semibold text-light-primary hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <span>Start a live scan</span>
              <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {COMMON_CONDITIONS.map((item) => {
              const badgeClasses =
                item.badgeTone === 'error'
                  ? 'bg-light-error-container text-light-on-error-container'
                  : item.badgeTone === 'warning'
                    ? 'bg-warning-container text-on-warning-container'
                    : 'bg-light-secondary-container text-light-on-secondary-container';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectConditionSample(item.sampleKey)}
                  className="text-left h-full group flex flex-col justify-between gap-4 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm hover:border-light-primary transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full font-label text-[12px] leading-4 font-semibold ${badgeClasses}`}>
                        {item.category}
                      </span>
                      <ArrowRight
                        className="w-5 h-5 text-light-on-surface-variant group-hover:text-light-primary transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface">
                      {item.title}
                    </h3>
                    <p className="text-[15px] leading-[23px] text-light-on-surface-variant">
                      {item.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
};
