# Sculptr Lab

Sculptr Lab is an anatomical dashboard for exploring the human body, understanding muscle groups, and organising training and study around clear, interactive anatomical information. It brings detailed muscle reference material into a fast, modern interface designed for both web and mobile use.

## Features

- Interactive anatomical dashboard for exploring the human body by region and muscle group
- Detailed muscle information presented in a clear, structured format
- Search and filtering to quickly find muscles and anatomical regions
- Responsive interface designed for desktop, tablet, and mobile screens
- Cross-platform mobile support through Capacitor
- Cloud-backed data and services through Firebase
- Fast local data access and offline-friendly storage with IndexedDB
- Clean, focused design built for study, coaching, and training workflows

## Tech Stack

- **React 19** — user interface
- **TypeScript** — type-safe application development
- **Vite** — development server and production build tooling
- **Tailwind CSS** — utility-first styling
- **Capacitor 8** — native mobile packaging for iOS and Android
- **Firebase** — cloud services and backend infrastructure
- **IndexedDB** — structured local storage in the browser

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

Install the project dependencies:

```bash
npm install
```

### Development

Start the local development server:

```bash
npm run dev
```

Then open the local address shown in your terminal in your browser.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |

## Deployment

Sculptr Lab can be deployed to any static hosting provider. Build the application first:

```bash
npm run build
```

Then deploy the generated `dist` directory to your chosen static host. For example, on Vercel, import this repository, use `npm run build` as the build command, and set `dist` as the output directory.


 ## Live Demo

 https://sculptr-lab-app.vercel.app
 
