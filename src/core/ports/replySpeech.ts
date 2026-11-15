/**
 * Spoken audio for a reply's text: an address the phone can play. Implemented by the caching
 * decorator over a TextToSpeech vendor (docs/05 §6). Throws on failure; the turn then answers with
 * `audioUrl: null` and the card still shows.
 */
export interface ReplySpeech {
  speak(text: string): Promise<{ url: string; cached: boolean }>;
}
