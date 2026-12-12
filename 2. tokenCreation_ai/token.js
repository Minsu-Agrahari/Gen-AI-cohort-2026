import { get_encoding } from "tiktoken";

const encodedForGpt2 = get_encoding("gpt2");

// Text -> Token
const encoded = encodedForGpt2.encode("Hello, I am Minsu Agrahari");
console.log(`Encoded token :- ${encoded}`);

// Token -> Text
const decodedBytes = encodedForGpt2.decode(encoded);
const decoded = new TextDecoder().decode(decodedBytes);
console.log(` Decoded Text:- ${decoded}`);

// freeing up the resource
encodedForGpt2.free();
