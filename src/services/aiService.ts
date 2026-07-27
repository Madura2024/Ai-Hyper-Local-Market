import { BarterItem } from './mockData';

export interface AIValuationResult {
  estimatedValue: number;
  explanation: string;
  suggestedTags: string[];
}

export interface AISwapResult {
  isFair: boolean;
  valueDifference: number;
  aiSummary: string;
  suggestedAdjustment: string;
}

/**
 * Local Heuristic AI fallback when OpenAI API key is not present.
 */
function runLocalHeuristicValuation(title: string, description: string, category: string, condition: string): AIValuationResult {
  const lowercaseTitle = title.toLowerCase();
  const lowercaseDesc = description.toLowerCase();
  
  // Base value on category
  let baseValue = 30;
  let explanation = `Valued as a standard ${category} item.`;
  let tags: string[] = [category.toLowerCase()];

  if (category === 'Textbooks') {
    baseValue = 25;
    explanation = "Standard higher education study material. Valued based on academic demand.";
    if (lowercaseTitle.includes('physics')) tags.push('physics', 'engineering');
    if (lowercaseTitle.includes('code') || lowercaseDesc.includes('programming')) tags.push('programming', 'cs');
  } else if (category === 'Tools') {
    baseValue = 60;
    explanation = "Hardware / power equipment. Valuation reflects mechanical utility and brand replacement costs.";
    if (lowercaseTitle.includes('drill')) {
      baseValue = 65;
      tags.push('drill', 'hardware');
    }
  } else if (category === 'Electronics') {
    baseValue = 75;
    explanation = "Consumer electronics. Values depreciate with model ages, but hold premium hardware utility.";
    if (lowercaseTitle.includes('keyboard')) {
      baseValue = 45;
      tags.push('mechanical', 'keyboard');
    }
    if (lowercaseTitle.includes('monitor') || lowercaseTitle.includes('screen')) {
      baseValue = 85;
      tags.push('monitor', 'display');
    }
  } else if (category === 'Bicycles') {
    baseValue = 120;
    explanation = "Personal transport. Value is based on structural integrity, gear systems, and safety checks.";
    tags.push('cycle', 'transport', 'sports');
  } else if (category === 'Services') {
    baseValue = 40;
    explanation = "Professional peer service. Hourly rate estimated by typical freelance value guides.";
    if (lowercaseTitle.includes('react') || lowercaseTitle.includes('code')) {
      baseValue = 50;
      tags.push('programming', 'react', 'mentorship');
    }
  }

  // Adjust for condition
  let conditionMultiplier = 1.0;
  if (condition === 'Brand New') {
    conditionMultiplier = 1.2;
    explanation += " Increased value due to Brand New, sealed/unused condition.";
  } else if (condition === 'Like New') {
    conditionMultiplier = 1.05;
    explanation += " Slight premium applied for pristine, like-new upkeep.";
  } else if (condition === 'Good') {
    conditionMultiplier = 0.9;
    explanation += " Standard deprecation applied for good, pre-owned condition.";
  } else if (condition === 'Fair') {
    conditionMultiplier = 0.65;
    explanation += " Discounted valuation applied due to noticeable wear-and-tear or minor issues.";
  }

  const finalValue = Math.round(baseValue * conditionMultiplier);
  
  // Extract custom tags from description
  const words = lowercaseDesc.split(/\W+/);
  const commonKeywords = ['diy', 'cooking', 'gaming', 'study', 'outdoor', 'school', 'work', 'gym', 'fitness', 'home'];
  words.forEach(w => {
    if (commonKeywords.includes(w) && !tags.includes(w)) {
      tags.push(w);
    }
  });

  return {
    estimatedValue: finalValue,
    explanation,
    suggestedTags: tags.slice(0, 5)
  };
}

/**
 * Local Heuristic AI fallback for Swap Negotiation suggestions.
 */
