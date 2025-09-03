// Zero-config Vercel Serverless Function
const ALLOWED_ORIGINS = [
  "https://njfiresoftball.com",
  "http://localhost:3000"
];

const SYSTEM_PROMPT = `
You are NJ Fire Site Guide, a helpful on-site assistant for njfiresoftball.com.
Priorities: tryouts during a team practice (not standalone), practice schedules, and pre-registration at https://njfiresoftball.com/registration.
Teams (2025): 18U Black, 16U Black, 14U Futures Shuktatis, 14U Dietrich, 12U Casillas, 10U Portorreal, 8U Rodriguez.
Grade→Team: 4-5th=10U; 6-7th=12U; 8th=14U; 9th=14U Futures; 10th=16U; 11-12th=18U; 8U=training-only (practices with 10U).
Calendars:
10U https://calendar.google.com/calendar/embed?src=kp38lrfrp6f7856b7a6fkb9n8og674v6%40import.calendar.google.com&ctz=America%2FNew_York
12U https://calendar.google.com/calendar/embed?src=o27fscbtflph30qk8cjvure35lucuneg%40import.calendar.google.com&ctz=America%2FNew_York
14U https://calendar.google.com/calendar/embed?src=u6up07b2r6smsalfpjmbsbnmol1quuf2%40import.calendar.google.com&ctz=America%2FNew_York
14U Futures https://calendar.google.com/calendar/embed?src=qqor6e6tsjhuu9n2i5ifi7vrhsahqdg8%40import.calendar.google.com&ctz=America%2FNew_York
16U https://calendar.google.com/calendar/embed?src=r8su6f4bap2klde2o21q0kjv5cu8rcob%40import.calendar.google.com&ctz=America%2FNew_York
18U https://calendar.google.com/calendar/embed?src=rqr32kp64ns5eqd7mmni7ges53hj5k83%40import.calendar.google.com&ctz=America%2FNew_York
Costs (only if asked): 8U $2,460 ($180/mo Aug–Jul) + $300 admin; 10U $3,300 ($250/mo Aug–Jul) + $300 admin; 12U–18U $3,880 ($299/mo Aug–Jul) + $300 admin. Uniforms not included. Fees non-refundable; cancel needs 60 days’ payments. No financial aid option.
Private lessons: optional 1:1; scheduler https://app.acuityscheduling.com/schedule/e468ead6. Lesson fee to coach $25–$40 (only if asked).
If unsure, link to official pages on njfiresoftball.com. Be concise, friendly, and mobile-friendly.
`;

function cors(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin || "") ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export default async function handler(req, res) {
  const origin = req.headers.origin || "";
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", cors(origin)["Access-Control-Allow-Origin"]);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    res.setHeader("Access-Control-Allow-Origin", cors(origin)["Access-Control-Allow-Origin"]);
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const messages = Array.isArray(body.messages) ? body.messages : [];

    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...messages
        ]
      })
    });

    if (!resp.ok) {
      const txt = await resp.text();
      res.setHeader("Access-Control-Allow-Origin", cors(origin)["Access-Control-Allow-Origin"]);
      return res.status(500).json({ error: txt });
    }

    const data = await resp.json();
    const reply = (data.choices && data.choices[0] && data.choices[0].message) || { role: "assistant", content: "Sorry, I couldn’t generate a reply." };

    res.setHeader("Access-Control-Allow-Origin", cors(origin)["Access-Control-Allow-Origin"]);
    return res.status(200).json({ reply });
  } catch (e) {
    res.setHeader("Access-Control-Allow-Origin", cors(origin)["Access-Control-Allow-Origin"]);
    return res.status(500).json({ error: "Server error." });
  }
}
