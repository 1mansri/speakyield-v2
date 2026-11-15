import { serve } from "inngest/next";
import { container } from "@/composition/container";

// Inngest's endpoint (not versioned: vendor webhook). The SDK verifies the signing key.
// Inngest recommends a maxDuration on Vercel; the refresh reads a slow government API.
export const maxDuration = 300;

const { inngest, functions } = container.jobs();

export const { GET, POST, PUT } = serve({ client: inngest, functions });
