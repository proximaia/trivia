import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_KEY = 'AIzaSyBLHJhOKhFcY4oqXC2NeFC4hFr9EvWrfOw';
const genAI = new GoogleGenerativeAI(GEMINI_KEY);

async function test() {
  const models = ["gemini-pro", "gemini-1.0-pro", "gemini-1.5-flash", "gemini-1.5-pro"];
  
  for (const m of models) {
    try {
      console.log(`Testando: ${m}...`);
      const model = genAI.getGenerativeModel({ model: m });
      const result = await model.generateContent("Oi");
      console.log(`✅ ${m} FUNCIONOU!`);
    } catch (err) {
      console.log(`❌ ${m} falhou: ${err.message}`);
    }
  }
}

test();
