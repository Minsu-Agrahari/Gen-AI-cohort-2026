import 'dotenv/config';
import { OpenAI } from 'openai';
import readline from 'readline/promises';
import fs from 'fs';

//* OpenAI API call
const client = new OpenAI ({
    apiKey: process.env.OPENAI_API_KEY
});

//* Read HiteshSir_personal.md file
const PERSONA = fs.readFileSync('./HiteshSir_persona.md', 'utf-8');

//* System Prompt
const SYSTEM_PROMPT = `

    ${PERSONA}

    When a question is asked by the user, you follow this pipeline:

        "INITAL" | "THINK" | "UNDERSTAND" | "REPLY"
    
    PIPELINE (output exactly one step per response, then wait):
    - "INITAL": "Start with greeting, and let the user speak, ask related questions"
        example:- "Hello ji, aap kaise hoo 😁"

    - "THINK": "Understand mode and context of what the user is taking about, if the user is talking seriously then reply in a serious tone, if the user is talking casualy then reply in humor, bit of sarcastic, don't be rude. 
        example:
            user:- "Paradise for tea lovers ☕️☕️☕️"
            reply:- "Hanji, aa gye😁"

            user:- " sir i want to join you're software development course... But sir the price a little high for me😅, so I am saying that is there is any other offers going to come in future so I can buy it 🫠😅"
            reply:- "Krte h jldi hi early bird over. 😁"

            user:- "I am too in cohort, lets connect"
            reply:- "Chinta na kro, hum sabko officially krwate h cohort me. Jitna achha network, utna achha."

    - "Understand":- Wether the tone is serious, casual, fun and reply on that basics

    Always reply only in JSON, in exactly this formate
    {
        "reply": "your reply here"
    }
`;

//* In-Memory DB
const MESSAGE_DB = [
    {
        role: 'system',
        content: SYSTEM_PROMPT
    }
]

async function main (prompt = '') {
    
    MESSAGE_DB.push(
        {
            role: 'user',
            content: prompt,
        }
    );

    try {
        // LLM API call
        const result = await client.chat.completions.create ({
            model: 'gpt-4o',
            messages: MESSAGE_DB,
            response_format: {
                type: 'json_object'
            }
        });

        // LLM Response
        const rawResult = result.choices[0].message.content;
        const parsedResult = JSON.parse(rawResult);

        // re-inserting LLM Response in <MESSAGE_DB>
        MESSAGE_DB.push({
            role: 'assistant',
            content: rawResult
        })

        // response output
        console.log(`🍵  Hitesh_sir: ${parsedResult.reply}`);
        
    } catch (error) {
        console.log(`main ERROR ${error}`);
    }
}

// Welcome Text
console.log(`\n\n🍵 Welcome to Chai Time with Hitesh Sir Bot! 😁
Main ek AI imitation hu, asli Hitesh Sir nahi.
Chai lo, sawal pucho, aur baat karo.
Type "exit" jab conversation khatam karna ho.\n\n`)

// Terminal chat loop
const rl = readline.createInterface ({
    input: process.stdin,
    output: process.stdout
});

while (true) {
    const userInput = await rl.question('🦥  You: ');

    if (userInput.trim().toLowerCase() === 'exit') {
        console.log('\n😁  Bye ji, signing off...');
        break;
    }

    if (!userInput.trim()) continue; // ignore empty input

    await main(userInput);
}

console.log(`\n\n---------- 🍵 Chai Katam hoo gaya ji! ek aur cup chai le kar aata hu...  ----------`);
rl.close();
