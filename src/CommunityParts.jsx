import React, { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

function stars(n) {
  return "★".repeat(n) + "☆".repeat(5 - n);
}

// Public gallery of stores whose owners chose to be featured.
export function StoreGallery({ refreshKey = 0, hideWhenEmpty = false }) {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const { data: sites } = await supabase
          .from("sites")
          .select("*")
          .eq("published", true)
          .eq("show_in_gallery", true)
          .order("created_at", { ascending: false })
          .limit(24);

        const list = sites || [];
        if (list.length === 0) {
          if (!cancelled) setStores([]);
          return;
        }

        const ids = list.map((s) => s.brand_id);
        const { data: brands } = await supabase
          .from("brands").select("id, brand_name, tagline").in("id", ids);

        // Skip older designs stored as embedded image data — they're huge
        // and would make the gallery slow to load.
        const { data: designs } = await supabase
          .from("designs")
          .select("brand_id, image_url, created_at")
          .in("brand_id", ids)
          .not("image_url", "like", "data:%")
          .order("created_at", { ascending: true });

        const brandMap = {};
        (brands || []).forEach((b) => { brandMap[b.id] = b; });
        const imageMap = {};
        (designs || []).forEach((d) => { if (!imageMap[d.brand_id]) imageMap[d.brand_id] = d.image_url; });

        const result = list
          .filter((s) => brandMap[s.brand_id])
          .map((s) => ({
            slug: s.slug,
            name: brandMap[s.brand_id].brand_name,
            tagline: brandMap[s.brand_id].tagline,
            image: imageMap[s.brand_id] || null,
          }));

        if (!cancelled) setStores(result);
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [refreshKey]);

  if (loading) return hideWhenEmpty ? null : <p className="pb2-hint">Loading the gallery…</p>;

  if (stores.length === 0) {
    return hideWhenEmpty ? null : (
      <div className="pb2-card">
        <p className="pb2-hint" style={{ margin: 0 }}>
          No stores are featured yet. Publish your store and turn on "Show in gallery" below to be the first.
        </p>
      </div>
    );
  }

  return (
    <div style={{ marginTop: hideWhenEmpty ? 32 : 0 }}>
      <div className="pb2-section-label">Store gallery</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 14 }}>
        {stores.map((s) => (
          <a
            key={s.slug}
            href={`/b/${s.slug}`}
            target="_blank"
            rel="noreferrer"
            className="pb2-card"
            style={{ padding: 12, textDecoration: "none", color: "inherit", display: "block", marginBottom: 0 }}
          >
            {s.image ? (
              <img
                src={s.image}
                alt={s.name}
                loading="lazy"
                style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 10, border: "1px solid var(--panel-border)" }}
              />
            ) : (
              <div style={{ width: "100%", aspectRatio: "1", borderRadius: 10, background: "rgba(255,255,255,0.04)" }} />
            )}
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600, marginTop: 10 }}>{s.name}</div>
            {s.tagline && <div className="pb2-hint" style={{ marginTop: 2 }}>{s.tagline}</div>}
          </a>
        ))}
      </div>
    </div>
  );
}

// Approved testimonials only. Nothing is shown until you approve it.
export function TestimonialList({ refreshKey = 0, hideWhenEmpty = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const { data } = await supabase
          .from("testimonials")
          .select("*")
          .eq("status", "approved")
          .order("created_at", { ascending: false })
          .limit(20);
        if (!cancelled) setItems(data || []);
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [refreshKey]);

  if (loading) return hideWhenEmpty ? null : <p className="pb2-hint">Loading testimonials…</p>;

  if (items.length === 0) {
    return hideWhenEmpty ? null : (
      <div className="pb2-card">
        <p className="pb2-hint" style={{ margin: 0 }}>
          No testimonials yet. Once you've tried Printsable, share your experience below — it'll appear after a quick review.
        </p>
      </div>
    );
  }

  return (
    <div style={{ marginTop: hideWhenEmpty ? 32 : 0 }}>
      <div className="pb2-section-label">What members say</div>
      {items.map((t) => (
        <div key={t.id} className="pb2-card" style={{ padding: 18, marginBottom: 14 }}>
          <div style={{ color: "#FDE68A", letterSpacing: 2, fontSize: 14 }}>{stars(t.rating)}</div>
          <p style={{ fontSize: 14, lineHeight: 1.7, margin: "8px 0", whiteSpace: "pre-wrap" }}>{t.body}</p>
          <div className="pb2-hint">
            — {t.author_name} · {new Date(t.created_at).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
          </div>
        </div>
      ))}
    </div>
  );
}
