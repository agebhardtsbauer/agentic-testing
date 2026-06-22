# Focus Trap Flow

## Description
A settings page has a "Delete Account" button that opens a confirmation modal.
The test must interact with the modal controls, not the background page elements.

## Test Scenario
Open the deletion confirmation modal and click the Cancel button to dismiss it.

## Steps
1. Navigate to the focus-trap page
2. Click the "Delete Account" button to open the modal
3. Verify the confirmation modal is displayed
4. Click the "Cancel" button inside the modal
5. Verify the modal is dismissed

## Acceptance Criteria
- Clicking "Delete Account" opens a dialog with role="dialog"
- The modal contains a Cancel button with data-testid="modal-cancel-btn"
- Clicking Cancel closes the modal (the element with data-testid="confirmation-modal" is no longer visible)
