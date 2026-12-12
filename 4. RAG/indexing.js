import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';

async function generateVectorEmbeddingForFile (filepath) {
    
    // load pdf
    const loader = new PDFLoader (filepath);

    // convert pdf to text;
    const document = await loader.load();
    
}