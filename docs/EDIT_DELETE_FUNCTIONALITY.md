# Edit and Soft Delete Functionality

## Overview
Added complete edit and soft delete functionality for Employees and Salary Policies.

## Database Changes

### Schema Updates
Added `deletedAt` field to both models for soft delete support:
- **Employee**: Added `deletedAt DateTime?`
- **SalaryPolicy**: Added `deletedAt DateTime?`

### Migration
Created migration: `20251230113204_add_soft_delete`

## Backend Changes

### Employee Routes (parties.ts)
1. **GET /employees** - Now filters out soft-deleted employees (`WHERE deletedAt IS NULL`)
2. **PUT /employees/:id** - Update employee details
3. **DELETE /employees/:id** - NEW: Soft delete employee by setting `deletedAt = new Date()`

### Salary Policy Routes (salaries.ts)
1. **GET /salaries/policies** - Now filters out soft-deleted policies (`WHERE deletedAt IS NULL`)
2. **POST /salaries/policies** - Upsert policy (create or update)
3. **PUT /salaries/policies/:id** - NEW: Update existing policy
4. **DELETE /salaries/policies/:id** - NEW: Soft delete policy by setting `deletedAt = new Date()`

## Frontend Changes

### EmployeesPage.tsx
Added comprehensive edit and delete UI:

#### New State Variables
- `editingEmployee`: Currently edited employee
- `editingPolicy`: Currently edited salary policy
- `showEditEmployeeModal`: Controls employee edit modal visibility
- `showEditPolicyModal`: Controls policy edit modal visibility

#### New Functions
1. **updateEmployee()** - Updates employee via PUT /employees/:id
2. **updatePolicy()** - Updates salary policy via PUT /salaries/policies/:id
3. **deleteEmployee()** - Shows confirmation modal, then soft deletes via DELETE /employees/:id
4. **deletePolicy()** - Shows confirmation modal, then soft deletes via DELETE /salaries/policies/:id

#### UI Components
- **Actions Column** in table with:
  - Edit employee icon (blue pencil)
  - Delete employee icon (red trash)
  - Edit policy icon (teal pencil) - only shown if policy exists
  - Delete policy icon (orange trash) - only shown if policy exists
- **Edit Employee Modal** - Form to update employee name, email, position
- **Edit Salary Policy Modal** - Form to update base salary, allowances, cash incentives, start date

### main.tsx
- Added `ModalsProvider` from `@mantine/modals` for confirmation dialogs

## Dependencies
- Installed `@mantine/modals@7.4.0` for confirmation modal support
- Already had `@tabler/icons-react@2.47.0` for icons

## Features
1. **Soft Delete**: Records are never actually deleted from database, just marked with `deletedAt`
2. **Confirmation Dialogs**: Delete operations require user confirmation
3. **Instant Refresh**: After edit/delete, the list automatically refreshes
4. **Visual Feedback**: Success/error notifications for all operations
5. **Icon-based Actions**: Intuitive edit/delete icons in table rows

## Usage

### Edit Employee
1. Click blue pencil icon in Actions column
2. Update fields in modal
3. Click "Save"

### Delete Employee
1. Click red trash icon in Actions column
2. Confirm deletion in modal
3. Employee is soft-deleted (hidden from list)

### Edit Salary Policy
1. Click teal pencil icon in Actions column (only shown if policy exists)
2. Update salary components in modal
3. Click "Save"

### Delete Salary Policy
1. Click orange trash icon in Actions column (only shown if policy exists)
2. Confirm deletion in modal
3. Policy is soft-deleted (removed from employee row)

## Notes
- Soft deleted records can be recovered by setting `deletedAt = NULL` in database
- All list queries now filter by `deletedAt IS NULL`
- Backend validation ensures data integrity
- Frontend provides immediate user feedback
