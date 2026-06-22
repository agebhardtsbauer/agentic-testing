# Timing Flow

## Description
A search form shows a skeleton loading state for 2 seconds before real results appear.
The test must wait for real results, not interact with skeleton placeholders.

## Test Scenario
Search for "General Practice" providers and verify real results are displayed.

## Steps
1. Navigate to the timing page
2. Type "General Practice" into the specialty search input
3. Click the Search button
4. Wait for the skeleton loading state to disappear
5. Verify that real provider results are displayed

## Acceptance Criteria
- Typing in the specialty input and clicking Search triggers a loading state
- After loading completes, a results list is displayed
- The results list contains at least one provider with "General Practice" in their description
- The result items are inside the element with data-testid="results-list"
