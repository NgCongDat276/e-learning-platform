import i18n from '../i18n';

const DEGREE_LABEL_KEYS: Record<string, string> = {
  "Bachelor's Degree": 'layout:degree.bachelor',
  "Engineer's Degree": 'layout:degree.engineer',
  "Master's Degree": 'layout:degree.master',
  'Ph.D. / Doctorate': 'layout:degree.doctorate',
  'Professor / Associate Professor': 'layout:degree.professor',
  'Industry Expert': 'layout:degree.industryExpert',
};

export const getDegreeLabel = (degree: string): string =>
  DEGREE_LABEL_KEYS[degree] ? i18n.t(DEGREE_LABEL_KEYS[degree]) : degree;
