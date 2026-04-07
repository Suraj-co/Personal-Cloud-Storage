const { Pinecone } = require('@pinecone-database/pinecone');

let pineconeClient = null;
let pineconeIndex = null;

const getPineconeClient = async () => {
  if (!process.env.PINECONE_API_KEY) {
    console.log('⚠️  Pinecone not configured - semantic search will be disabled');
    return null;
  }
  if (!pineconeClient) {
    pineconeClient = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
    console.log('✅ Pinecone client initialized');
  }
  return pineconeClient;
};

const getPineconeIndex = async () => {
  if (!process.env.PINECONE_API_KEY) return null;
  if (!pineconeIndex) {
    const client = await getPineconeClient();
    if (!client) return null;
    const indexName = process.env.PINECONE_INDEX_NAME || 'cloudvault-files';
    try {
      pineconeIndex = client.index(indexName);
    } catch (err) {
      console.error('Pinecone index error:', err.message);
      return null;
    }
  }
  return pineconeIndex;
};

module.exports = { getPineconeClient, getPineconeIndex };
