const OpenAI = require('openai');
const Tesseract = require('tesseract.js');
const pdfParse = require('pdf-parse');
const { getPineconeIndex } = require('../config/pinecone');

// ─── OpenAI Client ──────────────────────────────────────────────────────────
let openaiClient = null;
const getOpenAI = () => {
  if (!process.env.OPENAI_API_KEY) return null;
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    console.log('✅ OpenAI client initialized');
  }
  return openaiClient;
};

// ─── Replicate Client ────────────────────────────────────────────────────────
let replicateClient = null;
const getReplicate = () => {
  if (!process.env.REPLICATE_API_TOKEN) return null;
  if (!replicateClient) {
    const Replicate = require('replicate');
    replicateClient = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });
    console.log('✅ Replicate client initialized');
  }
  return replicateClient;
};

// ─── 1. Generate Embeddings ──────────────────────────────────────────────────
const generateEmbedding = async (text) => {
  const openai = getOpenAI();
  if (!openai) {
    // Fallback: simple hash-based pseudo-embedding
    return null;
  }

  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.slice(0, 8000),
    encoding_format: 'float',
  });

  return response.data[0].embedding;
};

// ─── 2. Store Embedding in Pinecone ─────────────────────────────────────────
const generateAndStoreEmbedding = async (fileId, text, metadata = {}) => {
  try {
    const embedding = await generateEmbedding(text);
    if (!embedding) return null;

    const index = await getPineconeIndex();
    if (!index) return fileId; // Return fileId as fallback

    await index.upsert([
      {
        id: fileId,
        values: embedding,
        metadata: {
          ...metadata,
          textSnippet: text.slice(0, 500),
          updatedAt: new Date().toISOString(),
        },
      },
    ]);

    return fileId;
  } catch (err) {
    console.error('Embedding storage failed:', err.message);
    return null;
  }
};

// ─── 3. Semantic Search ──────────────────────────────────────────────────────
const semanticSearch = async (query, userId, topK = 10, fileType = null) => {
  try {
    const embedding = await generateEmbedding(query);
    if (!embedding) return [];

    const index = await getPineconeIndex();
    if (!index) return [];

    const filter = { userId: { $eq: userId } };
    if (fileType) filter.fileType = { $eq: fileType };

    const results = await index.query({
      vector: embedding,
      topK,
      filter,
      includeMetadata: true,
    });

    return results.matches?.filter((m) => m.score > 0.3) || [];
  } catch (err) {
    console.error('Semantic search failed:', err.message);
    return [];
  }
};

// ─── 4. Delete embedding from Pinecone ──────────────────────────────────────
const deleteEmbedding = async (fileId) => {
  try {
    const index = await getPineconeIndex();
    if (!index) return;
    await index.deleteOne(fileId);
  } catch (err) {
    console.error('Embedding delete failed:', err.message);
  }
};

// ─── 5. OCR (Tesseract + PDF-parse) ─────────────────────────────────────────
const extractText = async (buffer, mimeType) => {
  try {
    if (mimeType === 'application/pdf') {
      const data = await pdfParse(buffer);
      return data.text?.trim() || '';
    }

    if (mimeType.startsWith('image/')) {
      const result = await Tesseract.recognize(buffer, 'eng', {
        logger: () => {}, // suppress logs
      });
      return result.data.text?.trim() || '';
    }

    return '';
  } catch (err) {
    console.error('OCR failed:', err.message);
    return '';
  }
};

// ─── 6. AI Image Tagging (Vision API) ───────────────────────────────────────
const generateImageTags = async (imageUrl) => {
  const openai = getOpenAI();
  if (!openai) return [];

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analyze this image and return ONLY a JSON array of descriptive tags (10-15 short keywords). Example: ["sunset","beach","ocean","people","summer"]. Return ONLY the JSON array, no other text.',
            },
            { type: 'image_url', image_url: { url: imageUrl, detail: 'low' } },
          ],
        },
      ],
      max_tokens: 200,
    });

    const content = response.choices[0]?.message?.content?.trim();
    // Extract JSON array from response
    const match = content?.match(/\[.*?\]/s);
    if (match) {
      const tags = JSON.parse(match[0]);
      return Array.isArray(tags) ? tags.map((t) => String(t).toLowerCase().trim()) : [];
    }
    return [];
  } catch (err) {
    console.error('Image tagging failed:', err.message);
    return [];
  }
};

