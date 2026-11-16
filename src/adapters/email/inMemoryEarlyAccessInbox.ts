import type { EarlyAccessRequest } from "@/core/domain/earlyAccess";
import type { EarlyAccessInbox } from "@/core/ports/earlyAccessInbox";

/** The inbox for tests: keeps each request once, by its id. */
export class InMemoryEarlyAccessInbox implements EarlyAccessInbox {
  private readonly byId = new Map<string, EarlyAccessRequest>();

  async deliver(request: EarlyAccessRequest): Promise<void> {
    if (!this.byId.has(request.requestId)) this.byId.set(request.requestId, request);
  }

  get delivered(): EarlyAccessRequest[] {
    return [...this.byId.values()];
  }
}
