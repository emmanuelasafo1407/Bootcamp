# **App Name**: SensorView

## Core Features:

- Firebase Configuration: Automatically connects to the Firebase Realtime Database using the provided URL. Automatically populates the project ID. URL: (https://bootcamp-project-eb542-default-rtdb.europe-west1.firebasedatabase.app/)
- Real-time Data Visualization: Displays soil moisture percentage and temperature/humidity over time using line charts, updating automatically with new data (displaying the last 100 readings).
- Current Value Stat Cards: Shows the latest temperature, humidity, and soil moisture percentage in circular stat cards.
- Data Table: Presents sensor readings in a scrollable table with datetime, temperature, humidity, soil_moisture_percent, and soil_moisture_raw columns, sorted with the most recent readings at the top.
- Data Export: Exports all Firebase data to a CSV file with the name sensor_data_YYYYMMDD_HHMMSS.csv. Headers included: timestamp, datetime, temperature, humidity, soil_moisture_percent, soil_moisture_raw.
- Date Range Filter: Filters data displayed based on a selected date range.
- Clear All Data: Provides a button to clear all data in Firebase (with a confirmation step).

## Style Guidelines:

- Primary color: Deep Indigo (#3F51B5) to convey stability and professionalism.
- Background color: Light Gray (#F5F5F5), very close to white, to maintain a clean look. This is appropriate for a light color scheme.
- Accent color: Teal (#009688), to complement the primary with a fresh and modern appeal.
- Font pairing: 'Inter' (sans-serif) for both headlines and body text.
- Card-based layout using CSS Grid/Flexbox with circular stat cards for a modern aesthetic.
- Smooth transitions and loading indicators to enhance user experience.