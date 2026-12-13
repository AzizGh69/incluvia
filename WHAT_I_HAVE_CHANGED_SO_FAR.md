# What I have changed so far

Branch `user/accessibility-quick-fixes`. The details are in [CONTEXT.md](CONTEXT.md), sections 4.1 and 4.2.

## Run it

```
py run.py
```

Docker Desktop must be started. The script applies the new migrations. To also load the new sample reviews (they show the alerts and the visitors' scores), run `py run.py --reset` once.

| App | Address | Login and password |
| --- | --- | --- |
| User app | http://localhost:5180 | `user` |
| Admin | http://localhost:5174 | `admin` |
| Business | http://localhost:5182 | `business` |
| Landing page | http://localhost:5183 | |

## User app

- **Look:** new logo, new assistant character, soft pastel purple instead of blue, dark mode, and a calm mode for people who see poorly (strong edges, larger text, no transparency).
- **First visit:** three short optional questions (needs, types of places, region). The answers stay on the device.
- **Map:** pins by type of place, a tick when a place is verified, search, filters and three map styles.
- **Two labels only:** *Vérifié* (visited by our team or a partner association) and *Référencé* (listed, not assessed yet).
- **Places:** a summary beside the map, with "Voir plus" and some reviews, then the full profile. Each part says who it comes from: our visit, the business or visitors. A tick, half circle or cross replaces the words "Suitable" and "Not suitable".

## Assistant

- It is a bar at the bottom of the map and can be moved to the side. It has no box: the blurred map shows behind the messages and fades into lavender at the bottom. The side version has the same look and uses the full height: its round button hides while it is open.
- The places it recommends are shown on the left (on the right in Arabic).
- It answers everyday questions even when the AI service is not available: greetings, what "Vérifié" means, how to write a review, the address or toilets of a place, how many restaurants in a town.
- Writing a message needs an account. The ready questions do not.
- **Chat history:** with an account, the last 60 messages are kept on the device and come back at the next visit. They can be erased under "Confidentialité et microphone".

## Scores and reviews

- **Score from visitors:** a review can now say whether the place was accessible for mobility, vision and hearing (yes, partly, no). This gives a score out of 10 **for each need**, from at least 3 different people, over the last year. One person counts once.
- It is separate from the score of our visit and from the stars. One person's answers are never shown, only the total.
- **Problems in the comments:** when at least 2 people report the same problem, the profile says so ("Toilettes, 3 personnes").

## Quality alerts for the admin

- New page **Alertes qualité**. Every review is read in French, Arabic, English and Tunisian.
- It finds serious incidents, repeated problems and unusual drops in ratings.
- Each alert has a priority, the reason and the reviews behind it. The admin can examine it, write to the business, ask for a new visit, close it or dismiss it.
- It uses word lists and statistics, not an AI service. It can miss an unusual wording, so a person always decides.

## Needs expressed, for the admin

- New page **Besoins exprimés**: what people ask the assistant. It shows the most frequent needs, subjects, types of places, regions and languages, then the latest messages.
- Messages are saved **without the name, account or position**, because they can mention a disability. Emails, phone numbers and the name a person gives are masked. They are deleted after a year.
- The chat says so, and a switch lets the person refuse. The switch is on by default: to confirm before a real launch.
- The ready questions are answered on the device, so they are not counted.

## Backend

- Migrations `0004` (alerts), `0005` (accessibility answers in the reviews) and `0006` (messages to the assistant).
- New routes under `/api/admin/alerts` and `/api/admin/chats`. `GET /api/establishments/{id}` adds `verified_by` and `accessibility_feedback`.

## Not done yet

- **Google Maps rating:** not shown. It needs a Google Places key and the Google identifier of each real place.
- **"Accessibility Excellence":** left out for now, as decided.
- The answers of the real AI were not tested on this branch, because no AI key is set on my computer.

## Before merging into main

`main` now has its own migration `0004` (`0004_three_needs`). Mine must be renumbered after it (`0005` to `0007`), and about 30 files were changed on both sides.
