export interface BarterItem {
  id: string;
  title: string;
  description: string;
  category: 'Textbooks' | 'Tools' | 'Electronics' | 'Bicycles' | 'Services' | 'Other';
  condition: 'Brand New' | 'Like New' | 'Good' | 'Fair';
  estimatedValue: number; // in mock currency/value points (roughly equivalent to USD)
  ownerName: string;
  ownerId: string;
  lat: number;
  lng: number;
  locationName: string;
  tags: string[];
  imageUrl?: string;
  createdAt?: string;
  contactPhone?: string;
  contactEmail?: string;
  meetupAddress?: string;
  wantsCategory?: 'Textbooks' | 'Tools' | 'Electronics' | 'Bicycles' | 'Services' | 'Other';
}

export interface TradeProposal {
  id: string;
  senderId: string;
  senderName: string;
  senderItemId: string;
  receiverId: string;
  receiverName: string;
  receiverItemId: string;
  status: 'pending' | 'accepted' | 'declined' | 'negotiating' | 'completed';
  aiValuationSummary?: string;
  aiSuggestedAdjustment?: string;
  chatHistory: {
    sender: 'user' | 'peer' | 'system' | 'ai';
    senderName?: string;
    message: string;
    timestamp: string;
  }[];
  isLoopDeal?: boolean;
  loopChain?: { ownerName: string; itemTitle: string; givesTo: string }[];
}

export interface LocationPreset {
  name: string;
  lat: number;
  lng: number;
  description: string;
}

export const COIMBATORE_LOCATIONS: LocationPreset[] = [
  {
    name: "Saravanampatti Hub",
    lat: 11.0797,
    lng: 76.9997,
    description: "Residential & IT corridor. High concentration of textbooks, engineering notes, and student gear."
  },
  {
    name: "Peelamedu Tech Park",
    lat: 11.0264,
    lng: 77.0105,
    description: "College campus area & software hub. High trade activity for electronics and gadgets."
  },
  {
    name: "Gandhipuram Market",
    lat: 11.0183,
    lng: 76.9682,
    description: "Commercial center. Abundance of tools, appliances, and retail barter goods."
  },
  {
    name: "Ramanathapuram Area",
    lat: 10.9984,
    lng: 76.9856,
    description: "Active family neighborhood. Great for household items, hobby equipment, and sports goods."
  }
];

