import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import axios from 'axios';
import * as cheerio from 'cheerio';
import fs from 'fs';
import path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';

const app = express();
const PORT = process.env.PORT || 3001;

// ---- Config ----
const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID || 'da429195d9db48febb08ca2871230447';
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET || '4f436e51522149f88243eae319926cc4';
const REDIRECT_URI = 'https://proximaia.com.br:8080/callback';
const SP_DC = 'AQBRoYUp37pH9p7AOBXixhuRTUFjlXj9YN4tp5_XfXpBYHPOaWpy2DNGGnylpNgRanjRP5IzoXmoKPXmk64ObsqZttogUT06hOx7Bz8_WjFmbyQQGSOjGbVtPhQivdDAY59v7XGHN6eimvNinLTboM1fnder74N8nDy8nif6VICa-AKDxMPtPZYTuzCyqYWyVANTRL2XLgieUZW2H6hWPEwJGyYE0MjXCM_ctu8i4FAOV67B10dPU3HP02I9TAYQEwR0rzl9kPh4hwE'.trim();

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.url}`);
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  next();
});

// In-memory token storage (for simplicity in dev)
let userAccessToken = '';

// AI Config
const GEMINI_KEY = 'AIzaSyBLHJhOKhFcY4oqXC2NeFC4hFr9EvWrfOw';
const genAI = new GoogleGenerativeAI(GEMINI_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// Genius API Credentials
const GENIUS_ACCESS_TOKEN = '2BUtW3bApVIQBJwhS32YSQJ1f2X1poE_hm5cEQZR1Vt5luWAAqpu5R3rTo03Xu2o';

// Persistência
const LYRICS_CACHE_FILE = path.join(process.cwd(), 'lyrics_cache.json');
const QUESTIONS_DB_FILE = path.join(process.cwd(), 'questions_db.json');

let lyricsCache = {};
let questionsDb = {};

// Carregar bancos ao iniciar
function loadDatabases() {
  try {
    if (fs.existsSync(LYRICS_CACHE_FILE)) {
      lyricsCache = JSON.parse(fs.readFileSync(LYRICS_CACHE_FILE, 'utf8'));
    }
    if (fs.existsSync(QUESTIONS_DB_FILE)) {
      questionsDb = JSON.parse(fs.readFileSync(QUESTIONS_DB_FILE, 'utf8'));
    }
    console.log(`[DB] Banco de dados carregado. Letras: ${Object.keys(lyricsCache).length}, Questões: ${Object.keys(questionsDb).length}`);
  } catch (err) {
    console.error('[DB] Erro ao carregar bancos:', err);
  }
}

function saveDatabases() {
  try {
    fs.writeFileSync(LYRICS_CACHE_FILE, JSON.stringify(lyricsCache, null, 2));
    fs.writeFileSync(QUESTIONS_DB_FILE, JSON.stringify(questionsDb, null, 2));
  } catch (err) {
    console.error('[DB] Erro ao salvar bancos:', err);
  }
}

loadDatabases();

async function getGeniusAccessToken() {
  return GENIUS_ACCESS_TOKEN;
}

/**
 * LOGIN: Redirect to Spotify Auth
 */
app.get('/login', (req, res) => {
  const scope = 'playlist-read-private playlist-read-collaborative user-read-private user-read-email';
  const query = new URLSearchParams({
    response_type: 'code',
    client_id: SPOTIFY_CLIENT_ID,
    scope: scope,
    redirect_uri: REDIRECT_URI,
  }).toString();
  
  res.redirect(`https://accounts.spotify.com/authorize?${query}`);
});

/**
 * CALLBACK: Handle Spotify redirect and get tokens
 */
app.get('/callback', async (req, res) => {
  const code = req.query.code || null;
  
  try {
    const authRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + Buffer.from(SPOTIFY_CLIENT_ID + ':' + SPOTIFY_CLIENT_SECRET).toString('base64'),
      },
      body: new URLSearchParams({
        code: code,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });

    const data = await authRes.json();
    if (data.access_token) {
      userAccessToken = data.access_token;
      // Redirect back to frontend with a success flag
      res.redirect('https://proximaia.com.br:8080/#/?auth=success');
    } else {
      res.redirect('https://proximaia.com.br:8080/#/?auth=failed');
    }
  } catch (err) {
    console.error('Auth error:', err);
    res.redirect('https://proximaia.com.br:8080/#/?auth=error');
  }
});

