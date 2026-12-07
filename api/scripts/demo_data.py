"""Fictional leads and conversations for the demo business, so the dashboard has something to show.

Times are "minutes ago", turned into real times when the seed runs. All names and numbers are made up.
"""

import random

# (name, phone, source, stage, score, first reply s, minutes since last activity, qualification)
FEATURED_LEADS = [
    (
        "Rohan Mehta",
        "+919876504410",
        "Meta Lead Ad",
        "visit_booked",
        "hot",
        14,
        4,
        {
            "budget": "₹85L – 1Cr",
            "location": "Baner, Pune",
            "config": "3 BHK",
            "timeline": "Within 3 months",
            "purpose": "Self use",
        },
    ),
    (
        "Priya Nair",
        "+919776502281",
        "Portal email",
        "negotiation",
        "hot",
        22,
        12,
        {
            "budget": "₹1.2Cr",
            "location": "Wakad, Pune",
            "config": "3 BHK",
            "timeline": "Immediate",
            "purpose": "Self use",
        },
    ),
    (
        "Imran Shaikh",
        "+919912307302",
        "Website form",
        "qualified",
        "warm",
        9,
        38,
        {
            "budget": "₹60L",
            "location": "Hinjewadi, Pune",
            "config": "2 BHK",
            "timeline": "6 months",
            "purpose": "Investment",
        },
    ),
    (
        "Sneha Kulkarni",
        "+919034501187",
        "Portal email",
        "new",
        "warm",
        31,
        60,
        {"location": "Kharadi, Pune", "config": "2 BHK"},
    ),
    ("Vikram Singh", "+919855600093", "Meta Lead Ad", "new", "cold", 11, 120, {"budget": "Not shared"}),
    (
        "Ananya Iyer",
        "+919612305520",
        "Referral",
        "won",
        "hot",
        17,
        1500,
        {
            "budget": "₹95L",
            "location": "Balewadi, Pune",
            "config": "3 BHK",
            "timeline": "Immediate",
            "purpose": "Self use",
        },
    ),
    (
        "Karan Malhotra",
        "+918823406614",
        "Website chat",
        "qualified",
        "warm",
        6,
        1700,
        {
            "budget": "₹70L",
            "location": "Aundh, Pune",
            "config": "2 BHK",
            "timeline": "3–6 months",
            "purpose": "Self use",
        },
    ),
    (
        "Deepa Joshi",
        "+919345604478",
        "Meta Lead Ad",
        "lost",
        "cold",
        19,
        2900,
        {"budget": "₹40L", "location": "Baner, Pune", "config": "1 BHK", "purpose": "Investment"},
    ),
    (
        "Arjun Reddy",
        "+919123403307",
        "Portal email",
        "visit_booked",
        "warm",
        27,
        3000,
        {
            "budget": "₹1Cr",
            "location": "Wakad, Pune",
            "config": "3 BHK",
            "timeline": "6 months",
            "purpose": "Self use",
        },
    ),
]

