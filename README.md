# Quizcarpet

A practice quiz for the 2025 U.S. naturalization civics test. All 128 questions at every level. Every right answer weaves a knot in the carpet. No account, no tracking, no build step.

| Level | How you answer |
| --- | --- |
| Easy | Pick from 3 choices |
| Medium | Pick from 5 choices |
| Hard | Type the answer |

Take all 128 (your place is saved in the browser) or a random 20. The pass mark is 60%, same as the real test.

## Run it

Open `index.html`, or serve the folder with VS Code Live Server.

## Deploy

Import the repo in Vercel, choose "Other" as the framework, leave the build command empty, and deploy.

## Files

- `questions.js`: the 128 questions, accepted answers and wrong choices
- `officials.js`: Speaker, President, Vice President and Chief Justice
- `matcher.js`: checks typed answers on Hard
- `app.js`, `styles.css`, `index.html`: the app

## Keep it current

Four answers change with elections and appointments. Check them at https://www.uscis.gov/citizenship/testupdates and edit `officials.js`. The House elects a Speaker on January 3, 2027, so update question 30 after that vote.

Four more depend on where you live (senator, representative, governor, state capital). The app points to where to check, and you mark yourself.

## Source

Questions and accepted answers: USCIS form M-1778 (09/25). Wrong choices were written for this quiz. Not affiliated with USCIS or the U.S. government.

Font: Rubik, SIL Open Font License (`FONT-LICENSE.txt`).

by WiredHash
