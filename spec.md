# Sales Target Sheet

## Current State
EditTargetModal popup exists. Admin save calls saveNewEntryForMonth (appends duplicates). No backend update function for admin.

## Requested Changes (Diff)

### Add
- Backend updateEntryForMonth for admin to update existing entries in place
- Frontend useUpdateEntry hook

### Modify
- EditTargetModal: admin save uses useUpdateEntry
- After save, invalidate entriesForMonth query

### Remove
- Nothing

## Implementation Plan
1. Add updateEntryForMonth to Motoko backend
2. Add useUpdateEntry hook
3. Fix EditTargetModal admin save path
