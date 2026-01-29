import { JudgeInput, JudgeResult, JudgeConfig, JudgeProvider } from './types';
import { evaluateWithOpenAI } from './openai';
import { evaluateWithAnthropic } from './anthropic';

export { type JudgeInput, type JudgeResult, type JudgeConfig, type JudgeProvider };

export async function evaluateWithLLM(
  input: JudgeInput,
  provider: JudgeProvider = 'openai',
  config: JudgeConfig = {}
): Promise<JudgeResult> {
  switch (provider) {
    case 'openai':
      return evaluateWithOpenAI(input, config);
    case 'anthropic':
      return evaluateWithAnthropic(input, config);
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}
