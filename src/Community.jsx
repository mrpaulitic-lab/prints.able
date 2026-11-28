import React, { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { StoreGallery, TestimonialList } from "./CommunityParts";

const COOLDOWN_MS = 30000;
const RESERVED_WORDS = ["printsable", "admin", "moderator", "support", "staff"];

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function starsText(n) {
  return "★".repeat(n) + "☆".repeat(5 - n);
}

function NamePrompt({ userId, onSaved }) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    const name = draft.trim();
    if (name.length < 2 || name.length > 30) {
      setError("Use 2–30 characters.");
      return;
    }
    if (RESERVED_WORDS.some((w) => name.toLowerCase().includes(w))) {
      setError("Please choose a name that doesn't look like official Printsable staff.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase.from("profiles").update({ display_name: name }).eq("id", userId);
    setBusy(false);
    if (updateError) {
      setError("Could not save that name. Try again.");
      return;
    }
    onSaved(name);
  }

  return (
    <div className="pb2-card" style={{ borderColor: "var(--accent2)" }}>
      <div className="pb2-section-label">Choose a display name</div>
      <p className="pb2-hint" style={{ marginTop: 0 }}>
        This is the name shown on your posts and testimonials — never your email address.
      </p>
      <input
        className="pb2-input"
        maxLength={30}
        placeholder="e.g. Maya from Ohio"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      {error && <div className="pb2-error">{error}</div>}
      <button className="pb2-btn" style={{ marginTop: 12 }} disabled={busy} onClick={save}>
        {busy ? "Saving…" : "Save name"}
      </button>
    </div>
  );
}

function MyStoresPanel({ session, onChanged }) {
  const [sites, setSites] = useState([]);
  const [brandNames, setBrandNames] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  async function load() {
    const { data: siteData } = await supabase.from("sites").select("*").eq("user_id", session.user.id);
    const list = siteData || [];
    setSites(list);
    const ids = list.map((s) => s.brand_id);
    if (ids.length > 0) {
      const { data: brandData } = await supabase.from("brands").select("id, brand_name").in("id", ids);
      const map = {};
      (brandData || []).forEach((b) => { map[b.id] = b.brand_name; });
      setBrandNames(map);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggle(site) {
    setBusyId(site.id);
    await supabase.from("sites").update({ show_in_gallery: !site.show_in_gallery }).eq("id", site.id);
    await load();
    setBusyId(null);
    onChanged();
  }

  return (
    <div className="pb2-card" style={{ marginTop: 24 }}>
      <div className="pb2-section-label">Your stores</div>
      <p className="pb2-hint" style={{ marginTop: 0 }}>
        Featuring a store shows its name, tagline, and main design in the public gallery. It's off unless you turn it on, and you can remove it any time.
      </p>
      {loading ? (
        <p className="pb2-hint">Loading…</p>
      ) : sites.length === 0 ? (
        <p className="pb2-hint">You haven't published a store yet. Publish one from My Brands first.</p>
      ) : (
        sites.map((site) => (
          <div
            key={site.id}
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "10px 0", borderTop: "1px solid var(--panel-border)" }}
          >
            <div>
              <strong style={{ fontSize: 14 }}>{brandNames[site.brand_id] || "Your store"}</strong>
              <div className="pb2-hint" style={{ marginTop: 2 }}>
                {site.published
                  ? site.show_in_gallery ? "Featured in the gallery" : "Published, not in the gallery"
                  : "Not published yet — publish it in My Brands first"}
              </div>
            </div>
            {site.published && (
              <button className="pb2-btn pb2-btn-ghost" style={{ fontSize: 12, padding: "7px 12px" }} disabled={busyId === site.id} onClick={() => toggle(site)}>
                {busyId === site.id ? "…" : site.show_in_gallery ? "Remove from gallery" : "Show in gallery"}
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
}

function GallerySection({ session }) {
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <>
      <StoreGallery refreshKey={refreshKey} />
      <MyStoresPanel session={session} onChanged={() => setRefreshKey((k) => k + 1)} />
    </>
  );
}

function TestimonialsSection({ session, displayName, profileLoaded, onNameSaved }) {
  const userId = session.user.id;
  const [mine, setMine] = useState([]);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  async function loadMine() {
    const { data } = await supabase
      .from("testimonials").select("*").eq("user_id", userId).order("created_at", { ascending: false });
    setMine(data || []);
  }

  useEffect(() => {
    loadMine();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const text = body.trim();
    if (text.length < 10) {
      setError("Please write at least a sentence or two (10+ characters).");
      return;
    }
    setBusy(true);
    const { error: insertError } = await supabase.from("testimonials").insert([{
      user_id: userId,
      author_name: displayName,
      rating,
      body: text,
      status: "pending",
    }]);
    setBusy(false);
    if (insertError) {
      setError("Could not submit that. Try again.");
      return;
    }
    setBody("");
    setNotice("Thank you! Your testimonial will appear after a quick review.");
    loadMine();
  }

  async function remove(id) {
    if (!confirm("Delete this testimonial?")) return;
    await supabase.from("testimonials").delete().eq("id", id);
    loadMine();
    setRefreshKey((k) => k + 1);
  }

  const statusText = { pending: "Awaiting review", approved: "Published", rejected: "Not published" };

  return (
    <>
      <TestimonialList refreshKey={refreshKey} />

      {profileLoaded && !displayName ? (
        <NamePrompt userId={userId} onSaved={onNameSaved} />
      ) : (
        <form onSubmit={submit} className="pb2-card">
          <div className="pb2-section-label">Share your experience</div>
          <p className="pb2-hint" style={{ marginTop: 0 }}>
            Please only share your own, honest experience. Testimonials are reviewed before they appear.
          </p>

          <label className="pb2-label">Your rating</label>
          <select className="pb2-select" value={rating} onChange={(e) => setRating(parseInt(e.target.value, 10))}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{starsText(n)} ({n} of 5)</option>
            ))}
          </select>

          <label className="pb2-label">Your testimonial</label>
          <textarea
            className="pb2-input"
            maxLength={600}
            placeholder="What did you build, and how did Printsable help?"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <p className="pb2-hint">Shown as "{displayName}". {body.length}/600</p>

          {error && <div className="pb2-error">{error}</div>}
          {notice && <div className="pb2-hint" style={{ color: "var(--green)" }}>{notice}</div>}
          <button className="pb2-btn" type="submit" disabled={busy} style={{ marginTop: 12 }}>
            {busy ? "Submitting…" : "Submit testimonial"}
          </button>
        </form>
      )}

      {mine.length > 0 && (
        <div className="pb2-card">
          <div className="pb2-section-label">Your submissions</div>
          {mine.map((t) => (
            <div key={t.id} style={{ padding: "10px 0", borderTop: "1px solid var(--panel-border)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <span style={{ color: "#FDE68A", letterSpacing: 2, fontSize: 13 }}>{starsText(t.rating)}</span>
                <span className="pb2-hint" style={{ margin: 0 }}>{statusText[t.status] || t.status}</span>
              </div>
              <p style={{ fontSize: 13, margin: "6px 0", whiteSpace: "pre-wrap" }}>{t.body}</p>
              <button className="pb2-btn pb2-btn-ghost" style={{ fontSize: 11, padding: "4px 10px" }} onClick={() => remove(t.id)}>
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function ForumSection({ session, displayName, profileLoaded, onNameSaved }) {
  const userId = session.user.id;
  const [view, setView] = useState("list");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePost, setActivePost] = useState(null);
  const [replies, setReplies] = useState([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastPostAt, setLastPostAt] = useState(0);

  useEffect(() => {
    loadPosts();
  }, []);

  async function loadPosts() {
    setLoading(true);
    const { data } = await supabase
      .from("forum_posts").select("*").order("created_at", { ascending: false }).limit(30);
    setPosts(data || []);
    setLoading(false);
  }

  async function loadReplies(postId) {
    const { data } = await supabase
      .from("forum_replies").select("*").eq("post_id", postId).order("created_at", { ascending: true });
    setReplies(data || []);
  }

  async function openPost(post) {
    setActivePost(post);
    setReplies([]);
    setReplyBody("");
    setError("");
    setNotice("");
    setView("thread");
    loadReplies(post.id);
  }

  function cooldownLeft() {
    return Math.ceil(Math.max(0, COOLDOWN_MS - (Date.now() - lastPostAt)) / 1000);
  }

  async function createPost(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const left = cooldownLeft();
    if (left > 0) {
      setError(`Please wait ${left}s before posting again.`);
      return;
    }
    const t = title.trim();
    const b = body.trim();
    if (t.length < 3 || b.length < 3) {
      setError("Add a title and some text.");
      return;
    }
    setBusy(true);
    const { error: insertError } = await supabase.from("forum_posts").insert([{
      user_id: userId, author_name: displayName, title: t, body: b,
    }]);
    setBusy(false);
    if (insertError) {
      setError("Could not post that. Try again.");
      return;
    }
    setLastPostAt(Date.now());
    setTitle("");
    setBody("");
    setView("list");
    loadPosts();
  }

  async function createReply(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const left = cooldownLeft();
    if (left > 0) {
      setError(`Please wait ${left}s before posting again.`);
      return;
    }
    const b = replyBody.trim();
    if (b.length < 1) {
      setError("Write something first.");
      return;
    }
    setBusy(true);
    const { error: insertError } = await supabase.from("forum_replies").insert([{
      post_id: activePost.id, user_id: userId, author_name: displayName, body: b,
    }]);
    setBusy(false);
    if (insertError) {
      setError("Could not post that reply. Try again.");
      return;
    }
    setLastPostAt(Date.now());
    setReplyBody("");
    loadReplies(activePost.id);
  }

  async function deletePost(id) {
    if (!confirm("Delete this post and its replies?")) return;
    await supabase.from("forum_posts").delete().eq("id", id);
    setView("list");
    setActivePost(null);
    loadPosts();
  }

  async function deleteReply(id) {
    if (!confirm("Delete this reply?")) return;
    await supabase.from("forum_replies").delete().eq("id", id);
    loadReplies(activePost.id);
  }

  async function reportItem(kind, id) {
    const reason = window.prompt("Briefly, what's wrong? (optional)");
    if (reason === null) return;
    const row = { user_id: userId, reason: reason.trim().slice(0, 300) || null };
    if (kind === "post") row.post_id = id;
    else row.reply_id = id;
    const { error: reportError } = await supabase.from("forum_reports").insert([row]);
    if (reportError) {
      setNotice(reportError.code === "23505" ? "You've already reported this." : "Could not send that report. Try again.");
      return;
    }
    setNotice("Thanks — your report was sent.");
  }

  if (view === "new") {
    return (
      <div>
        <button className="pb2-btn pb2-btn-ghost" style={{ marginBottom: 14 }} onClick={() => setView("list")}>← All posts</button>
        {profileLoaded && !displayName ? (
          <NamePrompt userId={userId} onSaved={onNameSaved} />
        ) : (
          <form onSubmit={createPost} className="pb2-card">
            <div className="pb2-section-label">New post</div>
            <label className="pb2-label">Title</label>
            <input className="pb2-input" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
            <label className="pb2-label">What's on your mind?</label>
            <textarea className="pb2-input" maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
            <p className="pb2-hint">Posting as "{displayName}". Please don't share personal information.</p>
            {error && <div className="pb2-error">{error}</div>}
            <button className="pb2-btn" type="submit" disabled={busy} style={{ marginTop: 12 }}>
              {busy ? "Posting…" : "Post"}
            </button>
          </form>
        )}
      </div>
    );
  }

  if (view === "thread" && activePost) {
    return (
      <div>
        <button className="pb2-btn pb2-btn-ghost" style={{ marginBottom: 14 }} onClick={() => { setView("list"); loadPosts(); }}>← All posts</button>
        {notice && <div className="pb2-hint" style={{ color: "var(--green)", marginBottom: 10 }}>{notice}</div>}

        <div className="pb2-card">
          <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", margin: "0 0 6px" }}>{activePost.title}</h3>
          <div className="pb2-hint" style={{ marginTop: 0 }}>
            {activePost.author_name} · {formatDate(activePost.created_at)}
            {activePost.hidden && " · hidden by moderation"}
          </div>
          <p style={{ fontSize: 14, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{activePost.body}</p>
          {activePost.user_id === userId ? (
            <button className="pb2-btn pb2-btn-ghost" style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => deletePost(activePost.id)}>Delete</button>
          ) : (
            <button className="pb2-btn pb2-btn-ghost" style={{ fontSize: 11, padding: "5px 10px" }} onClick={() => reportItem("post", activePost.id)}>Report</button>
          )}
        </div>

        <div className="pb2-section-label">{replies.length} repl{replies.length === 1 ? "y" : "ies"}</div>
        {replies.map((r) => (
          <div key={r.id} className="pb2-card" style={{ padding: 16, marginBottom: 12 }}>
            <div className="pb2-hint" style={{ marginTop: 0 }}>
              {r.author_name} · {formatDate(r.created_at)}
              {r.hidden && " · hidden by moderation"}
            </div>
            <p style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap", margin: "6px 0" }}>{r.body}</p>
            {r.user_id === userId ? (
              <button className="pb2-btn pb2-btn-ghost" style={{ fontSize: 11, padding: "4px 10px" }} onClick={() => deleteReply(r.id)}>Delete</button>
            ) : (
              <button className="pb2-btn pb2-btn-ghost" style={{ fontSize: 11, padding: "4px 10px" }} onClick={() => reportItem("reply", r.id)}>Report</button>
            )}
          </div>
        ))}

        {profileLoaded && !displayName ? (
          <NamePrompt userId={userId} onSaved={onNameSaved} />
        ) : (
          <form onSubmit={createReply} className="pb2-card">
            <label className="pb2-label">Your reply</label>
            <textarea className="pb2-input" maxLength={1000} value={replyBody} onChange={(e) => setReplyBody(e.target.value)} />
            {error && <div className="pb2-error">{error}</div>}
            <button className="pb2-btn" type="submit" disabled={busy} style={{ marginTop: 12 }}>
              {busy ? "Posting…" : "Reply"}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <div className="pb2-section-label" style={{ marginBottom: 0 }}>Community forum</div>
        <button className="pb2-btn" style={{ fontSize: 13, padding: "9px 16px" }} onClick={() => { setError(""); setView("new"); }}>+ New post</button>
      </div>
      <p className="pb2-hint" style={{ marginTop: 0, marginBottom: 14 }}>
        Be kind, don't share personal information, and no spam. Posts are plain text. Members can report posts; reported posts are reviewed and may be removed.
      </p>

      {loading ? (
        <p className="pb2-hint">Loading posts…</p>
      ) : posts.length === 0 ? (
        <div className="pb2-card">
          <p className="pb2-hint" style={{ margin: 0 }}>No posts yet — start the first conversation.</p>
        </div>
      ) : (
        posts.map((p) => (
          <button
            key={p.id}
            onClick={() => openPost(p)}
            className="pb2-card"
            style={{ display: "block", width: "100%", textAlign: "left", cursor: "pointer", padding: 16, marginBottom: 12, color: "var(--ink)", font: "inherit" }}
          >
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, fontSize: 16 }}>{p.title}</div>
            <div className="pb2-hint" style={{ marginTop: 2 }}>{p.author_name} · {formatDate(p.created_at)}</div>
            <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 6 }}>
              {p.body.length > 140 ? `${p.body.slice(0, 140)}…` : p.body}
            </div>
          </button>
        ))
      )}
    </div>
  );
}

export default function Community({ session }) {
  const userId = session.user.id;
  const [section, setSection] = useState("gallery");
  const [displayName, setDisplayName] = useState("");
  const [profileLoaded, setProfileLoaded] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const { data } = await supabase.from("profiles").select("display_name").eq("id", userId).single();
      setDisplayName(data?.display_name || "");
      setProfileLoaded(true);
    }
    loadProfile();
  }, [userId]);

  const sections = [
    ["gallery", "Gallery"],
    ["testimonials", "Testimonials"],
    ["forum", "Forum"],
  ];

  return (
    <div>
      <div className="pb2-nav" style={{ marginBottom: 20 }}>
        {sections.map(([key, label]) => (
          <button
            key={key}
            className={`pb2-nav-link ${section === key ? "active" : ""}`}
            onClick={() => setSection(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {section === "gallery" && <GallerySection session={session} />}
      {section === "testimonials" && (
        <TestimonialsSection session={session} displayName={displayName} profileLoaded={profileLoaded} onNameSaved={setDisplayName} />
      )}
      {section === "forum" && (
        <ForumSection session={session} displayName={displayName} profileLoaded={profileLoaded} onNameSaved={setDisplayName} />
      )}
    </div>
  );
}
