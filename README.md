# CyberRakshak

CyberRakshak is an independent cybersecurity-awareness project for Indian citizens. It is not affiliated with the Government of India and does not submit complaints or act as a police service.

## Run locally

Requires Node.js 22.13 or newer. Configure a compatible AI provider in `server/.env` or the project-root `.env`, then run:

```powershell
npm install
npm run dev
```

The site runs at `http://localhost:5173`; the API listens on port 3001. `npm run dev` starts both the Vite frontend and API; `npm run dev:frontend` starts only Vite. Use `npm run start` to run the API and, in production mode, serve the built `dist` site.

### AI provider configuration

The API reads `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`, and `PORT` from `<project-root>/server/.env` first, then `<project-root>/.env` for values not already set. Existing process environment values and `server/.env` take precedence. These paths are resolved from the server entry point, not the terminal's current directory. `npm run dev` uses that port for both the API and Vite proxy (or `API_PORT` if explicitly set). After changing either `.env` file, restart `npm run dev`. The default endpoint uses the OpenAI-compatible Chat Completions API. A local OpenAI-compatible endpoint on localhost can be used without an API key. AI provider settings are server-side only; never prefix secrets with `VITE_` or commit an `.env` file.

`GET /api/health` reports safe `aiKeyPresent`, `aiBaseUrlPresent`, `aiModelPresent`, and `aiConfigured` booleans without returning credentials; they indicate configuration presence, not whether the provider will accept the key. Without a configured provider, the API reports `AI_NOT_CONFIGURED` and the UI shows setup guidance; it does not substitute canned chatbot responses. The configured provider receives the user’s submitted text after server-side redaction. Avoid pasting sensitive information. URL analysis strips credentials, query parameters, and fragments, inspects the URL string only, and never opens or fetches the submitted URL.

## Analysis and agents

The API routes chat, SMS/message, URL, call-transcript, and incident-summary requests through a central orchestrator and seven focused specialist agents. Responses combine agent assessments and recommendations. Risk levels are AI-generated assessments, not verified findings; fixed official-resource links are provided separately and are not checked for live availability.

## Privacy and saved reports

- Anonymous use does not require an account.
- Ordinary chat history remains in browser memory only and is not sent as conversation history on later requests.
- Analysis text is redacted on the server before it is sent to the configured AI provider.
- Reports are not persisted until the user checks the consent box and selects a save destination.
- “Save in this browser” stores the sanitized summary in local browser storage. Clearing that browser storage removes those reports.
- Optional accounts store only explicitly consented, sanitized reports in the local SQLite database under `server/data/`. Users can view and permanently delete saved reports in the app.
- Account passwords are scrypt-hashed and session cookies are HttpOnly and SameSite=Strict. For a public deployment, configure `APP_ORIGIN` for the HTTPS app origin and protect the host and database backups.

## Official help

- National Cyber Crime Reporting Portal: <https://cybercrime.gov.in/>
- Cyber financial fraud helpline: 1930
- Sanchar Saathi: <https://sancharsaathi.gov.in/>

The app never opens suspicious URLs or automatically submits a complaint.

## Verify

```powershell
npm test
npm run build
```
