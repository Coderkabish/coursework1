<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# Nephealth Project - Copilot Instructions

This is a full-stack medical appointment and patient management system with strict security and HIPAA-inspired requirements.

## Architecture
- **Backend**: Node.js + Express + Sequelize + PostgreSQL
- **Frontend**: React + Vite + Tailwind CSS
- **Authentication**: JWT tokens with role-based access control
- **Security**: Data encryption, audit logging, input validation

## Key Principles
1. **Security First**: All patient data must be encrypted, validated, and access-controlled
2. **Role-Based Access**: Different permissions for Admin, Doctor, Receptionist, Patient
3. **Audit Everything**: Log all user actions for compliance
4. **Input Validation**: Sanitize and validate all inputs to prevent XSS/SQL injection
5. **Error Handling**: Graceful error handling with appropriate user feedback

## Coding Standards
- Use modern JavaScript (ES6+) with async/await
- Follow RESTful API conventions
- Use descriptive variable and function names
- Implement proper error boundaries and validation
- Follow React hooks patterns and functional components
- Use Tailwind CSS for consistent styling

## Security Requirements
- Encrypt sensitive patient data (PII, medical records)
- Use bcrypt for password hashing
- Implement rate limiting on API endpoints
- Validate and sanitize all user inputs
- Use parameterized queries to prevent SQL injection
- Implement CORS properly
- Use security headers (helmet)

## Database Patterns
- Use UUIDs for primary keys
- Implement soft deletes (paranoid: true)
- Add proper indexes for performance
- Use transactions for data consistency
- Implement proper foreign key relationships

## Frontend Patterns
- Use React Context for global state management
- Implement protected routes with role checking
- Use React Hook Form for form validation
- Show loading states and error handling
- Implement responsive design with Tailwind
- Use proper TypeScript-like prop validation

## API Patterns
- Use consistent error response formats
- Implement proper HTTP status codes
- Use middleware for authentication and authorization
- Include pagination for list endpoints
- Add proper API documentation
- Implement request/response logging

Please follow these guidelines when generating code for this project.
