import { config } from "dotenv";
import { OpenAI } from 'openai';

// load the env variable 
config();

// Connecting with OpenAI
const client = new OpenAI({
    apiKey: process.env.OPEN_AI_KEY
});

client.chat.completions.create({
    model: 'gpt-4.1-mini',
    messages: [{
        role: 'user',
        content: 'Hello, How are you? '
    }]
}).then(response => {
    console.log(response.choices[0].message.content);
}).catch(error => {
    console.log("API Error -> ", error.message);
});
