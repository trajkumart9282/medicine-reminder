# Medicine Reminder

An Android app that helps families keep track of medicines: daily dose reminders, stock tracking, and expiry alerts, with a camera scanner that reads the expiry date from the pack. Everything stays on your phone. There is no account, no server, and no tracking.

> This app is a reminder tool and not medical advice. Always follow your doctor's instructions.

## Screenshots

| Home                                                                | Add medicine                                                        | Edit / refill                                                           | Expiry scan                                                         |
| ------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------- |
| <img src="docs/screenshots/home.png" width="200" alt="Home screen"> | <img src="docs/screenshots/add.png" width="200" alt="Add medicine"> | <img src="docs/screenshots/edit.png" width="200" alt="Edit and refill"> | <img src="docs/screenshots/scan.png" width="200" alt="Expiry scan"> |

## Features

- **Daily dose reminders** at one or more times per medicine
- **Today's doses** with Taken / Skip buttons and Undo
- **Stock tracking:** each taken dose reduces the stock, with a low-stock warning
- **Expiry alerts:** notifications 30 days before, 7 days before, and on the day
- **Expiry scanner:** photograph the pack and the date is read on the device (offline)
- **Edit and refill** screen with quick +10 / +30 / +60 buttons
- **Large, high-contrast text** and big buttons, designed with older users in mind
- **Works fully offline**

## Install

1. Go to the [Releases page](https://github.com/trajkumart9282/medicine-reminder/releases) and download the latest `.apk` on your Android phone.
2. Open the file and allow installs from this source if asked.
3. If Play Protect shows a notice, choose **Install anyway**. The app is not distributed through the Play Store.
4. Allow notifications when the app asks, so reminders can ring.

## Tips for reliable reminders

Some phones (Xiaomi, Oppo, Vivo, Samsung) stop background apps to save battery, which can delay reminders. For this app, set battery use to **No restrictions** and turn on **Autostart** if your phone has it.

## Tech stack

- React Native with Expo (Expo Router, TypeScript)
- SQLite (`expo-sqlite`) for on-device storage
- `expo-notifications` for local scheduled reminders
- `expo-image-picker` and Google ML Kit text recognition for the expiry scanner
- EAS Build for the APK

## Run from source

```bash
git clone https://github.com/trajkumart9282/medicine-reminder.git
cd medicine-reminder
npm install
npx expo start --go
```

Most of the app runs in Expo Go. The expiry scanner uses native code, so it needs a development build or the release APK:

```bash
npx eas-cli build --profile development --platform android
npx expo start --dev-client
```

## Project structure

```
src/
  app/         screens (home, add, edit) and navigation
  db/          SQLite schema and queries
  services/    notifications and expiry scanner
  utils/       date helpers and the expiry date parser
  types/       shared TypeScript types
```

## Privacy

All data (medicines, schedules, dose history) is stored only on your device. The app has no accounts, no analytics, and no network features. The camera is used only to read text from a photo of your medicine pack, and the text is processed on the device.

## Limitations

- Android only
- Each taken dose reduces stock by 1, so count stock in tablets
- Scanner accuracy depends on the print and lighting, so always check the detected date
- Reminders can be delayed by aggressive battery saving (see the tips above)

## License

See the [LICENSE](LICENSE) file.