/**
 * Helper to get the best token (User token first, then fallback)
 */
async function getAuthToken() {
  if (userAccessToken) return userAccessToken;
  
  // Fallback to client credentials if no user logged in
  const credentials = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64');
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${credentials}`,
    },
    body: 'grant_type=client_credentials',
  });
  const data = await response.json();
  return data.access_token;
}

/**
 * Playlists and tracks endpoints using the new Auth logic
 */
app.get('/api/playlist/:playlistId', async (req, res) => {
  try {
    const token = await getAuthToken();
    const { playlistId } = req.params;
    
    const response = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (!response.ok) return res.status(response.status).json({ error: true, message: 'Playlist not found or access denied' });
    
    const data = await response.json();
    res.json({
      id: data.id,
      name: data.name || 'Playlist',
      description: data.description || '',
      imageUrl: data.images?.[0]?.url || null,
      totalTracks: data.tracks?.total || 0,
      owner: data.owner?.display_name || 'Desconhecido'
    });
  } catch (err) {
    console.error('Playlist Error:', err);
    res.status(500).json({ error: true, message: err.message });
  }
});

app.get('/api/me/playlists', async (req, res) => {
  try {
    // IMPORTANTE: Playlists do usuário exigem token de usuário real, NÃO o genérico.
    if (!userAccessToken) return res.status(401).json({ error: true, message: 'USUARIO_NAO_AUTENTICADO' });
    const token = userAccessToken;

    // 1. Pegar o ID do usuário para filtrar
    const meRes = await fetch('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (!meRes.ok) {
      if (meRes.status === 401) userAccessToken = '';
      const err = await meRes.json();
      return res.status(meRes.status).json({ error: true, message: err.error?.message || 'Erro de autenticação no Spotify' });
    }

    const meData = await meRes.json();
    const myId = meData.id;

    console.log(`Buscando playlists para o dono: ${myId}`);
    
    const response = await fetch('https://api.spotify.com/v1/me/playlists?limit=50', {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (!response.ok) {
      if (response.status === 401) userAccessToken = '';
      const err = await response.json();
      return res.status(response.status).json({ error: true, message: err.error?.message || 'Erro ao carregar playlists' });
    }

    const data = await response.json();
    
    const playlists = (data.items || [])
      .filter(p => p.owner.id === myId) // FILTRO REAL AQUI
      .map(p => {
        const trackTotal = p.tracks?.total || p.items?.total || 0;
        return {
          id: p.id,
          name: p.name,
          imageUrl: p.images?.[0]?.url || p.images?.[1]?.url || null,
          totalTracks: trackTotal,
          owner: p.owner?.display_name
        };
      });

    console.log(`Sucesso! Encontradas ${playlists.length} playlists suas.`);
    res.json({ playlists });
  } catch (err) {
    console.error('Me Playlists Error:', err);
    res.status(500).json({ error: true, message: err.message });
  }
});

app.get('/api/playlist/:playlistId/tracks', async (req, res) => {
  try {
    const token = await getAuthToken();
    const { playlistId } = req.params;
    
    // Mudando para /items que é o padrão atual da API do Spotify
    const response = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/items?limit=100`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    if (!response.ok) {
      const errText = await response.text();
      console.error(`API oficial de músicas falhou (${response.status}). Ativando Bypass de Guerrilha...`);
      
      // ESTRATÉGIA DE GUERRILHA: Embed + Search
      try {
        const embedUrl = `https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator`;
        const embedRes = await fetch(embedUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
          }
        });
        
        if (embedRes.ok) {
          const html = await embedRes.ok && await embedRes.text();
          const match = html.match(/<script id=\"resource\"[^>]*>([\s\S]+?)<\/script>/i) || 
                        html.match(/<script id=\"initial-state\"[^>]*>([\s\S]+?)<\/script>/i);
          
          if (match) {
            const embedData = JSON.parse(match[1]);
            const items = embedData.tracks?.items || embedData.items || [];
            
            const guerrillaTracks = items.map(item => {
              const track = item.track || item;
              return {
                id: track.uri?.split(':').pop() || track.id,
                name: track.name,
                artist: track.artists?.map(a => a.name).join(', ') || 'Unknown',
                album: track.album?.name || '',
                albumImage: track.album?.images?.[0]?.url || null,
                durationMs: track.duration_ms
              };
            }).filter(t => t.id && t.name);
            
            if (guerrillaTracks.length > 0) {
              console.log(`✅ Bypass de Guerrilha funcionou! ${guerrillaTracks.length} músicas carregadas.`);
              return res.json({ tracks: guerrillaTracks, total: guerrillaTracks.length });
            }
          }
        }
      } catch (gErr) {
        console.error('Falha no Bypass de Guerrilha:', gErr);
      }
      
      return res.status(response.status).json({ error: true, message: 'O Spotify bloqueou o acesso direto (403). Tente usar uma playlist com menos músicas ou troque a playlist.' });
    }
    
    const data = await response.json();
    
    // LOG DE SEGURANÇA: Vamos ver o início do JSON se nada for encontrado
    console.log('Recebido do Spotify (primeiros caracteres):', JSON.stringify(data).substring(0, 300));

    // LÓGICA BLINDADA: Tenta encontrar a lista de itens em todos os lugares possíveis
    const rawItems = data.items?.items || data.tracks?.items || data.items || [];
    const itemsArray = Array.isArray(rawItems) ? rawItems : [];

    console.log(`Músicas detectadas no array: ${itemsArray.length} itens.`);

    const tracks = itemsArray.map(t => {
      // PROCURA A MÚSICA: Novo formato é 't.item', antigo é 't.track', fallback é o próprio 't'
      const trackData = t.item || t.track || t;
      
      const trackId = trackData.id || trackData.uri?.split(':').pop();
      const trackName = trackData.name;

      if (!trackId || !trackName) return null;

      return {
        id: trackId,
        name: trackName,
        artist: trackData.artists?.map(a => a.name).join(', ') || 'Desconhecido',
        album: trackData.album?.name || '',
        albumImage: trackData.album?.images?.[0]?.url || null,
        durationMs: trackData.duration_ms
      };
    }).filter(t => t !== null);
    
    console.log(`✅ Resultado Final: ${tracks.length} músicas mapeadas.`);
    res.json({ tracks, total: tracks.length });
  } catch (err) {
    console.error('Critical Tracks Error:', err);
    res.status(500).json({ error: true, message: err.message });
  }
});

