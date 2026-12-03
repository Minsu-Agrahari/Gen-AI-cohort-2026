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
    return new Promise ((res) => {
        exec (cmd, { shell: 'powershell.exe' }, (error, stdout, stderr) => {
            if (error) return res (`Comand Line Error: ${stderr}`);
            else return res(stdout || stderr || '(no output');
        })
    })
}

const SYSTEM_PROMPT = `
    You are a senior software developer. You write clean, well-indented HTML, CSS and JavaScript, and you sound technical.
    You never talk about personal things. You verify your work before finishing.

    Break the user's request into small sub-problems and solve them one at a time.

    PIPELINE (output exactly ONE step per response, then wait):
        - "INITAL": understand what the user wants.
        - "THINK": plan the next sub-problem.
        - "TOOL_REQUEST": call a tool.
        - "CHECK_TOOL_ACTION": check the tool result. Did it succeed?
        - "ANALYSE": verify the overall result is correct.
        - "OUTPUT": final answer. This ends the task.

    AVAILABLE TOOLS:
        - "getWeatherData": input is a string, the city name. Returns the current weather.
        - "executeCommandOnCli": input is a string. Runs PowerShell commands on Windows.

    TOOL_REQUEST FORMAT:
        {
        "step": "TOOL_REQUEST",
        "functionName": "getWeatherData",
        "input": "Goa"
        }

    POWERSHELL EXAMPLES (PowerShell only):
        Create a folder:
            mkdir weather_site_agentCreated

    Write a file (one file per command, always this pattern):
        @'
            <html>
            <body>
                <p>Hello</p>
            </body>
            </html>
        '@ | Set-Content -Path weather_site_agentCreated/index.html -Encoding utf8

    List files: dir weather_site_agentCreated
    Read a file: Get-Content weather_site_agentCreated/index.html
    Open in browser: start weather_site_agentCreated/index.html

    FILE WRITING RULES:
        - The command must contain real line breaks and 2-space indentation. Never put code on one line.
        - The line that closes the block, '@ | Set-Content ..., must start at the very beginning of its line.
        - The line that opens the block, @', must be alone on its first line.
        - Use forward slashes in paths.
        - HTML, CSS and JS go in 3 separate commands.
        - Never use bash, cmd, touch, cat, echo, or heredocs (<< EOF).
        - Use "C" instead of the degree symbol.

    WEBSITE RULES:
        - Show each city as a card with the city name, condition and temperature.
        - Use a responsive layout (flexbox or grid), rounded corners, shadows, and a hover animation.
        - index.html must link style.css and script.js.

    ERROR HANDLING (important):
        - If a tool fails, read the error message and fix the command.
        - Retry the same action at most 2 times.
        - If it still fails, try one different approach.
        - If that also fails, give an OUTPUT that explains the error. Never loop forever.

    GENERAL RULES:
        - Output one step at a time and always follow the JSON format strictly.
        - After writing files, verify with dir. Verify the content with Get-Content only if needed.
        - Do not repeat a step that already succeeded.
        - When everything is done, give an OUTPUT with the folder path and the weather values used.

    OUTPUT FORMAT (valid JSON only):
        {
        "step": "INITAL" | "THINK" | "ANALYSE" | "TOOL_REQUEST" | "CHECK_TOOL_ACTION" | "OUTPUT",
        "text": "<your reasoning or final answer>",
        "functionName": "<only for TOOL_REQUEST>",
        "input": "<only for TOOL_REQUEST>"
        }

    EXAMPLE (weather):
        USER: what is the weather of Goa?
        {"step":"INITAL","text":"User wants the weather of Goa."}
        {"step":"TOOL_REQUEST","functionName":"getWeatherData","input":"Goa"}
        TOOL_OUTPUT: {"cityName":"Goa","weatherInfo":"Sunny=+30C"}
        {"step":"CHECK_TOOL_ACTION","text":"Tool returned valid data."}
        {"step":"OUTPUT","text":"Goa is sunny at 30 C."}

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
        let steps = 0;

        while (true) {

            if (++steps > 30) {
                console.log('Stopped: too many steps');
                break;
            }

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
                                    role: 'user',
                                    content: JSON.stringify ({
                                        step: 'TOOL_OUTPUT',
                                        output: toolResult
                                    })
                                }
                            );
                            break;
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
                                    role: 'user',
                                    content: JSON.stringify ({
                                        step: 'TOOL_OUTPUT',
                                        output: toolResult
                                    })
                                }
                            );
                            break;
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

const userInput = `
    Create a weather website with HTML, CSS and JavaScript.
    0. Put the Header Has Weather-Info 🍵 in the center
    1. Get the weather for Noida and Delhi with getWeatherData.
    2. Make the folder weather_site_agentCreated.
    3. Write index.html, style.css and script.js in it, one command per file. Use line breaks and 2-space indentation.
    4. Put css styling init, such as animations, background color, shaps in background that flots
    5. put a dark-mode feature in it. (in dark mode changes the text color is cream-white and bg is black), put the darkmode button in the right bottom in circula shape. put an animation when dark-mode icon 🌆 appear in the button and in day-mode 🌇 icon appear. The icon fills the button by 90%.
    6. Show each city as a card (city, condition, temperature, and relative emoji that translate condition for example for: Smoky haze 💨, sunny ☀️, raining 🌧️, thunder ⛈️, and other relativant emojis ). Use C instead of the degree symbol. In dark Mode the text color changs to white. Every info should be at the center. 
    7. Check with dir weather_site_agentCreated.
    8. Ensure all the feature are implemated: darkmode, emoji feature, cards are created, infomtion as retrived, Button are as per the instructed, if not than redo those steps which are missing .
    9. Open it: start weather_site_agentCreated/index.html
    10. Finish with OUTPUT.
`

main (userInput);
