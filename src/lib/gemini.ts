import { GoogleGenAI } from "@google/genai";

let genAI: GoogleGenAI | null = null;

function getAI() {
  if (!genAI) {
    const apiKey = typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : (import.meta as any).env?.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY não encontrada. Funciones de IA deshabilitadas.");
      return null;
    }
    genAI = new GoogleGenAI(apiKey);
  }
  return genAI;
}

export const MODELS = {
  FLASH: 'gemini-1.5-flash',
  PRO: 'gemini-1.5-pro'
};

export async function generateDynamics(topic: string, grade: string) {
  const ai = getAI() as any;
  if (!ai) throw new Error("IA não disponível");
  
  // Use the older API pattern if the new one is causing type issues in this specific environment
  if (typeof ai.getGenerativeModel === 'function') {
    const model = ai.getGenerativeModel({ model: MODELS.FLASH });
    const result = await model.generateContent(`Gere uma dinâmica de grupo ou atividade pedagógica para alunos do ${grade} sobre o tema: ${topic}. Foque em empatia, cooperação e inteligência emocional. Retorne em formato Markdown.`);
    return result.response.text();
  } else {
    // Fallback to the pattern that was seen previously in the file
    const response = await ai.models.generateContent({
      model: MODELS.FLASH,
      contents: `Gere uma dinâmica de grupo ou atividade pedagógica para alunos do ${grade} sobre o tema: ${topic}. Foque em empatia, cooperação e inteligência emocional. Retorne em formato Markdown.`
    });
    return response.text;
  }
}

export async function assistText(text: string, instructions: string) {
  const ai = getAI() as any;
  if (!ai) throw new Error("IA não disponível");

  if (typeof ai.getGenerativeModel === 'function') {
    const model = ai.getGenerativeModel({ model: MODELS.FLASH });
    const result = await model.generateContent(`Instrução: ${instructions}\n\nTexto original: ${text}\n\nPor favor, revise ou reescreva o texto seguindo a instrução acima, mantendo um tom profissional e institucional.`);
    return result.response.text();
  } else {
    const response = await ai.models.generateContent({
      model: MODELS.FLASH,
      contents: `Instrução: ${instructions}\n\nTexto original: ${text}\n\nPor favor, revise ou reescreva o texto seguindo a instrução acima, mantendo um tom profissional e institucional.`
    });
    return response.text;
  }
}