/**
 * GENIUS MOTOR: Search and Scrape
 */
async function getLyricsFromGenius(songName, artistName) {
  try {
    const token = await getGeniusAccessToken();
    if (!token) return null;

    const query = encodeURIComponent(`${songName} ${artistName}`);
    console.log(`[GENIUS] Buscando: ${songName} - ${artistName}`);
    
    const searchRes = await axios.get(`https://api.genius.com/search?q=${query}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const hits = searchRes.data.response.hits;
    if (hits.length === 0) return null;

    // Get the first result's URL
    const lyricsUrl = hits[0].result.url;
    console.log(`[GENIUS] URL encontrada: ${lyricsUrl}`);

    const htmlRes = await axios.get(lyricsUrl);
    const $ = cheerio.load(htmlRes.data);

    // Genius stores lyrics in containers with class containing "Lyrics__Container"
    let lyrics = '';
    $('[class*="Lyrics__Container"]').each((i, el) => {
      let snippet = $(el).html().replace(/<br>/g, '\n').replace(/<[^>]*>/g, '');
      lyrics += snippet + '\n';
    });

    if (!lyrics) {
      // Fallback for older Genius layout
      lyrics = $('.lyrics').text();
    }

    return lyrics.trim();
  } catch (err) {
    console.error('[GENIUS] Erro:', err.message);
    return null;
  }
}

app.get('/api/lyrics', async (req, res) => {
  const { trackid } = req.query;
  if (!trackid) return res.status(400).json({ error: true, message: 'Track ID is required' });

  // 1. Check Cache first
  if (lyricsCache[trackid]) {
    console.log(`[DB] Letra vinda do cache: ${trackid}`);
    return res.json({ lines: lyricsCache[trackid] });
  }

  try {
    if (!userAccessToken) return res.status(401).json({ error: true, message: 'USUARIO_NAO_AUTENTICADO' });

    console.log(`[LYRICS] Buscando externamente: ${trackid}`);
    const trackRes = await axios.get(`https://api.spotify.com/v1/tracks/${trackid}`, {
      headers: { 'Authorization': `Bearer ${userAccessToken}` }
    });

    const songName = trackRes.data.name;
    const artistName = trackRes.data.artists[0].name;

    const lyricsText = await getLyricsFromGenius(songName, artistName);

    if (lyricsText) {
      const lines = lyricsText.split('\n').map(text => ({ words: text.trim() })).filter(l => l.words);
      lyricsCache[trackid] = lines;
      saveDatabases();
      res.json({ lines });
    } else {
      res.json({ lines: [] });
    }
  } catch (err) {
    console.error('[LYRICS] Erro:', err.message);
    res.status(500).json({ error: true, message: err.message });
  }
});

