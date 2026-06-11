// ─── Your Gemini API Key ───────────────────────────────────────────────────
const RAW_API_KEY = "Add key here";
// CRITICAL FIX: Force removal of any hidden trailing spaces or newline \n characters (%0A)
const API_KEY = RAW_API_KEY.trim();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GENERATE_MESSAGE') {
    generateMessages(message.profile)
      .then(result => sendResponse(result))
      .catch(err => sendResponse({ error: err.message }));

    return true; // Keeps the message channel open for async response
  }
});

async function generateMessages(profile) {
  const prompt = `
    You are helping write LinkedIn connection request messages.
    
    Here is the person's profile:
    - Name: ${profile.name}
    - Headline: ${profile.headline}
    - Location: ${profile.location}
    - About: ${profile.about}
    - Recent Post: ${profile.recentPost}
    
    Write exactly 3 short LinkedIn connection request messages.
    
    Rules:
    - Each message must be under 300 characters
    - Each message must sound human, warm, and genuine
    - Do NOT use generic phrases like "I came across your profile"
    - Message 1: Professional tone
    - Message 2: Casual and friendly tone
    - Message 3: Reference their job title and company specifically.
  `;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 500,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              messages: {
                type: "ARRAY",
                items: { type: "STRING" }
              }
            },
            required: ["messages"]
          }
        }
      })
    }
  );

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'Gemini API call failed');
  }

  const data = await response.json();
  const rawText = data.candidates[0].content.parts[0].text;
  
  const parsed = JSON.parse(rawText.trim());
  return { messages: parsed.messages };
}