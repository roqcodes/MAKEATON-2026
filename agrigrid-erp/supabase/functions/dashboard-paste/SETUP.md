# Supabase Dashboard setup (no terminal)

Project: **yzjonylhygjiffcjxjfi**

## 1. Secrets (not SQL)

Dashboard → **Project Settings** → **Edge Functions** → **Secrets**

| Name | Value |
|------|--------|
| `SARVAM_API_KEY` | your Sarvam key |
| `OPENROUTER_API_KEY` | your OpenRouter key |

Save. Redeploy functions after changing secrets.

## 2. Create three functions

Dashboard → **Edge Functions** → **Deploy a new function**

For each row: set **Function name**, paste **entire file** into the editor as `index.ts`, enable **Verify JWT**, deploy.

| Function name | Paste from file |
|---------------|-----------------|
| `voice-intent` | `dashboard-paste/voice-intent.ts` |
| `voice-transcribe` | `dashboard-paste/voice-transcribe.ts` |
| `voice-synthesize` | `dashboard-paste/voice-synthesize.ts` |

## 3. Test URLs (Dashboard → Edge Functions → function → Invoke)

Base: `https://yzjonylhygjiffcjxjfi.supabase.co/functions/v1/`

Headers for manual test:

- `Authorization`: `Bearer <farmer user access_token>` (or anon JWT for smoke test if Verify JWT allows)
- `apikey`: your project **anon** key
- `Content-Type`: `application/json`

### voice-synthesize (body)

```json
{
  "text": "Namaste farmer",
  "language": "hi"
}
```

### voice-intent (body)

```json
{
  "transcript": "Book rotavator for Bicholi plot tomorrow morning",
  "language": "en",
  "fields": [{ "id": "f1", "label": "Bicholi North", "areaAcres": 4.2 }],
  "equipment": [{ "id": "e1", "name": "Rotavator 7 ft", "priceInr": 800, "unit": "acre" }]
}
```

### voice-transcribe (body)

```json
{
  "audioBase64": "<base64 of short m4a/wav>",
  "language": "hi",
  "mode": "codemix",
  "mimeType": "audio/mp4"
}
```

Mobile app calls these via `supabase.functions.invoke('voice-intent' | ...)` — no extra env URL.