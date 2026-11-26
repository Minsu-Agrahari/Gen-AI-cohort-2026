import { OpenAI } from 'openai/index.js';

const client = new OpenAI({
    apiKey: 'REDACTED'
});

async function main() {
    const result = await client.chat.completions.create ({
        model: 'gpt-4o-mini',
        messages: [{
            role: 'user',
            content: 'tell me what is 2+2'
        }]
    })

    console.log(`Ans from OpenAI API:`, result.choices[0].message.content);
}

main();
