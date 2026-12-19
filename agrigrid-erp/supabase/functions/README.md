# Edge Functions — farmer voice assistant

Secrets (Supabase Dashboard → Project Settings → Edge Functions, or CLI):

```bash
supabase secrets set SARVAM_API_KEY=your_key OPENROUTER_API_KEY=your_key --project-ref yzjonylhygjiffcjxjfi
```

Deploy (from `agrigrid-erp`, confirm when prompted or add `--yes`):

```bash
npx supabase secrets set SARVAM_API_KEY=... OPENROUTER_API_KEY=... --remote yzjonylhygjiffcjxjfi --yes
npx supabase functions deploy voice-intent voice-transcribe voice-synthesize --remote yzjonylhygjiffcjxjfi --yes
```

Mobile calls these via `supabase.functions.invoke` (HTTPS, works in Expo Go).