# Demo guide

About 6 minutes. Everything shown is fictional: say so at the start. The assistant is a script that recognises keywords, not an AI.

**Before:** run `npm run demo:admin`, open http://localhost:5174, click **Réinitialiser la démo**. Use a phone-sized window for scenes 3 to 6.

| # | Scene | Do | Say |
| --- | --- | --- | --- |
| 1 | The request | Log in as **Administration**. Open **Demande : Café Exemple Médina** | A café in Tunis says it has a ramp and a quiet room. This is a declaration, never evidence |
| 2 | The assignment | Choose **Association Exemple Accès**, click **Confier la mission**, log out | The admin chooses by region and expertise. An independent association evaluates, not the café and not us |
| 3 | The mission | Log in as **Association Exemple Accès**, open the café, **Accepter la mission**, **Commencer l’audit** | |
| 4 | The connection drops | Tick **Simuler une coupure de connexion**. Open **Assistant** (on a wide screen it is already there), type the sentence below, click **Garder**, then refresh the page | Nothing is lost: the sentence is kept on the phone |
| 5 | The cards | Untick the box, click **Envoyer maintenant**. Three criteria of the form are filled in, and the conversation links to them. On the ramp, choose **Non adapté** and confirm. Confirm the two others | The form is the visit, the assistant fills it in with cards from a fixed list. It suggests, the person decides. Progress goes from 0 to 3 out of 10 |
| 6 | The report | Fill in the seven other criteria of the form. Open the summary, **Terminer la visite et demander les scores**, tick the box, **Envoyer à l’administration**, log out | Sending publishes nothing |
| 7 | The review | Log in as **Administration**, open **Rapport : Café Exemple Médina** | The barrier is shown first, whatever the overall score. Each score lists its evidence |
| 8 | The correction | Set the mobility score to 4, click **Confirmer et publier**: refused. Give a reason, publish | A correction needs a reason, and the suggested score is kept next to the confirmed one |
| 9 | The publication | Open **Réponse de l’API publique** | The map receives the five scores and the criteria. No auditor, no message, no internal reason |

Sentence for scene 4:

> L’entrée a une rampe, mais une partie est bloquée. Le café est calme ce matin, et un employé accepte les commandes écrites.

**To save time**, skip scene 6 and open **Rapport : Restaurant Exemple Verger**, which is ready to review.

**Also worth showing**

- A contradiction: log in as **Association Exemple Signes**, open **Boutique Exemple Centrale**. Both observations stay visible after the clarification.
- An unknown: open **Salon de thé Exemple Calme** as Association Exemple Accès. The evening was never observed, so the admin asked for details.

- A reported review: log in as **Administration**, open **Avis**. One gives the address of an employee: hide it. The other is only a disagreement: keep it.

**If something goes wrong:** click **Réinitialiser la démo**. If the page stays empty, the service worker is blocked: use a normal window on `localhost`.
