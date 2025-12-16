import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";
import { AppState } from "../types";

const apiKey = process.env.API_KEY || '';

// Initialize generic client for standard chat
const ai = new GoogleGenAI({ apiKey });

export const sendChatMessage = async (
  history: { role: string; parts: { text: string }[] }[],
  message: string,
  appState: AppState
): Promise<string> => {
  if (!apiKey) {
    return "Erro: API Key não configurada.";
  }

  // Construct system context based on current app state
  const stateContext = `
    DADOS ATUAIS DO APP "DIVISÃO LEGAL 2.2":
    
    SÓCIOS:
    ${appState.partners.map(p => `- ${p.name}: Aporte Inicial R$${p.initialContribution}, Retirada R$${p.desiredWithdrawal}`).join('\n')}
    
    TOTAIS:
    - Fundo Mensal (Total Depósitos): R$ ${appState.totalMonthlyFund.toFixed(2)}
    - Total Retirado: R$ ${appState.totalDesiredWithdrawal.toFixed(2)}
    - Sobra (Excedente Global): R$ ${appState.surplus.toFixed(2)}
    
    CAPITAL:
    - Capital Inicial Total: R$ ${appState.initialCapitalTotal.toFixed(2)}
    - Novo Capital Total: R$ ${appState.newCapitalTotal.toFixed(2)}
    
    REGRAS ESPECIAIS:
    - Retirada Excedente: Se um sócio retira mais que o mínimo dos outros, esse valor excedente é descontado do crescimento do capital individual dele.
  `;

  const systemInstruction = `
    Você é um assistente financeiro inteligente integrado ao aplicativo "DIVISÃO LEGAL 2.2".
    
    Regras de Negócio do App (Atualizadas):
    1. Capital Inicial é preservado.
    2. Retiradas saem do Fundo Mensal.
    3. Excesso de Retirada: Se um sócio retira um valor SUPERIOR aos demais (comparado ao menor valor de retirada), a diferença é considerada um "saque antecipado" do crescimento do capital dele.
    4. O sistema calcula automaticamente o "Novo Capital Individual" subtraindo esse excesso da parcela de lucro que ele teria direito.
    
    Use o contexto dos dados fornecidos para responder perguntas. Se alguém perguntar por que o capital de um sócio cresceu menos, explique que foi devido à retirada excedente.
  `;

  try {
    const modelId = "gemini-3-pro-preview";
    
    const response = await ai.models.generateContent({
      model: modelId,
      contents: [
        ...history.map(h => ({
           role: h.role,
           parts: h.parts 
        })),
        {
          role: 'user',
          parts: [{ text: `Contexto do App:\n${stateContext}\n\nPergunta do Usuário: ${message}` }]
        }
      ],
      config: {
        systemInstruction: systemInstruction,
        thinkingConfig: { thinkingBudget: 32768 } // Enable Thinking Mode for complex financial reasoning
      }
    });

    return response.text || "Não foi possível gerar uma resposta.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Ocorreu um erro ao processar sua solicitação. Verifique a chave de API ou tente novamente.";
  }
};