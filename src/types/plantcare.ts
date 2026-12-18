export type SeverityLevel = 'Healthy' | 'Mild' | 'Moderate' | 'Severe' | 'Uncertain';

export interface LabeledTip {
  label: string;
  detail: string;
}

export interface PlantDiagnosis {
  id: string;
  reportId: string;
  requestId: string;
  imageHash: string;
  analyzedAt: string;
  analyzedDateLabel: string;
  imageUrl: string;
  isPlant: boolean;
  isClear: boolean;
  uncertainReason: string;
  plantName: string;
  plantCategory: string;
  scientificName: string;
  diseaseName: string;
  severity: SeverityLevel;
  severityLabel: string;
  confidence: number;
  diseaseCategory: string;
  diseaseStatus: string;
  pathogen: string;
  description: string;
  symptoms: LabeledTip[];
  treatments: LabeledTip[];
  preventions: LabeledTip[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}