export const INITIAL_ITEMS: BarterItem[] = [
  // Saravanampatti items
  {
    id: "item-1",
    title: "Engineering Physics Textbook",
    description: "Syllabus book, hardly used, clean pages. Useful for first-year engineering students.",
    category: "Textbooks",
    condition: "Like New",
    estimatedValue: 20,
    ownerName: "Abhi Kumar",
    ownerId: "user-abhi",
    lat: 11.0815,
    lng: 76.9980,
    locationName: "Saravanampatti",
    tags: ["education", "engineering", "physics", "first-year"],
    imageUrl: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=500&auto=format&fit=crop&q=60",
    contactPhone: "+91 98765 43210",
    contactEmail: "abhi.kumar@gmail.com",
    meetupAddress: "Prozone Mall food court (safe trade zone), Sathy Road, Saravanampatti, Coimbatore",
    wantsCategory: "Electronics"
  },
  {
    id: "item-2",
    title: "Heavy Duty Power Drill",
    description: "Bosch Professional drill, 650W. Comes with drill bits. Works perfectly.",
    category: "Tools",
    condition: "Good",
    estimatedValue: 65,
    ownerName: "Dinesh Raj",
    ownerId: "user-dinesh",
    lat: 11.0780,
    lng: 77.0015,
    locationName: "Saravanampatti",
    tags: ["diy", "hardware", "power tools", "drill"],
    imageUrl: "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=500&auto=format&fit=crop&q=60",
    contactPhone: "+91 87654 32109",
    contactEmail: "dinesh.raj@yahoo.com",
    meetupAddress: "Opposite KG SEZ IT Park security booth, Saravanampatti, Coimbatore",
    wantsCategory: "Services"
  },
  {
    id: "item-3",
    title: "Vivid 24-inch Computer Monitor",
    description: "Full HD 1080p IPS monitor. HDMI & DisplayPort input. Great secondary screen.",
    category: "Electronics",
    condition: "Good",
    estimatedValue: 80,
    ownerName: "Sneha Sen",
    ownerId: "user-sneha",
    lat: 11.0830,
    lng: 77.0040,
    locationName: "Saravanampatti",
    tags: ["setup", "workstation", "screen", "monitor"],
    imageUrl: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500&auto=format&fit=crop&q=60",
    contactPhone: "+91 76543 21098",
    contactEmail: "snehasen@outlook.com",
    meetupAddress: "Cafeteria area, KG SEZ Tech Park, Saravanampatti, Coimbatore",
    wantsCategory: "Services"
  },
  {
    id: "item-4",
    title: "1-on-1 React Coding Mentorship",
    description: "Offering 2 hours of live debugging, state management or code review session. I am a Senior Frontend Dev.",
    category: "Services",
    condition: "Brand New",
    estimatedValue: 50,
    ownerName: "Rohan Das",
    ownerId: "user-rohan",
    lat: 11.0760,
    lng: 76.9970,
    locationName: "Saravanampatti",
    tags: ["programming", "react", "coaching", "development"],
    imageUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=500&auto=format&fit=crop&q=60",
    contactPhone: "+91 65432 10987",
    contactEmail: "rohan.das@codes.dev",
    meetupAddress: "KG SEZ Food Court, Saravanampatti, Coimbatore",
    wantsCategory: "Textbooks"
  },

  // Peelamedu items
  {
    id: "item-5",
    title: "Mechanical Keyboard (Cherry MX Blue)",
    description: "Redragon Kumara keyboard. Clicky mechanical switches. Red LED backlight.",
    category: "Electronics",
    condition: "Like New",
    estimatedValue: 40,
    ownerName: "Karthik Raja",
    ownerId: "user-karthik",
    lat: 11.0280,
    lng: 77.0090,
    locationName: "Peelamedu",
    tags: ["keyboard", "gaming", "typing", "accessory"],
    imageUrl: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=500&auto=format&fit=crop&q=60",
    contactPhone: "+91 94432 54321",
    contactEmail: "karthik.raja@student.in",
    meetupAddress: "PSG Tech Canteen Gate, Peelamedu, Coimbatore",
    wantsCategory: "Textbooks"
  },
  {
    id: "item-6",
    title: "Road Bicycle (18 Speed)",
    description: "Decathlon Riverside cycle, medium frame. Needs minor brake adjustment but rides smoothly.",
    category: "Bicycles",
    condition: "Fair",
    estimatedValue: 110,
    ownerName: "Ananya Nair",
    ownerId: "user-ananya",
    lat: 11.0240,
    lng: 77.0130,
    locationName: "Peelamedu",
    tags: ["cycle", "fitness", "outdoor", "commute"],
    imageUrl: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=500&auto=format&fit=crop&q=60",
    contactPhone: "+91 95543 65432",
    contactEmail: "ananya.nair@gmail.com",
    meetupAddress: "Decathlon Peelamedu main entrance security, Peelamedu, Coimbatore",
    wantsCategory: "Tools"
  },
  
  // Gandhipuram items
  {
    id: "item-7",
    title: "Electric Rice Cooker 1.8L",
    description: "Prestige rice cooker with keep warm function. Ideal for students or small families.",
    category: "Electronics",
    condition: "Good",
    estimatedValue: 30,
    ownerName: "Vikram Seth",
    ownerId: "user-vikram",
    lat: 11.0195,
    lng: 76.9670,
    locationName: "Gandhipuram",
    tags: ["kitchen", "cooking", "hostel", "appliance"],
    imageUrl: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=500&auto=format&fit=crop&q=60",
    contactPhone: "+91 96654 76543",
    contactEmail: "vikramseth@gmail.com",
    meetupAddress: "GP Signal Police booth / Outpost, Gandhipuram, Coimbatore",
    wantsCategory: "Other"
  },
  {
    id: "item-8",
    title: "Adjustable Dumbbells Set (20kg)",
    description: "Chrome weights with threaded bars. Can configure into various weights. Perfect home gym set.",
    category: "Other",
    condition: "Like New",
    estimatedValue: 55,
    ownerName: "Pradeep Raj",
    ownerId: "user-pradeep",
    lat: 11.0165,
    lng: 76.9710,
    locationName: "Gandhipuram",
    tags: ["fitness", "gym", "workout", "weights"],
    imageUrl: "https://images.unsplash.com/photo-1638536532686-d610adfc8e5c?w=500&auto=format&fit=crop&q=60",
    contactPhone: "+91 97765 87654",
    contactEmail: "pradeep.gym@gmail.com",
    meetupAddress: "Gandhipuram Central Bus Stand inquiry booth, Gandhipuram, Coimbatore",
    wantsCategory: "Bicycles"
  }
];

export const INITIAL_PROPOSALS: TradeProposal[] = [
  {
    id: "prop-1",
    senderId: "me-user",
    senderName: "You",
    senderItemId: "my-item-1", // Suppose we have a listed item
    receiverId: "user-abhi",
    receiverName: "Abhi Kumar",
    receiverItemId: "item-1", // Engineering Physics Textbook
    status: "pending",
    aiValuationSummary: "Equal match. High geographic overlap (0.2km distance) increases likelihood of successful exchange.",
    aiSuggestedAdjustment: "No compensation required. Direct trade is fair.",
    chatHistory: [
      {
        sender: "system",
        message: "Trade proposal initiated.",
        timestamp: "2026-07-15T15:30:00Z"
      },
      {
        sender: "user",
        message: "Hey Abhi, noticed you had the physics book. Would you trade it for my programming notes?",
        timestamp: "2026-07-15T15:31:00Z"
      },
      {
        sender: "ai",
        message: "🤖 AI Assistant: Both items are estimated around $20. Geolocation is extremely close (200 meters), making this a highly optimal zero-carbon swap!",
        timestamp: "2026-07-15T15:31:15Z"
      }
    ]
  }
];
