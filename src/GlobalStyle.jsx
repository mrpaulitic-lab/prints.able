import React from "react";

export default function GlobalStyle() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap');

      :root {
        --ink: #E9EDF8;
        --paper: #05060D;
        --panel: rgba(255,255,255,0.045);
        --panel-border: rgba(255,255,255,0.1);
        --marigold: #8B7CFF;
        --red: #7C6CF6;
        --accent2: #22D3EE;
        --green: #34D399;
        --line: rgba(255,255,255,0.1);
        --muted: #8E94AD;
      }

      * { box-sizing: border-box; }
      html, body { margin: 0; background: #05060D; }

      .pb2-app {
        position: relative;
        background:
          radial-gradient(ellipse 900px 520px at 12% -8%, rgba(124,108,246,0.30), transparent 60%),
          radial-gradient(ellipse 760px 520px at 100% 0%, rgba(34,211,238,0.16), transparent 55%),
          var(--paper);
        color: var(--ink);
        color-scheme: dark;
        font-family: 'Inter', sans-serif;
        min-height: 100vh;
        overflow-x: hidden;
      }

      /* Faint grid that fades out toward the bottom of the screen */
      .pb2-app::before {
        content: "";
        position: fixed;
        inset: 0;
        pointer-events: none;
        background-image:
          linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px);
        background-size: 44px 44px;
        -webkit-mask-image: radial-gradient(ellipse 80% 55% at 50% 0%, #000 0%, transparent 75%);
        mask-image: radial-gradient(ellipse 80% 55% at 50% 0%, #000 0%, transparent 75%);
        z-index: 0;
      }

      .pb2-wrap { position: relative; z-index: 1; max-width: 880px; margin: 0 auto; padding: 32px 20px 90px; }

      .pb2-app ::selection { background: rgba(124,108,246,0.45); }
      .pb2-app ::-webkit-scrollbar { width: 8px; height: 8px; }
      .pb2-app ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.14); border-radius: 8px; }

      .pb2-title {
        font-family: 'Space Grotesk', sans-serif;
        font-size: 40px;
        font-weight: 700;
        letter-spacing: -0.035em;
        margin: 0;
        line-height: 1;
        color: #FFFFFF;
      }
      .pb2-title span {
        background: linear-gradient(135deg, #8B7CFF 0%, #22D3EE 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
        -webkit-text-fill-color: transparent;
        filter: drop-shadow(0 0 14px rgba(99,102,241,0.45));
      }

      .pb2-card {
        position: relative;
        background: linear-gradient(180deg, rgba(255,255,255,0.065), rgba(255,255,255,0.025));
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 18px;
        padding: 24px;
        margin-bottom: 24px;
        box-shadow: 0 20px 50px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.07);
        -webkit-backdrop-filter: blur(18px);
        backdrop-filter: blur(18px);
        animation: pb2-rise 0.3s ease both;
      }

      @keyframes pb2-rise {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: none; }
      }

      .pb2-input, .pb2-select, textarea.pb2-input {
        width: 100%;
        font-family: 'Inter', sans-serif;
        font-size: 15px;
        padding: 12px 14px;
        border: 1px solid rgba(255,255,255,0.12);
        border-radius: 12px;
        background: rgba(255,255,255,0.035);
        color: var(--ink);
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }
      .pb2-input::placeholder { color: var(--muted); }
      .pb2-select option { background: #0B0D18; color: #E9EDF8; }
      textarea.pb2-input { resize: vertical; min-height: 80px; }
      .pb2-input:focus, .pb2-select:focus {
        outline: none;
        border-color: var(--accent2);
        box-shadow: 0 0 0 3px rgba(34,211,238,0.18);
      }

      .pb2-label { display: block; font-weight: 600; font-size: 13px; margin-bottom: 6px; margin-top: 14px; color: var(--ink); }
      .pb2-label:first-child { margin-top: 0; }

      .pb2-btn {
        font-family: 'Inter', sans-serif;
        font-weight: 600;
        font-size: 14px;
        letter-spacing: 0.01em;
        padding: 12px 20px;
        background: linear-gradient(135deg, #7C6CF6 0%, #5B5BF0 55%, #2BB8E6 130%);
        color: #fff;
        border: 1px solid rgba(255,255,255,0.18);
        border-radius: 12px;
        box-shadow: 0 6px 24px rgba(99,102,241,0.38), inset 0 1px 0 rgba(255,255,255,0.22);
        cursor: pointer;
        text-decoration: none;
        transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
      }
      .pb2-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 10px 30px rgba(99,102,241,0.5), inset 0 1px 0 rgba(255,255,255,0.28);
        filter: brightness(1.08);
      }
      .pb2-btn:disabled { opacity: 0.45; cursor: default; }

      .pb2-btn-ghost {
        background: rgba(255,255,255,0.05);
        color: var(--ink);
        border: 1px solid rgba(255,255,255,0.14);
        box-shadow: none;
      }
      .pb2-btn-ghost:hover:not(:disabled) {
        background: rgba(255,255,255,0.09);
        border-color: rgba(34,211,238,0.55);
        box-shadow: 0 0 18px rgba(34,211,238,0.15);
        filter: none;
      }

      .pb2-nav { display: flex; gap: 8px; margin-bottom: 28px; flex-wrap: wrap; align-items: center; }
      .pb2-nav-link {
        font-family: 'Inter', sans-serif;
        font-weight: 500;
        font-size: 13px;
        padding: 9px 16px;
        border: 1px solid rgba(255,255,255,0.12);
        border-radius: 999px;
        background: rgba(255,255,255,0.03);
        color: var(--muted);
        cursor: pointer;
        transition: color 0.15s ease, border-color 0.15s ease, background 0.15s ease;
      }
      .pb2-nav-link:hover { color: var(--ink); border-color: rgba(255,255,255,0.25); }
      .pb2-nav-link.active {
        background: linear-gradient(135deg, rgba(124,108,246,0.28), rgba(34,211,238,0.18));
        color: var(--ink);
        border-color: rgba(124,108,246,0.55);
        box-shadow: 0 0 18px rgba(124,108,246,0.25);
      }

      .pb2-error {
        background: rgba(239,68,68,0.1);
        border: 1px solid rgba(239,68,68,0.35);
        color: #FCA5A5;
        padding: 12px 14px;
        border-radius: 12px;
        font-size: 14px;
        margin-top: 14px;
      }

      .pb2-hint { font-size: 12px; color: var(--muted); margin-top: 6px; line-height: 1.5; }

      .pb2-section-label {
        font-family: 'JetBrains Mono', monospace;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.14em;
        color: var(--accent2);
        margin-bottom: 10px;
      }
      .pb2-section-label::before {
        content: "";
        display: inline-block;
        width: 14px;
        height: 1px;
        background: var(--accent2);
        vertical-align: middle;
        margin-right: 8px;
      }

      @media (max-width: 720px) { .pb2-main-grid { grid-template-columns: 1fr !important; } }

      @media (prefers-reduced-motion: reduce) {
        .pb2-card { animation: none; }
        .pb2-btn, .pb2-input, .pb2-nav-link { transition: none; }
      }
    `}</style>
  );
}
