import React, { useState } from 'react';
import { 
  Compass, 
  PlusCircle, 
  ArrowLeftRight, 
  MessageSquare, 
  MapPin, 
  Coins, 
  Sparkles, 
  Send, 
  AlertCircle,
  X,
  Repeat
} from 'lucide-react';
import { BarterItem, TradeProposal } from '../services/mockData';
import { getAIItemValuation, getAISwapSuggestion } from '../services/aiService';
import { findSwapLoops, SwapLoop } from '../services/loopService';

interface MobileMockupProps {
  nearbyItems: (BarterItem & { distance: number })[];
  userInventory: BarterItem[];
  proposals: TradeProposal[];
  onAddUserItem: (item: BarterItem) => void;
  onInitiateProposal: (receiverItem: BarterItem, senderItem: BarterItem) => void;
  onInitiateLoopProposal?: (loop: SwapLoop) => void;
  onSendMessage: (proposalId: string, text: string, sender: 'user' | 'ai', senderName?: string) => void;
  onSelectProductFromMap: BarterItem | null;
  onClearMapSelection: () => void;
  apiKey: string;
  onAddLog: (text: string, type: 'geo' | 'ai' | 'trade' | 'sys') => void;
}

export const MobileMockup: React.FC<MobileMockupProps> = ({
  nearbyItems,
  userInventory,
  proposals,
  onAddUserItem,
  onInitiateProposal,
  onInitiateLoopProposal,
  onSendMessage,
  onSelectProductFromMap,
  onClearMapSelection,
  apiKey,
  onAddLog,
}) => {
  const [activeTab, setActiveTab] = useState<'feed' | 'add' | 'deals' | 'chat' | 'loops'>('feed');
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(proposals[0]?.id || null);
  
  // States for Add Item Form
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<BarterItem['category']>('Textbooks');
  const [newWantsCategory, setNewWantsCategory] = useState<BarterItem['category']>('Electronics');
  const [newCondition, setNewCondition] = useState<BarterItem['condition']>('Good');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [isValuing, setIsValuing] = useState(false);
  const [valuationResult, setValuationResult] = useState<any>(null);

  // States for proposing a swap
  const [proposingSwapFor, setProposingSwapFor] = useState<BarterItem | null>(null);
  const [selectedMyItemForSwap, setSelectedMyItemForSwap] = useState<string>('');
  const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);

  // States for chat box
  const [chatInput, setChatInput] = useState('');

  // Handle item creation AI scan
  const handleAIScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) return;

    setIsValuing(true);
    onAddLog(`Requesting AI Valuation scan for: "${newTitle}"`, 'ai');
    try {
      const result = await getAIItemValuation(newTitle, newDesc, newCategory, newCondition, apiKey);
      setValuationResult(result);
      onAddLog(`AI valued item "${newTitle}" at $${result.estimatedValue}. Tags: [${result.suggestedTags.join(', ')}]`, 'ai');
    } catch (err) {
      console.error(err);
      onAddLog(`AI scan failed. Reverting to basic template valuation.`, 'sys');
    } finally {
      setIsValuing(false);
    }
  };

  // Complete listing item in local storage/state
  const handleFinalizeListing = () => {
    if (!valuationResult) return;

    const newItem: BarterItem = {
      id: `my-item-${Date.now()}`,
      title: newTitle,
      description: newDesc,
      category: newCategory,
      wantsCategory: newWantsCategory,
      condition: newCondition,
      estimatedValue: valuationResult.estimatedValue,
      ownerName: "You",
      ownerId: "me-user",
      lat: 11.0797, // default User Lat (Saravanampatti Hub center)
      lng: 76.9997, // default User Lng
      locationName: "Saravanampatti Hub",
      tags: valuationResult.suggestedTags,
      contactPhone: newPhone || "+91 90000 12345",
      meetupAddress: newAddress || "Saravanampatti Safe Exchange Spot, Coimbatore",
      createdAt: new Date().toISOString()
    };

    onAddUserItem(newItem);
    onAddLog(`Listed new item "${newTitle}" to inventory. Meetup: "${newItem.meetupAddress}"`, 'sys');
    
    // Reset form
    setNewTitle('');
    setNewDesc('');
    setNewPhone('');
    setNewAddress('');
    setValuationResult(null);
    setActiveTab('feed');
  };

  // Handle submitting swap request
  const submitSwapProposal = async () => {
    if (!proposingSwapFor || !selectedMyItemForSwap) return;
    
    const senderItem = userInventory.find(i => i.id === selectedMyItemForSwap);
    if (!senderItem) return;

    setIsSubmittingProposal(true);
    onAddLog(`Starting AI Matchmaker analysis for: "${senderItem.title}" 🔄 "${proposingSwapFor.title}"`, 'ai');

    try {
      // Fetch swap feedback from AI
      const swapDetails = await getAISwapSuggestion(senderItem, proposingSwapFor, apiKey);
      onAddLog(`AI Swap completed: Match is ${swapDetails.isFair ? 'Balanced' : 'Imbalanced'}. Diff is $${swapDetails.valueDifference}`, 'ai');

      // Add to proposals
      onInitiateProposal(proposingSwapFor, senderItem);
      
      // Update proposal with AI insights
      // We automatically jump to deal list
      setActiveTab('deals');
      setSelectedProposalId(proposals[proposals.length]?.id || 'prop-1'); // Select latest
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmittingProposal(false);
      setProposingSwapFor(null);
      setSelectedMyItemForSwap('');
    }
  };

  // Run AI negotiation feedback in active chat
  const triggerAINegotiationCoach = async (prop: TradeProposal) => {
    const senderItem = userInventory.find(i => i.id === prop.senderItemId) || {
      id: prop.senderItemId,
      title: "Your Offered Item",
      estimatedValue: 25,
      description: "User listed item",
      category: "Other",
      condition: "Good",
      ownerName: "You",
      ownerId: "me-user",
      lat: 11.0797,
      lng: 76.9997,
      locationName: "Saravanampatti",
      tags: [] as string[]
    } as BarterItem;

    // Retrieve other item details
    const receiverItem = nearbyItems.find(i => i.id === prop.receiverItemId) || {
      id: prop.receiverItemId,
      title: prop.receiverName + "'s Item",
      estimatedValue: 20,
      description: "Peer item",
      category: "Other",
      condition: "Good",
      ownerName: prop.receiverName,
      ownerId: prop.receiverId,
      lat: 11.0797,
      lng: 76.9997,
      locationName: "Saravanampatti",
      tags: [] as string[]
    } as BarterItem;

    onAddLog(`Negotiation Coach assessing proposal values.`, 'ai');
    const suggestion = await getAISwapSuggestion(senderItem, receiverItem, apiKey);
    
    // Send system AI comment in chat
    onSendMessage(prop.id, `🤖 AI Swap Coach Recommendation:\n\n${suggestion.aiSummary}\n\n💡 Adjustment Idea: ${suggestion.suggestedAdjustment}`, 'ai');
  };

  // Find active proposal chat details
  const activeProposal = proposals.find(p => p.id === selectedProposalId);

  // If a product was selected from Map, intercept and show a details drawer or swap setup
  const renderMapSelectedOverlay = () => {
    if (!onSelectProductFromMap) return null;
    return (
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(10, 11, 16, 0.95)',
        zIndex: 200,
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        overflowY: 'auto'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{
            background: 'var(--accent-purple-glow)',
            color: '#c084fc',
            padding: '2px 8px',
            borderRadius: '12px',
            fontSize: '0.7rem',
            fontWeight: 600
          }}>
            {onSelectProductFromMap.category}
          </span>
          <button onClick={onClearMapSelection} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        {onSelectProductFromMap.imageUrl && (
          <img 
            src={onSelectProductFromMap.imageUrl} 
            alt={onSelectProductFromMap.title} 
            style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '12px', border: '1px solid var(--border-glass)' }}
          />
        )}

        <div>
          <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>{onSelectProductFromMap.title}</h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--accent-amber)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px', margin: '4px 0' }}>
            <Coins size={14} /> AI Valuation: ${onSelectProductFromMap.estimatedValue} Points
          </p>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', lineHeight: '1.4' }}>
            {onSelectProductFromMap.description}
          </p>
        </div>

        <div style={{ borderTop: '1px solid var(--border-glass)', padding: '10px 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block' }}>
            Owner: <strong>{onSelectProductFromMap.ownerName}</strong>
          </span>
          {onSelectProductFromMap.meetupAddress && (
            <div style={{ fontSize: '0.75rem', color: '#fff', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <span style={{ color: 'var(--accent-teal)' }}>📍</span>
              <div>
                <span style={{ color: 'var(--color-text-secondary)', display: 'block', fontSize: '0.65rem', textTransform: 'uppercase', fontWeight: 600 }}>Meetup Exchange Landmark</span>
                {onSelectProductFromMap.meetupAddress}
              </div>
            </div>
          )}
          {onSelectProductFromMap.contactPhone && (
            <div style={{ fontSize: '0.75rem', color: '#fff', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <span style={{ color: 'var(--accent-purple)' }}>📞</span>
              <div>
                <span style={{ color: 'var(--color-text-secondary)', display: 'block', fontSize: '0.65rem', textTransform: 'uppercase', fontWeight: 600 }}>Contact Phone</span>
                <a href={`tel:${onSelectProductFromMap.contactPhone}`} style={{ color: 'var(--accent-purple)', textDecoration: 'none', fontWeight: 500 }}>{onSelectProductFromMap.contactPhone}</a>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
            {onSelectProductFromMap.tags.map(t => (
              <span key={t} style={{ fontSize: '0.65rem', background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '4px', color: 'var(--color-text-secondary)' }}>
                #{t}
              </span>
            ))}
          </div>
        </div>

        <button 
          onClick={() => {
            setProposingSwapFor(onSelectProductFromMap);
            onClearMapSelection();
          }}
          className="btn-primary" 
          style={{ width: '100%', marginTop: 'auto' }}
        >
          <ArrowLeftRight size={16} /> Propose Swaps
        </button>
      </div>
    );
  };

  return (
    <div className="phone-frame">
      <div className="phone-notch"></div>
      
      {/* Phone Status Bar */}
      <div className="phone-status-bar">
        <span>17:10</span>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <Sparkles size={10} style={{ color: 'var(--accent-purple)' }} />
          <span>Coimbatore 5G</span>
        </div>
      </div>

      <div className="phone-screen">
        {/* Overlay showing map chosen details */}
        {renderMapSelectedOverlay()}

        {/* Swap Offer Builder overlay */}
        {proposingSwapFor && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(10,11,16,0.98)',
            zIndex: 300,
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1rem', color: '#fff' }}>Swap Matchmaker 🔄</h3>
              <button onClick={() => setProposingSwapFor(null)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', lineHeight: '1.4' }}>
              Select one of your items to exchange for <strong>{proposingSwapFor.title}</strong> (${proposingSwapFor.estimatedValue}).
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '10px' }}>
              <label className="label">Your Inventory Items</label>
              {userInventory.length === 0 ? (
                <div style={{
                  border: '1px dashed var(--border-glass)',
                  padding: '1.5rem',
                  borderRadius: '12px',
                  textAlign: 'center'
                }}>
                  <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '8px' }}>
                    No items listed.
                  </p>
                  <button 
                    onClick={() => {
                      setProposingSwapFor(null);
                      setActiveTab('add');
                    }}
                    className="btn-secondary" 
                    style={{ fontSize: '0.7rem', padding: '4px 8px' }}
                  >
                    List an Item First
                  </button>
                </div>
              ) : (
                userInventory.map(item => (
                  <label 
                    key={item.id}
                    className="glass-card" 
                    style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center', 
                      cursor: 'pointer',
                      borderColor: selectedMyItemForSwap === item.id ? 'var(--accent-purple)' : 'var(--border-glass)',
                      background: selectedMyItemForSwap === item.id ? 'rgba(139, 92, 246, 0.05)' : 'transparent'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input 
                        type="radio" 
                        name="mySwapItem" 
                        checked={selectedMyItemForSwap === item.id}
                        onChange={() => setSelectedMyItemForSwap(item.id)}
                        style={{ accentColor: 'var(--accent-purple)' }}
                      />
                      <div>
                        <div style={{ fontSize: '0.8rem', color: '#fff', fontWeight: 600 }}>{item.title}</div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>Value: ${item.estimatedValue}</div>
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>

            {selectedMyItemForSwap && (
              <div className="glass-panel" style={{ background: 'rgba(139, 92, 246, 0.05)', display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--accent-purple)', fontWeight: 'bold' }}>
                  <Sparkles size={14} /> AI Pre-Swap Valuation
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                  <span>Their Item Value:</span>
                  <span>${proposingSwapFor.estimatedValue}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
                  <span>Your Item Value:</span>
                  <span>${userInventory.find(i => i.id === selectedMyItemForSwap)?.estimatedValue}</span>
                </div>
                <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '4px', fontSize: '0.75rem', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                  <span>Value Discrepancy:</span>
                  <span style={{ color: Math.abs(proposingSwapFor.estimatedValue - (userInventory.find(i => i.id === selectedMyItemForSwap)?.estimatedValue || 0)) > 15 ? 'var(--accent-amber)' : 'var(--accent-teal)' }}>
                    ${Math.abs(proposingSwapFor.estimatedValue - (userInventory.find(i => i.id === selectedMyItemForSwap)?.estimatedValue || 0))}
                  </span>
                </div>
              </div>
            )}

            <button
              onClick={submitSwapProposal}
              disabled={!selectedMyItemForSwap || isSubmittingProposal}
              className="btn-primary"
              style={{ width: '100%', marginTop: 'auto' }}
            >
              {isSubmittingProposal ? 'AI Matchmaker Running...' : 'Send Swap Proposal'}
            </button>
          </div>
        )}

        {/* Tab 1.5: AI Swap Loops */}
        {activeTab === 'loops' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-glass)', background: 'var(--bg-tertiary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.1rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  AI Swap Loops <span style={{ color: 'var(--accent-purple)', fontSize: '0.65rem', background: 'var(--accent-purple-glow)', padding: '1px 6px', borderRadius: '8px', fontWeight: 'bold' }}>Beta</span>
                </h2>
                <span style={{ background: 'rgba(20,184,166,0.1)', color: 'var(--accent-teal)', fontSize: '0.65rem', padding: '3px 8px', borderRadius: '12px', fontWeight: '600' }}>
                  {findSwapLoops(nearbyItems, userInventory, 0, 0, 999999).length} Rings
                </span>
              </div>
            </div>

            <div style={{ flexGrow: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', lineHeight: '1.4' }}>
                AI analyzes local wishlists to construct circular swap loops. This resolves the double-coincidence problem!
              </p>

              {(() => {
                const discoveredLoops = findSwapLoops(nearbyItems, userInventory, 0, 0, 999999);
                if (discoveredLoops.length === 0) {
                  return (
                    <div style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--color-text-muted)', border: '1px dashed var(--border-glass)', borderRadius: '16px', marginTop: '1rem' }}>
                      <Repeat size={32} style={{ color: 'var(--color-text-muted)', marginBottom: '0.75rem', opacity: 0.6 }} />
                      <p style={{ fontSize: '0.8rem', fontWeight: 600 }}>No loops detected in range.</p>
                      <p style={{ fontSize: '0.7rem', marginTop: '4px' }}>Ensure you have items listed in your inventory and check geofence filters.</p>
                    </div>
                  );
                }

                return discoveredLoops.map((loop, index) => (
                  <div key={loop.id || index} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', border: '1px solid var(--border-glass)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--accent-teal)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        🌱 {loop.carbonOffsetKg} kg CO2 Saved
                      </span>
                      <span style={{ fontSize: '0.65rem', background: 'rgba(139, 92, 246, 0.15)', color: '#c084fc', padding: '1px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
                        3-Way Loop
                      </span>
                    </div>

                    {/* Swap Ring Steps */}
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.6rem',
                      background: 'rgba(255, 255, 255, 0.02)',
                      padding: '0.75rem',
                      borderRadius: '10px',
                      border: '1px solid rgba(255, 255, 255, 0.04)'
                    }}>
                      {loop.steps.map((step, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem' }}>
                          <span style={{ color: idx === 0 ? 'var(--accent-purple)' : 'var(--accent-indigo)', fontWeight: 'bold', width: '50px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {step.fromName === "You" ? "You" : step.fromName.split(' ')[0]}
                          </span>
                          <span style={{ color: 'var(--color-text-muted)' }}>➔</span>
                          <span style={{ color: '#e5e7eb', flexGrow: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {step.itemTitle}
                          </span>
                          <span style={{ color: 'var(--color-text-muted)' }}>➔</span>
                          <span style={{ color: 'var(--accent-teal)', fontWeight: 'bold', width: '50px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {step.toName === "You" ? "You" : step.toName.split(' ')[0]}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* AI Coach Insights */}
                    <div style={{
                      background: 'rgba(139, 92, 246, 0.04)',
                      borderLeft: '3px solid var(--accent-purple)',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      fontSize: '0.7rem',
                      lineHeight: '1.4'
                    }}>
                      <div style={{ color: '#a78bfa', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                        <Sparkles size={11} style={{ color: '#a78bfa' }} /> AI Loop Coach Insights
                      </div>
                      <p style={{ color: 'var(--color-text-secondary)' }}>{loop.aiSuggestedAdjustment}</p>
                    </div>

                    <button
                      onClick={() => {
                        if (onInitiateLoopProposal) {
                          onInitiateLoopProposal(loop);
                          setActiveTab('deals');
                        }
                      }}
                      className="btn-primary"
                      style={{ width: '100%', fontSize: '0.72rem', padding: '6px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                      <Repeat size={13} /> Initiate Loop Exchange
                    </button>
                  </div>
                ));
              })()}
            </div>
          </div>
        )}

        {/* Tab 1: Discover Feed */}
        {activeTab === 'feed' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-glass)', background: 'var(--bg-tertiary)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '1.2rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  BarterLocal <span style={{ color: 'var(--accent-purple)', fontSize: '0.8rem' }}>Coimbatore</span>
                </h2>
                <span style={{ background: 'rgba(20,184,166,0.1)', color: 'var(--accent-teal)', fontSize: '0.65rem', padding: '3px 8px', borderRadius: '12px', fontWeight: '600' }}>
                  {nearbyItems.length} Products Closeby
                </span>
              </div>
            </div>

            <div style={{ flexGrow: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {nearbyItems.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--color-text-muted)' }}>
                  <AlertCircle size={32} style={{ color: 'var(--accent-indigo)', marginBottom: '0.75rem' }} />
                  <p style={{ fontSize: '0.85rem', fontWeight: 600 }}>No items inside this geofence.</p>
                  <p style={{ fontSize: '0.75rem', marginTop: '4px' }}>Increase the Geofence Range in the DevCenter to scan wider Coimbatore.</p>
                </div>
              ) : (
                nearbyItems.map(item => (
                  <div key={item.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <span style={{
                        background: 'rgba(255,255,255,0.05)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontSize: '0.6rem',
                        color: 'var(--color-text-secondary)'
                      }}>{item.category}</span>
                      
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                          <MapPin size={10} /> {item.distance} km
                        </span>
                      </div>
                    </div>

                    <h4 style={{ fontSize: '0.85rem', color: '#fff' }}>{item.title}</h4>
                    <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {item.description}
                    </p>
                    {item.meetupAddress && (
                      <p style={{ fontSize: '0.65rem', color: '#2dd4bf', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                        📍 {item.meetupAddress.split('(')[0].split(',')[0]}
                      </p>
                    )}

                    <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-amber)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '3px' }}>
                        <Sparkles size={11} style={{ color: 'var(--accent-purple)' }} /> AI Valuation: ${item.estimatedValue}
                      </span>
                      <button 
                        onClick={() => setProposingSwapFor(item)}
                        style={{
                          background: 'var(--gradient-brand)',
                          color: '#fff',
                          border: 'none',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '0.7rem',
                          fontWeight: 'bold',
                          cursor: 'pointer'
                        }}
                      >
                        Trade Item
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Add Listing (AI scan) */}
        {activeTab === 'add' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', padding: '1rem' }}>
            <h2 style={{ fontSize: '1.1rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
              Create Barter Listing
            </h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
              Describe what you want to trade. AI calculates fair exchange value based on market metrics.
            </p>

            {!valuationResult ? (
              <form onSubmit={handleAIScan} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="label">Item Title</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    placeholder="e.g. Mechanical Engineering Handbook"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div>
                    <label className="label">Category</label>
                    <select
                      className="input-field"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as any)}
                    >
                      <option value="Textbooks">Textbooks</option>
                      <option value="Tools">Tools</option>
                      <option value="Electronics">Electronics</option>
                      <option value="Services">Services</option>
                      <option value="Bicycles">Bicycles</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Condition</label>
                    <select
                      className="input-field"
                      value={newCondition}
                      onChange={(e) => setNewCondition(e.target.value as any)}
                    >
                      <option value="Brand New">Brand New</option>
                      <option value="Like New">Like New</option>
                      <option value="Good">Good</option>
                      <option value="Fair">Fair</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="label">Swap Target (Category you want in return)</label>
                  <select
                    className="input-field"
                    value={newWantsCategory}
                    onChange={(e) => setNewWantsCategory(e.target.value as any)}
                  >
                    <option value="Textbooks">Textbooks & Notes</option>
                    <option value="Tools">Hardware & Tools</option>
                    <option value="Electronics">Electronics & Appliances</option>
                    <option value="Services">Peer Services & Mentorship</option>
                    <option value="Bicycles">Bicycles & Sports Gear</option>
                    <option value="Other">Other / Miscellaneous</option>
                  </select>
                </div>

                <div>
                  <label className="label">Item Description</label>
                  <textarea
                    required
                    className="input-field"
                    rows={4}
                    placeholder="Provide details about condition, usage, and any other trading specifics..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    style={{ resize: 'none' }}
                  ></textarea>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div>
                    <label className="label">Contact Phone</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. +91 98765 43210"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      style={{ fontSize: '0.8rem' }}
                    />
                  </div>
                  <div>
                    <label className="label">Meetup Landmark</label>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="e.g. Prozone Mall gate"
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      style={{ fontSize: '0.8rem' }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isValuing}
                  className="btn-primary"
                  style={{ width: '100%', marginTop: '10px' }}
                >
                  {isValuing ? (
                    <>
                      <Sparkles className="animate-pulse" size={16} /> AI Scanning & Valuing...
                    </>
                  ) : (
                    <>
                      <Sparkles size={16} /> Scan Listing with AI
                    </>
                  )}
                </button>
              </form>
            ) : (
              // AI Valuation Screen Review
              <div className="glass-panel animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', border: '1px solid rgba(139, 92, 246, 0.4)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ fontSize: '0.9rem', color: 'var(--accent-purple)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Sparkles size={14} /> AI Analysis Complete
                  </h3>
                  <button
                    onClick={() => setValuationResult(null)}
                    style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}
                  >
                    Edit Form
                  </button>
                </div>

                <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                  <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--color-text-secondary)' }}>Recommended Value</div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--accent-amber)', fontFamily: 'var(--font-display)' }}>
                    ${valuationResult.estimatedValue}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>Barter points equivalence</div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <span className="label">Evaluation Details</span>
                  <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', lineHeight: '1.4' }}>
                    {valuationResult.explanation}
                  </p>
                </div>

                <div>
                  <span className="label">Suggested Tag Classifications</span>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
                    {valuationResult.suggestedTags.map((t: string) => (
                      <span key={t} style={{ fontSize: '0.65rem', background: 'var(--bg-tertiary)', padding: '2px 8px', borderRadius: '6px', color: '#c084fc' }}>
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleFinalizeListing}
                  className="btn-primary"
                  style={{ width: '100%', marginTop: '10px' }}
                >
                  Publish Barter Listing
                </button>
              </div>
            )}

            {/* List current inventory */}
            <div style={{ marginTop: '2rem' }}>
              <span className="label">Your Listed Barter Items ({userInventory.length})</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '8px' }}>
                {userInventory.length === 0 ? (
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textAlign: 'center', padding: '1rem', border: '1px dashed var(--border-glass)', borderRadius: '10px' }}>
                    You haven't listed any items yet.
                  </div>
                ) : (
                  userInventory.map(item => (
                    <div key={item.id} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem' }}>
                      <div>
                        <div style={{ fontSize: '0.8rem', color: '#fff', fontWeight: 600 }}>{item.title}</div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>{item.category} • {item.condition}</div>
                      </div>
                      <span style={{ color: 'var(--accent-amber)', fontSize: '0.8rem', fontWeight: 'bold' }}>
                        ${item.estimatedValue}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Swaps Dashboard */}
        {activeTab === 'deals' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-glass)', background: 'var(--bg-tertiary)' }}>
              <h2 style={{ fontSize: '1.1rem', color: '#fff' }}>Your Active Swaps</h2>
            </div>

            <div style={{ flexGrow: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {proposals.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                  <ArrowLeftRight size={32} style={{ color: 'var(--color-text-muted)', marginBottom: '0.75rem' }} />
                  <p style={{ fontSize: '0.8rem' }}>No active barter proposals.</p>
                  <p style={{ fontSize: '0.7rem', marginTop: '4px' }}>Explore items nearby and click "Trade Item" to suggest an exchange.</p>
                </div>
              ) : (
                proposals.map(prop => (
                  <div 
                    key={prop.id} 
                    onClick={() => {
                      setSelectedProposalId(prop.id);
                      setActiveTab('chat');
                    }}
                    className="glass-card" 
                    style={{ 
                      cursor: 'pointer',
                      borderLeft: '4px solid var(--accent-purple)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#fff' }}>
                        Swap with {prop.receiverName}
                      </span>
                      <span style={{
                        background: prop.status === 'pending' ? 'rgba(245,158,11,0.1)' : 'rgba(20,184,166,0.1)',
                        color: prop.status === 'pending' ? 'var(--accent-amber)' : 'var(--accent-teal)',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        fontSize: '0.65rem',
                        fontWeight: 600
                      }}>
                        {prop.status}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      <div>Receiver gets: <strong>{prop.receiverItemId}</strong> (Physics Textbook)</div>
                      <div>Sender gets: <strong>{prop.senderItemId}</strong></div>
                    </div>

                    <div style={{ fontSize: '0.65rem', color: 'var(--accent-purple)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                      <Sparkles size={11} /> AI negotiation guidance waiting in chat
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Chat Panel */}
        {activeTab === 'chat' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            {/* Chat header */}
            <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-glass)', background: 'var(--bg-tertiary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '0.9rem', color: '#fff' }}>
                  {activeProposal ? `Chat with ${activeProposal.receiverName}` : "Select a Swap"}
                </h3>
                <span style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>
                  Active negotiation
                </span>
              </div>

              {activeProposal && (
                <button
                  onClick={() => triggerAINegotiationCoach(activeProposal)}
                  className="btn-secondary"
                  style={{
                    padding: '4px 8px',
                    fontSize: '0.7rem',
                    color: 'var(--accent-purple)',
                    borderColor: 'var(--accent-purple-glow)',
                    background: 'rgba(139, 92, 246, 0.05)',
                  }}
                  title="Ask AI to evaluate this negotiation"
                >
                  <Sparkles size={11} /> AI Swaps Advice
                </button>
              )}
            </div>

            {/* Chat messages */}
            {activeProposal ? (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
                {(() => {
                  const item = nearbyItems.find(i => i.title === activeProposal.receiverItemId) || 
                               nearbyItems.find(i => i.ownerName === activeProposal.receiverName) || 
                               nearbyItems[0];
                               
                  const meetup = item?.meetupAddress || "Saravanampatti Safe Swap Zone, Coimbatore";
                  const phone = item?.contactPhone || "+91 98765 43210";
                  const email = item?.contactEmail || `${activeProposal.receiverName.toLowerCase().replace(' ', '')}@gmail.com`;
                  
                  return (
                    <div style={{ 
                      background: 'rgba(20, 184, 166, 0.12)', 
                      borderBottom: '1px solid rgba(20, 184, 166, 0.25)', 
                      padding: '8px 12px',
                      fontSize: '0.7rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                      zIndex: 10
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 'bold', color: 'var(--accent-teal)' }}>📍 Swap Meetup Landmark:</span>
                        <span style={{ fontSize: '0.62rem', color: 'var(--color-text-secondary)', background: 'rgba(20,184,166,0.15)', padding: '1px 5px', borderRadius: '4px' }}>Coimbatore</span>
                      </div>
                      <div style={{ color: '#e5e7eb', fontWeight: 500, lineHeight: 1.2 }}>
                        {meetup}
                      </div>
                      <div style={{ display: 'flex', gap: '10px', marginTop: '2px', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '4px', fontSize: '0.65rem' }}>
                        <span>📞 Phone: <a href={`tel:${phone}`} style={{ color: '#2dd4bf', textDecoration: 'none', fontWeight: 'bold' }}>{phone}</a></span>
                        <span>✉️ Email: <a href={`mailto:${email}`} style={{ color: '#2dd4bf', textDecoration: 'none' }}>{email}</a></span>
                      </div>
                    </div>
                  );
                })()}
                <div className="chat-messages">
                  {activeProposal.chatHistory.map((msg, i) => {
                    const isAI = msg.sender === 'ai';
                    const isSystem = msg.sender === 'system';

                    if (isSystem) {
                      return (
                        <div key={i} style={{ textAlign: 'center', margin: '8px 0', fontSize: '0.65rem', color: 'var(--color-text-muted)', width: '100%' }}>
                          {msg.message}
                        </div>
                      );
                    }

                    return (
                      <div key={i} className={`chat-bubble ${msg.sender}`} style={{ display: 'flex', flexDirection: 'column' }}>
                        {msg.sender === 'peer' && activeProposal.isLoopDeal && (
                          <span style={{ fontSize: '0.62rem', color: 'var(--accent-teal)', fontWeight: 'bold', marginBottom: '2px', display: 'block' }}>
                            {msg.senderName || activeProposal.receiverName.split(' & ')[0]}
                          </span>
                        )}
                        <div style={{ display: 'flex', gap: '4px', alignItems: 'flex-start' }}>
                          {isAI && <Sparkles size={12} style={{ color: 'var(--accent-purple)', flexShrink: 0, marginTop: '2px' }} />}
                          <div>{msg.message}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Chat input form */}
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatInput.trim()) return;
                    onSendMessage(activeProposal.id, chatInput, 'user');
                    setChatInput('');
                  }}
                  style={{ padding: '0.75rem', borderTop: '1px solid var(--border-glass)', display: 'flex', gap: '0.5rem', background: 'var(--bg-tertiary)' }}
                >
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Ask peer, negotiate swaps..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    style={{ fontSize: '0.8rem', padding: '0.5rem 0.75rem' }}
                  />
                  <button type="submit" className="btn-primary" style={{ padding: '0.5rem', borderRadius: '10px' }}>
                    <Send size={14} />
                  </button>
                </form>
              </div>
            ) : (
              <div style={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                <div>
                  <MessageSquare size={32} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                  <p style={{ fontSize: '0.8rem' }}>Select a deal in the Swaps tab to start chatting.</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Phone Navigation Bar */}
      <div className="phone-nav-bar">
        <button className={`nav-item ${activeTab === 'feed' ? 'active' : ''}`} onClick={() => setActiveTab('feed')}>
          <Compass size={18} />
          <span>Explore</span>
        </button>
        <button className={`nav-item ${activeTab === 'add' ? 'active' : ''}`} onClick={() => setActiveTab('add')}>
          <PlusCircle size={18} />
          <span>List</span>
        </button>
        <button className={`nav-item ${activeTab === 'loops' ? 'active' : ''}`} onClick={() => setActiveTab('loops')}>
          <Repeat size={18} />
          <span>Loops</span>
        </button>
        <button className={`nav-item ${activeTab === 'deals' ? 'active' : ''}`} onClick={() => setActiveTab('deals')}>
          <ArrowLeftRight size={18} />
          <span>Swaps</span>
        </button>
        <button className={`nav-item ${activeTab === 'chat' ? 'active' : ''}`} onClick={() => setActiveTab('chat')}>
          <MessageSquare size={18} />
          <span>Chat</span>
        </button>
      </div>
    </div>
  );
};
