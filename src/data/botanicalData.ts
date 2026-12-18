import { PlantDiagnosis } from '../types/plantcare';

export const HERO_PLANT_IMAGE = '/src/assets/images/hero_plant_scan_1797513838576.jpg';
export const SAMPLE_BLIGHT_IMAGE = '/src/assets/images/sample_tomato_blight_1797513839743.jpg';
export const SAMPLE_HEALTHY_IMAGE = '/src/assets/images/sample_healthy_leaf_1797513838086.jpg';

export const SAMPLE_DIAGNOSES: Record<'blight' | 'healthy', PlantDiagnosis> = {
  blight: {
    id: 'sample-blight-1',
    reportId: 'PC-2026-1217-01',
    requestId: 'sample-req-1',
    imageHash: 'sample-hash-blight',
    analyzedAt: '2026-12-17T09:15:00.000Z',
    analyzedDateLabel: 'Dec 17, 2026',
    imageUrl: SAMPLE_BLIGHT_IMAGE,
    isPlant: true,
    isClear: true,
    uncertainReason: '',
    plantName: 'Tomato',
    plantCategory: 'Vegetable Crop',
    scientificName: 'Solanum lycopersicum',
    diseaseName: 'Early Blight',
    severity: 'Moderate',
    severityLabel: 'Moderate Severity',
    confidence: 88,
    diseaseCategory: 'Fungal Disease',
    diseaseStatus: 'Early Intervention',
    pathogen: 'Alternaria solani',
    description:
      'Early Blight is a common fungal infection caused by Alternaria solani that primarily affects tomatoes and potatoes. Spores survive in soil and plant debris, splashing onto lower leaves during rain or overhead watering in warm, humid weather.',
    symptoms: [
      {
        label: 'Spots & Lesions',
        detail: 'Dark-brown circular spots with distinct concentric rings ("target" pattern).',
      },
      {
        label: 'Discoloration',
        detail: 'Yellowing (chlorotic) halos expanding around necrotic tissue.',
      },
      {
        label: 'Infection Spread',
        detail: 'Appears first on older lower leaves before moving upward.',
      },
      {
        label: 'Leaf Damage',
        detail: 'Progressive drying and premature leaf drop in humid conditions.',
      },
    ],
    treatments: [
      {
        label: 'Immediate Steps',
        detail:
          'Prune infected lower leaves and discard away from compost; sanitize pruners with 70% alcohol.',
      },
      {
        label: 'Plant Care',
        detail: 'Stake or cage plants to lift foliage off damp soil and improve airflow.',
      },
      {
        label: 'Safe Fungicide',
        detail:
          'Apply copper-based or chlorothalonil fungicide strictly following label rates and harvest intervals.',
      },
      {
        label: 'Natural Alternative',
        detail:
          'Spray cold-pressed neem oil or potassium bicarbonate weekly in cool morning hours.',
      },
    ],
    preventions: [
      {
        label: 'Watering',
        detail: 'Use drip irrigation or water at the soil base in the morning; avoid wet leaves.',
      },
      {
        label: 'Sunlight',
        detail: 'Ensure 6–8 hours of direct sun daily to dry morning dew quickly.',
      },
      {
        label: 'Soil Management',
        detail: 'Mulch with straw or bark to block soil splash and rotate crops every 2–3 years.',
      },
      {
        label: 'Plant Spacing',
        detail: 'Space tomatoes 24–36 inches apart for steady air circulation.',
      },
    ],
  },
  healthy: {
    id: 'sample-healthy-1',
    reportId: 'PC-2026-1217-02',
    requestId: 'sample-req-2',
    imageHash: 'sample-hash-healthy',
    analyzedAt: '2026-12-17T09:20:00.000Z',
    analyzedDateLabel: 'Dec 17, 2026',
    imageUrl: SAMPLE_HEALTHY_IMAGE,
    isPlant: true,
    isClear: true,
    uncertainReason: '',
    plantName: 'Sweet Basil',
    plantCategory: 'Culinary Herb',
    scientificName: 'Ocimum basilicum',
    diseaseName: 'Healthy Foliage',
    severity: 'Healthy',
    severityLabel: 'Healthy Plant',
    confidence: 94,
    diseaseCategory: 'Healthy Specimen',
    diseaseStatus: 'Routine Care',
    pathogen: 'None detected',
    description:
      'Leaves display uniform deep-green chlorophyll density, turgid cell structure, and crisp venation with zero visible fungal spores, necrotic margins, or pest feeding trails.',
    symptoms: [
      {
        label: 'Coloration',
        detail: 'Rich, consistent emerald-green lamina without interveinal chlorosis.',
      },
      {
        label: 'Surface Integrity',
        detail: 'Clean leaf epidermis free of powdery mycelium, rust pustules, or lesions.',
      },
      {
        label: 'Growth Habit',
        detail: 'Firm turgor and symmetrical new apical shoots indicating balanced hydration.',
      },
    ],
    treatments: [
      {
        label: 'Routine Maintenance',
        detail: 'No chemical or organic disease intervention is needed at this time.',
      },
      {
        label: 'Pruning',
        detail: 'Pinch flower buds and harvest top leaf pairs above a node to encourage bushy growth.',
      },
      {
        label: 'Feeding',
        detail: 'Apply diluted balanced liquid compost tea or organic fertilizer every 3–4 weeks.',
      },
    ],
    preventions: [
      {
        label: 'Watering',
        detail: 'Water deeply when the top inch of soil feels dry, keeping leaves dry overnight.',
      },
      {
        label: 'Sunlight',
        detail: 'Provide 6+ hours of bright sunlight or full-spectrum indoor grow lighting.',
      },
      {
        label: 'Airflow',
        detail: 'Avoid crowding pots to keep downy mildew spores from settling on foliage.',
      },
    ],
  },
};

export interface LibraryCondition {
  id: string;
  category: string;
  badgeTone: 'error' | 'warning' | 'secondary';
  title: string;
  summary: string;
  sampleKey: 'blight' | 'healthy';
}

export const COMMON_CONDITIONS: LibraryCondition[] = [
  {
    id: 'early-blight',
    category: 'Fungal Disease',
    badgeTone: 'error',
    title: 'Early Blight',
    summary:
      'Concentric brown target-spot lesions on older tomato and potato foliage with yellowing halos.',
    sampleKey: 'blight',
  },
  {
    id: 'powdery-mildew',
    category: 'Fungal Disease',
    badgeTone: 'warning',
    title: 'Powdery Mildew',
    summary:
      'Distinctive white dusty patches across upper leaf surfaces, common in warm dry days and cool nights.',
    sampleKey: 'blight',
  },
  {
    id: 'nitrogen-deficiency',
    category: 'Non-Infectious',
    badgeTone: 'secondary',
    title: 'Nitrogen Deficiency',
    summary:
      'Uniform pale-green to yellow chlorosis starting on older lower leaves without infectious lesions.',
    sampleKey: 'healthy',
  },
];
