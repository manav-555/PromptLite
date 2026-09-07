export interface SamplePrompt {
  id: string;
  title: string;
  description: string;
  content: string;
}

export const SAMPLE_PROMPTS: SamplePrompt[] = [
  {
    id: 'code-review',
    title: 'Verbose Code Reviewer',
    description: 'Conversational filler, repetitive guidelines, and wordy instructions',
    content: `Please note that you are an expert senior software engineer and code reviewer. I would like you to kindly review the provided code snippet carefully and thoroughly. In order to accomplish this task, it is extremely important that you check for bugs, performance bottlenecks, and security vulnerabilities. 

Please make sure to ensure that you do not suggest changes that break backward compatibility. Also, please ensure that you always provide an explanation for each recommendation you give. 

You must ensure that the output is formatted as markdown with clear headers for Summary, Critical Issues, and Code Improvements. Could you please make sure the tone is constructive and helpful? Thank you!`,
  },
  {
    id: 'json-extractor',
    title: 'JSON Extraction with Variables',
    description: 'Variables {{document_text}} with explicit schema constraints',
    content: `As an AI language model, you are expected to extract key entities from the following text: {{document_text}}. 

Please be advised that you must return only a valid JSON object. Do not include any conversational preamble or markdown code fence wrappers unless specifically asked. 

Make sure that you always extract the following fields: "organization_name", "date_founded", "headquarters_city", and "key_executives". If any field is missing from the input, please set its value to null. It is crucial to note that no hallucinated data should ever be included.`,
  },
  {
    id: 'technical-writer',
    title: 'API Documentation Assistant',
    description: 'Rambling style guide instructions with repeated constraints',
    content: `I want you to act as a technical writer specializing in REST API documentation. Please help me draft clean developer documentation. In order to do this properly, make sure that you write clear descriptions for each HTTP endpoint. 

Ensure that you list all query parameters, request bodies, and error response codes. Please do not forget to include code curl examples for each endpoint. Ensure that all curl examples use valid JSON payloads. Never output incomplete examples.`,
  },
];
