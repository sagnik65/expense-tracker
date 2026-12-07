# Spendwise — Personal Finance Tracker

A lightweight, responsive personal finance dashboard built with vanilla HTML, CSS and JavaScript.

## Features
- Track income and expenses in Indian rupees (INR)
- Add, edit and delete transactions with dates, categories and payment methods
- Search transactions and filter by type or month
- View balance, income, expenses and monthly savings
- Review six-month cash flow and current-month category breakdowns
- Set a monthly spending budget with progress feedback
- Export transactions to CSV for spreadsheets and backups
- Automatically migrate transactions from the original tracker storage format

## Run locally
Open `index.html` in a modern browser. No build step or package installation is required.

## Data and privacy
Transactions and the monthly budget are stored in the browser's local storage on the current device. There is no account, server sync or cloud backup in this version. Clearing browser site data can remove saved transactions, so export a CSV periodically if you need a separate copy.

## Stack
HTML · CSS · Vanilla JavaScript · Browser Local Storage

## Install on your phone

Spendwise is a Progressive Web App (PWA). After the GitHub Pages site finishes deploying, open:

https://sagnik65.github.io/expense-tracker/

- **Android (Chrome):** Tap **Install app** inside Spendwise, or open the browser menu and choose **Install app** / **Add to Home screen**.
- **iPhone/iPad (Safari):** Tap **Share**, choose **Add to Home Screen**, then tap **Add**.

After the first successful load, the app shell is cached so the dashboard can open offline. Your transaction data stays in that browser's local storage. It does not automatically sync between devices, so export CSV backups regularly.
