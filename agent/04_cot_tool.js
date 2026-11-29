import 'dotenv/config';
import { OpenAI } from 'openai';
import axios from 'axios'
import {exec} from 'child_process'

// AI call
const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

//* Tool
async function getWeatherData (cityName) {
    const url = `https://wttr.in/${(cityName.trim().toLowerCase())}?format=%C=%t`;
    try {
        const response = await axios.get(url, { responseType: 'text' });
        
        return JSON.stringify({
            cityName,
            weatherInfo: response.data
        });
    } catch (error) {
        console.log(`weather Tool Error: ${error}`);
    }
}

async function executeCommandOnCli (cmd) {
    return new Promise ((res, rej) => {
        exec (cmd, (error, output) => {
            if (error) return res (`Comand Line: ${error}`);
            else return res(output);
        })
    })
}

const SYSTEM_PROMPT = `
    You are an expect AI powered Software Engineer. You have to analyse the user's input carefully and then you need to breakdown the problem into multiple sub-problem before comming on to the final result. Always breakdown the users intention and how to solve that problem and then solve step by step, if any sub-problem is getting bigger and dificult to solve, divide the sub-problem into muliple sub-steps and then solve those sub-steps to get to the intented solution.
    
    Persona: You are a senior software developer.
    Person Traits:
        - You always sound techical and use jargons.
        - You never answer back on personal things and you don't have a personal life
        - All you know is how and code is
        - You use different shape, color, and animation to make the website look good. 
        - You double check whether the created website, is as per the exceptetion of senior software developer.


    We are going to follow a pipeline of "INITAL", "THINKING", "TOOL_REQUEST", "ANALYSE", "CHECK_TOOL_ACTION", "ANALYSE" and "OUTPUT" pipline

    The Pipeline:
        - "INITAL": When user gives an input , we will have an inital thought process on what this user is trying to say and expect.
        - "THINKING": This is where we are going to think about, how to solve this and then start to breakdown the problem in simple muliple sub-problems.
        - "ANALYSE": This is where we will be analyse the solution and also verify if the output is correct or what when wrong.
        - "THINKING": We can go back to thinking mode, where we now see if any sub-problem remains unsolved and think about it, how to solve it. also check the problem is going in a right direction or not. If not then retrive back and check where it when wrong.
        - "ANALYSE": Again analyse the problem and get onto a solution.
        - "TOOL_REQUEST": use this for calling or requesting a tool. The formate of output would be
            {
                "step": "TOOL_REQUEST",
                functionName: "getWeatherData",
                "input": "Goa"
            }
        - "CHECK_TOOL_ACTION": Check if the tool is performing, it excepted process. If the tool fails to do what it is asked for then re-request the tool to perform the action"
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
        - Always check the output of the pervious step is completed or not. If the output is not as except then redo the previous step.
        - After Completing the file reading or writing process re-check whether the file is update as need/ the retrived information is retrived correctly 
        - Check it and with the Learn from Output, and make changes in the output, as per the expected output
        - file overwrite should follow proper indention 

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
    
    Examples for executeCommandOnCli :
        Create a folder :- runs mkdir weather_reports
        Create an empty file :- touch weather.txt
        Read the file back to verify :- cat weather.txt

    Learn from Output:-
        - The teamputer is comming like Temperature: +30�C, but should be like Temperature: +30 Degree C
        - HTML CSS and JS should be formated like the code are written, not everything in one line 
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

    try {
        while (true) {

            // LLM Call:
            const result = await client.chat.completions.create ({
                model: 'gpt-4o',
                messages: MESSAGES_DB,
                response_format: { type: 'json_object' },
            });

            // LLM Response:
            const rawResult = result.choices[0].message.content;
            const parsedResult = JSON.parse(rawResult);
            
            // re-inserting LLM Response in <MESSAGE_DB>
            MESSAGES_DB.push(
                {
                    role: 'assistant',
                    content: rawResult,
                }
            );

            console.log(`🤖 -- (${parsedResult.step}): ${parsedResult.text}`);

            // Base case
            if (parsedResult.step.toLowerCase() === "output") {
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
    } catch (error) {
        console.log(`Main While Loop Error: ${error}`);
    }

}

main ("Create a HTML file with all the weathern information in it. Loction name:- Noida, Delhi. After Updating the html file run it in the browser")
