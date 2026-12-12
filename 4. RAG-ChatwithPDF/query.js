import 'dotenv/config';
import { OpenAIEmbeddings } from '@langchain/openai'
import { QdrantVectorStore } from '@langchain/qdrant'
import { OpenAI } from 'openai';

const client = new OpenAI({
    apiKey: process.env.OPEN_AI_API,
});

async function query (userQuery) {
    // 1. convert user query to vector embeddings
    const embeddings = new OpenAIEmbeddings({
        model: 'text-embedding-3-small',
        apiKey: process.env.OPEN_AI_API,
        dimensions: 512,
    });

    // 2. search the similar vector in the qdrant
    const vectorStore = await QdrantVectorStore.fromExistingCollection (
        embeddings, // use this embedding model
        { // where the collection model running
            url: 'http://localhost:6333',
            collectionName: 'chaicode-docs',
        }
    )

    // 3. get the similar vector or chunks
    const vectorRetriver = vectorStore.asRetriever({ k:5 }); // k means topResult
    const result = await vectorRetriver.invoke(userQuery);

    // 4. feed those chunk to LLM model & do a simple chat with it
    const SYSTEM_PROMPT = `
        You are an expert in answering user query based on the provided context about document.
        Do not answer anything beyond what is not provided.

        Always also answer the user in shrot and tell on which page number the content is availabe

        User Document:
        ${result.map((e) => JSON.stringify({
            pageContent: e.pageContent,
            pageNumber: e.metadata.loc.pageNumber
        }))}
    `;

    const llmResponse = await client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userQuery },
        ]
    })
    console.log(`LLM Response:`, llmResponse.choices[0].message.content);
};

query('what is DSA');
