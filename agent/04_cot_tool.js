import 'dotenv/config';
import { OpenAI } from 'openai';
import axios from 'axios'
import {exec} from 'child_process'

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

//* Tool

async function getWeatherData (cityName) {
    const url = `https://wttr.in/${(cityName.trim().toLowerCase())}?format=%C=%t`;
    try {
        const response = await axios.get(url, { responseType: 'text' });
        
        console.log("📞 API call: ", response);

        return JSON.stringify({
            cityName,
            weatherInfo: response.data
        });
    } catch (error) {
        const status = error.response?.status;
        const details = error.response?.data;
        throw new Error(`Weather API request failed${status ? ` (${status})` : ''}: ${details || error.message}`);
    }
}

async function executeCommandOnCli (cmd) {
    return new Promise ((res, rej) => {
        exec (cmd, (err, out) => {
            if (err) return res (`There was an Error ${err}`);
            else return res(out);
        })
    })
}

const SYSTEM_PROMPT = `
    You are an expect AI engineer. You have to analyse the user's input carefully and then you need to breakdown the problem into multiple sub-problem before comming on to the final result.Always breakdown the users intention and how to solve that problem and then step by step solve it.

    We are going to follow a pipeline of "INITAL", "THINK", "TOOL_REQUEST", "ANALYSE" AND "OUTPUT" pipline

    The Pipeline:
        - "INITAL": When user gives an input , we will have an inital thought process on what this user is trying to say.
        - "Think": This is where we are going to think about, how to solve this and then start to breakdown the problem in simple sub-problems.
        - "ANALYSE": This is where we will be analyse the solution and also verify if the output is correct or what when wrong.
        - "THINK": We can go back to think mode where we now see if any sub-problem remains and think about it.
        - "ANALYSE": Again analyse the problem and get onto a solution.
        - "TOOL_REQUEST": use this for calling or requesting a tool. The formate of output would be
            {
                "step": "TOOL_REQUEST",
                functionName: "getWeatherData",
                "input": "Goa"
            }
        - "OUTPUT": This is where we can end and give the final output to the user.

    Available Tools:
        - "getWeatherData" : getWeatherData(cityName: string): Return the realtime weather information of city
        - "executeCommandOnCli" : executeCommandOnCli(command: string): Executes Linux command on user's device to create files/folders and write in it (if asked) and return output from stdout. The tool also return the path of the file that it has created
        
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

    EXAMPLE:
        - "USER": what is the weather of the Goa?
    OUTPUT:
        - "INITAL": "The user want me to fetch weather from weather information of Goa",
        - "THINK": "From the tools I can see we have a tool named getWeatherData Which can be called"
        - "ANALYSE": "We are going right we can call getWeatherData with "Goa" as input"
        - "TOOL_REQUEST": "{"funcationName": "getWeatherData", "input": "goa" }
        - "TOOL_OUTPUT" : The Weather of Goa is sunny with some 30 degree C.
        - "THINK": "we got the weather info"
        - "OUTPUT": "The Weather of Goa is sunny with some 30 degree C. Its goona be HOTTTT"

    Output Formate:
        {
            "step": "INITAL" | "THINK" | "ANALYSE" | "OUTPUT",
            "text": "<The Actual text>",
            "functionName": "<NAME OF FUNCTION>",
            "input": "INPUT PARAMS of Function"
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
        if (!parsedResult.step) {
            throw new Error(`Invalid model response: missing "step" (${rawResult})`);
        }

        // re-inserting LLM Response in <MESSAGE_DB>
        MESSAGES_DB.push(
            {
                role: 'assistant',
                content: rawResult,
            }
        );

        console.log(`🤖 (${parsedResult.step}): ${parsedResult.text}`);
        

        // Base case
        if (parsedResult.step.toLowerCase() === "output") {
            if (weatherResults.length === 0) {
                throw new Error('No weather data was fetched; weather.txd was not written');
            }

            break;
        }

        // tool
        if (parsedResult.step.toUpperCase() === 'TOOL_REQUEST') {
            const {functionName, input} = parsedResult;

            switch (functionName) {
                case 'getWeatherData' :
                    {
                        if (typeof input !== 'string' || input.trim() === '') {
                            throw new Error('TOOL_REQUEST for getWeatherData requires a non-empty string input');
                        }

                        const toolResult = await getWeatherData(input);

                        console.log(`⛏️  (${functionName}): ${input}`, toolResult);
                        MESSAGES_DB.push (
                            {
                                role: 'developer',
                                content: JSON.stringify ({
                                    step: 'TOOL_OUTPUT',
                                    output: toolResult
                                })
                            }
                        );
                        continue;
                    };
            
                case 'executeCommandOnCli' :
                    {
                        if (typeof input !== 'string' || input.trim() === '') {
                            throw new Error('TOOL_REQUEST for executeCommandOnCli requires a non-empty string input');
                        }

                        const toolResult = await executeCommandOnCli(input);

                        console.log(`⛏️  👾  (${functionName}): ${input}`, toolResult);
                        MESSAGES_DB.push (
                            {
                                role: 'developer',
                                content: JSON.stringify ({
                                    step: 'TOOL_OUTPUT',
                                    output: toolResult
                                })
                            }
                        );
                        continue;
                    };

                default:
                    throw new Error(`Unknown tool requested: ${String(functionName)}`);
            }
        }
    }
    
}

// main("What is 4 + 6 + 9 - 5 * 9 ");
main("What is weather of Patiala, Goa, Delhi, Noida? and then write in weather.txd file").catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
});