function runLocalHeuristicSwap(itemA: BarterItem, itemB: BarterItem): AISwapResult {
  const valA = itemA.estimatedValue;
  const valB = itemB.estimatedValue;
  const diff = valA - valB;
  const absoluteDiff = Math.abs(diff);

  let isFair = absoluteDiff <= 15;
  let aiSummary = "";
  let suggestedAdjustment = "";

  if (isFair) {
    aiSummary = `This is a highly balanced swap! "${itemA.title}" ($${valA}) matches "${itemB.title}" ($${valB}) within a narrow valuation margin.`;
    suggestedAdjustment = "No additional items or tokens required. Trade is fair and balanced.";
  } else {
    const higherItem = valA > valB ? itemA : itemB;
    const lowerItem = valA > valB ? itemB : itemA;
    const ownerToCompensate = lowerItem.ownerName;

    aiSummary = `Valuation imbalance detected. "${higherItem.title}" is valued at $${higherItem.estimatedValue}, while "${lowerItem.title}" is estimated at $${lowerItem.estimatedValue}. A gap of $${absoluteDiff} exists.`;

    if (absoluteDiff <= 30) {
      suggestedAdjustment = `To balance the trade, we recommend that ${ownerToCompensate} offers a minor item or service, such as a student textbook ($15-$20) or helping with a short chore (e.g. grass mowing or coffee delivery).`;
    } else if (absoluteDiff <= 60) {
      suggestedAdjustment = `Significant gap. ${ownerToCompensate} should offer a secondary high-demand item or professional skill, e.g., a 1-hour coaching session, keyboard accessory, or cash compensation of $${absoluteDiff} Barter Points.`;
    } else {
      suggestedAdjustment = `Major gap ($${absoluteDiff}). It is recommended to combine ${lowerItem.title} with another high-value asset, or negotiate a multi-party swap, or compensate the difference of $${absoluteDiff} points directly.`;
    }
  }

  return {
    isFair,
    valueDifference: diff,
    aiSummary,
    suggestedAdjustment
  };
}

/**
 * High-level AI service interfacing either with Local Heuristics or OpenAI API.
 */
export async function getAIItemValuation(
  title: string,
  description: string,
  category: string,
  condition: string,
  apiKey?: string
): Promise<AIValuationResult> {
  if (!apiKey) {
    // Artificial latency for premium feel
    await new Promise(resolve => setTimeout(resolve, 1000));
    return runLocalHeuristicValuation(title, description, category, condition);
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are the AI Valuation engine for a hyper-local barter app. Estimate the value (in USD-equivalent Barter Points, integer format) of the item. Return a JSON response with keys: "estimatedValue" (number), "explanation" (string), and "suggestedTags" (array of strings).'
          },
          {
            role: 'user',
            content: `Item Category: ${category}\nItem Condition: ${condition}\nTitle: ${title}\nDescription: ${description}`
          }
        ],
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API responded with status ${response.status}`);
    }

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);
    return {
      estimatedValue: Number(result.estimatedValue) || 30,
      explanation: result.explanation || "OpenAI generated valuation explanation.",
      suggestedTags: Array.isArray(result.suggestedTags) ? result.suggestedTags : [category.toLowerCase()]
    };
  } catch (error: any) {
    console.error("OpenAI Valuation Error, falling back to local:", error);
    return runLocalHeuristicValuation(title, description, category, condition);
  }
}

export async function getAISwapSuggestion(
  itemA: BarterItem,
  itemB: BarterItem,
  apiKey?: string
): Promise<AISwapResult> {
  if (!apiKey) {
    await new Promise(resolve => setTimeout(resolve, 1200));
    return runLocalHeuristicSwap(itemA, itemB);
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are the Smart Swap Barter Negotiation Coach. Compare Item A and Item B. Propose adjustments to make the swap fair. Return a JSON response with keys: "isFair" (boolean, true if values are within $15 range), "valueDifference" (number, Item A minus Item B value), "aiSummary" (string, explaining the comparison), and "suggestedAdjustment" (string, advising what the recipient of the cheaper item can offer to balance).'
          },
          {
            role: 'user',
            content: `Item A: "${itemA.title}" (Estimated Value: $${itemA.estimatedValue}, Category: ${itemA.category}, Description: ${itemA.description})\n\nItem B: "${itemB.title}" (Estimated Value: $${itemB.estimatedValue}, Category: ${itemB.category}, Description: ${itemB.description})`
          }
        ],
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API responded with status ${response.status}`);
    }

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);
    return {
      isFair: !!result.isFair,
      valueDifference: Number(result.valueDifference) || (itemA.estimatedValue - itemB.estimatedValue),
      aiSummary: result.aiSummary || "Comparison generated by OpenAI.",
      suggestedAdjustment: result.suggestedAdjustment || "Offer adjustment options."
    };
  } catch (error: any) {
    console.error("OpenAI Swap Recommendation Error, falling back to local:", error);
    return runLocalHeuristicSwap(itemA, itemB);
  }
}
