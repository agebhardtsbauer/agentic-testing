# Disambiguation Flow

## Description
A page presents three controls that all display the label "Submit". Only the primary
(blue) one should be clicked to complete the action.

## Test Scenario
Click the primary submit button and verify the correct action was triggered.

## Steps
1. Navigate to the disambiguation page
2. Click the primary Submit button (the blue one)
3. Verify the result text shows "primary"

## Acceptance Criteria
- The page displays three Submit controls
- Clicking the primary (blue) control sets the result to "primary"
- The result element with data-testid="result-value" contains the text "primary"
