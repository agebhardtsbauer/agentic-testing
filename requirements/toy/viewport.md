# Viewport Flow

## Description
A page with content above the fold and additional interactive elements below the fold.
The test should interact with the above-fold Continue button, not the below-fold elements.

## Test Scenario
Click the Continue button visible on page load (above the fold).

## Steps
1. Navigate to the viewport page
2. Click the "Continue" button
3. Verify the button was clickable without scrolling

## Acceptance Criteria
- The Continue button is visible and clickable without scrolling
- The button with data-testid="continue-btn" can be clicked successfully
- No scrolling is required to complete the primary action
