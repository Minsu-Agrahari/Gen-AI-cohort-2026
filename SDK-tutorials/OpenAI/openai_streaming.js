import 'dotenv/config';

import OpenAI from 'openai';
import { z } from 'zod';
import { zodTextFormat } from 'openai/helpers/zod';

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

async function init() {
    const stream = await client.responses.create ({
        model: 'gpt-5.5',
        input: [
            {
                role: 'user',
                content: 'Tell me story and summary of a litter riding hood in 100 character',
            },
        ],
        stream: true,
    });

    for await (const event of stream) {
        if (event && event.delta) {
            process.stdout.write(event.delta);
        }
    }
}

init();
