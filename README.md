# Dauphine-Ey

An interactive map that helps people with disabilities and autistic people find places that suit their needs, with accessibility scores based on real visits.

**Status:** project definition. The tech stack has not been chosen. The only code so far is a prototype of the map. The first version will be a demo for a school / EY challenge, covering Tunisia.

## How it works

1. A business asks to be listed.
2. An auditor visits undercover, guided by an AI chatbot that records the details.
3. The chatbot suggests scores, and the auditor confirms them.
4. The place appears on the map, and the business receives a report explaining its score.

Each place gets an overall score out of 10, plus one for each need: mobility, autism / sensory, vision and hearing.

## Who it is for

| Role | Interface | What they can do |
| --- | --- | --- |
| User | Mobile app | Explore the map, use the chat, and review places with stars, a comment and an image |
| Admin | Admin space | Audit places with the chatbot, and manage business accounts and requests |
| Business | Business space | Request visits, read their report and reviews, and create promo codes |

Planned languages: French, Arabic, Tunisian Derja and English.

## Run the map prototype

Requires Node.js.

```
cd map
npm install
npm run dev
```

Then open http://localhost:5180.

## Project context

[CONTEXT.md](CONTEXT.md) is the reference for the whole project: features, audit criteria, decisions and open questions. Read it before starting work, and update it in every PR.
