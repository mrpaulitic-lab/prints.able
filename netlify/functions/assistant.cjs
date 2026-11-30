const { supabaseAdmin, getUserFromToken } = require("./_shared.cjs");
const { openai } = require("./lib/ai-client.cjs");

const DAILY_LIMIT = 30;

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }
  const user = await getUserFromToken(event.headers.authorization || event.headers.Authorization);
  if (!user) return { statusCode: 401, body: JSON.stringify({ error: "Please sign in first." }) };

  let body;
  try { body = JSON.parse(event.body || "{}"); } catch { body = {}; }
  const history = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
  if (history.length === 0) {
    return { statusCode: 400, body: JSON.stringify({ error: "No message provided." }) };
  }

  // Daily limit, so nobody can run up your AI bill with the helper.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await supabaseAdmin
    .from("usage_log")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("kind", "assistant")
    .gte("created_at", since);

  if (countError) {
    console.error(countError);
    return { statusCode: 500, body: JSON.stringify({ error: "The helper is unavailable right now. Try again shortly." }) };
  }
  if ((count || 0) >= DAILY_LIMIT) {
    return {
      statusCode: 429,
      body: JSON.stringify({ error: `You've reached today's limit of ${DAILY_LIMIT} helper messages. It resets within 24 hours.` }),
    };
  }
  await supabaseAdmin.from("usage_log").insert([{ user_id: user.id, kind: "assistant" }]);

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are the in-app helper for Printsable, a tool that turns a business idea into an AI-generated " +
            "merch brand, designs, and real draft products on Printify (a print-on-demand service), plus a " +
            "public storefront page, a product-ideas tool that suggests items from Printify's real catalog, " +
            "and a community area. Printify products are created as drafts — tell users to find them in their " +
            "Printify account under My Products > Drafts, and that publishing to a Printify Pop-Up Store (free, " +
            "in their Printify dashboard) is how they get a real Buy link. Products can have several print " +
            "areas (front, back, sleeves), and users choose what goes in each one. Help users understand " +
            "errors, pick compatible products, and use the app. Keep answers short, plain, and specific. " +
            "If asked something outside Printsable's scope, say so honestly. You cannot take actions yourself " +
            "— only explain and guide.",
        },
        ...history.map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: String(m.content || "").slice(0, 1000),
        })),
      ],
      max_tokens: 400,
    });
    const reply = completion.choices[0]?.message?.content || "Sorry, I couldn't come up with an answer.";
    return { statusCode: 200, body: JSON.stringify({ reply }) };
  } catch (err) {
    console.error("Assistant failed:", err);
    return { statusCode: 500, body: JSON.stringify({ error: "The assistant is having trouble right now. Try again shortly." }) };
  }
};
