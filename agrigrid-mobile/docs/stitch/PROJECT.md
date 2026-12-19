# Google Stitch — AgriGrid Mobile

| Field | Value |
|-------|--------|
| Title | AgriGrid Mobile App Design |
| Project ID | `17922696477325583687` |

## Auth

```bash
npx @google/stitch login
# or set STITCH_API_KEY in environment / agrigrid-mobile/.env (gitignored)
```

## Pull screen HTML (12 screens)

From `agrigrid-mobile`:

```bash
npm run stitch:pull
```

Files land in `docs/stitch/screens/` mirroring Canvas paths.

## Screen index

| # | Name | Node ID | Canvas path |
|---|------|---------|-------------|
| 1 | Welcome & Language | `node_15865671529807164265` | `screens/01-welcome-language/WelcomeAndLanguage.html` |
| 2 | Personalized Home | `node_10827154667848723125` | `screens/02-personalized-home/PersonalizedHome.html` |
| 3 | Equipment Discovery | `node_10359678391891637286` | `screens/03-equipment-discovery/EquipmentDiscovery.html` |
| 4 | Equipment Details | `node_13517656810439266635` | `screens/04-equipment-details/EquipmentDetails.html` |
| 5 | Booking Confirmation | `node_16926931820557977232` | `screens/05-booking-confirmation/BookingConfirmation.html` |
| 6 | AI Voice Assistant | `node_12131934083233761904` | `screens/06-ai-assistant/AIAssistant.html` |
| 7 | AI Booking Summary | `node_18440447940217683747` | `screens/07-ai-booking-summary/AIBookingSummary.html` |
| 8 | My Farm | `node_11580983759953662484` | `screens/08-my-farm/MyFarm.html` |
| 9 | Field Details | `node_5011147805372683953` | `screens/09-field-details/FieldDetails.html` |
| 10 | Crop Lifecycle | `node_17048826170045512382` | `screens/10-crop-lifecycle/CropLifecycle.html` |
| 11 | Seasonal Package | `node_5204059094803684725` | `screens/11-seasonal-package/SeasonalPackage.html` |
| 12 | Booking Details | `node_11457045100379560738` | `screens/12-booking-details/BookingDetails.html` |

Phase 02 implements **#1** and **#2**. Re-run pull after login to pixel-tune against HTML exports.