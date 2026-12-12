import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { OpenAIEmbeddings } from '@langchain/openai'
import { QdrantVectorStore } from '@langchain/qdrant'

async function generateVectorEmbeddingForFile (filepath) {
    
    // load pdf
    const loader = new PDFLoader (filepath);
    // convert pdf to text;
    const document = await loader.load();

    // initalize the embedding model
    const embeddings = new OpenAIEmbeddings({
        model: 'text-embedding-3-small',
        apiKey: '',
    })

    // The Vector store
    const vectorStore = await QdrantVectorStore.fromExistingCollection (
        embeddings, // use this embedding model
        { // where the collection model running
            url: 'http://localhost:6333',
            collectionName: 'chaicode-docs',
        }
    )

    vectorStore.addDocuments(document);
}