# phone of the lead -> (channel, language, status, [(minutes ago, role, agent, text, citations)])
CONVERSATIONS = {
    "+919876504410": (
        "whatsapp",
        "hinglish",
        "ai_handling",
        [
            (8, "customer", None, "Hi, Baner wale project ka 3BHK ka price kya hai?", None),
            (
                8,
                "agent",
                "support",
                "Namaste Rohan ji! Skyline Residency, Baner mein 3 BHK (1,240 sq ft) ₹92L se start hota hai, "
                "all-inclusive. Possession Dec 2027 hai aur project RERA registered hai.",
                [
                    {
                        "docName": "Skyline Residency price sheet.pdf",
                        "snippet": "3 BHK · 1,240 sq ft · ₹92,00,000",
                    },
                    {"docName": "RERA & possession FAQ", "snippet": "Possession: December 2027"},
                ],
            ),
            (6, "customer", None, "Budget 85L–1Cr hai. Weekend pe dekh sakte hain?", None),
            (
                6,
                "agent",
                "scheduler",
                "Bilkul! Saturday ko 11 AM ya 4 PM slot free hai. Kaunsa time theek rahega?",
                None,
            ),
            (4, "customer", None, "11 AM", None),
            (
                4,
                "agent",
                "scheduler",
                "Done! Saturday 11 AM site visit confirmed ✅ Anil ji aapko site par milenge. Location pin bhej raha hoon.",
                None,
            ),
        ],
    ),
    "+919776502281": (
        "whatsapp",
        "en",
        "needs_human",
        [
            (
                16,
                "customer",
                None,
                "Loved the Wakad flat. Is there any flexibility on the 1.2Cr price?",
                None,
            ),
            (
                16,
                "agent",
                "sales",
                "Glad you liked it, Priya! Pricing changes need approval from our team. Let me check what's possible "
                "and get back to you shortly.",
                None,
            ),
            (12, "customer", None, "Can you do 1.15 if I book this week?", None),
            (12, "system", None, "Discount request sent for approval (₹5L, 4.2%).", None),
        ],
    ),
    "+919912307302": (
        "whatsapp",
        "hi",
        "ai_handling",
        [
            (41, "customer", None, "हिंजेवाड़ी में 2BHK इन्वेस्टमेंट के लिए देख रहा हूँ।", None),
            (41, "agent", "sales", "ज़रूर इमरान जी! आपका बजट लगभग कितना है, और आप कब तक खरीदना चाहते हैं?", None),
            (38, "customer", None, "60 लाख, 6 महीने में। किराये का अनुमानित रिटर्न कितना होगा?", None),
        ],
    ),
    "+919034501187": (
        "email",
        "en",
        "ai_handling",
        [
            (61, "customer", None, "Interested in 2 BHK options in Kharadi. Please share details.", None),
            (
                60,
                "agent",
                "support",
                "Hi Sneha, sharing the Kharadi 2 BHK brochure and floor plans. What budget range are you considering?",
                [{"docName": "Kharadi Heights brochure.pdf", "snippet": "2 BHK · 890–960 sq ft · from ₹68L"}],
            ),
        ],
    ),
    "+919855600093": (
        "whatsapp",
        "hinglish",
        "ai_handling",
        [
            (120, "customer", None, "Ad dekha tha. Abhi bas explore kar raha hoon", None),
            (
                120,
                "agent",
                "sales",
                "Koi baat nahi! Jab time ho tab batana 🙂 Kya main aapko new launches ka weekly update bhej sakta hoon?",
                None,
            ),
        ],
    ),
}

_FIRST = [
    "Aarav",
    "Neha",
    "Rahul",
    "Pooja",
    "Siddharth",
    "Kavya",
    "Aditya",
    "Ishita",
    "Manish",
    "Ritu",
    "Nikhil",
    "Shreya",
    "Varun",
    "Meera",
    "Gaurav",
    "Tanvi",
    "Harsh",
    "Divya",
    "Yash",
    "Anjali",
]
_LAST = ["Patil", "Deshpande", "Gupta", "Kapoor", "Menon", "Rao", "Chopra", "Bhatt", "Pawar", "Saxena"]
_SOURCES = ["Meta Lead Ad", "Meta Lead Ad", "Portal email", "Website form", "Website chat", "Referral"]
_AREAS = ["Baner", "Wakad", "Hinjewadi", "Kharadi", "Aundh", "Balewadi", "Viman Nagar"]
# Roughly what a healthy real-estate funnel looks like after a month.
_STAGES = (
    ["new"] * 14 + ["qualified"] * 9 + ["visit_booked"] * 4 + ["negotiation"] * 2 + ["won"] + ["lost"] * 6
)


def background_leads(count: int = 60, seed: int = 7) -> list[dict]:
    """Extra leads spread over the last 30 days, so charts and funnel have a realistic shape."""
    rng = random.Random(seed)
    leads = []
    for i in range(count):
        stage = rng.choice(_STAGES)
        leads.append(
            {
                "name": f"{rng.choice(_FIRST)} {rng.choice(_LAST)}",
                "phone": f"+9170000{i:05d}",
                "source": rng.choice(_SOURCES),
                "stage": stage,
                "score": rng.choice(["cold", "warm"] if stage in ("new", "lost") else ["warm", "hot"]),
                "first_reply_seconds": rng.randint(5, 45),
                # More leads recently: ad spend went up mid-month.
                "minutes_ago": int(rng.triangular(30, 30 * 24 * 60, 3 * 24 * 60)),
                "qualification": {"location": f"{rng.choice(_AREAS)}, Pune"} if stage != "new" else {},
            }
        )
    return leads
