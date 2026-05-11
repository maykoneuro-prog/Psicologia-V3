import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("GEMINI_API_KEY no encontrada. Funciones de IA deshabilitadas.");
}

export const ai = new GoogleGenAI({ apiKey: apiKey! });

export const MODELS = {
  FLASH: 'gemini-3-flash-preview',
  PRO: 'gemini-3.1-pro-preview'
};

export async function generateDynamics(topic: string, grade: string) {
  const response = await ai.models.generateContent({
    model: MODELS.FLASH,
    contents: `Gere uma dinâmica de grupo ou atividade pedagógica para alunos do ${grade} sobre o tema: ${topic}. Foque em empatia, cooperação e inteligência emocional. Retorne em formato Markdown.`
  });
  return response.text;
}

export async function assistText(text: string, instructions: string) {
  const response = await ai.models.generateContent({
    model: MODELS.FLASH,
    contents: `Instrução: ${instructions}\n\nTexto original: ${text}\n\nPor favor, revise ou reescreva o texto seguindo a instrução acima, mantendo um tom profissional e institucional.`
  });
  return response.text;
}
