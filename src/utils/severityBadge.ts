import { SeverityLevel } from '../types/plantcare';

export function getSeverityBadgeStyle(severity: SeverityLevel): {
  containerClass: string;
  compactLabel: string;
} {
  switch (severity) {
    case 'Healthy':
      return {
        containerClass: 'bg-healthy-container text-on-healthy-container',
        compactLabel: 'Healthy',
      };
    case 'Severe':
      return {
        containerClass: 'bg-light-error-container text-light-on-error-container',
        compactLabel: 'Severe',
      };
    case 'Mild':
      return {
        containerClass: 'bg-light-secondary-container text-light-on-secondary-container',
        compactLabel: 'Mild',
      };
    case 'Uncertain':
      return {
        containerClass: 'bg-warning-container text-on-warning-container',
        compactLabel: 'Uncertain',
      };
    case 'Moderate':
    default:
      return {
        containerClass: 'bg-warning-container text-on-warning-container',
        compactLabel: 'Moderate',
      };
  }
}
