# Nephealth Frontend

React frontend for the Nephealth Medical Appointment & Patient Management System.

## Features

- **React 18** with modern hooks and context
- **Vite** for fast development and building
- **Tailwind CSS** for responsive design
- **React Router** for navigation
- **React Hook Form** for form management
- **Axios** for API communication
- **Role-based UI** components
- **Real-time notifications** with react-hot-toast

## Installation

```bash
npm install
```

## Environment Setup

Create `.env` file:

```bash
VITE_API_URL=http://localhost:5000/api
```

## Development

```bash
npm run dev
```

## Building for Production

```bash
npm run build
```

## Preview Production Build

```bash
npm run preview
```

## Project Structure

```
src/
├── components/     # Reusable UI components
├── contexts/       # React contexts (Auth, etc.)
├── pages/          # Page components
├── utils/          # Utility functions
├── App.jsx         # Main app component
└── main.jsx        # Entry point
```

## Key Components

- **AuthContext**: Manages authentication state
- **ProtectedRoute**: Route protection based on roles
- **Navbar**: Navigation component
- **Dashboard**: Role-specific dashboards
- **Login/Register**: Authentication pages

## Styling

This project uses Tailwind CSS for styling. The configuration includes:
- Custom color palette for medical theme
- Responsive breakpoints
- Custom components and utilities

## Demo Accounts

- **Admin**: admin@nephealth.com / password123
- **Doctor**: doctor@nephealth.com / password123
- **Receptionist**: receptionist@nephealth.com / password123
- **Patient**: patient@nephealth.com / password123
