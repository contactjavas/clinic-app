'use server';

import { GoogleGenAI, Modality, Type } from '@google/genai';
import { markSafeError } from '@solidjs/web';
import { requireSession } from './auth';

export interface RiskAssessmentResult {
  score: number;
  level: string;
  findings: string[];
  recommendations: string[];
}

export interface IcdSuggestionResult {
  code: string;
  description: string;
  confidence: string;
}

export interface ScribeSummaryResult {
  symptoms: string;
  diagnosis: string;
  prescription: string[];
}

export interface TtsAudioResult {
  audioBase64: string;
  mimeType: string;
}

const MAX_TEXT_LENGTH = 8000;
const MAX_TTS_LENGTH = 500;
const MAX_HISTORY_ITEMS = 50;

function getAiClient(apiVersion?: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function pcmToWavBase64(pcmBase64: string, sampleRate = 24000, channels = 1, bitDepth = 16): string {
  const pcmBuffer = Buffer.from(pcmBase64, 'base64');
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]).toString('base64');
}

export async function getHealthInsightsFn(context: string): Promise<string> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const clean = String(context ?? '').trim().slice(0, MAX_TEXT_LENGTH);
  if (!clean) return 'Konteks klinis wajib diisi.';

  const ai = getAiClient();
  if (!ai) return 'Layanan AI belum dikonfigurasi pada server.';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Anda adalah asisten medis profesional untuk Klinik Aisiyah Moyudan. Berikan analisis klinis singkat, terstruktur, dan aman dalam Bahasa Indonesia berdasarkan data berikut:\n${clean}`,
  });
  return response.text ?? 'Tidak ada respon dari AI.';
}

export async function getPatientRiskScoreFn(history: unknown[]): Promise<RiskAssessmentResult | null> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const ai = getAiClient();
  if (!ai) return null;

  const safeHistory = Array.isArray(history) ? history.slice(0, MAX_HISTORY_ITEMS) : [];
  const serializedHistory = JSON.stringify(safeHistory).slice(0, MAX_TEXT_LENGTH);
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analisis riwayat hasil lab pasien berikut dan berikan penilaian risiko kesehatan (skor 1-10, level LOW/MODERATE/HIGH, temuan klinis, dan rekomendasi dalam Bahasa Indonesia): ${serializedHistory}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          level: { type: Type.STRING },
          findings: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['score', 'level', 'findings', 'recommendations'],
      },
    },
  });
  const parsed = safeParseJson<Partial<RiskAssessmentResult> | null>(response.text, null);
  if (!parsed || typeof parsed.score !== 'number' || typeof parsed.level !== 'string') {
    return null;
  }
  return {
    score: parsed.score,
    level: parsed.level,
    findings: Array.isArray(parsed.findings) ? parsed.findings.map(String) : [],
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations.map(String) : [],
  };
}

export async function getIcd10SuggestionsFn(
  symptoms: string,
  labResults: Record<string, unknown>
): Promise<IcdSuggestionResult[]> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const ai = getAiClient();
  if (!ai) return [];

  const cleanSymptoms = String(symptoms ?? '').trim().slice(0, MAX_TEXT_LENGTH);
  const serializedLab = JSON.stringify(
    labResults && typeof labResults === 'object' ? labResults : {}
  ).slice(0, 2000);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Berikan 3 saran kode ICD-10 yang paling relevan untuk keluhan "${cleanSymptoms}" dan hasil lab ${serializedLab}.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            code: { type: Type.STRING },
            description: { type: Type.STRING },
            confidence: { type: Type.STRING },
          },
          required: ['code', 'description', 'confidence'],
        },
      },
    },
  });
  const parsed = safeParseJson<unknown>(response.text, []);
  return Array.isArray(parsed) ? (parsed as IcdSuggestionResult[]) : [];
}

export async function summarizeMedicalTranscriptFn(transcript: string): Promise<ScribeSummaryResult> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const clean = String(transcript ?? '').trim().slice(0, MAX_TEXT_LENGTH);
  if (!clean) throw markSafeError(new Error('Transkrip tidak boleh kosong.'));

  const ai = getAiClient();
  if (!ai) throw markSafeError(new Error('Layanan AI belum dikonfigurasi pada server.'));

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analisis transkrip percakapan medis berikut dan buat ringkasan SOAP dalam Bahasa Indonesia: "${clean}".`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          symptoms: { type: Type.STRING },
          diagnosis: { type: Type.STRING },
          prescription: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['symptoms', 'diagnosis', 'prescription'],
      },
    },
  });
  const parsed = safeParseJson<Partial<ScribeSummaryResult>>(response.text, {});
  return {
    symptoms: typeof parsed.symptoms === 'string' ? parsed.symptoms : '',
    diagnosis: typeof parsed.diagnosis === 'string' ? parsed.diagnosis : '',
    prescription: Array.isArray(parsed.prescription) ? parsed.prescription.map(String) : [],
  };
}

export async function synthesizeQueueSpeechFn(text: string): Promise<TtsAudioResult | null> {
  requireSession(['ADMIN', 'DOCTOR', 'NURSE']);
  const clean = String(text ?? '').trim().slice(0, MAX_TTS_LENGTH);
  if (!clean) return null;

  const ttsAi = getAiClient('v1beta');
  if (!ttsAi) return null;

  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [{ parts: [{ text: clean }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });
  const part = response.candidates?.[0]?.content?.parts?.[0];
  const inlineData = part?.inlineData;
  if (!inlineData?.data) return null;

  return {
    audioBase64: pcmToWavBase64(inlineData.data),
    mimeType: 'audio/wav',
  };
}
