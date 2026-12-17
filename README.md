# BudgetTrack

BudgetTrack is a university HCI project for tracking income, expenses, monthly budgets, and savings goals. The Angular application includes six private pages and two authentication screens. Its desktop layout follows the [BudgetTrack Figma file](https://www.figma.com/design/mS62rOfsRNrtZj7WpRARiM).

## Run locally with Firebase emulators

Install Node.js 22.12+ or 24 and Java 21+. The Firebase CLI is installed with the project.

```bash
npm ci
npm run emulators
```

Or start the backend emulators directly with:

```bash
npx firebase-tools emulators:start --only auth,firestore --project demo-budgettrack
```

Leave the emulators running. In a second terminal, from the project directory:

```bash
npm start
```

Open **http://localhost:4200**. Register with a fictional email and a password of at least six characters. Select **Load demo data** on the empty dashboard to add three months of fictional transactions, current budgets, and savings goals to that account. The demo loader runs once per account. Local emulator data resets when the emulators restart unless you use the Firebase CLI import/export options.

The Angular dev server forwards browser requests to Authentication on port 9099 and Firestore on port 8086. Both bind to localhost. The development environment uses the isolated Firebase project ID `demo-budget-track` and needs no account credentials.

## Use a real Firebase project

1. Create or select a project in the [Firebase console](https://console.firebase.google.com/).
2. Under **Authentication → Sign-in method**, enable **Email/Password**.
3. Under **Firestore Database**, create the default database in a location appropriate for your project.
4. Register a web app under **Project settings → Your apps**. Firebase Hosting can provide the registered configuration automatically through `/__/firebase/init.json`. To supply an explicit configuration or run the production build outside Firebase Hosting, copy `public/firebase-config.example.json` to `public/firebase-config.json` and fill in the Firebase web SDK values. The config file is ignored by Git. Use web SDK values only. Keep service-account keys and other secrets out of the client.
5. Add any nonstandard hosting domain to **Authentication → Settings → Authorized domains** if required by your Firebase project's authentication settings.

To build and deploy the production configuration, sign in through the Firebase CLI, select the project, and deploy the Hosting output and Firestore rules:

```bash
npx firebase login
npx firebase use --add
npm run deploy
```

You can also select the project explicitly:

```bash
npm run build
npx firebase deploy --project YOUR_PROJECT_ID --only hosting,firestore:rules
```

Hosting serves `dist/budget-track/browser` and rewrites application routes to `index.html`. Open the Hosting URL and verify registration, login, and Firestore writes in the selected project after deploying. The production build uses Firebase's live services.

## Project structure

```text
budget-track/
├── src/
│   ├── app/
│   │   ├── components/   Shared shell, cards, charts, month picker, and dialogs
│   │   ├── pages/        Six private pages and shared login/register component
│   │   ├── services/     Firebase configuration, Auth, Firestore, reporting, and demo data
│   │   ├── models/       Typed financial records and record state
│   │   ├── guards/       Route protection for private and authentication pages
│   │   └── shared/       Date and money helpers, validators, and currency pipe
│   ├── environments/    Emulator and production settings
│   ├── main.ts          Standalone Angular bootstrap
│   └── styles.scss      Inter, layout, and Angular Material theme
├── public/
├── tests/
├── angular.json
├── firebase.json
├── firestore.rules
├── package.json
├── README.md
└── REQUIREMENTS.md
```

## Data and calculations

- Firestore stores private profiles in `users/{uid}` and financial records in `expenses`, `income`, `budgets`, and `goals`. Every financial record includes `userId`. Reads and writes require that the caller owns the record. Angular queries filter by the signed-in UID, and Firestore rules enforce access independently.
- Monetary amounts are stored as integer cents and displayed as US dollars. Dates are local calendar dates saved as `YYYY-MM-DD`. Monthly selections use `YYYY-MM`.
- **Dashboard balance** is income received less expenses through today, including elapsed monthly occurrences of recurring expenses. A recurring expense on the 29th, 30th, or 31st falls on the last day of any shorter month. Monthly totals and reports include entries dated in the selected month plus one occurrence of each applicable recurring expense, including occurrences later in the selected month. Editing or deleting a recurring record updates its calculated series.
- **Budgets** allow one limit per account, month, and category. Budget-page totals count spending in categories with a budget. Reports compare all monthly expenses to the sum of the month's limits, so spending outside budgeted categories also affects report variance. Variance is actual spending minus planned budget.
- **Goals** store the most recent saved amount and target for each month in the goal record. Reports use the latest available snapshot at or before the selected month. Deleting a goal also removes its snapshots from reports. The dashboard highlights the goal with the largest target.
- **Generate Report** downloads a CSV for the selected month. Report values come from Firestore and update as records change.

## Verify the project

```bash
npm run build
npm test
```

With both emulators and the Angular dev server running:

```bash
npm run test:rules
npx playwright install chromium
npm run test:e2e
```

The Playwright suite uses `http://localhost:4200` by default. Override it with `BUDGETTRACK_URL`, or set `CHROMIUM_PATH` to use a compatible installed Chromium. The rules test intentionally makes denied requests and the emulator can log permission-denied messages as it rejects them.

See [REQUIREMENTS.md](REQUIREMENTS.md) for the academic requirement mapping.
