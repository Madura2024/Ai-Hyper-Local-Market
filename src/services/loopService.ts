import { BarterItem } from './mockData';

export interface SwapLoopStep {
  fromName: string;
  toName: string;
  itemTitle: string;
  itemValue: number;
}

export interface SwapLoop {
  id: string;
  items: BarterItem[]; // [UserItem, ItemB, ItemC]
  participants: string[]; // ["You", B.ownerName, C.ownerName]
  steps: SwapLoopStep[];
  carbonOffsetKg: number;
  aiSummary: string;
  aiSuggestedAdjustment: string;
}

/**
 * Hyperlocal cycle finder to compute 3-party swap circles.
 * Assumes the first node is a user-owned item.
 */
export function findSwapLoops(
  allItems: BarterItem[],
  userItems: BarterItem[],
  currentLat: number,
  currentLng: number,
  radiusKm: number
): SwapLoop[] {
  const loops: SwapLoop[] = [];

  // Helper to calculate distance in km (Haversine formula)
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Filter geofenced items (excluding user items)
  const localItems = allItems.filter(item => {
    if (item.ownerId === 'me-user') return false;
    const distance = getDistance(currentLat, currentLng, item.lat, item.lng);
    return distance <= radiusKm;
  });

  // Cycle detection: User -> ItemB -> ItemC -> User
  for (const uItem of userItems) {
    if (!uItem.wantsCategory) continue;

    // Find ItemB matching User's wanted category
    const itemsB = localItems.filter(item => item.category === uItem.wantsCategory);

    for (const bItem of itemsB) {
      if (!bItem.wantsCategory) continue;

      // Find ItemC matching ItemB's wanted category
      const itemsC = localItems.filter(item => 
        item.category === bItem.wantsCategory && 
        item.ownerId !== bItem.ownerId // distinct owners
      );

      for (const cItem of itemsC) {
        if (!cItem.wantsCategory) continue;

        // Check if ItemC wants User's item category to close the 3-way loop
        if (cItem.wantsCategory === uItem.category) {
          const loopId = `loop-${uItem.id}-${bItem.id}-${cItem.id}`;
          
          // Prevent duplicates
          if (loops.some(l => l.id === loopId)) continue;

          // Build loop structure
          const steps: SwapLoopStep[] = [
            {
              fromName: "You",
              toName: cItem.ownerName,
              itemTitle: uItem.title,
              itemValue: uItem.estimatedValue
            },
            {
              fromName: cItem.ownerName,
              toName: bItem.ownerName,
              itemTitle: cItem.title,
              itemValue: cItem.estimatedValue
            },
            {
              fromName: bItem.ownerName,
              toName: "You",
              itemTitle: bItem.title,
              itemValue: bItem.estimatedValue
            }
          ];

          // Compute basic AI heuristics locally
          const valDiffB = Math.abs(uItem.estimatedValue - bItem.estimatedValue);
          const valDiffC = Math.abs(bItem.estimatedValue - cItem.estimatedValue);
          const valDiffU = Math.abs(cItem.estimatedValue - uItem.estimatedValue);
          const maxDiff = Math.max(valDiffB, valDiffC, valDiffU);

          let aiSummary = `This 3-way loop connects You, ${bItem.ownerName}, and ${cItem.ownerName}. You exchange "${uItem.title}" to get "${bItem.title}". ${cItem.ownerName} receives your "${uItem.title}" and transfers "${cItem.title}" to ${bItem.ownerName}.`;
          
          let aiSuggestedAdjustment = "The valuations are well-proportioned across the ring. Direct swap suggested!";
          if (maxDiff > 25) {
            aiSuggestedAdjustment = `Imbalance in circle: "${bItem.title}" ($${bItem.estimatedValue}) is valued higher than "${uItem.title}" ($${uItem.estimatedValue}). We suggest you compensate ${bItem.ownerName} with minor local services, or add $${Math.round(maxDiff / 2)} barter points to level the swap.`;
          }

          // Randomize or compute carbon footprint offset (simulated)
          const carbonOffsetKg = parseFloat((1.5 + Math.random() * 2.5).toFixed(1));

          loops.push({
            id: loopId,
            items: [uItem, bItem, cItem],
            participants: ["You", bItem.ownerName, cItem.ownerName],
            steps,
            carbonOffsetKg,
            aiSummary,
            aiSuggestedAdjustment
          });
        }
      }
    }
  }

  return loops;
}

/**
 * OpenAI GPT integration for loops if api key is available, else local fallback.
 */
export async function getAILoopCoachFeedback(
  loop: SwapLoop,
  apiKey?: string
): Promise<{ aiSummary: string; aiSuggestedAdjustment: string }> {
  if (!apiKey) {
    // Artificial mock delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    return {
      aiSummary: loop.aiSummary,
      aiSuggestedAdjustment: loop.aiSuggestedAdjustment
    };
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
            content: 'You are the Smart Barter Loop Coach. You evaluate 3-way or 4-way barter swap rings and give logical guidance on balancing valuation discrepancies. Return a JSON response with keys "aiSummary" (string, explaining the loop flow) and "aiSuggestedAdjustment" (string, advising who pays what adjustments).'
          },
          {
            role: 'user',
            content: `Evaluate this 3-way barter loop:
- You give "${loop.steps[0].itemTitle}" ($${loop.steps[0].itemValue}) to ${loop.steps[0].toName}
- ${loop.steps[1].fromName} gives "${loop.steps[1].itemTitle}" ($${loop.steps[1].itemValue}) to ${loop.steps[1].toName}
- ${loop.steps[2].fromName} gives "${loop.steps[2].itemTitle}" ($${loop.steps[2].itemValue}) to You ($${loop.steps[2].itemValue})`
          }
        ],
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI Loop response status ${response.status}`);
    }

    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);
    return {
      aiSummary: result.aiSummary || loop.aiSummary,
      aiSuggestedAdjustment: result.aiSuggestedAdjustment || loop.aiSuggestedAdjustment
    };
  } catch (error) {
    console.error("OpenAI Loop feedback error:", error);
    return {
      aiSummary: loop.aiSummary,
      aiSuggestedAdjustment: loop.aiSuggestedAdjustment
    };
  }
}
