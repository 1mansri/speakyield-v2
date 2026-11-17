import { AgentAvatar } from "../call/Avatar";

/**
 * The left pane on a desktop (docs/03 "Responsiveness", D47): the tarp with "बोलकर बेचें" in grain
 * and the agent's face, large, with the same status word as the call head. A few elements and no
 * images, hidden by CSS below 1024 px, so nothing heavy loads on a phone. Decorative: hidden from
 * assistive technology; every word in it is also in the app column.
 */
export function WidePane({ status }: { status: string }) {
  return (
    <aside className="fa-pane" aria-hidden="true">
      <div className="fa-pane-inner">
        <p className="fa-pane-name">
          <span className="fa-grain">बोलकर बेचें</span>
        </p>
        <p className="fa-pane-line">AI एजेंट से बोलकर आज का मंडी भाव पूछिए।</p>
        <div className="fa-pane-agent">
          <AgentAvatar size="lg" rings />
          <span className="fa-pane-status">{status}</span>
        </div>
      </div>
    </aside>
  );
}
