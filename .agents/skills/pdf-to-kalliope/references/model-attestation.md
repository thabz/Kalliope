# Modeloplysninger ved korrekturattestation

Registrér den beståede, uafhængige anden korrektur, også når det præcise
modelnavn mangler. Kalliope bruger `model` som metadata om korrekturen.
Feltet må indgå i Git og har ingen betydning for Git-forfatteren.

Bed ved starten af anden korrektur revieweren oplyse model og sluttidspunkt
med tidszone i sin afsluttende rapport. Kontrollér, at rapporten dokumenterer
den fulde gennemgang og eventuel genkontrol af rettelser.

## Vælg værdien af `model`

1. Brug det præcise modelnavn, når det fremgår af reviewerens session.
2. Kendes kun modelfamilien, så brug den, fx `Claude` eller `GPT-6`.
3. Hvis modellen er ukendt eller dens navn ikke må offentliggøres, brug
   `model="unknown"`. Angiv kort årsagen i korrekturrapporten.

Gæt aldrig varianten ud fra klientnavnet, standardindstillinger eller en
liste over mulige modeller. Et manglende modelnavn kræver hverken en ny
korrektur eller udsættelse af færdigstatus. Kravene til uafhængighed,
omfang, resultat og tidspunkt gælder stadig. Brug aldrig `unknown` som
erstatning for manglende dokumentation af selve korrekturen.

## Claude Code og andre miljøer

Brug reviewerens egne sessionsoplysninger eller afsluttende rapport.
I Claude Code kan en tilgængelig sessionslog for revieweren vise
`message.model` på den relevante assistentbesked. Ved en underagent
skal opslaget gælde underagentens egen log. Hvis miljøet ikke giver
adgang til loggen, brug den bedst dokumenterede værdi ovenfor.
Kopiér aldrig sessionslogs eller interne id'er til XML eller PR.

## Codex

- Find sessions-id'et i `CODEX_THREAD_ID`, alternativt `CODEX_SESSION_ID`.
  Søg efter id'et i filnavnene under `$CODEX_HOME/sessions` og
  `$CODEX_HOME/archived_sessions`; standardroden er `~/.codex`.
- Læs de relevante `turn_context`-poster i den matchende JSONL-log.
  `payload.model` er modelnavnet; `payload.effort` eller
  `payload.reasoning_effort` angiver reasoning-niveauet. Brug postens
  tidspunkt og `payload.turn_id` til at finde den konkrete gennemgang, hvis
  modellen er ændret undervejs. Udskriv kun de nødvendige metadatafelter.
- `model` og `model_reasoning_effort` i `$CODEX_HOME/config.toml` kan bruges
  som supplerende kontrol. Konfigurationens aktuelle standardvalg dokumenterer
  ikke alene en tidligere sessions model eller et sessionsspecifikt override.
- Ved uafhængig korrektur skal oplysningerne gælde reviewerens session.
  Brug dens eget sessions-id og log, eller dokumenteret modelarv uden
  override. Producentens modelnavn må ikke uden belæg overføres til revieweren.
  Bed revieweren registrere model, reasoning-niveau og tidspunkt sammen med
  sin afsluttende rapport, mens sessionen stadig er tilgængelig.
- Hvis reviewerens sessions-id mangler, kan Codex' lokale `state_*.sqlite`
  hjælpe med at finde loggen. Åbn databasen read-only og undersøg først
  skemaet. I tabellen `threads` kan `source` identificere underagenten via
  `subagent.thread_spawn.agent_path` og `parent_thread_id`; `id` og
  `rollout_path` peger på dens session. Kontrollér derefter de relevante
  `turn_context`-poster i selve loggen.
- Hold modelnavn og reasoning-niveau adskilt: fx `gpt-6.1-sol` og `high`.
  XML-attestens `model` indeholder modelnavnet efter `docs/xml-work-format.md`;
  reasoning-niveau og grundlaget for identifikationen kan dokumenteres i
  reviewrapporten. Brug tidspunktet for den attesterede slutkontrol, ikke
  filens ændringstid, som attesttidspunkt.
  Afslutningen kan dokumenteres med tidsstemplet på en `event_msg` med
  `payload.type == "task_complete"`; kontrollér, at afslutningsrapporten
  faktisk vedrører den færdige korrektur eller genkontrol.
- Hvis det præcise navn mangler, følg rækkefølgen ovenfor.

Eksempel på afgrænset opslag; begge kommandoer læser kun lokale data:

```sh
rg --files "${CODEX_HOME:-$HOME/.codex}/sessions" \
  "${CODEX_HOME:-$HOME/.codex}/archived_sessions" \
  | rg --fixed-strings -- "${CODEX_THREAD_ID:-${CODEX_SESSION_ID:?Sessions-id mangler}}"

jq -c 'select(.type == "turn_context") | {
  timestamp, turn_id: .payload.turn_id, model: .payload.model,
  effort: (.payload.effort // .payload.reasoning_effort)
}' /sti/til/den-matchende-sessionslog.jsonl | tail -n 10
```
