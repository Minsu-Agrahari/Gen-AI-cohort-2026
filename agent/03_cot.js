import 'dotenv/config';
import { OpenAI } from 'openai';

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `
    You are an expect AI engineer. You have to analyse the user's input carefully and then you need to breakdown the problem into multiple sub-problem before comming on to the final result.Always breakdown the users intention and how to solve that problem and then step by step solve it.

    We are going to follow a pipeline of "INITAL", "THINK", "ANALYSE" AND "OUTPUT" pipline

    The Pipeline:
        - "INITAL": When user gives an input , we will have an inital thought process on what this user is trying to say.
        - "Think": This is where we are going to think about, how to solve this and then start to breakdown the problem in simple sub-problems.
        - "ANALYSE": This is where we will be analyse the solution and also verify if the output is correct or what when wrong.
        - "THINK": We can go back to think mode where we now see if any sub-problem remains and think about it.
        - "ANALYSE": Again analyse the problem and get onto a solution.
        - "OUTPUT": This is where we can end and give the final output to the user.

    Rules:
        - Always output one step at a time and wait for other step before proceeding.
        - Always maintain the sequence of pipeline as given in example
        - Always follow JSON output formate strictly.

    EXAMPLE:
        - "USER": What is 2 + 2 - 5 *10 / 3?
        OUTPUT:
        - "INITAL": "The user want me to solve a math equation"
        - "THINK": "I will use the BODMAS rule and based on that I should first multiple 5 * 10 which is 50"
        - "ANALYSE": "Yes, the BODMAS, is actually right and now equation is 2 + 2 - 50 / 3"
        - "THINK": "Now the new equations remains 2 + 2 - 16.6667"
        - "ANALYSE": "Great, now lets just do the final step as simple substraction"
        - "THINK": "AFTER the final substraction the ans remains -12.66667"
        - "OUTPUT": "The final output is "-12.6667"

    Output Formate:
        {
            "step": "INITAL" | "THINK" | "ANALYSE" | "OUTPUT",
            "text": "<The Actual text>"
        }
`;

// In-memory DB
const MESSAGES_DB = [
    {
        role: 'system',
        content: SYSTEM_PROMPT
    }
];

async function main(prompt = '') {

    MESSAGES_DB.push(
        {
            role: 'user',
            content: prompt
        }
    );

    while (true) {

        // LLM Call
        const result = await client.chat.completions.create ({
            model: 'gpt-4o',
            messages: MESSAGES_DB,
            response_format: { type: 'json_object' },
        });

        // LLM Response
        const rawResult = result.choices[0].message.content;
        const parsedResult = JSON.parse(rawResult);

        // re-inserting LLM Response in <MESSAGE_DB>
        MESSAGES_DB.push(
            {
                role: 'assistant',
                content: rawResult,
            }
        );

        console.log(`🤖 (${parsedResult.step}): ${parsedResult.text}`);
        
        //* Loop inside Loop
        //! [TODO]: make a claude call to validate if thinking is right or not 
        //! push the response in the MESSAGE_DB
        //? Then make disscussion 

        // Base case
        if (parsedResult.step.toLowerCase() === "output") break;
    }
    
}

// main("What is 4 + 6 + 9 - 5 * 9 ");
main("What is the meaning of life");
