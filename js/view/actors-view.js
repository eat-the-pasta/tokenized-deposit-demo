import { els } from "../elements.js";
import { state } from "../state.js";

export function renderActors() {
  const render = (id, visual) => {
    const actor = els.stage.querySelector(`[data-actor="${id}"]`);
    if (!actor) return;
    actor.className =
      `actor actor-${id}` +
      `${visual.state === "active" ? " active" : ""}` +
      `${visual.state === "dim" ? " dim" : ""}`;
    const status = actor.querySelector(".actor-status");
    status.className = `actor-status${visual.verdict ? ` ${visual.verdict}` : ""}`;
    status.textContent = visual.status;
  };
  render("dynamic", state.dynamicActor);
  render("bank", state.bankActor);
}
