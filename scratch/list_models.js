const GEMINI_KEY = 'AIzaSyBLHJhOKhFcY4oqXC2NeFC4hFr9EvWrfOw';

async function listModelsLegacy() {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_KEY}`;
  
  try {
    console.log('🔍 Chamando API REST do Google para listar modelos...');
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.models) {
      console.log('\n--- MODELOS DISPONÍVEIS (Via REST) ---');
      data.models.forEach(model => {
        if (model.supportedGenerationMethods.includes('generateContent')) {
           console.log(`- ${model.name}`);
        }
      });
      console.log('---------------------------');
    } else {
      console.error('❌ Nenhum modelo encontrado ou erro na chave:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.error('❌ Erro na requisição:', error.message);
  }
}

listModelsLegacy();
