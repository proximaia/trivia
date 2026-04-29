import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_KEY = 'AIzaSyBLHJhOKhFcY4oqXC2NeFC4hFr9EvWrfOw';
const genAI = new GoogleGenerativeAI(GEMINI_KEY);

async function test() {
  console.log('--- TESTE DE CONEXÃO GEMINI ---');
  const models = ["gemini-1.5-flash", "gemini-2.0-flash"];
  
  for (const m of models) {
    try {
      console.log(`Testando modelo: ${m}...`);
      const model = genAI.getGenerativeModel({ model: m });
      const result = await model.generateContent("Diga 'Olá Mundo'");
      console.log(`✅ SUCESSO com ${m}:`, result.response.text());
    } catch (err) {
      console.error(`❌ FALHA com ${m}:`, err.message);
    }
  }
  console.log('--- FIM DO TESTE ---');
}

test();
