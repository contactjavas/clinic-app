import { synthesizeQueueSpeechFn } from '../server/aiFunctions';

export const announceQueue = async (queueNo: string, patientName: string, roomName: string) => {
  const text = `Nomor antrian ${queueNo}. ${patientName}. Silakan menuju ${roomName}.`;

  try {
    const data = await synthesizeQueueSpeechFn(text);
    if (!data?.audioBase64) throw new Error('No audio data returned');

    const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
    await audio.play();
    return true;
  } catch (error) {
    console.error('Gemini TTS Failed, falling back to Web Speech API', error);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
    return false;
  }
};
