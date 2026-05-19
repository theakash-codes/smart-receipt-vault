import Tesseract from 'tesseract.js';
import { analyzeReceiptText } from './gemini';

let sharedWorker: Tesseract.Worker | null = null;

const getWorker = async () => {
  if (sharedWorker) return sharedWorker;
  sharedWorker = await Tesseract.createWorker('eng');
  return sharedWorker;
};

export const terminateWorker = async () => {
  if (sharedWorker) {
    await sharedWorker.terminate();
    sharedWorker = null;
  }
};

export const extractRawText = async (imageFile: File | string | HTMLCanvasElement) => {
  const worker = await getWorker();
  const { data: { text } } = await worker.recognize(imageFile);
  return text;
};

export const processReceiptImage = async (imageFile: File) => {
  const text = await extractRawText(imageFile);
  console.log("OCR Result:", text);
  
  // Use Gemini to structure the OCR text
  const structuredData = await analyzeReceiptText(text);
  return structuredData;
};
