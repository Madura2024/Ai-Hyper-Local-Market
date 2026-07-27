import { useState, useEffect } from 'react';
import { DevConsole } from './components/DevConsole';
import { MapView } from './components/MapView';
import { MobileMockup } from './components/MobileMockup';
import { 
  INITIAL_ITEMS, 
  INITIAL_PROPOSALS, 
  COIMBATORE_LOCATIONS, 
  BarterItem, 
  TradeProposal, 
  LocationPreset 
} from './services/mockData';
import { filterItemsByGeofence } from './services/geofenceService';

function App() {
  // State 1: Simulated GPS Coordinates
  const [currentLocation, setCurrentLocation] = useState<LocationPreset>(COIMBATORE_LOCATIONS[0]);
  
  // State 2: Geofencing Radius (KM)
  const [radiusKm, setRadiusKm] = useState<number>(1.5);
  
  // State 3: OpenAI API Key (localStorage synced)
  const [apiKey, setApiKey] = useState<string>(() => {
    return localStorage.getItem('barter_openai_key') || '';
  });

  // State 4: Items Database
  const [items, setItems] = useState<BarterItem[]>(INITIAL_ITEMS);

  // State 5: User's Own Listed Items (to swap with peers)
  const [userInventory, setUserInventory] = useState<BarterItem[]>([
    {
      id: "my-item-1",
      title: "Advanced Mathematics Study Notes",
      description: "Handwritten notes covering Calculus, Algebra, and Differential equations. Perfect for semester exams.",
      category: "Textbooks",
      wantsCategory: "Electronics",
      condition: "Like New",
      estimatedValue: 20,
      ownerName: "You",
      ownerId: "me-user",
      lat: 11.0797,
      lng: 76.9997,
      locationName: "Saravanampatti Hub",
      tags: ["engineering", "maths", "calculus", "handwritten"]
    },
    {
      id: "my-item-2",
      title: "Induction Cooktop (2000W)",
      description: "Prestige Induction cooktop with digital timer. Easy to cook meals in hostels. Works flawlessly.",
      category: "Electronics",
      wantsCategory: "Tools",
      condition: "Good",
      estimatedValue: 35,
      ownerName: "You",
      ownerId: "me-user",
      lat: 11.0797,
      lng: 76.9997,
      locationName: "Saravanampatti Hub",
      tags: ["hostel", "cooking", "induction", "appliances"]
    }
  ]);

  // State 6: Trade Proposals List
  const [proposals, setProposals] = useState<TradeProposal[]>(INITIAL_PROPOSALS);

  // State 7: Interaction bridge (Map Marker click triggers popup inside mobile mockup screen)
  const [selectedProductFromMap, setSelectedProductFromMap] = useState<BarterItem | null>(null);

  // State 8: Developer Activity Logs
  const [logs, setLogs] = useState<{ time: string; text: string; type: 'geo' | 'ai' | 'trade' | 'sys' }[]>([]);

  // Helpers to append a log
  const addLog = (text: string, type: 'geo' | 'ai' | 'trade' | 'sys') => {
    const timeString = new Date().toLocaleTimeString();
    setLogs(prev => [{ time: timeString, text, type }, ...prev]);
  };

  // Sync API Key with local storage
  const handleApiKeyChange = (key: string) => {
    setApiKey(key);
    localStorage.setItem('barter_openai_key', key);
    addLog(`OpenAI API Key updated. Configured engine: ${key ? 'GPT-4o-mini' : 'Local Heuristics'}`, 'sys');
  };

  // Initialize System Log
  useEffect(() => {
    addLog("System initialized. GPS coordinates loaded.", "sys");
    addLog(`Active position set to ${currentLocation.name}.`, "geo");
  }, []);

  // Monitor location and radius changes to trigger Geofence triggers
  useEffect(() => {
    const nearby = filterItemsByGeofence(items, currentLocation.lat, currentLocation.lng, radiusKm);
    addLog(
      `GPS moved to "${currentLocation.name}". Scanning radius ${radiusKm}km. Geofence breached: ${nearby.length} trade items detected within area.`, 
      'geo'
    );
  }, [currentLocation, radiusKm, items]);

  // Handle addition of a new user item from the Mobile Listing Form
  const handleAddUserItem = (newItem: BarterItem) => {
    setUserInventory(prev => [newItem, ...prev]);
    // Also inject item globally in database (at active coordinate position)
    const updatedNewItem = {
      ...newItem,
      lat: currentLocation.lat + (Math.random() - 0.5) * 0.005, // slightly jittered from user coordinate
      lng: currentLocation.lng + (Math.random() - 0.5) * 0.005,
      ownerName: "You",
      ownerId: "me-user"
    };
    setItems(prev => [updatedNewItem, ...prev]);
  };

  // Initiate a new swap proposal
  const handleInitiateProposal = (receiverItem: BarterItem, senderItem: BarterItem) => {
    const isAlreadyProposed = proposals.some(p => p.receiverItemId === receiverItem.id && p.senderItemId === senderItem.id);
    if (isAlreadyProposed) {
      addLog(`Swap proposal already active for these items. Check Swaps tab.`, 'sys');
      return;
    }

    const valDiff = senderItem.estimatedValue - receiverItem.estimatedValue;
    const isFair = Math.abs(valDiff) <= 15;

    const newProposal: TradeProposal = {
      id: `prop-${Date.now()}`,
      senderId: "me-user",
      senderName: "You",
      senderItemId: senderItem.title,
      receiverId: receiverItem.ownerId,
      receiverName: receiverItem.ownerName,
      receiverItemId: receiverItem.title,
      status: "pending",
      aiValuationSummary: `Pre-Swap evaluation: Value discrepancy is $${Math.abs(valDiff)} points. Match is ${isFair ? 'balanced' : 'unbalanced'}.`,
      aiSuggestedAdjustment: isFair ? "No compensation needed." : `Adjustment advised. Difference is $${Math.abs(valDiff)}.`,
      chatHistory: [
        {
          sender: "system",
          message: `Swap transaction proposed: Exchange "${senderItem.title}" for "${receiverItem.title}".`,
          timestamp: new Date().toISOString()
        },
        {
          sender: "user",
          message: `Hi ${receiverItem.ownerName}! I would like to propose a swap: my "${senderItem.title}" for your "${receiverItem.title}". What do you think?`,
          timestamp: new Date().toISOString()
        },
        {
          sender: "ai",
          message: `🤖 AI Trade Coach: Evaluating items... "${senderItem.title}" ($${senderItem.estimatedValue}) ⇋ "${receiverItem.title}" ($${receiverItem.estimatedValue}). Gap is $${Math.abs(valDiff)}. ${isFair ? 'This trade is highly balanced! Direct swap recommended.' : `We suggest ${valDiff > 0 ? receiverItem.ownerName : 'You'} offsets the gap of $${Math.abs(valDiff)} points with a service or minor item.`}`,
          timestamp: new Date().toISOString()
        }
      ]
    };

    setProposals(prev => [...prev, newProposal]);
    addLog(`Sent barter proposal to ${receiverItem.ownerName} trading "${senderItem.title}" for "${receiverItem.title}"`, 'trade');
  };

  // Add messages to active chat histories
  const handleSendMessage = (proposalId: string, text: string, sender: 'user' | 'ai' | 'peer', senderName?: string) => {
    setProposals(prev => {
      const activeProp = prev.find(p => p.id === proposalId);
      if (!activeProp) return prev;

      const newHistory = [
        ...activeProp.chatHistory,
        {
          sender,
          senderName,
          message: text,
          timestamp: new Date().toISOString()
        }
      ];

      // If user sent a message, simulate peer responding
      if (sender === 'user') {
        simulatePeerReply(proposalId, activeProp.receiverName);
      }

      return prev.map(p => p.id === proposalId ? { ...p, chatHistory: newHistory } : p);
    });

    if (sender === 'user') {
      addLog(`Sent chat message in Swap Deal: "${text.substring(0, 30)}${text.length > 30 ? '...' : ''}"`, 'trade');
    } else if (sender === 'ai') {
      addLog(`AI Coach injected negotiation guidance into chat.`, 'ai');
    }
  };

  // Simulate automated counter-replies from the other barterer
  const simulatePeerReply = (proposalId: string, peerName: string) => {
    setProposals(prev => {
      const prop = prev.find(p => p.id === proposalId);
      if (!prop) return prev;

      if (prop.isLoopDeal) {
        const peers = peerName.split(' & ');
        const peer1 = peers[0] || 'Sneha Sen';
        const peer2 = peers[1] || 'Rohan Das';

        // Schedule Peer 1 reply
        setTimeout(() => {
          setProposals(current => current.map(p => {
            if (p.id !== proposalId) return p;
            return {
              ...p,
              chatHistory: [
                ...p.chatHistory,
                {
                  sender: 'peer',
                  senderName: peer1,
                  message: `Hey guys! This 3-way swap loop looks amazing. I really need the React mentoring from Rohan, and I'm ready to trade my monitor.`,
                  timestamp: new Date().toISOString()
                }
              ]
            };
          }));
          addLog(`Received reply from ${peer1} in Loop Chat`, 'trade');
        }, 1500);

        // Schedule Peer 2 reply
        setTimeout(() => {
          setProposals(current => current.map(p => {
            if (p.id !== proposalId) return p;
            return {
              ...p,
              chatHistory: [
                ...p.chatHistory,
                {
                  sender: 'peer',
                  senderName: peer2,
                  message: `I'm down to swap! The advanced math notes are exactly what I need for my end-semester exams.`,
                  timestamp: new Date().toISOString()
                }
              ]
            };
          }));
          addLog(`Received reply from ${peer2} in Loop Chat`, 'trade');
        }, 3500);

        // Schedule AI coordinator suggestion
        setTimeout(() => {
          setProposals(current => current.map(p => {
            if (p.id !== proposalId) return p;
            return {
              ...p,
              chatHistory: [
                ...p.chatHistory,
                {
                  sender: 'ai',
                  message: `🤖 AI Loop Coordinator: Verified safe meetup spot selected: Prozone Mall Food Court (Saravanampatti, Coimbatore). Suggested swap date: Tomorrow at 5:00 PM. Please verify item functional conditions in person!`,
                  timestamp: new Date().toISOString()
                }
              ]
            };
          }));
          addLog(`AI Loop Coordinator posted safe meetup suggestions`, 'ai');
        }, 5000);

        return prev;
      } else {
        const peerReplies = [
          `Hey! That sounds interesting. Can we meet near Saravanampatti park tomorrow to swap?`,
          `Hmm, the value mismatch is a bit high. If you could help me configure my router, I am down to swap!`,
          `Sounds good to me. Let's do the trade. Are you free this weekend?`,
          `Let me think about it. I have another offer, but yours matches what I need.`
        ];
        const randomReply = peerReplies[Math.floor(Math.random() * peerReplies.length)];

        setTimeout(() => {
          setProposals(current => current.map(p => {
            if (p.id !== proposalId) return p;
            return {
              ...p,
              chatHistory: [
                ...p.chatHistory,
                {
                  sender: 'peer',
                  message: randomReply,
                  timestamp: new Date().toISOString()
                }
              ]
            };
          }));
          addLog(`Received reply from ${peerName}: "${randomReply.substring(0, 30)}..."`, 'trade');
        }, 1500);

        return prev;
      }
    });
  };

  // Initiate a multi-party loop swap proposal
  const handleInitiateLoopProposal = (loop: any) => {
    const isAlreadyProposed = proposals.some(p => p.id === `prop-loop-${loop.id}`);
    if (isAlreadyProposed) {
      addLog(`Loop deal already active. Check Swaps tab.`, 'sys');
      return;
    }

    const newProposal: TradeProposal = {
      id: `prop-loop-${Date.now()}`,
      senderId: "me-user",
      senderName: "You",
      senderItemId: loop.steps[0].itemTitle,
      receiverId: "loop-group",
      receiverName: `${loop.items[1].ownerName} & ${loop.items[2].ownerName}`,
      receiverItemId: loop.steps[2].itemTitle,
      status: "negotiating",
      aiValuationSummary: loop.aiSummary,
      aiSuggestedAdjustment: loop.aiSuggestedAdjustment,
      isLoopDeal: true,
      loopChain: loop.steps.map((s: any) => ({
        ownerName: s.fromName,
        itemTitle: s.itemTitle,
        givesTo: s.toName
      })),
      chatHistory: [
        {
          sender: "system",
          message: `🔄 3-Party Swap Loop Initiated: You, ${loop.items[1].ownerName}, and ${loop.items[2].ownerName}.`,
          timestamp: new Date().toISOString()
        },
        {
          sender: "ai",
          message: `🤖 AI Loop Coach: A swap loop has been structured. Total carbon footprint offset: 🌱 ${loop.carbonOffsetKg}kg CO2 saved. Value differences are highlighted in the details pane.`,
          timestamp: new Date().toISOString()
        },
        {
          sender: "user",
          message: `Hi ${loop.items[1].ownerName} and ${loop.items[2].ownerName}! The AI matched us in a circular loop trade. Are you both down to swap?`,
          timestamp: new Date().toISOString()
        }
      ]
    };

    setProposals(prev => [...prev, newProposal]);
    addLog(`Initiated 3-Party Swap Loop deal with ${loop.items[1].ownerName} and ${loop.items[2].ownerName}`, 'trade');
  };

  // Get items matching current geofence range
  const filteredItems = filterItemsByGeofence(items, currentLocation.lat, currentLocation.lng, radiusKm);

  return (
    <main className="app-container">
      {/* Dev Dashboard Left Side */}
      <DevConsole
        currentLocation={currentLocation}
        onLocationChange={(loc) => {
          setCurrentLocation(loc);
        }}
        radiusKm={radiusKm}
        onRadiusChange={setRadiusKm}
        apiKey={apiKey}
        onApiKeyChange={handleApiKeyChange}
        logs={logs}
        onClearLogs={() => setLogs([])}
      />

      {/* Leaflet Central Map View */}
      <MapView
        currentLocation={currentLocation}
        radiusKm={radiusKm}
        items={filteredItems}
        onSelectProduct={(product) => {
          setSelectedProductFromMap(product);
          addLog(`Selected map pin: "${product.title}"`, 'sys');
        }}
      />

      {/* Simulated Smartphone Screen Right Side */}
      <div className="mobile-wrapper">
        <MobileMockup
          nearbyItems={filteredItems}
          userInventory={userInventory}
          proposals={proposals}
          onAddUserItem={handleAddUserItem}
          onInitiateProposal={handleInitiateProposal}
          onInitiateLoopProposal={handleInitiateLoopProposal}
          onSendMessage={handleSendMessage}
          onSelectProductFromMap={selectedProductFromMap}
          onClearMapSelection={() => setSelectedProductFromMap(null)}
          apiKey={apiKey}
          onAddLog={addLog}
        />
      </div>
    </main>
  );
}

export default App;