app.post('/api/generate-questions', async (req, res) => {
  const { trackId, lyrics } = req.body;
  
  // 1. Tentar reutilizar questões do Banco de Dados
  if (questionsDb[trackId] && questionsDb[trackId].length > 0) {
    const question = questionsDb[trackId][0]; // Pega a primeira da fila
    question.usageCount = (question.usageCount || 0) + 1;
    
    console.log(`[DB] Reutilizando questão (${question.usageCount}/3) para o trackId: ${trackId}`);

    // Se atingiu o limite de 3 usos, remove do banco para a próxima vez
    if (question.usageCount >= 3) {
      questionsDb[trackId].shift(); // Remove a que foi usada
      if (questionsDb[trackId].length === 0) delete questionsDb[trackId];
      console.log(`[DB] Limite atingido. Questão removida.`);
    }

    saveDatabases();
    return res.json({ questions: [question] });
  }

  // 2. Senão, gera novas usando a IA e guarda as excedentes
  if (!lyrics) return res.status(400).json({ error: 'No lyrics provided' });

  const lyricsText = Array.isArray(lyrics) 
    ? lyrics.map(l => l.words || l.lyrics).join('\n')
    : lyrics;

  const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-flash-latest"];
  let lastError = null;

  for (const modelName of modelsToTry) {
    try {
      console.log(`[AI] Criando estoque de questões com ${modelName}...`);
      const currentModel = genAI.getGenerativeModel({ model: modelName });
      
      const prompt = `
        Aja como um gerador de quiz musical. Gere 3 perguntas de múltipla escolha EM PORTUGUÊS para a música abaixo.
        REGRAS: 1. Retorne APENAS o JSON puro. 2. "correctAnswer" é o índice (0-3).
        
        {
          "questions": [
            {
              "question": "pergunta?",
              "options": ["A", "B", "C", "D"],
              "correctAnswer": 0,
              "explanation": "explicação",
              "lyricContext": "contexto"
            }
          ]
        }

        LETRA:
        ${lyricsText.substring(0, 2000)}
      `;

      const result = await currentModel.generateContent(prompt);
      const response = await result.response;
      let text = response.text();

      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start !== -1 && end !== -1) {
        text = text.substring(start, end + 1);
      }
      
      const data = JSON.parse(text);
      if (data && data.questions && data.questions.length > 0) {
        const questions = data.questions.map((q, i) => ({ ...q, usageCount: i === 0 ? 1 : 0 }));
        const toReturn = questions[0];
        const toStore = questions.slice(1);

        if (toStore.length > 0) {
          questionsDb[trackId] = toStore;
          console.log(`[DB] Estoque de ${toStore.length} perguntas salvas para ${trackId}`);
        }
        
        saveDatabases();
        return res.json({ questions: [toReturn] });
      }
      throw new Error("JSON Inválido");
    } catch (err) {
      console.error(`[AI] Falha no ${modelName}:`, err.message);
      lastError = err;
    }
  }

  res.status(500).json({ error: 'Erro de geração', details: lastError?.message });
});

app.get('/api/auth-status', async (req, res) => {
  if (!userAccessToken) {
    return res.json({ authenticated: false });
  }

  try {
    // Validar se o token ainda funciona na API do Spotify
    const response = await fetch('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${userAccessToken}` }
    });
    
    if (response.ok) {
      res.json({ authenticated: true });
    } else {
      console.log('[AUTH] Token detectado mas inválido/expirado.');
      userAccessToken = ''; // Limpa o token se estiver inválido
      res.json({ authenticated: false });
    }
  } catch (err) {
    res.json({ authenticated: false });
  }
});

app.get('/api/logout', (req, res) => {
  console.log('[AUTH] Logout manual solicitado.');
  userAccessToken = '';
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log('====================================');
  console.log(`🎵 Backend rodando em http://localhost:${PORT}`);
  console.log('====================================');
});
