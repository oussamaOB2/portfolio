"use client";

import { useState } from "react";
import { site } from "@/data/portfolio";

const STEPS = [
  {
    title: "It starts with a tap.",
    text: "CastiRo7ek: a Flutter app for talents and three Next.js portals for entry recruiters, full recruiters and admins, on .NET 10 and PostgreSQL.",
    proof: "Flutter · Next.js · .NET 10 · PostgreSQL",
  },
  {
    title: "One gateway, many services.",
    text: "AutoHub routes each request through a Spring Cloud Gateway to the service that owns it — Users, Vehicles, Listings, Garage, Appointments, Orders or Payments.",
    proof: "30 Postman requests · 53 assertions, 0 failures",
  },
  {
    title: "Six layers to an answer.",
    text: "SmartDocs AI at Legalyz: facade, vision, hybrid extraction, retrieval, generation and interface — with an offline fallback on every layer.",
    proof: "Facade · Vision · Extraction · Retrieval · Generation · Interface",
  },
  {
    title: "Agents ask before they act.",
    text: "I configure AI agents with MCP tools, reusable skills, AGENTS.md rules, guardrails, evals and approval gates before external actions.",
    proof: "MCP tools · skills · AGENTS.md · evals",
  },
  {
    title: "Nothing ships untested.",
    text: "Automated end-to-end checks run on desktop and mobile before a change reaches users.",
    proof: "113 automated E2E checks",
  },
];

export default function JourneyStory() {
  const [request, setRequest] = useState("");
  const [approved, setApproved] = useState(false);
  const message = `Hi Oussama, ${request.trim() || "I would like to talk about a project."}`;
  // Keep the site's WhatsApp number, replace its default text with the typed message.
  const whatsapp = `${site.whatsapp.split("?")[0]}?text=${encodeURIComponent(message)}`;

  return (
    <section id="story" className="journey-story" aria-label="How a request travels through my work">
      <a className="journey-skip" href="#work">Skip to the work ↓</a>
      {STEPS.map((step, i) => (
        <div className="journey-step" data-scene={i + 1} key={step.title}>
          <article data-journey="" data-tether="">
            <span>{i + 1} / 6</span>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
            <small>{step.proof}</small>
            {i === 3 && (
              <button
                type="button"
                data-approved={approved ? "1" : undefined}
                onClick={() => {
                  setApproved(true);
                  window.dispatchEvent(new CustomEvent("journey:approve"));
                }}
              >
                {approved ? "Approved · the gate opens" : "Approve the action"}
              </button>
            )}
          </article>
        </div>
      ))}
      <div className="journey-step" data-scene={6}>
        <article data-journey="" data-tether="">
          <span>6 / 6</span>
          <h2>Now send me yours.</h2>
          <label htmlFor="journey-request">What do you need built, or which role are you filling?</label>
          <textarea
            id="journey-request"
            rows={3}
            value={request}
            maxLength={600}
            onChange={(e) => setRequest(e.target.value)}
          />
          <div className="journey-actions">
            <a href={whatsapp} target="_blank" rel="noreferrer">
              Send on WhatsApp
            </a>
            <a href={`mailto:${site.email}?subject=${encodeURIComponent("From your portfolio")}&body=${encodeURIComponent(message)}`}>
              Send by email
            </a>
          </div>
        </article>
      </div>
    </section>
  );
}
