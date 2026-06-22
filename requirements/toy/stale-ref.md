# Stale Reference Flow

## Description
A two-step registration form where the DOM elements in step 2 have different IDs and
data-testids than step 1. An agent that hard-codes selectors from step 1 will fail in step 2.

## Test Scenario
Complete both steps of the registration form and verify submission.

## Steps
1. Navigate to the stale-ref page
2. Enter "Jane Smith" in the Full Name field (step 1)
3. Click the Next button to advance to step 2
4. Enter "jane@example.com" in the Email Address field (step 2)
5. Click the Create Account button to submit
6. Verify the confirmation message is displayed

## Acceptance Criteria
- Step 1 name input (data-testid="name-input") accepts the name and Next button advances to step 2
- Step 2 email input (data-testid="email-input") accepts an email address
- Clicking Create Account submits the form and shows the confirmation element (data-testid="confirmation")
- The confirmation shows the entered name
