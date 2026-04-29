import { loadFromStorage } from '../utils/storage';

/**
 * Gera uma única pergunta chamando o backend
 */
async function generateSingleQuestion(song, lyrics) {
  try {
    const response = await fetch('http://localhost:3001/api/generate-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        trackId: song.id, 
        lyrics: lyrics 
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error(`[GEMINI] Erro do Servidor (${response.status}):`, errorData.message || errorData.error);
      return null;
    }
    
    const data = await response.json();
    
    // O backend agora retorna { questions: [...] }
    const questionsArray = data.questions || (Array.isArray(data) ? data : null);

    if (!questionsArray || !Array.isArray(questionsArray) || questionsArray.length === 0) {
      console.warn(`[GEMINI] Dados inválidos recebidos para ${song.name}:`, data);
      return null;
    }

    // Sorteamos uma das questões para variar se a mesma música aparecer mais de uma vez
    const randomIndex = Math.floor(Math.random() * questionsArray.length);
    const q = questionsArray[randomIndex];

    return {
      ...q,
      songTitle: song.name,
      artist: song.artist,
      trackId: song.id
    };
  } catch (err) {
    console.warn(`Erro ao gerar pergunta para ${song.name}:`, err);
    return null;
  }
}

/**
 * Gera o conjunto completo de perguntas para o jogo
 */
export async function generateGameQuestions(songs, lyricsMap, requestedCount, onProgress) {
  const questions = [];
  const songsWithLyrics = songs.filter(s => lyricsMap[s.id]);
  
  if (songsWithLyrics.length === 0) {
    throw new Error('Nenhuma música com letra disponível nesta playlist.');
  }

  console.log(`[GEMINI] Iniciando geração de ${requestedCount} questões.`);
  
  let attempts = 0;
  const maxAttempts = 20; // Aumentado para dar mais chances se algumas músicas falharem

  while (questions.length < requestedCount && attempts < maxAttempts) {
    const songIndex = attempts % songsWithLyrics.length;
    const song = songsWithLyrics[songIndex];
    attempts++;

    if (onProgress) onProgress(`Gerando desafio ${questions.length + 1} de ${requestedCount}...`);
    
    // Adiciona um pequeno delay para evitar Rate Limit (429) em chaves gratuitas
    if (questions.length > 0) {
      await new Promise(resolve => setTimeout(resolve, 1500));
    }

    const q = await generateSingleQuestion(song, lyricsMap[song.id]);
    if (q) {
      questions.push(q);
      console.log(`[GEMINI] Pergunta ${questions.length} adicionada.`);
    }
  }

  if (questions.length === 0) {
    throw new Error('Falha crítica: Não foi possível gerar nenhuma pergunta.');
  }

  // Se por algum motivo não chegamos ao total, avisamos, mas retornamos o que temos
  console.log(`[GEMINI] Geração finalizada com ${questions.length}/${requestedCount} questões.`);
  return questions;
}