// ─── 7. Text Tags Generation ─────────────────────────────────────────────────
const generateTextTags = async (text) => {
  const openai = getOpenAI();
  if (!openai) return [];

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: `Extract 8-12 descriptive keyword tags from this text. Return ONLY a JSON array. Text: "${text.slice(0, 2000)}"`,
        },
      ],
      max_tokens: 150,
    });

    const content = response.choices[0]?.message?.content?.trim();
    const match = content?.match(/\[.*?\]/s);
    if (match) {
      const tags = JSON.parse(match[0]);
      return Array.isArray(tags) ? tags.map((t) => String(t).toLowerCase().trim()) : [];
    }
    return [];
  } catch (err) {
    console.error('Text tagging failed:', err.message);
    return [];
  }
};

// ─── 8. AI Chat with Context (RAG) ──────────────────────────────────────────
const chatWithContext = async (userMessage, context, history = [], fileId = null) => {
  const openai = getOpenAI();
  if (!openai) {
    return "AI chat is not available. Please configure your OpenAI API key in the .env file.";
  }

  const systemPrompt = context
    ? `You are CloudVault AI, a helpful assistant for a personal cloud storage system. 
You have access to the user's files and their content.

CONTEXT FROM USER'S FILES:
${context}

Answer questions based on the provided context. If the context doesn't contain relevant information, say so honestly. Be concise and helpful.`
    : `You are CloudVault AI, a helpful assistant for a personal cloud storage system. Help users manage their files, answer questions, and provide insights about their stored content. Be concise and friendly.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: userMessage },
  ];

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    max_tokens: 1000,
    temperature: 0.7,
  });

  return response.choices[0]?.message?.content || 'Unable to generate response.';
};

// ─── 9. Summarize Content ────────────────────────────────────────────────────
const summarizeContent = async (content, fileType = 'document') => {
  const openai = getOpenAI();
  if (!openai) return 'AI summarization not available. Please configure OpenAI API key.';

  const prompt =
    fileType === 'image'
      ? `Describe this image content in 2-3 sentences: ${content}`
      : `Summarize this ${fileType} content in 3-5 sentences. Be concise and highlight key points:\n\n${content.slice(0, 6000)}`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 300,
    temperature: 0.5,
  });

  return response.choices[0]?.message?.content || 'Could not generate summary.';
};

// ─── 10. AI Image Editing (Replicate) ───────────────────────────────────────
const editImage = async (imageUrl, operation, options = {}) => {
  const replicate = getReplicate();
  if (!replicate) {
    throw new Error('Replicate API not configured. Add REPLICATE_API_TOKEN to .env');
  }

  let model, input;

  switch (operation) {
    case 'remove-background':
      model = 'cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003';
      input = { image: imageUrl };
      break;

    case 'upscale':
      model = 'nightmareai/real-esrgan:42fed1c4974146d4d2414e2be2c5277c7fcf05fcc3a73abf41610695738c1d7b';
      input = { image: imageUrl, scale: 4, face_enhance: false };
      break;

    case 'style-transfer':
      model = 'stability-ai/stable-diffusion:db21e45d3f7023abc2a46ee38a23973f6dce16bb082a930b0c49861f96d1e5bf';
      input = {
        prompt: options.prompt || 'artistic painting style',
        init_image: imageUrl,
        prompt_strength: 0.6,
        num_inference_steps: 30,
      };
      break;

    case 'object-remove':
      // Use inpainting
      model = 'stability-ai/stable-diffusion-inpainting:95b7223104132402a9ae91cc677285bc5eb997834bd2349fa486f53910fd68b3';
      input = {
        prompt: options.prompt || 'empty background, clean',
        image: imageUrl,
        num_inference_steps: 25,
      };
      break;

    case 'generate':
      model = 'stability-ai/stable-diffusion:db21e45d3f7023abc2a46ee38a23973f6dce16bb082a930b0c49861f96d1e5bf';
      input = {
        prompt: options.prompt || 'a beautiful landscape',
        num_inference_steps: 30,
        guidance_scale: 7.5,
      };
      break;

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }

  const output = await replicate.run(model, { input });

  let resultUrl = null;
  if (Array.isArray(output)) {
    resultUrl = output[0];
  } else if (typeof output === 'string') {
    resultUrl = output;
  } else if (output?.url) {
    resultUrl = output.url;
  }

  return { url: resultUrl, operation };
};

module.exports = {
  generateEmbedding,
  generateAndStoreEmbedding,
  semanticSearch,
  deleteEmbedding,
  extractText,
  generateImageTags,
  generateTextTags,
  chatWithContext,
  summarizeContent,
  editImage,
};
