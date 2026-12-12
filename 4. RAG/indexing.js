import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { OpenAIEmbeddings } from '@langchain/openai'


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
}