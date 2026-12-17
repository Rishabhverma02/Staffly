// Copy for the home page. Change words here; the components only lay them out.

export const problems = [
  {
    title: "Late replies",
    text: "Enquiries that arrive at night, on weekends or during busy hours wait for hours.",
  },
  {
    title: "The same questions, again and again",
    text: "Prices, sizes, location and possession dates take up your sales team's day.",
  },
  {
    title: "Lost track of leads",
    text: "Chats spread across phones, and nobody knows who is serious or who needs a follow-up.",
  },
];

export const features = {
  replies: {
    title: "Replies in seconds, day and night",
    text: "Every new lead gets an answer at once, at 2 PM or 2 AM, on Sundays and holidays.",
  },
  languages: {
    title: "English, Hindi or Hinglish",
    text: "Staffly answers in the language the customer writes in, in a natural, friendly tone.",
  },
  knowledge: {
    title: "Answers from your own details",
    text: "It uses your projects, prices, brochures and documents, so answers match what you actually offer.",
  },
  needs: {
    title: "Understands what the buyer needs",
    text: "Asks about city, budget and purpose, then suggests the projects that fit, like a good salesperson.",
  },
  visits: {
    title: "Books site visits",
    text: "Offers open slots, confirms the visit, and adds it to your Google Calendar.",
  },
  inbox: {
    title: "One inbox for your team",
    text: "Every chat, lead and booked visit in one place. Your team can read, reply or take over any chat.",
  },
};

export const steps = [
  { title: "Connect WhatsApp", text: "Connect your business WhatsApp number through Meta's official platform." },
  { title: "Add your details", text: "Add your projects, prices, documents and visit timings." },
  { title: "Staffly replies", text: "New leads get answers, suggestions and visit bookings within seconds." },
  { title: "Your team closes", text: "Your team sees every chat, answers questions and meets buyers at the visit." },
];

export const controls = [
  {
    title: "Asks your team first",
    text: "about discounts, payments and anything it doesn't know, and tells the customer the team will get back to them.",
  },
  { title: "Take over any chat", text: "from the dashboard, whenever you want." },
  { title: "Remembers your team's answers", text: "for the rest of the conversation." },
  { title: "Honest about being AI", text: "when a customer sincerely asks." },
];

export const faqs = [
  {
    q: "Does it work with my business WhatsApp number?",
    a: "Yes. Staffly connects to your business's own number through Meta's official WhatsApp Business Platform, so customers see your business name.",
  },
  {
    q: "What happens when a customer asks something Staffly doesn't know?",
    a: "It tells the customer the team will get back to them, and puts the question in your team's list. When your team answers, Staffly remembers it for the rest of the chat.",
  },
  {
    q: "Can it promise discounts or payment terms?",
    a: "No. Questions about discounts, payments and other commitments always go to your team. Staffly only shares what your team has decided.",
  },
  {
    q: "Will customers think they're talking to a person?",
    a: "Staffly replies with a friendly name you choose for your business. If a customer sincerely asks whether they're talking to a person, it says it's an AI assistant.",
  },
  {
    q: "Which businesses is it for?",
    a: "Staffly is built first for real estate developers and brokers. Next come other businesses that live on new leads, such as coaching institutes and interior designers.",
  },
  {
    q: "How much does it cost?",
    a: "Staffly is in early access. Contact us to try it for your business.",
  },
];

// The example chat shown in the product preview.
export const chat: { out: boolean; text: string; time: string }[] = [
  { out: false, time: "2:14 AM", text: "Hi, Indore mein 2BHK chahiye, budget around 60 lakh" },
  {
    out: true,
    time: "2:14 AM",
    text: "Namaste! 60 lakh mein Indore mein humare paas Green Valley hai, 2BHK ₹58 lakh se. Aap rehne ke liye dekh rahe hain ya investment ke liye?",
  },
  { out: false, time: "2:15 AM", text: "Rehne ke liye. Saturday ko site visit ho sakta hai?" },
  { out: true, time: "2:15 AM", text: "Bilkul! Saturday ko 11:00 AM ya 4:00 PM, kaunsa time aapke liye theek rahega?" },
  { out: false, time: "2:16 AM", text: "11 baje" },
  {
    out: true,
    time: "2:16 AM",
    text: "Done ✅ Saturday 11:00 AM, Green Valley site visit book ho gaya. Hamari team aapse wahan milegi.",
  },
];

// The example leads in the product preview's inbox.
export const leads = [
  { name: "Amit Jain", text: "Done ✅ Saturday 11:00 AM…", status: "Visit booked", tone: "green", active: true },
  { name: "Priya S.", text: "Possession kab tak milega?", status: "Replied", tone: "blue", active: false },
  { name: "Rohit Mehta", text: "Can I get 2% off this week?", status: "Asking team", tone: "amber", active: false },
  { name: "Neha Kapoor", text: "3BHK floor plan bhej do", status: "Replied", tone: "blue", active: false },
] as const;

// What the product preview shows Staffly learned about the buyer.
export const learned = [
  { label: "City", value: "Indore" },
  { label: "Looking for", value: "2BHK" },
  { label: "Budget", value: "₹60 lakh" },
  { label: "Purpose", value: "To live in" },
  { label: "Suggested", value: "Green Valley" },
];
