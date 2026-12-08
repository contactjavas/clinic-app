import {
  getHealthInsightsFn,
  getIcd10SuggestionsFn,
  getPatientRiskScoreFn,
  summarizeMedicalTranscriptFn,
  type IcdSuggestionResult,
  type RiskAssessmentResult,
  type ScribeSummaryResult,
} from '../server/aiFunctions';

export type RiskAssessment = RiskAssessmentResult;
export type IcdSuggestion = IcdSuggestionResult;
export type ScribeSummary = ScribeSummaryResult;

export const getHealthInsights = async (context: string): Promise<string> => {
  try {
    return await getHealthInsightsFn(context);
  } catch (error) {
    console.error('Error fetching Gemini insights:', error);
    return 'Maaf, sistem AI sedang sibuk. Silakan coba lagi nanti.';
  }
};

export const getPatientRiskScore = async (history: unknown[]): Promise<RiskAssessment | null> => {
  try {
    return await getPatientRiskScoreFn(history);
  } catch (error) {
    console.error('Error fetching Risk Score:', error);
    return null;
  }
};

export const getIcd10Suggestions = async (
  symptoms: string,
  labResults: Record<string, unknown>
): Promise<IcdSuggestion[]> => {
  try {
    return await getIcd10SuggestionsFn(symptoms, labResults);
  } catch (error) {
    console.error('Error fetching ICD-10 suggestions:', error);
    return [];
  }
};

export const summarizeMedicalTranscript = async (transcript: string): Promise<ScribeSummary> => {
  return summarizeMedicalTranscriptFn(transcript);
};
