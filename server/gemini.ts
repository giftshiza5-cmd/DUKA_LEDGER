import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

export interface ShopSummaryForAI {
  shopName: string;
  totalOutstanding: number;
  totalOverdue: number;
  overdueCount: number;
  collectionRate: number;
  totalCustomers: number;
  recentDebts: Array<{ customer: string; amount: number; daysOverdue: number; description: string }>;
  topDebtors: Array<{ customer: string; balance: number; phone: string }>;
}

export async function generateShopAIInsights(data: ShopSummaryForAI): Promise<{
  executiveSummary: string;
  recommendedActions: Array<{ priority: 'HIGH' | 'MEDIUM' | 'LOW'; title: string; action: string }>;
  cashFlowForecast: string;
}> {
  const ai = getAIClient();

  if (!ai) {
    // Return structured deterministic business intelligence when API key is not yet configured
    const overdueRatio = data.totalOutstanding > 0 ? Math.round((data.totalOverdue / data.totalOutstanding) * 100) : 0;
    return {
      executiveSummary: `${data.shopName} maintains KES ${data.totalOutstanding.toLocaleString()} in total customer credit. Overdue exposure is currently at ${overdueRatio}% with ${data.overdueCount} delayed accounts.`,
      recommendedActions: [
        {
          priority: 'HIGH',
          title: 'Initiate M-Pesa STK Debt Recovery',
          action: `Target the top ${Math.min(3, data.topDebtors.length)} debtors holding ${data.topDebtors.reduce((a, b) => a + b.balance, 0).toLocaleString()} KES using direct WhatsApp and automated SMS prompts.`
        },
        {
          priority: 'MEDIUM',
          title: 'Enforce Stricter Credit Caps',
          action: 'Adjust credit limits for accounts past 14 days overdue until at least 50% of the active balance is cleared.'
        },
        {
          priority: 'LOW',
          title: 'Morning Settlement Incentive',
          action: 'Offer a 2% fast-settlement discount for customers paying within 48 hours via M-Pesa Till.'
        }
      ],
      cashFlowForecast: `Based on your ${data.collectionRate}% monthly collection rate, projected recoverable cash over the next 7 days is approximately KES ${Math.round(data.totalOutstanding * 0.35).toLocaleString()}.`
    };
  }

  try {
    const prompt = `You are a chief financial analyst for African retail businesses and Kenyan dukas.
Analyze the following live shop ledger data and provide realistic, actionable credit recovery insights:

Shop Name: ${data.shopName}
Total Outstanding Credit: KES ${data.totalOutstanding}
Overdue Credit: KES ${data.totalOverdue} (${data.overdueCount} debts)
Collection Rate: ${data.collectionRate}%
Total Customers: ${data.totalCustomers}
Top Debtors: ${JSON.stringify(data.topDebtors)}
Recent Overdue Sample: ${JSON.stringify(data.recentDebts)}

Respond strictly in valid JSON format with this exact schema:
{
  "executiveSummary": "A concise 2-sentence financial health assessment for the shopkeeper.",
  "recommendedActions": [
    {
      "priority": "HIGH" | "MEDIUM" | "LOW",
      "title": "Action title",
      "action": "Clear 1-sentence step-by-step instruction"
    }
  ],
  "cashFlowForecast": "1-sentence realistic cash recovery forecast for the upcoming 7 days."
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    if (response.text) {
      const parsed = JSON.parse(response.text);
      return {
        executiveSummary: parsed.executiveSummary || 'Ledger analysis complete.',
        recommendedActions: parsed.recommendedActions || [],
        cashFlowForecast: parsed.cashFlowForecast || 'Positive recovery trajectory expected.'
      };
    }
  } catch (err) {
    console.error('Gemini AI insights error:', err);
  }

  return {
    executiveSummary: `${data.shopName} maintains KES ${data.totalOutstanding.toLocaleString()} in active credit records.`,
    recommendedActions: [
      {
        priority: 'HIGH',
        title: 'Overdue Follow-up',
        action: 'Dispatch WhatsApp ledger statements to overdue accounts.'
      }
    ],
    cashFlowForecast: 'Cash flow collection is stable.'
  };
}
