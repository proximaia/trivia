import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_KEY = 'AIzaSyBLHJhOKhFcY4oqXC2NeFC4hFr9EvWrfOw';
const genAI = new GoogleGenerativeAI(GEMINI_KEY);

async function test() {
  console.log('--- TESTE DIRETO GEMINI 2.5 FLASH ---');
  const modelName = "gemini-2.5-flash";
  
  try {
    const model = genAI.getGenerativeModel({ model: modelName });
    const prompt = "Gere um JSON com 1 pergunta sobre a cor do céu. Formato: { 'questions': [{ 'question': '...', 'options': ['...'], 'correctAnswer': 0 }] }";
    
    console.log(`Enviando prompt para ${modelName}...`);
    const result = await model.generateContent(prompt);
    const response = await result.response;
    console.log('✅ RESPOSTA RECEBIDA:', response.text());
  } catch (err) {
    console.error('❌ ERRO NO TESTE:', err);
    if (err.response) {
       console.error('Dados do erro:', JSON.stringify(err.response, null, 2));
    }
  }
}

test();
