# Provider Search Feature

## Description
Users should be able to search for a doctor by location and specialty within their healthcare plan network.

## Test Scenario
Search for a doctor in Oklahoma City, OK who specializes in General Practice.

## Steps
1. Navigate to the provider search page
2. Enter "Oklahoma City, OK" as the location
3. Click "Select your Plan" to continue
4. The Plan should be "SoonerSelect"
5. Click Continue
6. Enter "General Practice" as the specialty
7. Submit the search
8. Verify that results are returned showing doctors in Oklahoma City, OK
9. Verify that the filters applied are "General Practice"

## Acceptance Criteria
- The search form accepts a city/state or zip code for location
- The search form accepts a specialty filter
- After submitting, a list of providers is displayed
- Results show provider names, and their location includes Oklahoma City
- Verify the filter "General Practice" is applied correctly
