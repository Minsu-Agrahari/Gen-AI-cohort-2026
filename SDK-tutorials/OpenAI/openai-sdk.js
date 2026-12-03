import 'dotenv/config';
import OpenAI from "openai";

const client = new OpenAI();

async function init () {
    
    const response = await client.responses.create({
        model: "gpt-4o",
        input: `
          Extract the risks from the following document
    
          Document:
          Our company recently launched a new software platform. 
          The platform relies on several third-party APIs that may experience downtime. 
          In addition, we are storing customer data in the cloud, and there are strict 
          regulatory requirements regarding data privacy and protection. 
          Some features are still in beta and could potentially introduce bugs 
          that affect user experience. 
    
          Please list any risks you find in the document above.
        `,
    });

    console.log(response.output_text);
}

init();
