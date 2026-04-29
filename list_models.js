import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_KEY = 'AIzaSyBLHJhOKhFcY4oqXC2NeFC4hFr9EvWrfOw';
const genAI = new GoogleGenerativeAI(GEMINI_KEY);

async function list() {
  try {
    const models = await genAI.listModels();
    console.log('--- MODELOS DISPONÍVEIS ---');
    models.models.forEach(m => {
        console.log(`- ${m.name} (${m.supportedGenerationMethods})`);
    });
  } catch (err) {
    console.error('Erro ao listar:', err.message);
  }
}

list();
